"""
SOTA Quantitative Regime & Online Drift Modules (Pure NumPy + Python stdlib, Termux-ready):
1. GaussianHMM3Regime: 3-state Hidden Markov Model on (Returns, Realized Vol, OI Velocity, Funding Skew)
   to quantify transition probability into Leverage-Buildup Squeeze or Liquidation Cascade regimes.
2. ADWINDetector: Adaptive Windowing Concept Drift Detector (Bifet & Gavaldà) for non-stationary
   crypto reward/error streams so online bandits & calibration reset stale regime weights automatically.
3. extract_quant_feature_vector: Shared 15-feature normalized vector across TabularMetaModel & EpisodicMarketMemory.
"""
from __future__ import annotations

import logging
import math
import os
import time
from contextlib import nullcontext
from typing import Any, Dict, List, Optional, Sequence

import numpy as np

from state_io import CorruptedStateError, atomic_write_json, get_file_lock, read_json_safe

logger = logging.getLogger(__name__)

BOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RESULTS_DIR_DEFAULT = os.path.join(BOT_DIR, "results")
DEFAULT_ADWIN_PATH = os.path.join(RESULTS_DIR_DEFAULT, "adwin_state.json")
DEFAULT_META_PATH = os.path.join(RESULTS_DIR_DEFAULT, "tabular_meta_weights.json")
DEFAULT_ENSEMBLE_PATH = os.path.join(RESULTS_DIR_DEFAULT, "ensemble_weights.json")
DEFAULT_EPISODES_PATH = os.path.join(RESULTS_DIR_DEFAULT, "episodic_memory.json")
DEFAULT_CALIBRATOR_PATH = os.path.join(RESULTS_DIR_DEFAULT, "calibrator_state.json")
DEFAULT_CONFORMAL_PATH = os.path.join(RESULTS_DIR_DEFAULT, "conformal_state.json")


CANONICAL_FEATURE_NAMES: tuple = (
    "dir_quant_score_z",      # 0: orient * (orthogonal/quant score - 50) / 25
    "dir_ofi_20",             # 1: orient * obi_weighted_20 * 2.0
    "dir_micro_div",          # 2: orient * micro_divergence * 2.0
    "hurst_z",                # 3: (hurst_exponent - 0.50) * 5.0
    "variance_ratio_z",       # 4: (variance_ratio_q4 - 1.0) * 2.0
    "vpin_z",                 # 5: (vpin - 0.50) * 3.0
    "dir_hawkes_net",         # 6: orient * tanh((ratio_plus - ratio_minus) / 3.0)
    "dir_rsi_z",              # 7: orient * (rsi - 50.0) / 20.0
    "dir_funding_z",          # 8: orient * tanh(funding_rate_raw * 2000.0)
    "dir_ls_ratio_log",       # 9: orient * log(long_short_ratio)
    "vol_ratio_z",            # 10: tanh((volume_ratio - 1.0) / 2.0)
    "atr_pct_z",              # 11: (atr_pct - 1.5) / 1.5
    "options_dvol_z",         # 12: (dvol - 50.0) / 25.0
    "dir_options_skew_z",     # 13: orient * tanh(skew_25d / 10.0)
    "trade_direction_sign",   # 14: +1.0 (LONG), -1.0 (SHORT), 0.0 (neutral/unspecified)
)


def _safe_num(val: Any, default: float) -> float:
    try:
        v = float(val)
        return v if math.isfinite(v) else float(default)
    except (TypeError, ValueError):
        return float(default)


def _resolve_dir_sign(direction: str = "", *dicts: Optional[Dict[str, Any]]) -> float:
    raw = str(direction or "").upper().strip()
    if not raw:
        for d in dicts:
            if isinstance(d, dict) and d.get("direction"):
                raw = str(d.get("direction")).upper().strip()
                if raw:
                    break
    if raw in ("LONG", "BUY", "+1", "1"):
        return 1.0
    if raw in ("SHORT", "SELL", "-1"):
        return -1.0
    return 0.0


