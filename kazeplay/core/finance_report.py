"""
KazePlay Monthly Financial & Bot Performance Accounting Engine.
Generates exact WIB (UTC+7) monthly profit/loss statements, gateway fee accounting,
founder cashflow allocation (Uang Makan 65% / Compounding 25% / Cadangan 10%),
bot KPI telemetry, Excel CSV exports, printable PDF-ready HTML statements,
and automated 1st-of-month Telegram executive summaries.
"""
from __future__ import annotations

import calendar
import csv
import io
from datetime import datetime, timedelta, timezone
from html import escape as html_escape
from typing import Any, Dict, List, Optional, Tuple

WIB = timezone(timedelta(hours=7))


def _month_bounds_wib(year_month: Optional[str] = None) -> Tuple[str, int, int]:
    now_wib = datetime.now(WIB)
    if year_month and len(year_month) == 7 and "-" in year_month:
        y, m = int(year_month.split("-")[0]), int(year_month.split("-")[1])
    else:
        y, m = now_wib.year, now_wib.month
    last_day = calendar.monthrange(y, m)[1]
    start_dt = datetime(y, m, 1, 0, 0, 0, tzinfo=WIB)
    end_dt = datetime(y, m, last_day, 23, 59, 59, tzinfo=WIB) + timedelta(seconds=1)
    return f"{y:04d}-{m:02d}", int(start_dt.timestamp()), int(end_dt.timestamp())


def _rp(val: int) -> str:
    return f"Rp {int(val):,}".replace(",", ".")


def build_monthly_report(db: Any, year_month: Optional[str] = None) -> Dict[str, Any]:
    """Compute comprehensive monthly financial & bot performance metrics."""
    ym, start_ts, end_ts = _month_bounds_wib(year_month)
    snap = db.get_period_snapshot(start_ts, end_ts)
    orders = snap["orders"]

    paid_orders = [o for o in orders if o["status"] in ("PAID", "DELIVERED")]
    pending_orders = [o for o in orders if o["status"] == "PENDING"]

    digital_rev = sum(int(o["amount_idr"]) for o in paid_orders if o["order_type"] == "DIGITAL_PRODUCT")
    ad_rev = sum(int(o["amount_idr"]) for o in paid_orders if o["order_type"] == "AD_CAMPAIGN")
    gross_rev = digital_rev + ad_rev

    # Transparent MDR fee estimation (Mayar/Tripay 0.7%; BNI Direct / Static QRIS 0%)
    gateway_fees = 0
    by_provider: Dict[str, int] = {}
    for o in paid_orders:
        prov = str(o.get("provider") or "UNKNOWN").upper()
        amt = int(o["amount_idr"])
        by_provider[prov] = by_provider.get(prov, 0) + amt
        if prov in ("MAYAR", "TRIPAY"):
            gateway_fees += int(round(amt * 0.007))

    net_profit = max(0, gross_rev - gateway_fees)
    alloc_living = int(round(net_profit * 0.65))
    alloc_compound = int(round(net_profit * 0.25))
    alloc_reserve = max(0, net_profit - alloc_living - alloc_compound)

    # Top products ranking
    prod_map: Dict[str, Dict[str, Any]] = {}
    for o in paid_orders:
        key = o["sku_or_pkg"]
        rec = prod_map.setdefault(key, {"sku": key, "name": o["item_name"], "qty": 0, "revenue_idr": 0})
        rec["qty"] += 1
        rec["revenue_idr"] += int(o["amount_idr"])
    top_items = sorted(prod_map.values(), key=lambda x: x["revenue_idr"], reverse=True)[:5]

    total_ord_n = len(orders)
    paid_n = len(paid_orders)
    conv_pct = round((paid_n / total_ord_n) * 100.0, 1) if total_ord_n > 0 else 0.0

    # Performance grade
    if net_profit >= 2_000_000:
        grade = "A+ (Target Uang Makan Tercapai!)"
    elif net_profit >= 1_000_000:
        grade = "A (Bertumbuh Kuat)"
    elif net_profit > 0 or snap["social_sent"] > 0:
        grade = "B (Aktif Beroperasi & Mulai Konversi)"
    else:
        grade = "LAUNCH (Siap Tarik Trafik Pertama)"

    return {
        "month": ym,
        "generated_at_wib": datetime.now(WIB).strftime("%Y-%m-%d %H:%M WIB"),
        "financials": {
            "gross_revenue_idr": gross_rev,
            "digital_revenue_idr": digital_rev,
            "ad_revenue_idr": ad_rev,
            "gateway_fees_idr": gateway_fees,
            "net_profit_idr": net_profit,
            "by_provider_idr": by_provider,
            "founder_allocation": {
                "uang_makan_65pct_idr": alloc_living,
                "compounding_25pct_idr": alloc_compound,
                "cadangan_bisnis_10pct_idr": alloc_reserve,
            },
        },
        "kpi": {
            "orders_total": total_ord_n,
            "orders_paid": paid_n,
            "orders_pending": len(pending_orders),
            "conversion_rate_pct": conv_pct,
            "ads_published": snap["ads_published"],
            "ads_total_clicks": snap["ads_clicks"],
            "social_posts_sent": snap["social_sent"],
            "social_posts_failed": snap["social_failed"],
            "giveaways_posted": snap["giveaways_posted"],
            "new_users": snap["new_users"],
            "performance_grade": grade,
        },
        "top_items": top_items,
        "transactions": [
            {
                "order_id": o["order_id"],
                "date_wib": datetime.fromtimestamp(int(o["paid_at"] or o["created_at"]), tz=WIB).strftime("%Y-%m-%d %H:%M"),
                "type": o["order_type"],
                "item": o["item_name"],
                "buyer": o["buyer_name"],
                "provider": o["provider"],
                "amount_idr": int(o["amount_idr"]),
                "status": o["status"],
            }
            for o in paid_orders
        ],
    }


