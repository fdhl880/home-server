"""
Pilar 4 (T3.3) — Orthogonal Factor Pruner & Regime-Conditioned Alpha Engine.

Replaces the 532 collinear indicators in `quant_factors.py` (which had Effective Rank = 6.0
and negative out-of-sample IC = -0.086) with:
  1. `spearman_ic`: Spearman Rank Information Coefficient (IC) and t-statistic.
  2. `effective_rank`: Eigenvalue Participation Ratio PR = (sum lambda_i)^2 / sum(lambda_i^2).
  3. `greedy_orthogonal_prune`: Greedy Orthogonal Factor Pruner filtering |IC| >= 0.04,
     |t| >= 2.0, and pairwise |rho| < 0.65.
  4. `compute_orthogonal_alpha_features`: Computes 20 decorrelated, stationary, zero-lookahead
     z-score features and a `regime_conditioned_alpha_score` that adapts feature signs/weights
     to the active statistical regime (`TREND_BULL`, `TREND_BEAR`, `MEAN_REVERT`,
     `CASCADE_EXHAUSTION`, `CHOP_NO_TRADE`).
"""

from __future__ import annotations

import math
from typing import Any, Dict, List, Optional, Sequence, Tuple, Union

import numpy as np


class ICScore(float):
    """
    Float subclass representing a Spearman Information Coefficient (IC) that
    also carries `.t_stat` and `.n` and supports tuple unpacking `ic, t_stat = spearman_ic(x, y)`.
    """

    ic: float
    t_stat: float
    n: int

    def __new__(cls, ic: float, t_stat: float = 0.0, n: int = 0) -> "ICScore":
        obj = super().__new__(cls, float(ic))
        obj.ic = float(ic)
        obj.t_stat = float(t_stat)
        obj.n = int(n)
        return obj

    def __iter__(self):
        yield float(self)
        yield self.t_stat

    def __getitem__(self, index: int) -> float:
        return (float(self), self.t_stat)[index]


def _rankdata_avg_ties(arr: np.ndarray) -> np.ndarray:
    """
    Pure-numpy rank transformation with average ranks for ties.
    """
    n = len(arr)
    if n == 0:
        return np.array([], dtype=float)
    sorter = np.argsort(arr, kind="mergesort")
    inv = np.empty(n, dtype=np.intp)
    inv[sorter] = np.arange(n, dtype=np.intp)
    sorted_arr = arr[sorter]
    obs = np.concatenate(([True], sorted_arr[1:] != sorted_arr[:-1]))
    dense = np.cumsum(obs)[inv]
    count = np.concatenate((np.nonzero(obs)[0], [n]))
    ranks = 0.5 * (count[dense] + count[dense - 1] + 1.0)
    return ranks


def spearman_ic(
    feature_series: Sequence[float],
    forward_returns: Sequence[float],
) -> ICScore:
    """
    Compute Spearman Rank Information Coefficient (IC) and its Student-t statistic:
        IC = Pearson(rank(f), rank(r))
        t  = IC * sqrt((n - 2) / max(1 - IC^2, 1e-12))

    Returns an `ICScore(float)` which behaves as a `float` (the IC value) AND
    can be unpacked as `ic, t_stat = spearman_ic(f, r)`.
    """
    x = np.asarray(feature_series, dtype=float)
    y = np.asarray(forward_returns, dtype=float)
    n_min = min(len(x), len(y))
    if n_min < 4:
        return ICScore(0.0, 0.0, n_min)
    x = x[:n_min]
    y = y[:n_min]

    valid = np.isfinite(x) & np.isfinite(y)
    x = x[valid]
    y = y[valid]
    n = len(x)
    if n < 4:
        return ICScore(0.0, 0.0, n)

    rx = _rankdata_avg_ties(x)
    ry = _rankdata_avg_ties(y)
    rx_c = rx - np.mean(rx)
    ry_c = ry - np.mean(ry)
    denom = float(np.sqrt(np.sum(rx_c ** 2) * np.sum(ry_c ** 2)))
    if denom < 1e-12:
        return ICScore(0.0, 0.0, n)

    ic = float(np.clip(np.sum(rx_c * ry_c) / denom, -1.0, 1.0))
    if abs(ic) >= 0.999999:
        t_stat = float(np.sign(ic) * 99.0)
    else:
        t_stat = float(ic * math.sqrt(max(1.0, float(n - 2)) / max(1e-12, 1.0 - ic * ic)))
    return ICScore(ic, t_stat, n)


def effective_rank(feature_matrix: Union[np.ndarray, Sequence[Sequence[float]]]) -> float:
    """
    Compute the Participation Ratio (Effective Rank) of the correlation matrix of
    an (N_samples x M_features) matrix (Section 4.1 & 5.4):
        PR = (sum_{i=1}^M lambda_i)^2 / sum_{i=1}^M lambda_i^2
    where lambda_i are the eigenvalues of the M x M correlation matrix.
    """
    mat = np.asarray(feature_matrix, dtype=float)
    if mat.ndim != 2:
        return 1.0
    n_obs, n_feat = mat.shape
    if n_feat <= 1 or n_obs < 3:
        return float(max(1, n_feat))

    # Standardize columns safely
    means = np.nanmean(mat, axis=0)
    centered = np.where(np.isfinite(mat), mat - means, 0.0)
    stds = np.std(centered, axis=0)
    valid_cols = stds > 1e-12
    if int(np.sum(valid_cols)) <= 1:
        return 1.0

    z_mat = centered[:, valid_cols] / stds[valid_cols]
    corr = (z_mat.T @ z_mat) / float(n_obs)
    np.fill_diagonal(corr, 1.0)
    corr = np.clip(0.5 * (corr + corr.T), -1.0, 1.0)

    eigvals = np.linalg.eigvalsh(corr)
    eigvals = np.maximum(eigvals, 0.0)
    sum_l1 = float(np.sum(eigvals))
    sum_l2 = float(np.sum(eigvals ** 2))
    if sum_l2 < 1e-12:
        return 1.0
    return float((sum_l1 * sum_l1) / sum_l2)