def extract_quant_feature_vector(
    math_proof: Optional[Dict[str, Any]] = None,
    scan_data: Optional[Dict[str, Any]] = None,
    direction: str = "",
) -> List[float]:
    """
    Build the SINGLE canonical 15-dimensional direction-aware feature vector shared across
    TabularMetaModel, EpisodicMarketMemory, pipeline.py, and ai/trade_memory.py.

    Supports both:
      - `extract_quant_feature_vector(math_proof, scan_data, direction="LONG")`
      - `extract_quant_feature_vector(snapshot, direction="SHORT")`
      - `extract_quant_feature_vector(snapshot, "SHORT")`
    When `direction` is LONG (+1.0) vs SHORT (-1.0), slot 14 encodes `dir_sign` and all
    directional market features (slots 0, 1, 2, 6, 7, 8, 9, 13) flip sign cleanly so LONG
    and SHORT on the same candle produce distinct, opposite-signed directional vectors.
    When `direction` is omitted/empty, `dir_sign = 0.0` and directional features stay in
    raw market orientation (`orient = +1.0`) for full backward compatibility.
    """
    # Backward-compatible support for `extract_quant_feature_vector(snapshot, "LONG")`
    if isinstance(scan_data, str) and not direction:
        direction = scan_data
        scan_data = None

    raw_mp = math_proof if isinstance(math_proof, dict) else {}
    raw_sc = scan_data if isinstance(scan_data, dict) else {}

    # Unwrap unified snapshot dicts cleanly when caller passes a single snapshot/pos dict
    if not raw_sc and raw_mp:
        mp = raw_mp.get("math_proof") if isinstance(raw_mp.get("math_proof"), dict) else raw_mp
        sc = raw_mp.get("scan_data") if isinstance(raw_mp.get("scan_data"), dict) else raw_mp
    else:
        mp = raw_mp
        sc = raw_sc

    dir_sign = _resolve_dir_sign(direction, raw_mp, mp, sc)
    orient = -1.0 if dir_sign < 0.0 else 1.0

    qf = sc.get("quant_factors") if isinstance(sc.get("quant_factors"), dict) else {}
    oa = sc.get("orthogonal_alpha") if isinstance(sc.get("orthogonal_alpha"), dict) else {}
    vol = sc.get("volume") if isinstance(sc.get("volume"), dict) else {}
    fr = sc.get("funding_rate") if isinstance(sc.get("funding_rate"), dict) else {}
    ls = sc.get("long_short") if isinstance(sc.get("long_short"), dict) else {}
    opt = mp.get("options_surface") if isinstance(mp.get("options_surface"), dict) else {}

    # Prefer orthogonal_score when available; fall back to composite_quant_score / p_math_pct / 50.0
    c_score_raw = (
        mp.get("orthogonal_score")
        if mp.get("orthogonal_score") is not None
        else (
            oa.get("orthogonal_score")
            if oa.get("orthogonal_score") is not None
            else qf.get("composite_quant_score", mp.get("p_math_pct", 50.0))
        )
    )
    c_score = _safe_num(c_score_raw, 50.0)
    ofi_20 = _safe_num(mp.get("obi_weighted_20", mp.get("obi_20", 0.0)), 0.0)
    micro_div = _safe_num(mp.get("micro_divergence", 0.0), 0.0)
    hurst = _safe_num(mp.get("hurst_exponent", mp.get("hurst", 0.50)), 0.50)
    vr_q = _safe_num(mp.get("variance_ratio_q4", 1.0), 1.0)
    vpin = _safe_num(mp.get("vpin", 0.50), 0.50)
    hawkes_net = _safe_num(mp.get("hawkes_ratio_plus", 1.0), 1.0) - _safe_num(mp.get("hawkes_ratio_minus", 1.0), 1.0)
    rsi = _safe_num(sc.get("rsi_14_1h", mp.get("rsi_15m", 50.0)), 50.0)

    # Read funding from all supported nested and flat keys cleanly
    fr_raw = fr.get("funding_rate_raw", fr.get("rate", fr.get("current_rate")))
    if fr_raw is None:
        fr_pct_v = _safe_num(fr.get("funding_rate_pct", fr.get("funding_rate", mp.get("funding_rate_raw", 0.0))), 0.0)
        fr_rate = (fr_pct_v / 100.0) if abs(fr_pct_v) >= 0.005 else fr_pct_v
    else:
        fr_rate = _safe_num(fr_raw, 0.0)

    ls_ratio = max(0.1, _safe_num(ls.get("long_short_ratio", ls.get("ratio", 1.0)), 1.0))
    vol_ratio = _safe_num(vol.get("volume_ratio", 1.0), 1.0)
    atr_pct = _safe_num(sc.get("atr_pct", mp.get("atr_pct", 1.5)), 1.5)
    dvol = _safe_num(opt.get("dvol", mp.get("options_dvol", 50.0)), 50.0)
    skew_25d = _safe_num(opt.get("skew_25d", mp.get("options_skew_25d", 0.0)), 0.0)

    raw = [
        orient * ((c_score - 50.0) / 25.0),     # 0: dir_quant_score_z
        orient * (ofi_20 * 2.0),                # 1: dir_ofi_20
        orient * (micro_div * 2.0),             # 2: dir_micro_div
        (hurst - 0.50) * 5.0,                   # 3: hurst_z
        (vr_q - 1.0) * 2.0,                     # 4: variance_ratio_z
        (vpin - 0.50) * 3.0,                    # 5: vpin_z
        orient * math.tanh(hawkes_net / 3.0),   # 6: dir_hawkes_net
        orient * ((rsi - 50.0) / 20.0),         # 7: dir_rsi_z
        orient * math.tanh(fr_rate * 2000.0),   # 8: dir_funding_z
        orient * math.log(ls_ratio),            # 9: dir_ls_ratio_log
        math.tanh((vol_ratio - 1.0) / 2.0),     # 10: vol_ratio_z
        (atr_pct - 1.5) / 1.5,                  # 11: atr_pct_z
        (dvol - 50.0) / 25.0,                   # 12: options_dvol_z
        orient * math.tanh(skew_25d / 10.0),    # 13: dir_options_skew_z
        dir_sign,                               # 14: trade_direction_sign (+1/-1/0)
    ]
    out: List[float] = []
    for v in raw:
        fv = float(v) if math.isfinite(v) else 0.0
        out.append(round(max(-3.0, min(3.0, fv)), 5))
    return out