def build_six_month_trend(db: Any) -> List[Dict[str, Any]]:
    """Return 6-month revenue & order trend ending at current WIB month."""
    now = datetime.now(WIB)
    months: List[str] = []
    y, m = now.year, now.month
    for _ in range(6):
        months.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            m = 12
            y -= 1
    months.reverse()
    out = []
    for ym in months:
        rep = build_monthly_report(db, ym)
        out.append(
            {
                "month": ym,
                "gross_revenue_idr": rep["financials"]["gross_revenue_idr"],
                "net_profit_idr": rep["financials"]["net_profit_idr"],
                "orders_paid": rep["kpi"]["orders_paid"],
                "ads_clicks": rep["kpi"]["ads_total_clicks"],
                "social_posts": rep["kpi"]["social_posts_sent"],
            }
        )
    return out


def _csv_safe(val: Any) -> Any:
    """Neutralize Excel/LibreOffice CSV formula injection (=, +, -, @, tab, CR)."""
    if isinstance(val, (int, float)):
        return val
    s = str(val or "")
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + s
    return s


def export_monthly_csv(report: Dict[str, Any]) -> str:
    """Export Excel-ready CSV monthly financial ledger (formula-injection hardened)."""
    buf = io.StringIO()
    w = csv.writer(buf)
    fin = report["financials"]
    kpi = report["kpi"]
    w.writerow(["LAPORAN KEUANGAN & KINERJA BULANAN KAZEPLAY", _csv_safe(report["month"])])
    w.writerow(["Dibuat pada", _csv_safe(report["generated_at_wib"])])
    w.writerow([])
    w.writerow(["RINGKASAN KEUANGAN", "NOMINAL (IDR)"])
    w.writerow(["Omzet Produk Digital", fin["digital_revenue_idr"]])
    w.writerow(["Omzet Jasa Advertising", fin["ad_revenue_idr"]])
    w.writerow(["Total Omzet Kotor", fin["gross_revenue_idr"]])
    w.writerow(["Estimasi Biaya Gateway (MDR)", fin["gateway_fees_idr"]])
    w.writerow(["Laba Bersih (Net Profit)", fin["net_profit_idr"]])
    w.writerow(["Alokasi Uang Makan (65%)", fin["founder_allocation"]["uang_makan_65pct_idr"]])
    w.writerow(["Alokasi Compounding/Investasi (25%)", fin["founder_allocation"]["compounding_25pct_idr"]])
    w.writerow(["Alokasi Cadangan Bisnis (10%)", fin["founder_allocation"]["cadangan_bisnis_10pct_idr"]])
    w.writerow([])
    w.writerow(["KPI KINERJA BOT", "NILAI"])
    w.writerow(["Order Lunas / Total", f"{kpi['orders_paid']} / {kpi['orders_total']} ({kpi['conversion_rate_pct']}%)"])
    w.writerow(["Iklan Tayang / Total Klik", f"{kpi['ads_published']} iklan / {kpi['ads_total_clicks']} klik"])
    w.writerow(["Post Medsos Berhasil", kpi["social_posts_sent"]])
    w.writerow(["User Baru", kpi["new_users"]])
    w.writerow([])
    w.writerow(["ORDER ID", "TANGGAL WIB", "TIPE", "ITEM", "PEMBELI", "METODE", "NOMINAL IDR", "STATUS"])
    for tx in report["transactions"]:
        w.writerow([
            _csv_safe(tx["order_id"]),
            _csv_safe(tx["date_wib"]),
            _csv_safe(tx["type"]),
            _csv_safe(tx["item"]),
            _csv_safe(tx["buyer"]),
            _csv_safe(tx["provider"]),
            tx["amount_idr"],
            _csv_safe(tx["status"]),
        ])
    return buf.getvalue()