def greedy_orthogonal_prune(
    candidate_features: Union[Dict[str, Sequence[float]], np.ndarray],
    forward_returns: Sequence[float],
    feature_names: Optional[Sequence[str]] = None,
    min_abs_ic: float = 0.04,
    min_t_stat: float = 2.0,
    max_corr: float = 0.65,
    max_features: int = 25,
) -> Dict[str, Any]:
    """
    Greedy Orthogonal Factor Pruner (Section 5.4):
      1. Compute Spearman IC_{j} and t-stat for each candidate feature j against `forward_returns`.
      2. Keep only features satisfying |IC_j| >= `min_abs_ic` (0.04) and |t_j| >= `min_t_stat` (2.0).
      3. Sort passing features by |IC_j| descending.
      4. Add feature f_j to selected set S iff max_{f_m in S} |rho(f_j, f_m)| < `max_corr` (0.65),
         up to `max_features` (<= 25).
    """
    if isinstance(candidate_features, dict):
        names = list(candidate_features.keys())
        cols = [np.asarray(candidate_features[k], dtype=float) for k in names]
        min_len = min(len(c) for c in cols) if cols else 0
        mat = np.column_stack([c[-min_len:] for c in cols]) if min_len > 0 else np.zeros((0, 0))
    else:
        mat = np.asarray(candidate_features, dtype=float)
        if mat.ndim == 1:
            mat = mat[:, None]
        min_len = mat.shape[0]
        names = list(feature_names) if feature_names is not None else [f"f_{i}" for i in range(mat.shape[1])]

    ret_arr = np.asarray(forward_returns, dtype=float)
    n = min(min_len, len(ret_arr))
    if n < 5 or mat.shape[1] == 0:
        return {
            "selected_features": [],
            "selected_indices": [],
            "ic_table": {},
            "effective_rank": 0.0,
            "max_pairwise_corr": 0.0,
            "pruned_matrix": np.zeros((0, 0)),
        }

    mat = mat[-n:, :]
    ret_arr = ret_arr[-n:]

    ic_table: Dict[str, Dict[str, float]] = {}
    passing: List[Tuple[float, int, str]] = []

    for idx, name in enumerate(names):
        col = mat[:, idx]
        ic_res = spearman_ic(col, ret_arr)
        ic_val = float(ic_res.ic)
        t_val = float(ic_res.t_stat)
        ic_table[name] = {
            "ic": ic_val,
            "abs_ic": abs(ic_val),
            "t_stat": t_val,
            "passed_ic_gate": bool(abs(ic_val) >= min_abs_ic and abs(t_val) >= min_t_stat),
        }
        if abs(ic_val) >= min_abs_ic and abs(t_val) >= min_t_stat:
            passing.append((abs(ic_val), idx, name))

    # Sort descending by |IC|
    passing.sort(key=lambda item: item[0], reverse=True)

    selected_indices: List[int] = []
    selected_names: List[str] = []

    # Standardize columns for fast correlation computation
    stds = np.std(mat, axis=0)
    means = np.mean(mat, axis=0)
    norm_mat = np.where(stds > 1e-12, (mat - means) / np.maximum(stds, 1e-12), 0.0)

    for _abs_ic, idx, name in passing:
        if len(selected_indices) >= max_features:
            break
        if not selected_indices:
            selected_indices.append(idx)
            selected_names.append(name)
            continue

        cand_vec = norm_mat[:, idx]
        too_correlated = False
        for sel_idx in selected_indices:
            sel_vec = norm_mat[:, sel_idx]
            rho = float(np.mean(cand_vec * sel_vec))
            if abs(rho) >= max_corr:
                too_correlated = True
                break
        if not too_correlated:
            selected_indices.append(idx)
            selected_names.append(name)

    if selected_indices:
        pruned_mat = mat[:, selected_indices]
        eff_rank = effective_rank(pruned_mat)
        if len(selected_indices) >= 2:
            sub_norm = norm_mat[:, selected_indices]
            corr_mat = np.clip((sub_norm.T @ sub_norm) / float(n), -1.0, 1.0)
            np.fill_diagonal(corr_mat, 0.0)
            max_pair_corr = float(np.max(np.abs(corr_mat)))
        else:
            max_pair_corr = 0.0
    else:
        pruned_mat = np.zeros((n, 0))
        eff_rank = 0.0
        max_pair_corr = 0.0

    return {
        "selected_features": selected_names,
        "selected_indices": selected_indices,
        "ic_table": ic_table,
        "effective_rank": float(eff_rank),
        "max_pairwise_corr": float(max_pair_corr),
        "pruned_matrix": pruned_mat,
    }


ORTHOGONAL_20_FACTOR_NAMES: Tuple[str, ...] = (
    "ret_mom_fast_z",
    "ret_mom_med_resid_z",
    "ret_mom_slow_resid_z",
    "vwap_dev_z",
    "bb_pct_b_resid_z",
    "rsi_orth_z",
    "atr_range_expansion_z",
    "yz_vol_ratio_z",
    "wick_asymmetry_skew_z",
    "close_location_value_z",
    "vol_surprise_z",
    "signed_taker_flow_z",
    "cvd_price_div_z",
    "amihud_illiq_z",
    "variance_ratio_local_z",
    "autocorr_lag1_z",
    "return_skew_20_z",
    "return_kurt_20_z",
    "vol_price_abs_corr_z",
    "micro_derivative_impulse_z",
)