def _logsumexp(a: np.ndarray, axis: Optional[int] = None) -> np.ndarray:
    m = np.max(a, axis=axis, keepdims=True)
    res = m + np.log(np.maximum(np.sum(np.exp(a - m), axis=axis, keepdims=True), 1e-300))
    return np.squeeze(res, axis=axis) if axis is not None else float(np.asarray(res).item())


class GaussianHMM3Regime:
    """Pure NumPy 3-state diagonal Gaussian HMM for Squeeze/Cascade transition risk."""

    STATE_NAMES = (
        "STATE_0_LOW_VOL_CONSOLIDATION",
        "STATE_1_LEVERAGE_BUILDUP_SQUEEZE",
        "STATE_2_CASCADE_VOLATILITY",
    )

    def fit_and_predict(
        self,
        closes: Sequence[float],
        oi_series: Optional[Sequence[float]] = None,
        funding_rate: float = 0.0,
        n_iter: int = 8,
    ) -> Dict[str, Any]:
        c_arr = np.asarray(closes, dtype=float)
        if c_arr.size < 20:
            return {
                "current_state": self.STATE_NAMES[0],
                "state_index": 0,
                "state_probs": [0.7, 0.2, 0.1],
                "p_transition_to_cascade": 0.10,
                "squeeze_risk_score": 25.0,
                "recommended_risk_mult": 1.0,
            }

        rets = np.diff(np.log(np.maximum(c_arr, 1e-12)))
        n = rets.size
        vol_roll = np.array([
            float(np.std(rets[max(0, i - 5): i + 1])) + 1e-5 for i in range(n)
        ])

        if oi_series is not None and len(oi_series) >= c_arr.size:
            oi_arr = np.asarray(oi_series[-c_arr.size:], dtype=float)
            oi_vel = np.diff(oi_arr) / np.maximum(np.abs(oi_arr[:-1]), 1.0)
        elif oi_series is not None and len(oi_series) >= 12:
            oi_arr = np.asarray(oi_series, dtype=float)
            oi_vel_raw = np.diff(oi_arr) / np.maximum(np.abs(oi_arr[:-1]), 1.0)
            pad_len = n - oi_vel_raw.size
            oi_vel = np.concatenate([np.zeros(max(0, pad_len)), oi_vel_raw[-n:]])
        else:
            oi_vel = np.zeros(n, dtype=float)

        abs_fr = float(abs(funding_rate)) * 1000.0
        obs = np.column_stack([
            rets / max(float(np.std(rets)), 1e-5),
            (vol_roll - np.mean(vol_roll)) / max(float(np.std(vol_roll)), 1e-5),
            oi_vel / max(float(np.std(oi_vel)), 1e-4) if np.std(oi_vel) > 1e-9 else oi_vel,
        ])

        # Initialize 3 emission centers across empirical quantiles (Low vol, Medium+OI, Extreme vol)
        q_idx = np.argsort(obs[:, 1])
        thirds = np.array_split(q_idx, 3)
        means = np.array([np.mean(obs[idx], axis=0) for idx in thirds], dtype=float)
        vars_diag = np.array([np.maximum(np.var(obs[idx], axis=0), 0.15) for idx in thirds], dtype=float)

        pi = np.array([0.50, 0.35, 0.15], dtype=float)
        A = np.array([
            [0.84, 0.13, 0.03],
            [0.14, 0.72, 0.14],
            [0.08, 0.27, 0.65],
        ], dtype=float)

        k_states = 3
        d_feat = obs.shape[1]
        gamma = np.full((n, k_states), 1.0 / k_states)

        for _ in range(max(1, n_iter)):
            log_B = np.zeros((n, k_states), dtype=float)
            for k in range(k_states):
                diff = obs - means[k]
                log_B[:, k] = -0.5 * (
                    d_feat * math.log(2.0 * math.pi)
                    + np.sum(np.log(vars_diag[k]))
                    + np.sum((diff * diff) / vars_diag[k], axis=1)
                )

            log_A = np.log(np.maximum(A, 1e-8))
            log_alpha = np.zeros((n, k_states), dtype=float)
            log_alpha[0] = np.log(np.maximum(pi, 1e-8)) + log_B[0]
            for t in range(1, n):
                for k in range(k_states):
                    log_alpha[t, k] = _logsumexp(log_alpha[t - 1] + log_A[:, k]) + log_B[t, k]

            log_beta = np.zeros((n, k_states), dtype=float)
            for t in range(n - 2, -1, -1):
                for k in range(k_states):
                    log_beta[t, k] = _logsumexp(log_A[k, :] + log_B[t + 1] + log_beta[t + 1])

            log_gamma = log_alpha + log_beta
            log_gamma -= np.array([_logsumexp(row) for row in log_gamma])[:, None]
            gamma = np.exp(log_gamma)

            # Update transition matrix A with Dirichlet floor smoothing
            xi_sum = np.zeros((k_states, k_states), dtype=float)
            for t in range(n - 1):
                log_xi_t = log_alpha[t, :, None] + log_A + (log_B[t + 1] + log_beta[t + 1])[None, :]
                log_xi_t -= _logsumexp(log_xi_t.ravel())
                xi_sum += np.exp(log_xi_t)

            A_new = xi_sum + 0.05
            A = A_new / np.sum(A_new, axis=1, keepdims=True)
            pi = np.maximum(gamma[0], 1e-4)
            pi /= np.sum(pi)

            nk = np.maximum(np.sum(gamma, axis=0), 1e-3)
            for k in range(k_states):
                means[k] = (gamma[:, k] @ obs) / nk[k]
                diff = obs - means[k]
                vars_diag[k] = np.maximum((gamma[:, k] @ (diff * diff)) / nk[k], 0.12)

        # Canonical state ordering by emission realized-volatility dimension (index 1)
        order = np.argsort(means[:, 1])
        inv_order = np.argsort(order)
        gamma_sorted = gamma[:, order]
        A_sorted = A[order][:, order]

        curr_probs = gamma_sorted[-1]
        curr_idx = int(np.argmax(curr_probs))
        # One-step forward probability of entering STATE_2_CASCADE_VOLATILITY
        # Calibrate with real tail-volatility stress so normal US-session trends
        # (top-33% of quiet 30h baseline) don't falsely emit p_cascade = 1.0!
        next_probs = curr_probs @ A_sorted
        med_vol = max(float(np.median(vol_roll)), 1e-5)
        curr_vol = float(vol_roll[-1])
        vol_ratio = curr_vol / med_vol
        latest_z_ret = abs(float(rets[-1])) / max(float(np.std(rets)), 1e-5)
        rel_stress = float(np.clip((vol_ratio - 1.25) / 1.75, 0.0, 1.0))
        abs_stress = float(np.clip((curr_vol - 0.0025) / 0.0085, 0.10, 1.0))
        shock_boost = 0.45 if latest_z_ret >= 3.0 else (0.20 if latest_z_ret >= 2.3 else 0.0)
        tail_scale = min(1.0, max(rel_stress * abs_stress, shock_boost))
        raw_cascade = float(max(next_probs[2], curr_probs[2]))
        p_cascade = float(np.clip(raw_cascade * tail_scale + min(0.12, abs_fr * 0.06), 0.0, 1.0))
        if curr_idx == 2 and p_cascade < 0.55:
            curr_idx = 1  # Active trend expansion, not liquidation cascade

        squeeze_score = float(np.clip((curr_probs[1] * 60.0 + p_cascade * 95.0 + abs_fr * 12.0), 0.0, 100.0))
        risk_mult = 0.55 if curr_idx == 2 else (0.85 if curr_idx == 1 else 1.0)

        return {
            "current_state": self.STATE_NAMES[curr_idx],
            "state_index": curr_idx,
            "state_probs": [round(float(x), 4) for x in curr_probs],
            "p_transition_to_cascade": round(p_cascade, 4),
            "squeeze_risk_score": round(squeeze_score, 1),
            "recommended_risk_mult": round(risk_mult, 2),
        }


