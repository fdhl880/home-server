"""
KazePlay Multi-Platform Official Social Auto-Distributor (Zero-Spam, Anti-Ban).
Supports official free/verified APIs across:
  - Telegram Channel (Bot API — Day-1 live, supports photos, buttons, pin/unpin)
  - Discord Webhooks (Free 30 msg/min, rich embeds, supports multiple partner servers)
  - Bluesky (Free ATProto API via handle + App Password)
  - Instagram Professional (Meta Graph API 2-step media container)
  - Threads (Meta Threads API 2-step publish)
  - Facebook Page (Meta Graph API)
  - Pinterest (Pinterest API v5)
  - Admin 1-Tap Ready Queue (for TikTok / YT Shorts while API audit is pending)
"""
from __future__ import annotations

import logging
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import requests

from core.config import Settings
from core.db import KazePlayDB

logger = logging.getLogger("kazeplay.social")


class SocialHub:
    def __init__(self, settings: Settings, db: KazePlayDB):
        self.settings = settings
        self.db = db

    def connected_platforms(self) -> List[str]:
        active: List[str] = []
        if self.settings.telegram_bot_token and self.settings.telegram_channel_id:
            active.append("telegram")
        if self.settings.discord_webhook_urls:
            active.append("discord")
        if self.settings.bluesky_handle and self.settings.bluesky_app_password:
            active.append("bluesky")
        if self.settings.ig_user_id and self.settings.ig_access_token:
            active.append("instagram")
        if self.settings.threads_user_id and self.settings.threads_access_token:
            active.append("threads")
        if self.settings.fb_page_id and self.settings.fb_access_token:
            active.append("facebook")
        if self.settings.pinterest_access_token and self.settings.pinterest_board_id:
            active.append("pinterest")
        return active

    def broadcast(
        self,
        *,
        post_type: str,
        title: str,
        text: str,
        target_url: str = "",
        image_path: Optional[str] = None,
        image_url: str = "",
        platforms: Optional[List[str]] = None,
        pin_telegram: bool = False,
        cta_label: str = "⚡ Buka KazePlay",
    ) -> Dict[str, Any]:
        """Broadcast content across all requested & configured official platforms."""
        targets = platforms if platforms is not None else self.connected_platforms()
        results: Dict[str, Any] = {}

        for plat in targets:
            p = str(plat).lower().strip()
            try:
                if p == "telegram":
                    res = self._post_telegram(title, text, target_url, image_path, image_url, pin_telegram, cta_label)
                elif p == "discord":
                    res = self._post_discord(title, text, target_url, image_url)
                elif p == "bluesky":
                    res = self._post_bluesky(title, text, target_url)
                elif p == "instagram":
                    res = self._post_instagram(title, text, image_url)
                elif p == "threads":
                    res = self._post_threads(title, text, target_url, image_url)
                elif p == "facebook":
                    res = self._post_facebook(title, text, target_url)
                elif p == "pinterest":
                    res = self._post_pinterest(title, text, target_url, image_url)
                else:
                    res = {"ok": False, "status": "UNSUPPORTED", "error": f"Unknown platform {p}"}
            except Exception as exc:
                res = {"ok": False, "status": "ERROR", "error": str(exc)}

            results[p] = res
            self.db.log_social_post(
                post_type=post_type,
                platform=p,
                title=title,
                content=text,
                status="SENT" if res.get("ok") else str(res.get("status") or "SKIPPED"),
                external_id=str(res.get("external_id") or ""),
                error_msg=str(res.get("error") or ""),
            )

        return results

    def _post_telegram(
        self,
        title: str,
        text: str,
        target_url: str,
        image_path: Optional[str],
        image_url: str,
        pin_post: bool,
        cta_label: str,
    ) -> Dict[str, Any]:
        tok = self.settings.telegram_bot_token
        cid = self.settings.telegram_channel_id
        if not tok or not cid:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "TELEGRAM_CHANNEL_ID belum diisi"}

        api = f"https://api.telegram.org/bot{tok}"
        caption = f"<b>{title}</b>\n\n{text}"
        reply_markup = None
        if target_url:
            reply_markup = {"inline_keyboard": [[{"text": cta_label, "url": target_url}]]}

        if image_path and os.path.exists(image_path):
            with open(image_path, "rb") as fh:
                payload: Dict[str, Any] = {"chat_id": cid, "caption": caption[:1020], "parse_mode": "HTML"}
                if reply_markup:
                    import json as _json
                    payload["reply_markup"] = _json.dumps(reply_markup)
                r = requests.post(f"{api}/sendPhoto", data=payload, files={"photo": fh}, timeout=20)
        elif image_url:
            payload = {"chat_id": cid, "photo": image_url, "caption": caption[:1020], "parse_mode": "HTML"}
            if reply_markup:
                payload["reply_markup"] = reply_markup
            r = requests.post(f"{api}/sendPhoto", json=payload, timeout=20)
        else:
            payload = {"chat_id": cid, "text": caption[:4000], "parse_mode": "HTML", "disable_web_page_preview": False}
            if reply_markup:
                payload["reply_markup"] = reply_markup
            r = requests.post(f"{api}/sendMessage", json=payload, timeout=20)

        data = r.json()
        if not data.get("ok"):
            return {"ok": False, "status": "FAILED", "error": data.get("description", str(data))}

        msg_id = int((data.get("result") or {}).get("message_id") or 0)
        if pin_post and msg_id > 0:
            try:
                requests.post(
                    f"{api}/pinChatMessage",
                    json={"chat_id": cid, "message_id": msg_id, "disable_notification": True},
                    timeout=10,
                )
            except Exception:
                pass
        return {"ok": True, "status": "SENT", "external_id": str(msg_id), "message_id": msg_id}

    def unpin_telegram_message(self, message_id: int) -> bool:
        tok = self.settings.telegram_bot_token
        cid = self.settings.telegram_channel_id
        if not tok or not cid or not message_id:
            return False
        try:
            r = requests.post(
                f"https://api.telegram.org/bot{tok}/unpinChatMessage",
                json={"chat_id": cid, "message_id": int(message_id)},
                timeout=10,
            )
            return bool(r.json().get("ok"))
        except Exception:
            return False

    def _post_discord(self, title: str, text: str, target_url: str, image_url: str) -> Dict[str, Any]:
        hooks = self.settings.discord_webhook_urls
        if not hooks:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "DISCORD_WEBHOOK_URLS kosong"}
        embed: Dict[str, Any] = {
            "title": title[:250],
            "description": text[:3900],
            "color": 0x6366F1,
            "footer": {"text": f"{self.settings.brand_name} Auto-Hub 24/7"},
        }
        if target_url:
            embed["url"] = target_url
        if image_url:
            embed["image"] = {"url": image_url}
        sent = 0
        last_err = ""
        for url in hooks:
            r = requests.post(url, json={"username": self.settings.brand_name, "embeds": [embed]}, timeout=15)
            if r.status_code in (200, 204):
                sent += 1
            else:
                last_err = f"HTTP {r.status_code}: {r.text[:120]}"
        return {"ok": sent > 0, "status": "SENT" if sent > 0 else "FAILED", "external_id": f"{sent}/{len(hooks)}", "error": last_err}

    def _post_bluesky(self, title: str, text: str, target_url: str) -> Dict[str, Any]:
        handle = self.settings.bluesky_handle
        app_pw = self.settings.bluesky_app_password
        if not handle or not app_pw:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "BLUESKY_HANDLE/APP_PASSWORD belum diisi"}
        sess = requests.post(
            "https://bsky.social/xrpc/com.atproto.server.createSession",
            json={"identifier": handle, "password": app_pw},
            timeout=15,
        ).json()
        jwt = sess.get("accessJwt")
        did = sess.get("did")
        if not jwt or not did:
            return {"ok": False, "status": "FAILED", "error": str(sess.get("message") or sess)}
        body = f"{title}\n{text}"
        if target_url:
            body = f"{body[:240]}\n{target_url}"
        rec = {
            "repo": did,
            "collection": "app.bsky.feed.post",
            "record": {
                "$type": "app.bsky.feed.post",
                "text": body[:298],
                "createdAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            },
        }
        r = requests.post(
            "https://bsky.social/xrpc/com.atproto.repo.createRecord",
            headers={"Authorization": f"Bearer {jwt}"},
            json=rec,
            timeout=15,
        ).json()
        if r.get("uri"):
            return {"ok": True, "status": "SENT", "external_id": r["uri"]}
        return {"ok": False, "status": "FAILED", "error": str(r)}

    def _post_instagram(self, title: str, text: str, image_url: str) -> Dict[str, Any]:
        uid = self.settings.ig_user_id
        tok = self.settings.ig_access_token
        if not uid or not tok:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "IG_USER_ID/IG_ACCESS_TOKEN belum diisi"}
        if not image_url or not image_url.startswith("https://"):
            return {"ok": False, "status": "NEEDS_PUBLIC_HTTPS_IMAGE", "error": "IG Graph API memerlukan image_url HTTPS publik"}
        c_res = requests.post(
            f"https://graph.facebook.com/v21.0/{uid}/media",
            data={"image_url": image_url, "caption": f"{title}\n\n{text}"[:2100], "access_token": tok},
            timeout=20,
        ).json()
        cid = c_res.get("id")
        if not cid:
            return {"ok": False, "status": "FAILED", "error": str(c_res)}
        p_res = requests.post(
            f"https://graph.facebook.com/v21.0/{uid}/media_publish",
            data={"creation_id": cid, "access_token": tok},
            timeout=20,
        ).json()
        if p_res.get("id"):
            return {"ok": True, "status": "SENT", "external_id": str(p_res["id"])}
        return {"ok": False, "status": "FAILED", "error": str(p_res)}

    def _post_threads(self, title: str, text: str, target_url: str, image_url: str) -> Dict[str, Any]:
        uid = self.settings.threads_user_id
        tok = self.settings.threads_access_token
        if not uid or not tok:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "THREADS_USER_ID/THREADS_ACCESS_TOKEN belum diisi"}
        msg = f"{title}\n\n{text}" + (f"\n{target_url}" if target_url else "")
        payload: Dict[str, Any] = {"media_type": "TEXT", "text": msg[:490], "access_token": tok}
        if image_url and image_url.startswith("https://"):
            payload["media_type"] = "IMAGE"
            payload["image_url"] = image_url
        c_res = requests.post(f"https://graph.threads.net/v1.0/{uid}/threads", data=payload, timeout=20).json()
        cid = c_res.get("id")
        if not cid:
            return {"ok": False, "status": "FAILED", "error": str(c_res)}
        p_res = requests.post(
            f"https://graph.threads.net/v1.0/{uid}/threads_publish",
            data={"creation_id": cid, "access_token": tok},
            timeout=20,
        ).json()
        if p_res.get("id"):
            return {"ok": True, "status": "SENT", "external_id": str(p_res["id"])}
        return {"ok": False, "status": "FAILED", "error": str(p_res)}

    def _post_facebook(self, title: str, text: str, target_url: str) -> Dict[str, Any]:
        pid = self.settings.fb_page_id
        tok = self.settings.fb_access_token
        if not pid or not tok:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "FB_PAGE_ID/FB_ACCESS_TOKEN belum diisi"}
        payload: Dict[str, Any] = {"message": f"{title}\n\n{text}", "access_token": tok}
        if target_url:
            payload["link"] = target_url
        r = requests.post(f"https://graph.facebook.com/v21.0/{pid}/feed", data=payload, timeout=20).json()
        if r.get("id"):
            return {"ok": True, "status": "SENT", "external_id": str(r["id"])}
        return {"ok": False, "status": "FAILED", "error": str(r)}

    def _post_pinterest(self, title: str, text: str, target_url: str, image_url: str) -> Dict[str, Any]:
        tok = self.settings.pinterest_access_token
        bid = self.settings.pinterest_board_id
        if not tok or not bid:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "PINTEREST_ACCESS_TOKEN/BOARD_ID belum diisi"}
        if not image_url or not image_url.startswith("https://"):
            return {"ok": False, "status": "NEEDS_PUBLIC_HTTPS_IMAGE", "error": "Pinterest Pin memerlukan image_url HTTPS publik"}
        r = requests.post(
            "https://api.pinterest.com/v5/pins",
            headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"},
            json={
                "board_id": bid,
                "title": title[:95],
                "description": text[:490],
                "link": target_url or self.settings.public_base_url,
                "media_source": {"source_type": "image_url", "url": image_url},
            },
            timeout=20,
        ).json()
        if r.get("id"):
            return {"ok": True, "status": "SENT", "external_id": str(r["id"])}
        return {"ok": False, "status": "FAILED", "error": str(r)}