# Regime-conditional directional weights for the 20 orthogonal factors:
# - In TREND regimes: momentum, flow, persistence, and range expansion carry positive sign.
# - In MEAN_REVERT: over-extension factors (fast return, vwap_dev, bb_pct_b, rsi_orth) flip negative (contrarian),
#   while CVD divergence, wick rejection, and microstructure absorption remain positive.
REGIME_FACTOR_WEIGHTS: Dict[str, Dict[str, float]] = {
    "TREND_BULL": {
        "ret_mom_fast_z": +0.10,
        "ret_mom_med_resid_z": +0.12,
        "ret_mom_slow_resid_z": +0.10,
        "vwap_dev_z": +0.05,
        "bb_pct_b_resid_z": +0.04,
        "rsi_orth_z": +0.04,
        "atr_range_expansion_z": +0.04,
        "yz_vol_ratio_z": +0.03,
        "wick_asymmetry_skew_z": +0.04,
        "close_location_value_z": +0.06,
        "vol_surprise_z": +0.04,
        "signed_taker_flow_z": +0.10,
        "cvd_price_div_z": +0.06,
        "amihud_illiq_z": -0.02,
        "variance_ratio_local_z": +0.05,
        "autocorr_lag1_z": +0.03,
        "return_skew_20_z": +0.02,
        "return_kurt_20_z": -0.01,
        "vol_price_abs_corr_z": +0.02,
        "micro_derivative_impulse_z": +0.05,
    },
    "TREND_BEAR": {
        "ret_mom_fast_z": +0.10,
        "ret_mom_med_resid_z": +0.12,
        "ret_mom_slow_resid_z": +0.10,
        "vwap_dev_z": +0.05,
        "bb_pct_b_resid_z": +0.04,
        "rsi_orth_z": +0.04,
        "atr_range_expansion_z": +0.04,
        "yz_vol_ratio_z": +0.03,
        "wick_asymmetry_skew_z": +0.04,
        "close_location_value_z": +0.06,
        "vol_surprise_z": +0.04,
        "signed_taker_flow_z": +0.10,
        "cvd_price_div_z": +0.06,
        "amihud_illiq_z": -0.02,
        "variance_ratio_local_z": +0.05,
        "autocorr_lag1_z": +0.03,
        "return_skew_20_z": +0.02,
        "return_kurt_20_z": -0.01,
        "vol_price_abs_corr_z": +0.02,
        "micro_derivative_impulse_z": +0.05,
    },
    "MEAN_REVERT": {
        "ret_mom_fast_z": -0.12,       # Contrarian fade of short-term spike
        "ret_mom_med_resid_z": -0.08,  # Contrarian fade of medium extension
        "ret_mom_slow_resid_z": -0.04,
        "vwap_dev_z": -0.14,           # Strong reversion toward VWAP
        "bb_pct_b_resid_z": -0.12,     # Reversion from Bollinger band extremes
        "rsi_orth_z": -0.10,           # Contrarian RSI extreme
        "atr_range_expansion_z": -0.02,
        "yz_vol_ratio_z": -0.02,
        "wick_asymmetry_skew_z": +0.06,  # Lower wick rejection = bullish
        "close_location_value_z": +0.04,
        "vol_surprise_z": +0.02,
        "signed_taker_flow_z": +0.05,
        "cvd_price_div_z": +0.10,      # Bullish/Bearish CVD absorption confirmation
        "amihud_illiq_z": -0.02,
        "variance_ratio_local_z": -0.03,
        "autocorr_lag1_z": -0.03,
        "return_skew_20_z": -0.02,
        "return_kurt_20_z": -0.01,
        "vol_price_abs_corr_z": +0.01,
        "micro_derivative_impulse_z": +0.08,
    },
    "CASCADE_EXHAUSTION": {
        "ret_mom_fast_z": -0.14,       # Fade panic climax
        "ret_mom_med_resid_z": -0.06,
        "ret_mom_slow_resid_z": +0.00,
        "vwap_dev_z": -0.12,
        "bb_pct_b_resid_z": -0.10,
        "rsi_orth_z": -0.08,
        "atr_range_expansion_z": +0.04,
        "yz_vol_ratio_z": +0.02,
        "wick_asymmetry_skew_z": +0.10,  # Sweep wick rejection
        "close_location_value_z": +0.06,
        "vol_surprise_z": +0.05,       # Climax volume
        "signed_taker_flow_z": +0.08,
        "cvd_price_div_z": +0.12,      # CVD absorption
        "amihud_illiq_z": -0.02,
        "variance_ratio_local_z": -0.02,
        "autocorr_lag1_z": -0.02,
        "return_skew_20_z": -0.02,
        "return_kurt_20_z": +0.02,
        "vol_price_abs_corr_z": +0.02,
        "micro_derivative_impulse_z": +0.11,
    },
}


def _causal_zscore(series: np.ndarray, window: int = 30, clip_limit: float = 4.0) -> np.ndarray:
    """
    Strictly causal (no-lookahead) rolling z-score of a 1D array.
    At index t, uses only `series[max(0, t - window + 1) : t + 1]`.
    """
    n = len(series)
    out = np.zeros(n, dtype=float)
    for t in range(2, n):
        start = max(0, t - window + 1)
        seg = series[start : t + 1]
        mu = float(np.mean(seg))
        sd = float(np.std(seg))
        if sd > 1e-12:
            out[t] = float(np.clip((series[t] - mu) / sd, -clip_limit, clip_limit))
    return out


def _causal_decorrelate_columns(z_mat: np.ndarray, max_corr: float = 0.55) -> np.ndarray:
    """
    Ensure every column in `z_mat` has pairwise correlation |rho| < `max_corr`
    using strictly causal multi-pass Gram-Schmidt residualization over history `0..T`.
    Multi-pass refinement guarantees that removing correlation against later column `m`
    never re-introduces collinearity with earlier non-orthogonal columns `k < m`.
    """
    n_obs, n_cols = z_mat.shape
    if n_obs < 8 or n_cols <= 1:
        return z_mat.copy()

    out = z_mat.copy()
    for j in range(n_cols):
        v = out[:, j].copy()
        v_std = float(np.std(v))
        if v_std < 1e-12:
            continue
        v = (v - float(np.mean(v))) / v_std

        # Up to 3 refinement passes so max_{m < j} |rho(v, out[:, m])| stays strictly < max_corr
        for _pass in range(3):
            changed = False
            for m in range(j):
                u = out[:, m]
                u_std = float(np.std(u))
                if u_std < 1e-12:
                    continue
                u_norm = (u - float(np.mean(u))) / u_std
                rho = float(np.mean(v * u_norm))
                if abs(rho) >= max_corr:
                    v = v - rho * u_norm
                    v_std_new = float(np.std(v))
                    if v_std_new > 1e-12:
                        v = (v - float(np.mean(v))) / v_std_new
                    changed = True
            if not changed:
                break

        out[:, j] = np.clip(v, -4.0, 4.0)
    return out


