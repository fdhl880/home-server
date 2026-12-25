"""
KazePlay 1-of-1 Exclusive Sold-Out & Auto-Restock Vault Engine (`core/vault_engine.py`).
Ensures true artistic scarcity across 5 years (2027-2031):
  - Every catalog SKU has 5 completely distinct, pre-curated Vault Editions (ED-01..ED-05),
    each with its own year tag, color palette, typography mood, and unique edition serial.
  - When a buyer purchases & gets ACC on an Exclusive 1-of-1 design, that exact edition
    is permanently stamped SOLD OUT (ARCHIVED) in the Collector's Archive and the Vault
    Engine AUTOMATICALLY promotes the next fresh, distinct edition into live storefront stock!
"""
from __future__ import annotations

import json
import time
from typing import Any, Dict, List, Optional

from core.db import KazePlayDB

# 5 Distinct Annual Vault Profiles (Every edition promoted on restock looks & feels genuinely new!)
VAULT_PROFILES: List[Dict[str, Any]] = [
    {
        "edition_num": 1,
        "edition_code": "ED-27A",
        "year": 2027,
        "style_label": "Archival Swiss 35mm",
        "accent_override": "",
        "mood_note": "Edisi Perdana 2027 · Komposisi 35mm & Grid Swiss Presisi",
    },
    {
        "edition_num": 2,
        "edition_code": "ED-28B",
        "year": 2028,
        "style_label": "Neo-Constructivist Vermilion & Chrome",
        "accent_override": "#D92D20",
        "mood_note": "Edisi Cadangan #02 · Konstruktivisme Modern & Aksentuasi Vermilion",
    },
    {
        "edition_num": 3,
        "edition_code": "ED-29C",
        "year": 2029,
        "style_label": "Kyoto Wabi-Sabi & Cypress Gold",
        "accent_override": "#1B4D3E",
        "mood_note": "Edisi Cadangan #03 · Ketenangan Kyoto Cypress & Emas Antik",
    },
    {
        "edition_num": 4,
        "edition_code": "ED-30D",
        "year": 2030,
        "style_label": "Bauhaus Cobalt & Terracotta",
        "accent_override": "#1638D6",
        "mood_note": "Edisi Cadangan #04 · Dialektika Bauhaus Cobalt & Terracotta",
    },
    {
        "edition_num": 5,
        "edition_code": "ED-31E",
        "year": 2031,
        "style_label": "Sculptural Obsidian & Alabaster Foil",
        "accent_override": "#B5945B",
        "mood_note": "Edisi Cadangan #05 · Monolit Obsidian & Foil Alabaster",
    },
]

NON_EXCLUSIVE_SKUS = {
    "PACK_SULTAN_ALL_ACCESS",
    "PACK_AGENCY_WHITELABEL",
    "PACK_FREE_STARTER",
}


def get_vault_state(db: KazePlayDB) -> Dict[str, Any]:
    raw = db.get_runtime_kv("vault_inventory_json", "")
    if raw:
        try:
            parsed = json.loads(raw)
            if isinstance(parsed, dict):
                return parsed
        except Exception:
            pass
    return {"editions": {}, "sold_archive": []}


def save_vault_state(db: KazePlayDB, state: Dict[str, Any]) -> None:
    db.set_runtime_kv("vault_inventory_json", json.dumps(state, ensure_ascii=False))


def get_sku_vault_info(db: KazePlayDB, sku: str) -> Dict[str, Any]:
    sku_u = str(sku or "").strip().upper()
    if sku_u in NON_EXCLUSIVE_SKUS or sku_u.startswith("SVC_"):
        return {
            "sku": sku_u,
            "exclusive_mode": False,
            "edition_num": 1,
            "edition_code": "UNLIMITED",
            "vault_remaining": 999,
            "sold_count": 0,
            "status": "AVAILABLE",
        }
    st = get_vault_state(db)
    cur_idx = int((st.get("editions") or {}).get(sku_u, 0))
    total = len(VAULT_PROFILES)
    if cur_idx >= total:
        # Auto-generate next cycle vault edition (infinite 5-year+ scalability without ever dead-ending!)
        cycle = (cur_idx // total) + 1
        base = VAULT_PROFILES[cur_idx % total]
        prof = {
            **base,
            "edition_num": cur_idx + 1,
            "edition_code": f"ED-{27 + (cur_idx % 5)}V{cycle}",
            "year": 2027 + (cur_idx % 5),
            "mood_note": f"Edisi Kolektor #{cur_idx + 1:02d} · {base['style_label']}",
        }
        remaining = max(1, total - (cur_idx % total) - 1)
    else:
        prof = VAULT_PROFILES[cur_idx]
        remaining = total - cur_idx - 1

    return {
        "sku": sku_u,
        "exclusive_mode": True,
        "edition_num": prof["edition_num"],
        "edition_code": prof["edition_code"],
        "year": prof["year"],
        "style_label": prof["style_label"],
        "accent_override": prof["accent_override"],
        "mood_note": prof["mood_note"],
        "vault_remaining": remaining,
        "sold_count": cur_idx,
        "status": "1-OF-1 LIVE",
    }


def mark_edition_sold_and_restock(
    db: KazePlayDB,
    *,
    sku: str,
    order_id: str,
    buyer_name: str = "Kolektor",
    item_name: str = "",
) -> Dict[str, Any]:
    """
    Stamp the purchased 1-of-1 edition as SOLD OUT in the Collector's Archive
    and automatically promote the next distinct Vault Edition into active stock!
    """
    sku_u = str(sku or "").strip().upper()
    if sku_u in NON_EXCLUSIVE_SKUS or sku_u.startswith("SVC_"):
        return {"restocked": False, "reason": "non_exclusive_sku"}

    st = get_vault_state(db)
    editions = st.setdefault("editions", {})
    archive = st.setdefault("sold_archive", [])

    prev_info = get_sku_vault_info(db, sku_u)
    sold_record = {
        "sku": sku_u,
        "item_name": item_name or sku_u,
        "edition_code": prev_info["edition_code"],
        "edition_num": prev_info["edition_num"],
        "style_label": prev_info.get("style_label", "Editorial 35mm"),
        "order_id": str(order_id or "").upper(),
        "collector": (buyer_name or "Kolektor")[:36],
        "sold_at": int(time.time()),
        "status": "SOLD_OUT",
    }
    # Prevent double-archiving same order
    if not any(a.get("order_id") == sold_record["order_id"] and a.get("sku") == sku_u for a in archive):
        archive.insert(0, sold_record)
        st["sold_archive"] = archive[:60]
        editions[sku_u] = int(editions.get(sku_u, 0)) + 1
        save_vault_state(db, st)

    next_info = get_sku_vault_info(db, sku_u)
    return {
        "restocked": True,
        "sold_edition": sold_record,
        "promoted_edition": next_info,
    }


def list_sold_archive(db: KazePlayDB, limit: int = 12) -> List[Dict[str, Any]]:
    st = get_vault_state(db)
    return list((st.get("sold_archive") or [])[:limit])