def render_monthly_html_statement(report: Dict[str, Any], brand_name: str = "KazePlay", bank_label: str = "BNI") -> str:
    """Clean executive HTML financial & KPI statement (1-click Print / Save as PDF on Android/Desktop)."""
    fin = report["financials"]
    kpi = report["kpi"]
    alloc = fin["founder_allocation"]
    tx_rows = "".join(
        f"<tr><td><code>{html_escape(t['order_id'])}</code></td><td>{html_escape(t['date_wib'])}</td>"
        f"<td>{html_escape(t['item'])}</td><td>{html_escape(t['provider'])}</td>"
        f"<td style='text-align:right;font-weight:700'>{_rp(t['amount_idr'])}</td></tr>"
        for t in report["transactions"]
    ) or "<tr><td colspan='5' style='text-align:center;color:#64748b'>Belum ada transaksi lunas pada bulan ini.</td></tr>"

    return f"""<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Laporan Keuangan {html_escape(brand_name)} — {html_escape(report['month'])}</title>
<style>
  body{{font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:24px}}
  .sheet{{max-width:860px;margin:0 auto;background:#fff;border:1px solid #cbd5e1;border-radius:16px;padding:32px}}
  .top{{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:16px;margin-bottom:20px;flex-wrap:wrap;gap:12px}}
  .grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:22px}}
  .box{{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px}}
  .box .v{{font-size:20px;font-weight:800;color:#0f766e}}
  .box .l{{font-size:12px;color:#475569}}
  table{{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}}
  th,td{{border-bottom:1px solid #e2e8f0;padding:9px 8px;text-align:left}}
  th{{background:#f1f5f9;font-size:12px;text-transform:uppercase}}
  .print-btn{{background:#0f172a;color:#fff;border:none;border-radius:8px;padding:10px 16px;font-weight:700;cursor:pointer}}
  @media print{{.print-btn{{display:none}} body{{padding:0;background:#fff}} .sheet{{border:none}}}}
</style></head><body><div class="sheet">
  <div class="top">
    <div><h1 style="margin:0;font-size:24px">{html_escape(brand_name)} — Laporan Keuangan & Kinerja</h1>
    <div style="color:#475569;font-size:13px">Periode: <strong>{html_escape(report['month'])}</strong> • Settlement: {html_escape(bank_label)} • Dibuat: {html_escape(report['generated_at_wib'])}</div></div>
    <button class="print-btn" onclick="window.print()">🖨️ Simpan PDF / Cetak</button>
  </div>
  <div class="grid">
    <div class="box"><div class="l">Omzet Kotor</div><div class="v">{_rp(fin['gross_revenue_idr'])}</div></div>
    <div class="box"><div class="l">Biaya Gateway (MDR)</div><div class="v" style="color:#b45309">{_rp(fin['gateway_fees_idr'])}</div></div>
    <div class="box"><div class="l">Laba Bersih (Net)</div><div class="v">{_rp(fin['net_profit_idr'])}</div></div>
    <div class="box"><div class="l">Konversi Order</div><div class="v" style="color:#1d4ed8">{kpi['orders_paid']}/{kpi['orders_total']} ({kpi['conversion_rate_pct']}%)</div></div>
  </div>
  <h3 style="margin:0 0 8px">Rekomendasi Alokasi Laba Bersih Founder</h3>
  <div class="grid">
    <div class="box"><div class="l">Uang Makan & Harian (65%)</div><div class="v">{_rp(alloc['uang_makan_65pct_idr'])}</div></div>
    <div class="box"><div class="l">Compounding / Modal Bot (25%)</div><div class="v" style="color:#4f46e5">{_rp(alloc['compounding_25pct_idr'])}</div></div>
    <div class="box"><div class="l">Cadangan Operasional (10%)</div><div class="v" style="color:#334155">{_rp(alloc['cadangan_bisnis_10pct_idr'])}</div></div>
  </div>
  <h3 style="margin:18px 0 6px">Kinerja Tim Bot Perkantoran — Grade: {html_escape(kpi['performance_grade'])}</h3>
  <p style="font-size:13.5px;color:#475569;margin-top:0">Produk Digital: <strong>{_rp(fin['digital_revenue_idr'])}</strong> | Jasa Iklan: <strong>{_rp(fin['ad_revenue_idr'])}</strong> ({kpi['ads_published']} tayang, {kpi['ads_total_clicks']} klik) | Post Medsos: <strong>{kpi['social_posts_sent']}</strong> | User Baru: <strong>{kpi['new_users']}</strong></p>
  <h3 style="margin:18px 0 6px">Buku Besar Transaksi Lunas</h3>
  <table><thead><tr><th>Order ID</th><th>Tanggal WIB</th><th>Produk / Iklan</th><th>Metode</th><th style="text-align:right">Nominal</th></tr></thead><tbody>{tx_rows}</tbody></table>
</div></body></html>"""