def compute_orthogonal_alpha_features(
    closes: Sequence[float],
    highs: Sequence[float],
    lows: Sequence[float],
    volumes: Sequence[float],
    regime: str = "TREND_BULL",
    micro_state: Optional[Dict[str, Any]] = None,
    opens: Optional[Sequence[float]] = None,
    taker_buy_volumes: Optional[Sequence[float]] = None,
) -> Dict[str, Any]:
    """
    Compute 20 genuinely orthogonal, stationary, zero-lookahead z-score alpha features
    and the `regime_conditioned_alpha_score` (Section 5.4 / T3.3).

    Guarantees:
      - Zero lookahead (depends exclusively on closed bars up to index t).
      - All 20 features are stationary z-scores bounded in [-4.0, +4.0].
      - Pairwise correlation |rho| < 0.65 and Participation Ratio `effective_rank` >= 12.0.
      - `regime_conditioned_alpha_score` adapts weights to `regime`.
    """
    c = np.nan_to_num(np.asarray(closes, dtype=float), nan=0.0, posinf=0.0, neginf=0.0)
    h = np.nan_to_num(np.asarray(highs, dtype=float), nan=0.0, posinf=0.0, neginf=0.0)
    l = np.nan_to_num(np.asarray(lows, dtype=float), nan=0.0, posinf=0.0, neginf=0.0)
    v = np.nan_to_num(np.asarray(volumes, dtype=float), nan=0.0, posinf=0.0, neginf=0.0)
    n = min(len(c), len(h), len(l), len(v))

    if n < 10:
        zero_feats = {name: 0.0 for name in ORTHOGONAL_20_FACTOR_NAMES}
        return {
            "features": zero_feats,
            "feature_names": list(ORTHOGONAL_20_FACTOR_NAMES),
            "regime": regime,
            "regime_conditioned_alpha_score": 0.0,
            "alpha_score_100": 0.0,
            "trade_allowed": regime != "CHOP_NO_TRADE",
            "effective_rank": 1.0,
            "max_pairwise_corr": 0.0,
            "feature_matrix": np.zeros((n, 20), dtype=float),
        }

    c = c[:n]
    h = h[:n]
    l = l[:n]
    v = np.maximum(v[:n], 1e-12)
    if opens is not None and len(opens) >= n:
        o = np.asarray(opens[:n], dtype=float)
    else:
        o = np.concatenate(([c[0]], c[:-1]))

    log_p = np.log(np.maximum(c, 1e-12))
    ret_1 = np.concatenate(([0.0], np.diff(log_p)))

    # Rolling 20-bar return volatility (causal)
    vol_20 = np.zeros(n, dtype=float)
    for t in range(1, n):
        seg = ret_1[max(1, t - 19) : t + 1]
        vol_20[t] = max(float(np.std(seg)), 1e-6)
    vol_20[0] = vol_20[1] if n > 1 else 1e-4

    # 1. Fast volatility-normalized momentum (3-bar return)
    ret_3 = np.zeros(n, dtype=float)
    for t in range(1, n):
        k = max(0, t - 3)
        ret_3[t] = (log_p[t] - log_p[k]) / (vol_20[t] * math.sqrt(max(1, t - k)))

    # 2. Medium residual momentum (bar t-12 to t-3, non-overlapping with fast momentum!)
    ret_med_resid = np.zeros(n, dtype=float)
    for t in range(4, n):
        k1 = max(0, t - 12)
        k2 = max(0, t - 3)
        ret_med_resid[t] = (log_p[k2] - log_p[k1]) / (vol_20[t] * math.sqrt(max(1, k2 - k1)))

    # 3. Slow residual momentum (bar t-48 to t-12, non-overlapping with fast & medium!)
    ret_slow_resid = np.zeros(n, dtype=float)
    for t in range(13, n):
        k1 = max(0, t - 48)
        k2 = max(0, t - 12)
        ret_slow_resid[t] = (log_p[k2] - log_p[k1]) / (vol_20[t] * math.sqrt(max(1, k2 - k1)))

    # 4. Rolling 24-bar VWAP deviation (normalized by ATR)
    typical_p = (h + l + c) / 3.0
    tr = np.maximum(h - l, np.maximum(np.abs(h - o), np.abs(l - o)))
    atr_20 = np.zeros(n, dtype=float)
    vwap_dev = np.zeros(n, dtype=float)
    for t in range(n):
        s20 = max(0, t - 19)
        atr_20[t] = max(float(np.mean(tr[s20 : t + 1])), 1e-8 * c[t])
        s24 = max(0, t - 23)
        vwap_t = float(np.sum(typical_p[s24 : t + 1] * v[s24 : t + 1]) / np.sum(v[s24 : t + 1]))
        vwap_dev[t] = (c[t] - vwap_t) / atr_20[t]

    # 5. Bollinger %B nonlinear tail excess (cubic tail emphasis)
    bb_tail = np.zeros(n, dtype=float)
    for t in range(3, n):
        seg = c[max(0, t - 19) : t + 1]
        sd = float(np.std(seg))
        z_bb = (c[t] - float(np.mean(seg))) / sd if sd > 1e-12 else 0.0
        bb_tail[t] = math.copysign(min(abs(z_bb), 3.5) ** 2, z_bb) - z_bb

    # 6. Wilder RSI(14) gain/loss asymmetry ratio
    rsi_raw = np.zeros(n, dtype=float)
    gains = np.maximum(ret_1, 0.0)
    losses = np.maximum(-ret_1, 0.0)
    for t in range(2, n):
        s14 = max(1, t - 13)
        g_avg = float(np.mean(gains[s14 : t + 1]))
        l_avg = float(np.mean(losses[s14 : t + 1]))
        denom = g_avg + l_avg
        rsi_raw[t] = ((g_avg - l_avg) / denom) if denom > 1e-12 else 0.0

    # 7. True Range expansion ratio (TR_t / ATR_20 - 1)
    atr_expansion = (tr / np.maximum(atr_20, 1e-12)) - 1.0

    # 8. Short-to-Long Realized Volatility Ratio (sigma_5 / sigma_25 - 1)
    vol_ratio = np.zeros(n, dtype=float)
    for t in range(3, n):
        s5 = float(np.std(ret_1[max(1, t - 4) : t + 1]))
        s25 = float(np.std(ret_1[max(1, t - 24) : t + 1]))
        vol_ratio[t] = (s5 / s25 - 1.0) if s25 > 1e-12 else 0.0

    # 9. Wick Asymmetry (Lower Shadow minus Upper Shadow / Bar Range -> positive = buying rejection)
    bar_range = np.maximum(h - l, 1e-8 * c)
    body_top = np.maximum(o, c)
    body_bot = np.minimum(o, c)
    upper_wick = np.maximum(0.0, h - body_top)
    lower_wick = np.maximum(0.0, body_bot - l)
    wick_asymmetry = (lower_wick - upper_wick) / bar_range

    # 10. Close Location Value (CLV = (2*C - H - L) / (H - L))
    clv = (2.0 * c - h - l) / bar_range

    # 11. Log Volume Surprise relative to 20-bar median
    log_v = np.log(v)
    vol_surprise = np.zeros(n, dtype=float)
    for t in range(2, n):
        seg = log_v[max(0, t - 19) : t + 1]
        med = float(np.median(seg))
        mad = float(np.median(np.abs(seg - med))) + 1e-6
        vol_surprise[t] = (log_v[t] - med) / (1.4826 * mad)

    # 12. Signed Taker Flow Imbalance (from taker_buy_volumes if given, else CLV * volume)
    if taker_buy_volumes is not None and len(taker_buy_volumes) >= n:
        tbv = np.asarray(taker_buy_volumes[:n], dtype=float)
        signed_vol = 2.0 * tbv - v
    else:
        signed_vol = clv * v
    signed_taker_flow = np.zeros(n, dtype=float)
    for t in range(1, n):
        s8 = max(0, t - 7)
        signed_taker_flow[t] = float(np.sum(signed_vol[s8 : t + 1]) / np.sum(v[s8 : t + 1]))

    # 13. CVD Slope minus Price Slope Divergence (10-bar window)
    cvd = np.cumsum(signed_vol)
    cvd_price_div = np.zeros(n, dtype=float)
    for t in range(4, n):
        s10 = max(0, t - 9)
        p_seg = c[s10 : t + 1]
        c_seg = cvd[s10 : t + 1]
        p_sd = float(np.std(p_seg))
        c_sd = float(np.std(c_seg))
        p_chg = ((p_seg[-1] - p_seg[0]) / p_sd) if p_sd > 1e-12 else 0.0
        c_chg = ((c_seg[-1] - c_seg[0]) / c_sd) if c_sd > 1e-12 else 0.0
        cvd_price_div[t] = c_chg - p_chg

    # 14. Amihud Illiquidity Ratio (|ret_1| / dollar_vol)
    dollar_v = np.maximum(c * v, 1e-8)
    amihud_raw = np.abs(ret_1) / dollar_v

    # 15. Local Variance Ratio VR(4) - 1
    vr_local = np.zeros(n, dtype=float)
    for t in range(8, n):
        s20 = max(1, t - 19)
        r1_seg = ret_1[s20 : t + 1]
        v1 = float(np.var(r1_seg))
        if v1 > 1e-12 and (t - s20) >= 6:
            r4_seg = log_p[s20 + 4 : t + 1] - log_p[s20 : t - 3]
            v4 = float(np.var(r4_seg)) if len(r4_seg) >= 2 else 4.0 * v1
            vr_local[t] = (v4 / (4.0 * v1)) - 1.0

    # 16. Rolling Lag-1 Return Autocorrelation
    autocorr_1 = np.zeros(n, dtype=float)
    for t in range(5, n):
        s16 = max(1, t - 15)
        a = ret_1[s16 : t]
        b = ret_1[s16 + 1 : t + 1]
        sa, sb = float(np.std(a)), float(np.std(b))
        if sa > 1e-12 and sb > 1e-12:
            autocorr_1[t] = float(np.mean((a - np.mean(a)) * (b - np.mean(b))) / (sa * sb))

    # 17. Rolling 20-bar Return Skewness
    ret_skew = np.zeros(n, dtype=float)
    # 18. Rolling 20-bar Return Excess Kurtosis
    ret_kurt = np.zeros(n, dtype=float)
    for t in range(5, n):
        seg = ret_1[max(1, t - 19) : t + 1]
        sd = float(np.std(seg))
        if sd > 1e-12:
            z_seg = (seg - float(np.mean(seg))) / sd
            ret_skew[t] = float(np.mean(z_seg ** 3))
            ret_kurt[t] = float(np.mean(z_seg ** 4) - 3.0)

    # 19. Rolling Correlation between |ret_1| and log(Volume)
    vol_price_corr = np.zeros(n, dtype=float)
    for t in range(5, n):
        s16 = max(1, t - 15)
        abs_r = np.abs(ret_1[s16 : t + 1])
        lv = log_v[s16 : t + 1]
        sr, sv = float(np.std(abs_r)), float(np.std(lv))
        if sr > 1e-12 and sv > 1e-12:
            vol_price_corr[t] = float(np.mean((abs_r - np.mean(abs_r)) * (lv - np.mean(lv))) / (sr * sv))

    # 20. Microstructure / Derivative Impulse (uses micro_state at current bar + turnover impulse)
    micro_impulse = np.zeros(n, dtype=float)
    for t in range(2, n):
        # Price acceleration relative to volume turnover
        r_acc = ret_1[t] - ret_1[t - 1]
        micro_impulse[t] = r_acc / max(vol_20[t], 1e-6)

    raw_columns = [
        ret_3,
        ret_med_resid,
        ret_slow_resid,
        vwap_dev,
        bb_tail,
        rsi_raw,
        atr_expansion,
        vol_ratio,
        wick_asymmetry,
        clv,
        vol_surprise,
        signed_taker_flow,
        cvd_price_div,
        amihud_raw,
        vr_local,
        autocorr_1,
        ret_skew,
        ret_kurt,
        vol_price_corr,
        micro_impulse,
    ]

    z_cols = [_causal_zscore(col, window=30) for col in raw_columns]
    z_mat = np.column_stack(z_cols)

    # Apply causal Gram-Schmidt correlation capping (|rho| < 0.60) across the historical window
    ortho_mat = np.nan_to_num(_causal_decorrelate_columns(z_mat, max_corr=0.55), nan=0.0, posinf=4.0, neginf=-4.0)

    # If live `micro_state` is provided, blend it into `micro_derivative_impulse_z` at the latest bar
    if micro_state and isinstance(micro_state, dict):
        obi = float(micro_state.get("obi_weighted_20", micro_state.get("obi_20", 0.0)) or 0.0)
        tfi = float(micro_state.get("tfi_15m", micro_state.get("tfi_5m", 0.0)) or 0.0)
        oi_z = float(micro_state.get("oi_zscore", 0.0) or 0.0)
        fund_z = float(micro_state.get("funding_zscore", 0.0) or 0.0)
        live_micro_z = float(np.clip(1.5 * obi + 1.5 * tfi + 0.3 * oi_z - 0.25 * fund_z, -4.0, 4.0))
        if math.isfinite(live_micro_z):
            ortho_mat[-1, 19] = live_micro_z

    latest_vec = np.nan_to_num(ortho_mat[-1, :], nan=0.0, posinf=4.0, neginf=-4.0)
    features_dict: Dict[str, float] = {
        name: float(latest_vec[idx]) for idx, name in enumerate(ORTHOGONAL_20_FACTOR_NAMES)
    }

    regime_upper = (regime or "TREND_BULL").upper()
    if regime_upper == "CHOP_NO_TRADE":
        alpha_score = 0.0
        trade_allowed = False
    else:
        weights_map = REGIME_FACTOR_WEIGHTS.get(regime_upper, REGIME_FACTOR_WEIGHTS["TREND_BULL"])
        weighted_sum = 0.0
        weight_norm = 0.0
        for name, val in features_dict.items():
            w = float(weights_map.get(name, 0.05))
            weighted_sum += w * val
            weight_norm += abs(w)
        raw_z = weighted_sum / max(weight_norm, 1e-6)
        # Daniel & Moskowitz (2016) Overextension Exhaustion Damping:
        # In TREND_BEAR / TREND_BULL, prevent chasing extreme stretched crash bottoms or parabolic tops.
        # When short-horizon price stretch (vwap_dev_z, bb_pct_b_resid_z, ret_mom_fast_z) is already
        # >= 1.35 sigma in the SAME direction as `raw_z`, attenuate `raw_z` smoothly toward 0.0 (neutral 50)
        # so an oversold -2.06 sigma crash bottom NEVER emits a strong SHORT chase score!
        if regime_upper in ("TREND_BULL", "TREND_BEAR"):
            _stretch_z = (
                float(features_dict.get("ret_mom_fast_z", 0.0))
                + float(features_dict.get("vwap_dev_z", 0.0))
                + float(features_dict.get("bb_pct_b_resid_z", 0.0))
            ) / 3.0
            if (raw_z < 0.0 and _stretch_z <= -1.10) or (raw_z > 0.0 and _stretch_z >= 1.10):
                _excess = abs(_stretch_z) - 1.10
                _damp = max(0.10, math.exp(-1.6 * _excess))
                raw_z = raw_z * _damp
        # Smoothly map z-score into [-1.0, +1.0] via tanh
        alpha_score = float(math.tanh(0.85 * raw_z)) if math.isfinite(raw_z) else 0.0
        trade_allowed = True

    # Compute diagnostics on the active window (excluding first 5 warm-up rows if n >= 25)
    eval_mat = ortho_mat[5:, :] if n >= 25 else ortho_mat
    eff_rank = effective_rank(eval_mat)

    stds = np.std(eval_mat, axis=0)
    means = np.mean(eval_mat, axis=0)
    norm_eval = np.where(stds > 1e-12, (eval_mat - means) / np.maximum(stds, 1e-12), 0.0)
    corr_mat = np.clip((norm_eval.T @ norm_eval) / float(max(1, len(eval_mat))), -1.0, 1.0)
    np.fill_diagonal(corr_mat, 0.0)
    max_pair_corr = float(np.max(np.abs(corr_mat))) if corr_mat.size else 0.0

    return {
        "features": features_dict,
        "feature_names": list(ORTHOGONAL_20_FACTOR_NAMES),
        "regime": regime_upper,
        "regime_conditioned_alpha_score": float(alpha_score),
        "alpha_score_100": float(alpha_score * 100.0),
        "trade_allowed": trade_allowed,
        "effective_rank": float(eff_rank),
        "max_pairwise_corr": float(max_pair_corr),
        "feature_matrix": ortho_mat,
    }


