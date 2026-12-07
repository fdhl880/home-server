"""
===========================================================================
PYROFUEL MACRO ECONOMIC EVENT BLACKOUT GUARD (FOMC / US CPI)
===========================================================================
Prevents opening new high-leverage futures positions right into extreme
macro volatility windows (Federal Reserve FOMC rate decisions & US CPI
inflation prints), where 20x ALL-IN stop losses suffer whipsaw liquidations
and wide taker slippage.

Also supplies upcoming macro event countdowns to FIN <GO> & Telegram /alokasi.
===========================================================================
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

# Official scheduled high-impact US macro releases (UTC timestamps).
# FOMC Rate Decisions: 19:00 UTC (EST) / 18:00 UTC (EDT)
# US CPI Releases:     13:30 UTC (EST) / 12:30 UTC (EDT)
HIGH_IMPACT_MACRO_EVENTS: List[Dict[str, str]] = [
    # Late 2026
    {"id": "FOMC-2026-12", "name": "FOMC Rate Decision (Dec 2026)", "impact": "CRITICAL", "utc": "2026-12-09T19:00:00Z"},
    {"id": "CPI-2026-12", "name": "US CPI Inflation Report (Nov data)", "impact": "HIGH", "utc": "2026-12-10T13:30:00Z"},
    # 2027 FOMC Meetings & US CPI Releases
    {"id": "CPI-2027-01", "name": "US CPI Inflation Report (Dec data)", "impact": "HIGH", "utc": "2027-01-13T13:30:00Z"},
    {"id": "FOMC-2027-01", "name": "FOMC Rate Decision (Jan 2027)", "impact": "CRITICAL", "utc": "2027-01-27T19:00:00Z"},
    {"id": "CPI-2027-02", "name": "US CPI Inflation Report (Jan data)", "impact": "HIGH", "utc": "2027-02-10T13:30:00Z"},
    {"id": "CPI-2027-03", "name": "US CPI Inflation Report (Feb data)", "impact": "HIGH", "utc": "2027-03-10T12:30:00Z"},
    {"id": "FOMC-2027-03", "name": "FOMC Rate Decision (Mar 2027)", "impact": "CRITICAL", "utc": "2027-03-17T18:00:00Z"},
    {"id": "CPI-2027-04", "name": "US CPI Inflation Report (Mar data)", "impact": "HIGH", "utc": "2027-04-13T12:30:00Z"},
    {"id": "FOMC-2027-04", "name": "FOMC Rate Decision (Apr 2027)", "impact": "CRITICAL", "utc": "2027-04-28T18:00:00Z"},
    {"id": "CPI-2027-05", "name": "US CPI Inflation Report (Apr data)", "impact": "HIGH", "utc": "2027-05-12T12:30:00Z"},
    {"id": "CPI-2027-06", "name": "US CPI Inflation Report (May data)", "impact": "HIGH", "utc": "2027-06-10T12:30:00Z"},
    {"id": "FOMC-2027-06", "name": "FOMC Rate Decision (Jun 2027)", "impact": "CRITICAL", "utc": "2027-06-16T18:00:00Z"},
    {"id": "CPI-2027-07", "name": "US CPI Inflation Report (Jun data)", "impact": "HIGH", "utc": "2027-07-14T12:30:00Z"},
    {"id": "FOMC-2027-07", "name": "FOMC Rate Decision (Jul 2027)", "impact": "CRITICAL", "utc": "2027-07-28T18:00:00Z"},
    {"id": "CPI-2027-08", "name": "US CPI Inflation Report (Jul data)", "impact": "HIGH", "utc": "2027-08-11T12:30:00Z"},
    {"id": "CPI-2027-09", "name": "US CPI Inflation Report (Aug data)", "impact": "HIGH", "utc": "2027-09-14T12:30:00Z"},
    {"id": "FOMC-2027-09", "name": "FOMC Rate Decision (Sep 2027)", "impact": "CRITICAL", "utc": "2027-09-15T18:00:00Z"},
    {"id": "CPI-2027-10", "name": "US CPI Inflation Report (Sep data)", "impact": "HIGH", "utc": "2027-10-13T12:30:00Z"},
    {"id": "FOMC-2027-10", "name": "FOMC Rate Decision (Oct 2027)", "impact": "CRITICAL", "utc": "2027-10-27T18:00:00Z"},
    {"id": "CPI-2027-11", "name": "US CPI Inflation Report (Oct data)", "impact": "HIGH", "utc": "2027-11-10T13:30:00Z"},
    {"id": "FOMC-2027-12", "name": "FOMC Rate Decision (Dec 2027)", "impact": "CRITICAL", "utc": "2027-12-08T19:00:00Z"},
    {"id": "CPI-2027-12", "name": "US CPI Inflation Report (Nov data)", "impact": "HIGH", "utc": "2027-12-10T13:30:00Z"},
]


def _parse_utc(iso_str: str) -> float:
    return datetime.fromisoformat(iso_str.replace("Z", "+00:00")).timestamp()


def check_macro_event_blackout(
    now_ts: Optional[float] = None,
    *,
    enabled: bool = True,
    pre_event_hours: float = 4.0,
    post_event_hours: float = 2.0,
    events: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    """
    Evaluate whether `now_ts` (epoch seconds, default UTC now) falls inside a
    high-impact macro event blackout window (`-pre_event_hours` to `+post_event_hours`).
    """
    ts = float(now_ts) if now_ts is not None else datetime.now(timezone.utc).timestamp()
    pre_h = max(0.0, float(pre_event_hours))
    post_h = max(0.0, float(post_event_hours))
    ev_list = events if events is not None else HIGH_IMPACT_MACRO_EVENTS

    upcoming: List[Dict[str, Any]] = []
    active_ev: Optional[Dict[str, Any]] = None
    active_hours_delta: Optional[float] = None

    for ev in ev_list:
        try:
            ev_ts = _parse_utc(ev["utc"])
        except Exception:
            continue
        hours_to_event = (ev_ts - ts) / 3600.0  # positive = future, negative = passed
        if -post_h <= hours_to_event <= pre_h:
            if active_ev is None or abs(hours_to_event) < abs(active_hours_delta or 1e9):
                active_ev = dict(ev, ts=ev_ts, hours_to_event=round(hours_to_event, 2))
                active_hours_delta = hours_to_event
        if hours_to_event > -post_h and hours_to_event <= 24.0 * 14.0:
            upcoming.append({
                "id": ev["id"],
                "name": ev["name"],
                "impact": ev["impact"],
                "utc": ev["utc"],
                "hours_to_event": round(hours_to_event, 2),
            })

    upcoming.sort(key=lambda x: x["hours_to_event"])

    if not enabled:
        return {
            "active": False,
            "enabled": False,
            "event": None,
            "hours_to_event": None,
            "reason": "",
            "upcoming": upcoming[:5],
        }

    if active_ev is not None and active_hours_delta is not None:
        if active_hours_delta >= 0:
            when_str = f"in {active_hours_delta:.1f}h"
        else:
            when_str = f"{abs(active_hours_delta):.1f}h ago"
        reason = (
            f"Macro Event Blackout: {active_ev['name']} ({when_str}; "
            f"window -{pre_h:.1f}h/+{post_h:.1f}h)"
        )
        return {
            "active": True,
            "enabled": True,
            "event": active_ev,
            "hours_to_event": round(active_hours_delta, 2),
            "reason": reason,
            "upcoming": upcoming[:5],
        }

    return {
        "active": False,
        "enabled": True,
        "event": None,
        "hours_to_event": upcoming[0]["hours_to_event"] if upcoming else None,
        "reason": "",
        "upcoming": upcoming[:5],
    }