def format_telegram_monthly_report(report: Dict[str, Any], brand_name: str = "KazePlay") -> str:
    fin = report["financials"]
    kpi = report["kpi"]
    alloc = fin["founder_allocation"]
    return (
        f"📊 <b>LAPORAN KEUANGAN & KINERJA — {brand_name} ({report['month']})</b>\n\n"
        f"💰 <b>Omzet Kotor:</b> {_rp(fin['gross_revenue_idr'])}\n"
        f"   ├ Produk Digital: {_rp(fin['digital_revenue_idr'])}\n"
        f"   └ Jasa Advertising: {_rp(fin['ad_revenue_idr'])}\n"
        f"🧾 Est. Biaya Gateway: -{_rp(fin['gateway_fees_idr'])}\n"
        f"🟢 <b>LABA BERSIH: {_rp(fin['net_profit_idr'])}</b>\n\n"
        f"🏦 <b>Rekomendasi Bagi Hasil Founder:</b>\n"
        f"   • Uang Makan (65%): <b>{_rp(alloc['uang_makan_65pct_idr'])}</b>\n"
        f"   • Compounding / Investasi (25%): <b>{_rp(alloc['compounding_25pct_idr'])}</b>\n"
        f"   • Cadangan Bisnis (10%): <b>{_rp(alloc['cadangan_bisnis_10pct_idr'])}</b>\n\n"
        f"🏢 <b>Kinerja Tim Bot:</b> {kpi['performance_grade']}\n"
        f"   • Order Lunas: {kpi['orders_paid']}/{kpi['orders_total']} ({kpi['conversion_rate_pct']}%)\n"
        f"   • Iklan: {kpi['ads_published']} tayang ({kpi['ads_total_clicks']} klik terlacak)\n"
        f"   • Post Medsos: {kpi['social_posts_sent']} sukses | User Baru: +{kpi['new_users']}"
    )