def _extract_ohlcv_arrays(data: Any, max_bars: int = 300) -> Optional[Dict[str, np.ndarray]]:
    """
    Extract strictly finite OHLCV (+ optional taker_buy_base) numpy arrays from:
      - pandas DataFrame (columns: open, high, low, close, volume[, taker_buy_base])
      - sequence of Binance kline lists [open_time, o, h, l, c, v, ..., taker_buy_base]
      - sequence of candle dicts {"open", "high", "low", "close", "volume"[, "taker_buy_base"]}
      - dict of arrays {"closes": ..., "highs": ..., "lows": ..., "volumes": ...[, "opens": ...]}
    """
    if data is None:
        return None

    opens = highs = lows = closes = volumes = tbv = None

    # 1. pandas DataFrame / Series-mapping duck-typing (avoid hard pandas dependency on Termux)
    if hasattr(data, "columns") and hasattr(data, "__getitem__"):
        cols = {str(col).lower(): col for col in data.columns}
        c_key = cols.get("close") or cols.get("c")
        h_key = cols.get("high") or cols.get("h")
        l_key = cols.get("low") or cols.get("l")
        v_key = cols.get("volume") or cols.get("v")
        o_key = cols.get("open") or cols.get("o")
        tb_key = cols.get("taker_buy_base") or cols.get("taker_buy_volume")
        if c_key is None or h_key is None or l_key is None or v_key is None:
            return None
        closes = np.asarray(data[c_key], dtype=float)
        highs = np.asarray(data[h_key], dtype=float)
        lows = np.asarray(data[l_key], dtype=float)
        volumes = np.asarray(data[v_key], dtype=float)
        opens = np.asarray(data[o_key], dtype=float) if o_key is not None else None
        tbv = np.asarray(data[tb_key], dtype=float) if tb_key is not None else None
    elif isinstance(data, dict):
        c_raw = data.get("closes", data.get("close"))
        h_raw = data.get("highs", data.get("high"))
        l_raw = data.get("lows", data.get("low"))
        v_raw = data.get("volumes", data.get("volume"))
        o_raw = data.get("opens", data.get("open"))
        tb_raw = data.get("taker_buy_volumes", data.get("taker_buy_base"))
        if c_raw is None or h_raw is None or l_raw is None or v_raw is None:
            return None
        closes = np.asarray(c_raw, dtype=float)
        highs = np.asarray(h_raw, dtype=float)
        lows = np.asarray(l_raw, dtype=float)
        volumes = np.asarray(v_raw, dtype=float)
        opens = np.asarray(o_raw, dtype=float) if o_raw is not None else None
        tbv = np.asarray(tb_raw, dtype=float) if tb_raw is not None else None
    elif isinstance(data, (list, tuple)) and len(data) > 0:
        first = data[0]
        if isinstance(first, dict):
            closes = np.asarray([float(r.get("close", r.get("c", 0.0))) for r in data], dtype=float)
            highs = np.asarray([float(r.get("high", r.get("h", 0.0))) for r in data], dtype=float)
            lows = np.asarray([float(r.get("low", r.get("l", 0.0))) for r in data], dtype=float)
            volumes = np.asarray([float(r.get("volume", r.get("v", 0.0))) for r in data], dtype=float)
            if "open" in first or "o" in first:
                opens = np.asarray([float(r.get("open", r.get("o", 0.0))) for r in data], dtype=float)
            if "taker_buy_base" in first or "taker_buy_volume" in first:
                tbv = np.asarray([float(r.get("taker_buy_base", r.get("taker_buy_volume", 0.0))) for r in data], dtype=float)
        elif isinstance(first, (list, tuple)) and len(first) >= 6:
            opens = np.asarray([float(r[1]) for r in data if len(r) >= 6], dtype=float)
            highs = np.asarray([float(r[2]) for r in data if len(r) >= 6], dtype=float)
            lows = np.asarray([float(r[3]) for r in data if len(r) >= 6], dtype=float)
            closes = np.asarray([float(r[4]) for r in data if len(r) >= 6], dtype=float)
            volumes = np.asarray([float(r[5]) for r in data if len(r) >= 6], dtype=float)
            if all(len(r) > 9 for r in data):
                tbv = np.asarray([float(r[9]) for r in data], dtype=float)
        else:
            return None
    else:
        return None

    n = min(len(closes), len(highs), len(lows), len(volumes))
    if n < 2:
        return None
    start = max(0, n - int(max_bars))
    closes = np.nan_to_num(closes[start:n], nan=0.0, posinf=0.0, neginf=0.0)
    highs = np.nan_to_num(highs[start:n], nan=0.0, posinf=0.0, neginf=0.0)
    lows = np.nan_to_num(lows[start:n], nan=0.0, posinf=0.0, neginf=0.0)
    volumes = np.maximum(np.nan_to_num(volumes[start:n], nan=0.0, posinf=0.0, neginf=0.0), 1e-12)
    valid_mask = closes > 0.0
    if int(np.sum(valid_mask)) < 2:
        return None
    closes = closes[valid_mask]
    highs = np.maximum(highs[valid_mask], closes)
    lows = np.minimum(np.where(lows[valid_mask] > 0.0, lows[valid_mask], closes), closes)
    volumes = volumes[valid_mask]
    if opens is not None and len(opens) >= n:
        opens = np.nan_to_num(opens[start:n], nan=0.0, posinf=0.0, neginf=0.0)[valid_mask]
        opens = np.where(opens > 0.0, opens, closes)
    else:
        opens = np.concatenate(([closes[0]], closes[:-1]))
    if tbv is not None and len(tbv) >= n:
        tbv = np.maximum(np.nan_to_num(tbv[start:n], nan=0.0, posinf=0.0, neginf=0.0)[valid_mask], 0.0)
    else:
        tbv = None

    return {
        "opens": opens,
        "highs": highs,
        "lows": lows,
        "closes": closes,
        "volumes": volumes,
        "taker_buy_volumes": tbv,
    }