class ADWINDetector:
    """
    Lightweight ADWIN Concept Drift Detector for streaming trade performance / reward series.
    Persists recent window in JSON and cuts obsolete prefixes when two sub-windows differ significantly.
    """

    def __init__(
        self,
        delta: float = 0.02,
        max_window: int = 160,
        min_subwindow: int = 5,
        state_path: Optional[str] = None,
    ):
        self.delta = float(max(1e-4, min(0.5, delta)))
        self.max_window = int(max(20, max_window))
        self.min_subwindow = int(max(3, min_subwindow))
        self.state_path = state_path or DEFAULT_ADWIN_PATH
        self._lock = get_file_lock(self.state_path)
        self.window: List[float] = []
        self.drift_count: int = 0
        self.total_samples: int = 0
        self.last_drift_ts: float = 0.0
        self._load()

    def _load(self) -> None:
        with self._lock:
            d = read_json_safe(self.state_path, default=None, strict_on_corrupt=False, expected_type=dict)
            if isinstance(d, dict):
                try:
                    self.window = [float(x) for x in d.get("window", [])][-self.max_window:]
                    self.drift_count = int(d.get("drift_count", 0))
                    self.total_samples = int(d.get("total_samples", 0))
                    self.last_drift_ts = float(d.get("last_drift_ts", 0.0))
                except (TypeError, ValueError) as exc:
                    logger.warning("Ignoring malformed ADWIN state fields in %s: %s", self.state_path, exc)

    def _save(self) -> None:
        with self._lock:
            atomic_write_json(self.state_path, {
                "delta": self.delta,
                "window": [round(x, 5) for x in self.window[-self.max_window:]],
                "drift_count": self.drift_count,
                "total_samples": self.total_samples,
                "last_drift_ts": self.last_drift_ts,
            }, make_bak=True)

    def update(self, value: float) -> Dict[str, Any]:
        with self._lock:
            # Clip/scale R-multiple into [0, 1] scale using sigmoid or clamped band for bounded Hoeffding check
            scaled = float(max(0.0, min(1.0, 0.5 + 0.25 * float(value))))
            self.window.append(scaled)
            if len(self.window) > self.max_window:
                self.window = self.window[-self.max_window:]
            self.total_samples += 1

            n = len(self.window)
            drift_detected = False
            cut_index = 0

            if n >= self.min_subwindow * 2:
                arr = np.asarray(self.window, dtype=float)
                var_w = max(0.025, float(np.var(arr)))
                ln_term = math.log(4.0 * float(n) / self.delta)
                prefix_sum = np.cumsum(arr)
                total_sum = float(prefix_sum[-1])
                for k in range(self.min_subwindow, n - self.min_subwindow + 1):
                    n0 = float(k)
                    n1 = float(n - k)
                    mu0 = float(prefix_sum[k - 1]) / n0
                    mu1 = (total_sum - float(prefix_sum[k - 1])) / n1
                    m = 1.0 / (1.0 / n0 + 1.0 / n1)
                    eps_cut = math.sqrt((2.0 / m) * var_w * ln_term)
                    if abs(mu0 - mu1) > eps_cut:
                        drift_detected = True
                        cut_index = k
                if drift_detected and cut_index > 0:
                    self.window = self.window[cut_index:]
                    self.drift_count += 1
                    self.last_drift_ts = time.time()

            self._save()
            mean_recent = float(np.mean(self.window)) if self.window else 0.5
            return {
                "drift_detected": drift_detected,
                "window_len": len(self.window),
                "mean_recent_scaled": round(mean_recent, 4),
                "drift_count": self.drift_count,
                "total_samples": self.total_samples,
            }