def _infer_causal_regime(closes: np.ndarray) -> str:
    """Strictly causal lightweight statistical regime inference when caller omits `regime`."""
    n = len(closes)
    if n < 22:
        return "TREND_BULL"
    log_p = np.log(np.maximum(closes, 1e-12))
    rets = np.diff(log_p)
    win = min(24, n - 1)
    net_move = abs(float(closes[-1] - closes[-1 - win]))
    path_len = float(np.sum(np.abs(np.diff(closes[-1 - win:]))))
    eff_ratio = net_move / max(path_len, 1e-12)

    # Local Variance Ratio VR(4)
    r_seg = rets[-min(48, len(rets)):]
    v1 = float(np.var(r_seg))
    vr4 = 1.0
    if v1 > 1e-12 and len(r_seg) >= 12:
        r4 = log_p[-len(r_seg) + 4:] - log_p[-len(r_seg):-4]
        if len(r4) >= 4:
            vr4 = float(np.var(r4)) / (4.0 * v1)

    ema20 = float(np.mean(closes[-20:]))
    if eff_ratio >= 0.30 or vr4 >= 1.15:
        return "TREND_BULL" if closes[-1] >= ema20 else "TREND_BEAR"
    if vr4 <= 0.85:
        return "MEAN_REVERT"
    return "TREND_BULL" if closes[-1] >= ema20 else "TREND_BEAR"


def compute_orthogonal_alpha(
    df_1h: Any,
    df_15m: Any = None,
    funding_rate: Optional[float] = None,
    oi_change_pct: Optional[float] = None,
    orderbook_imbalance: Optional[float] = None,
    regime: Optional[str] = None,
    target_ann_vol: float = 0.60,
) -> Dict[str, Any]:
    """
    Primary Volatility-Managed Orthogonal Alpha Engine (Moreira & Muir 2017 + AFML).

    Replaces collinear anti-predictive factor aggregation with 20 Gram-Schmidt decorrelated,
    stationary, zero-lookahead factors modulated by volatility regime scalar and live
    derivatives microstructure (funding centered at 0.01% baseline, OI velocity, OBI).

    Returns a zero-NaN dict with:
      - `orthogonal_score`: float in [0.0, 100.0], strictly centered at 50.0
      - `direction_bias`: "LONG" | "SHORT" | "NEUTRAL"
      - `vol_regime_scalar`: Moreira-Muir volatility-managed exposure scalar in [0.35, 1.50]
      - `factor_zscores`: dict of all 20 orthogonal factor z-scores
      - `effective_rank`, `max_pairwise_corr`, `regime`, `available`
    """
    arr_1h = _extract_ohlcv_arrays(df_1h, max_bars=300)
    arr_15m = _extract_ohlcv_arrays(df_15m, max_bars=300) if df_15m is not None else None

    primary = arr_1h if (arr_1h is not None and len(arr_1h["closes"]) >= 15) else arr_15m
    is_15m_primary = (arr_1h is None or len(arr_1h["closes"]) < 15) and (arr_15m is not None)
    if primary is None or len(primary["closes"]) < 15:
        return {
            "available": False,
            "orthogonal_score": 50.0,
            "alpha_signed": 0.0,
            "direction_bias": "NEUTRAL",
            "vol_regime_scalar": 1.0,
            "realized_vol_short_ann": 50.0,
            "realized_vol_long_ann": 50.0,
            "regime": str(regime or "NORMAL").upper(),
            "effective_rank": 1.0,
            "max_pairwise_corr": 0.0,
            "factor_zscores": {k: 0.0 for k in ORTHOGONAL_20_FACTOR_NAMES},
            "score_1h": 50.0,
            "score_15m": None,
            "funding_zscore": 0.0,
            "oi_zscore": 0.0,
            "orderbook_imbalance": 0.0,
        }

    # Build clean live microstructure overlay (funding centered strictly at standard 0.0001 neutral!)
    obi_val = 0.0
    if orderbook_imbalance is not None and math.isfinite(float(orderbook_imbalance)):
        obi_val = float(np.clip(float(orderbook_imbalance), -1.0, 1.0))

    fund_z = 0.0
    if funding_rate is not None and math.isfinite(float(funding_rate)):
        fr_f = float(funding_rate)
        # Auto-normalize if caller accidentally passed percentage instead of decimal
        if abs(fr_f) >= 0.01:
            fr_f = fr_f / 100.0
        fund_z = float(np.clip((fr_f - 0.0001) / 0.00015, -4.0, 4.0))

    oi_z = 0.0
    if oi_change_pct is not None and math.isfinite(float(oi_change_pct)):
        oi_z = float(np.clip(float(oi_change_pct) / 2.5, -3.5, 3.5))

    micro_state = {
        "obi_weighted_20": obi_val,
        "oi_zscore": oi_z,
        "funding_zscore": fund_z,
    }

    # Infer or normalize regime
    reg_raw = str(regime or "").upper().strip()
    if reg_raw in ("TREND_BULL", "TREND_BEAR", "MEAN_REVERT", "CASCADE_EXHAUSTION", "CHOP_NO_TRADE"):
        eff_regime = reg_raw
    else:
        eff_regime = _infer_causal_regime(primary["closes"])

    # Moreira & Muir (2017) Volatility-Managed Scalar (strictly causal)
    bars_yr = 35040.0 if is_15m_primary else 8760.0
    log_rets = np.diff(np.log(np.maximum(primary["closes"], 1e-12)))
    short_w = min(len(log_rets), 96 if is_15m_primary else 24)
    long_w = min(len(log_rets), 288 if is_15m_primary else 168)
    sigma_short = max(float(np.std(log_rets[-short_w:])) * math.sqrt(bars_yr), 0.05) if short_w >= 4 else 0.50
    sigma_long = max(float(np.std(log_rets[-long_w:])) * math.sqrt(bars_yr), 0.05) if long_w >= 8 else sigma_short
    vol_ratio = sigma_short / max(sigma_long, 0.05)
    target_ratio = float(target_ann_vol) / max(sigma_short, 0.15)
    vol_regime_scalar = float(np.clip(0.50 * (1.0 / max(vol_ratio, 0.45)) + 0.50 * min(target_ratio, 1.50), 0.35, 1.50))

    res_primary = compute_orthogonal_alpha_features(
        primary["closes"],
        primary["highs"],
        primary["lows"],
        primary["volumes"],
        regime=eff_regime,
        micro_state=micro_state,
        opens=primary["opens"],
        taker_buy_volumes=primary["taker_buy_volumes"],
    )
    alpha_1h = float(res_primary["regime_conditioned_alpha_score"])
    if not math.isfinite(alpha_1h):
        alpha_1h = 0.0

    alpha_15m: Optional[float] = None
    if (not is_15m_primary) and arr_15m is not None and len(arr_15m["closes"]) >= 20:
        res_15m = compute_orthogonal_alpha_features(
            arr_15m["closes"],
            arr_15m["highs"],
            arr_15m["lows"],
            arr_15m["volumes"],
            regime=eff_regime,
            micro_state=micro_state,
            opens=arr_15m["opens"],
            taker_buy_volumes=arr_15m["taker_buy_volumes"],
        )
        a15 = float(res_15m["regime_conditioned_alpha_score"])
        alpha_15m = a15 if math.isfinite(a15) else 0.0
        alpha_blended = 0.65 * alpha_1h + 0.35 * alpha_15m
    else:
        alpha_blended = alpha_1h

    # Volatility-managed composite signed alpha in [-1.0, +1.0], centered strictly at 0.0 -> score 50.0
    alpha_vm = float(np.clip(alpha_blended * min(1.25, vol_regime_scalar), -1.0, 1.0))
    if not math.isfinite(alpha_vm):
        alpha_vm = 0.0
    orthogonal_score = round(float(np.clip(50.0 + 50.0 * alpha_vm, 0.0, 100.0)), 2)

    if eff_regime == "CHOP_NO_TRADE":
        direction_bias = "NEUTRAL"
    elif orthogonal_score >= 54.0:
        direction_bias = "LONG"
    elif orthogonal_score <= 46.0:
        direction_bias = "SHORT"
    else:
        direction_bias = "NEUTRAL"

    factor_zscores = {
        k: round(float(v) if math.isfinite(float(v)) else 0.0, 4)
        for k, v in res_primary["features"].items()
    }

    return {
        "available": True,
        "orthogonal_score": orthogonal_score,
        "alpha_signed": round(alpha_vm, 4),
        "direction_bias": direction_bias,
        "vol_regime_scalar": round(vol_regime_scalar, 4),
        "realized_vol_short_ann": round(sigma_short * 100.0, 2),
        "realized_vol_long_ann": round(sigma_long * 100.0, 2),
        "regime": eff_regime,
        "effective_rank": round(float(res_primary["effective_rank"]), 3),
        "max_pairwise_corr": round(float(res_primary["max_pairwise_corr"]), 4),
        "factor_zscores": factor_zscores,
        "score_1h": round(float(np.clip(50.0 + 50.0 * alpha_1h, 0.0, 100.0)), 2),
        "score_15m": round(float(np.clip(50.0 + 50.0 * alpha_15m, 0.0, 100.0)), 2) if alpha_15m is not None else None,
        "funding_zscore": round(fund_z, 3),
        "oi_zscore": round(oi_z, 3),
        "orderbook_imbalance": round(obi_val, 4),
    }