# ===========================================================================
# Shared Persistence Helpers for 3-Brain Online Weights & Episodic Memory
# ===========================================================================

def load_tabular_meta_model(path: Optional[str] = None, feature_dim: int = 15):
    """Load TabularMetaModel with persisted online logistic weights from JSON."""
    from ai.hybrid_ensemble import TabularMetaModel
    target = path or DEFAULT_META_PATH
    model = TabularMetaModel(feature_dim=feature_dim)
    with get_file_lock(target):
        data = read_json_safe(target, default=None, strict_on_corrupt=False, expected_type=dict)
        if isinstance(data, dict):
            try:
                w = np.asarray(data.get("weights", []), dtype=float).ravel()
                if w.size == feature_dim:
                    model.weights = w
                model.bias = float(data.get("bias", 0.0))
                model.n_updates = int(data.get("n_updates", 0))
            except (TypeError, ValueError) as exc:
                logger.warning("Ignoring malformed tabular meta weights in %s: %s", target, exc)
    return model


def save_tabular_meta_model(model, path: Optional[str] = None) -> bool:
    """Atomically persist TabularMetaModel online weights."""
    target = path or DEFAULT_META_PATH
    with get_file_lock(target):
        return atomic_write_json(target, {
            "feature_dim": int(getattr(model, "feature_dim", 15)),
            "weights": [round(float(x), 6) for x in np.asarray(model.weights, dtype=float).tolist()],
            "bias": round(float(getattr(model, "bias", 0.0)), 6),
            "n_updates": int(getattr(model, "n_updates", 0)),
            "updated_at": time.time(),
        }, make_bak=True)


def load_ensemble_weights(path: Optional[str] = None):
    """Load NeuroSymbolicEnsemble with persisted Hedge brain weights (enforcing >=0.20 floor per brain)."""
    from ai.hybrid_ensemble import NeuroSymbolicEnsemble
    target = path or DEFAULT_ENSEMBLE_PATH
    ens = NeuroSymbolicEnsemble()
    floor = float(getattr(ens, "min_weight_floor", 0.20) or 0.20)
    with get_file_lock(target):
        data = read_json_safe(target, default=None, strict_on_corrupt=False, expected_type=dict)
        if isinstance(data, dict):
            try:
                w = data.get("weights")
                if isinstance(w, dict) and all(k in w for k in ("ml", "knn", "llm")):
                    vals = [max(floor, float(w["ml"])), max(floor, float(w["knn"])), max(floor, float(w["llm"]))]
                    s = sum(vals)
                    if s > 0:
                        ens.weights = {
                            "ml": vals[0] / s,
                            "knn": vals[1] / s,
                            "llm": vals[2] / s,
                        }
            except (TypeError, ValueError) as exc:
                logger.warning("Ignoring malformed ensemble weights in %s: %s", target, exc)
    return ens


def save_ensemble_weights(ens, path: Optional[str] = None) -> bool:
    """Atomically persist NeuroSymbolicEnsemble brain weights."""
    target = path or DEFAULT_ENSEMBLE_PATH
    with get_file_lock(target):
        return atomic_write_json(target, {
            "weights": {k: round(float(v), 5) for k, v in getattr(ens, "weights", {}).items()},
            "updated_at": time.time(),
        }, make_bak=True)


def load_episodic_memory(
    path: Optional[str] = None,
    feature_dim: int = 15,
    max_episodes: int = 1500,
    skip_synthetic_zero_vectors: bool = False,
):
    """Load persisted episodic market feature vectors into EpisodicMarketMemory (auto-deduplicating duplicate noise)."""
    from ai.episodic_memory import EpisodicMarketMemory
    target = path or DEFAULT_EPISODES_PATH
    mem = EpisodicMarketMemory(feature_dim=feature_dim)
    with get_file_lock(target):
        rows = read_json_safe(target, default=[], strict_on_corrupt=False, expected_type=list)
        if isinstance(rows, list):
            seen_dup_counts: Dict[str, int] = {}
            for row in rows[-max_episodes:]:
                if isinstance(row, dict) and isinstance(row.get("vector"), list):
                    try:
                        if skip_synthetic_zero_vectors:
                            vec_raw = row["vector"]
                            strat_raw = str(row.get("strategy_id", "")).upper()
                            if strat_raw == "BINANCE_LIVE_HISTORY" or (
                                len(vec_raw) >= 14 and all(abs(float(v)) <= 1e-9 for v in vec_raw[:14])
                            ):
                                continue
                        # Guard against pathological identical duplicates (e.g. test/replay loops) skewing k-NN
                        sig_key = f"{tuple(round(float(v), 4) for v in row['vector'][:10])}|{row.get('note', '')}|{row.get('outcome_win', 0)}"
                        seen_dup_counts[sig_key] = seen_dup_counts.get(sig_key, 0) + 1
                        if seen_dup_counts[sig_key] > 2:
                            continue
                        mem.add_episode(
                            feature_vector=row["vector"],
                            r_multiple_net=float(row.get("r_multiple_net", 0.0)),
                            outcome_win=bool(row.get("outcome_win", 0)),
                            regime=str(row.get("regime", "UNKNOWN")),
                            strategy_id=str(row.get("strategy_id", "AI_SETUP")),
                            note=str(row.get("note", "")),
                        )
                    except (TypeError, ValueError) as exc:
                        logger.warning("Skipping malformed episodic row in %s: %s", target, exc)
    return mem


def append_episodic_episode(
    feature_vector: Sequence[float],
    r_multiple_net: float,
    outcome_win: Optional[bool] = None,
    regime: str = "UNKNOWN",
    strategy_id: str = "AI_SETUP",
    note: str = "",
    path: Optional[str] = None,
    max_episodes: int = 1500,
) -> bool:
    """Append a resolved trade episode to persistent episodic memory store."""
    target = path or DEFAULT_EPISODES_PATH
    with get_file_lock(target):
        try:
            loaded = read_json_safe(
                target,
                default=[],
                strict_on_corrupt=True,
                expected_type=list,
            )
        except CorruptedStateError as exc:
            logger.error(
                "Refusing to overwrite corrupt episodic memory at %s (%s)",
                target,
                exc,
            )
            return False

        rows: List[Dict[str, Any]] = list(loaded) if isinstance(loaded, list) else []
        vec = [round(float(x), 5) for x in list(feature_vector)[:15]]
        while len(vec) < 15:
            vec.append(0.0)
        win_flag = bool(r_multiple_net > 0) if outcome_win is None else bool(outcome_win)
        rows.append({
            "vector": vec,
            "r_multiple_net": round(float(r_multiple_net), 4),
            "outcome_win": 1 if win_flag else 0,
            "regime": str(regime or "UNKNOWN"),
            "strategy_id": str(strategy_id or "AI_SETUP"),
            "note": str(note or ""),
            "ts": time.time(),
        })
        if len(rows) > max_episodes:
            rows = rows[-max_episodes:]
        return atomic_write_json(target, rows, make_bak=True)


def load_calibrator(path: Optional[str] = None):
    """Load persisted ProbabilityCalibrator sample history and fit PAVA isotonic knots."""
    from calibration import ProbabilityCalibrator
    target = path or DEFAULT_CALIBRATOR_PATH
    cal = ProbabilityCalibrator()
    with get_file_lock(target):
        data = read_json_safe(target, default=None, strict_on_corrupt=False, expected_type=dict)
        if isinstance(data, dict):
            try:
                p_raw = [float(x) for x in data.get("history_p_raw", [])][-300:]
                y_val = [1 if int(y) > 0 else 0 for y in data.get("history_y", [])][-300:]
                if p_raw and len(p_raw) == len(y_val):
                    cal.fit(p_raw, y_val)
            except (TypeError, ValueError) as exc:
                logger.warning("Ignoring malformed calibrator state in %s: %s", target, exc)
    return cal


def save_calibrator(cal, path: Optional[str] = None) -> bool:
    """Atomically persist ProbabilityCalibrator history across restarts."""
    target = path or DEFAULT_CALIBRATOR_PATH
    obj_lock = getattr(cal, "_lock", None) or nullcontext()
    with get_file_lock(target):
        with obj_lock:
            p_raw = [round(float(x), 5) for x in getattr(cal, "history_p_raw", [])[-300:]]
            y_val = [1 if int(y) > 0 else 0 for y in getattr(cal, "history_y", [])[-300:]]
            is_fitted = bool(getattr(cal, "_is_fitted", False))
        return atomic_write_json(target, {
            "history_p_raw": p_raw,
            "history_y": y_val,
            "n_samples": len(y_val),
            "is_fitted": is_fitted,
            "updated_at": time.time(),
        }, make_bak=True)


def load_conformal_filter(path: Optional[str] = None, alpha_target: float = 0.18):
    """Load persisted AdaptiveConformalFilter nonconformity window and online alpha_t."""
    from ai.conformal import AdaptiveConformalFilter
    target = path or DEFAULT_CONFORMAL_PATH
    filt = AdaptiveConformalFilter(alpha_target=float(alpha_target))
    with get_file_lock(target):
        data = read_json_safe(target, default=None, strict_on_corrupt=False, expected_type=dict)
        if isinstance(data, dict):
            try:
                scores = [float(x) for x in data.get("scores_window", [])]
                if scores:
                    filt = AdaptiveConformalFilter(alpha_target=float(alpha_target), warm_start_scores=scores[-filt.window_size:])
                if "alpha_t" in data:
                    filt.alpha_t = float(max(filt.alpha_min, min(filt.alpha_max, float(data["alpha_t"]))))
                for e in data.get("error_history", [])[-500:]:
                    filt.error_history.append(1 if int(e) > 0 else 0)
            except (TypeError, ValueError) as exc:
                logger.warning("Ignoring malformed conformal state in %s: %s", target, exc)
    return filt


def save_conformal_filter(filt, path: Optional[str] = None) -> bool:
    """Atomically persist AdaptiveConformalFilter scores window & adaptive alpha_t."""
    target = path or DEFAULT_CONFORMAL_PATH
    obj_lock = getattr(filt, "_lock", None) or nullcontext()
    with get_file_lock(target):
        with obj_lock:
            payload = {
                "alpha_t": round(float(getattr(filt, "alpha_t", 0.18)), 5),
                "alpha_target": round(float(getattr(filt, "alpha_target", 0.18)), 5),
                "scores_window": [round(float(x), 5) for x in list(getattr(filt, "scores_window", []))[-100:]],
                "error_history": [int(x) for x in list(getattr(filt, "error_history", []))[-200:]],
                "updated_at": time.time(),
            }
        return atomic_write_json(target, payload, make_bak=True)
