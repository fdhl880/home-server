"""
KazePlay All-Media Official Social & Advertising Auto-Distributor (10+ Platforms, Zero-Spam, Anti-Ban).
Broadcasts paid advertiser campaigns & KazePlay seasonal promos simultaneously across:
  1. Telegram Channel / Group (Bot API + HD Photo + Inline CTA Button + Auto-Pin 24h)
  2. Discord Partner Servers (Rich Embed + Banner Image + Tracked Link)
  3. Instagram Business / Creator (Meta Graph API 2-step Image Publish)
  4. Threads (Meta Threads API Image + Link)
  5. Facebook Page (Meta Graph API Photo/Link Post)
  6. Bluesky (ATProto API + Native Image Blob Upload + Link)
  7. X / Twitter (Official X API v2 Tweet)
  8. Pinterest (Pinterest API v5 Visual Pin)
  9. LinkedIn Page (Official LinkedIn UGC Post API)
 10. WhatsApp Channel / Group Bridge (Official Cloud API / Fonnte Webhook)
 11. Website Sponsored Banner Slot (Live on https://kazeplay.vercel.app + Click Tracker /r/<id>)
 12. Admin 1-Tap Ready Vertical Kit (TikTok / IG Reels / WA Story)
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from urllib.parse import parse_qsl, quote, urlsplit, urlunsplit

import requests

from core.config import Settings
from core.db import KazePlayDB

logger = logging.getLogger("kazeplay.social")

ALL_SUPPORTED_CHANNELS = [
    "telegram",
    "discord",
    "tiktok",
    "instagram",
    "threads",
    "facebook",
    "bluesky",
    "twitter",
    "pinterest",
    "linkedin",
    "whatsapp",
]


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
        elif self.settings.make_social_webhook_url:
            active.append("instagram")
        if self.settings.threads_user_id and self.settings.threads_access_token:
            active.append("threads")
        if self.settings.fb_page_id and self.settings.fb_access_token:
            active.append("facebook")
        elif self.settings.make_social_webhook_url:
            active.append("facebook")
        if self.settings.buffer_api_key and self.settings.buffer_org_id and self.settings.buffer_tiktok_channel_id:
            active.append("tiktok")
        if self.settings.pinterest_access_token and self.settings.pinterest_board_id:
            active.append("pinterest")
        has_x_oauth1 = all(
            os.environ.get(k, "").strip()
            for k in ("X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_TOKEN_SECRET")
        )
        has_x_oauth2 = bool(
            os.environ.get("X_BEARER_USER_TOKEN", "").strip()
            or os.environ.get("X_REFRESH_TOKEN", "").strip()
            or self.db.get_runtime_kv("x_access_token", "").strip()
        )
        if has_x_oauth1 or has_x_oauth2:
            active.append("twitter")
        if os.environ.get("LINKEDIN_ACCESS_TOKEN", "").strip() and os.environ.get("LINKEDIN_AUTHOR_URN", "").strip():
            active.append("linkedin")
        if os.environ.get("WHATSAPP_WEBHOOK_URL", "").strip():
            active.append("whatsapp")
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
        video_path: Optional[str] = None,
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
                elif p == "tiktok":
                    res = self._post_tiktok(title, text, target_url, image_path, image_url, video_path)
                elif p == "bluesky":
                    res = self._post_bluesky(title, text, target_url, image_path)
                elif p == "instagram":
                    res = self._post_instagram(title, text, image_url)
                elif p == "threads":
                    res = self._post_threads(title, text, target_url, image_url)
                elif p == "facebook":
                    res = self._post_facebook(title, text, target_url, image_url)
                elif p == "pinterest":
                    res = self._post_pinterest(title, text, target_url, image_url)
                elif p in ("twitter", "x"):
                    res = self._post_x_twitter(title, text, target_url)
                elif p == "linkedin":
                    res = self._post_linkedin(title, text, target_url)
                elif p == "whatsapp":
                    res = self._post_whatsapp_bridge(title, text, target_url, image_url)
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
        self, title: str, text: str, target_url: str, image_path: Optional[str], image_url: str, pin_post: bool, cta_label: str
    ) -> Dict[str, Any]:
        tok = self.settings.telegram_bot_token
        cid = self.settings.telegram_channel_id
        if not tok or not cid:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "TELEGRAM_CHANNEL_ID belum diisi"}

        api = f"https://api.telegram.org/bot{tok}"
        caption = f"<b>{title}</b>\n\n{text}"
        reply_markup = {"inline_keyboard": [[{"text": cta_label, "url": target_url}]]} if target_url else None

        if image_path and os.path.exists(image_path):
            with open(image_path, "rb") as fh:
                payload: Dict[str, Any] = {"chat_id": cid, "caption": caption[:1020], "parse_mode": "HTML"}
                if reply_markup:
                    payload["reply_markup"] = json.dumps(reply_markup)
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
            r = requests.post(f"https://api.telegram.org/bot{tok}/unpinChatMessage", json={"chat_id": cid, "message_id": int(message_id)}, timeout=10)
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
            "color": 0x2563EB,
            "footer": {"text": f"{self.settings.brand_name} Studio • Verified Ads Network"},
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

    def _post_bluesky(self, title: str, text: str, target_url: str, image_path: Optional[str] = None) -> Dict[str, Any]:
        handle = self.settings.bluesky_handle
        app_pw = self.settings.bluesky_app_password
        if not handle or not app_pw:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "BLUESKY_HANDLE/APP_PASSWORD belum diisi"}
        sess = requests.post(
            "https://bsky.social/xrpc/com.atproto.server.createSession",
            json={"identifier": handle, "password": app_pw},
            timeout=15,
        ).json()
        jwt, did = sess.get("accessJwt"), sess.get("did")
        if not jwt or not did:
            return {"ok": False, "status": "FAILED", "error": str(sess.get("message") or sess)}

        embed_obj = None
        if image_path and os.path.exists(image_path) and os.path.getsize(image_path) < 950_000:
            try:
                mime = "image/jpeg" if image_path.lower().endswith((".jpg", ".jpeg")) else "image/png"
                with open(image_path, "rb") as fh:
                    up = requests.post(
                        "https://bsky.social/xrpc/com.atproto.repo.uploadBlob",
                        headers={"Authorization": f"Bearer {jwt}", "Content-Type": mime},
                        data=fh.read(),
                        timeout=20,
                    ).json()
                if up.get("blob"):
                    embed_obj = {"$type": "app.bsky.embed.images", "images": [{"alt": title[:120], "image": up["blob"]}]}
            except Exception:
                pass

        body = self._plain_text(f"{title}\n{text}")
        if target_url:
            body = f"{body[:235]}\n{target_url}"
        record: Dict[str, Any] = {
            "$type": "app.bsky.feed.post",
            "text": body[:298],
            "createdAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        }
        if embed_obj:
            record["embed"] = embed_obj
        r = requests.post(
            "https://bsky.social/xrpc/com.atproto.repo.createRecord",
            headers={"Authorization": f"Bearer {jwt}"},
            json={"repo": did, "collection": "app.bsky.feed.post", "record": record},
            timeout=15,
        ).json()
        if r.get("uri"):
            return {"ok": True, "status": "SENT", "external_id": r["uri"]}
        return {"ok": False, "status": "FAILED", "error": str(r)}

    @staticmethod
    def _plain_text(txt: str) -> str:
        s = re.sub(r"<[^>]+>", "", str(txt or ""))
        return re.sub(r"\n{3,}", "\n\n", s).strip()

    @staticmethod
    def _resolve_public_jpeg_url(image_url: str, title: str = "", text: str = "") -> str:
        """Instagram Graph API (Make.com) strictly requires a public HTTPS JPEG (rejects .webp & 404 local /media)."""
        u = str(image_url or "").strip()
        if u.startswith("https://") and "/media/" not in u and not u.lower().endswith(".webp"):
            if u.lower().endswith((".jpg", ".jpeg", ".png")):
                return u
        blob = f"{u} {title} {text}".lower()
        if any(k in blob for k in ("sultan", "all-access", "bundle", "fresh drop", "bulanan")):
            slug = "promo_sultan.jpg"
        elif any(k in blob for k in ("ramadhan", "lebaran", "hampers", "idul")):
            slug = "promo_ramadhan.jpg"
        elif any(k in blob for k in ("esport", "mlbb", "turnamen", "valorant", "free fire")):
            slug = "promo_esports.jpg"
        elif any(k in blob for k in ("umkm", "kopi", "cafe", "kuliner", "shopee", "flash sale")):
            slug = "promo_umkm.jpg"
        elif any(k in blob for k in ("tahun baru", "newyear", "2027")):
            slug = "promo_newyear.jpg"
        else:
            slug = "promo_launch.jpg"
        return f"https://kazeplay.vercel.app/assets/social/{slug}"

    def _post_via_make_webhook(self, platform: str, title: str, text: str, target_url: str, image_url: str) -> Dict[str, Any]:
        hook = self.settings.make_social_webhook_url
        if not hook:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "MAKE_SOCIAL_WEBHOOK_URL belum diisi"}
        clean_title = self._plain_text(title)[:180]
        clean_text = self._plain_text(text)[:1800]
        caption = f"{clean_title}\n\n{clean_text}" + (f"\n\n👉 {target_url}" if target_url else "")
        pub_jpg = self._resolve_public_jpeg_url(image_url, clean_title, clean_text)
        r = requests.post(
            hook,
            json={
                "source": "kazeplay",
                "platform": platform,
                "title": clean_title,
                "text": clean_text,
                "caption": caption[:2100],
                "target_url": target_url,
                "image_url": pub_jpg,
            },
            timeout=15,
        )
        if 200 <= r.status_code < 300:
            return {"ok": True, "status": "SENT", "external_id": f"make:{platform}:{r.status_code}"}
        return {"ok": False, "status": "FAILED", "error": f"Make HTTP {r.status_code}: {r.text[:140]}"}

    def _buffer_upload_asset(self, file_path: str, mime_type: str) -> Optional[str]:
        """Upload local MP4/JPEG/PNG to Buffer via official tus 1.0.0 protocol and return AssetId."""
        key = self.settings.buffer_api_key
        org = self.settings.buffer_org_id
        if not key or not org or not file_path or not os.path.exists(file_path):
            return None
        with open(file_path, "rb") as fh:
            raw = fh.read()
        org_b64 = base64.b64encode(org.encode("utf-8")).decode("ascii")
        fn_b64 = base64.b64encode(os.path.basename(file_path).encode("utf-8")).decode("ascii")
        ft_b64 = base64.b64encode(mime_type.encode("utf-8")).decode("ascii")
        meta = f"organizationId {org_b64},filename {fn_b64},filetype {ft_b64}"
        r1 = requests.post(
            "https://uploads.buffer.com/uploads",
            headers={
                "Authorization": f"Bearer {key}",
                "Tus-Resumable": "1.0.0",
                "Upload-Length": str(len(raw)),
                "Upload-Metadata": meta,
            },
            timeout=30,
        )
        loc = r1.headers.get("Location")
        if r1.status_code not in (200, 201) or not loc:
            logger.warning("Buffer tus init failed HTTP %s: %s", r1.status_code, r1.text[:180])
            return None
        if loc.startswith("/"):
            loc = "https://uploads.buffer.com" + loc
        r2 = requests.patch(
            loc,
            headers={
                "Authorization": f"Bearer {key}",
                "Tus-Resumable": "1.0.0",
                "Upload-Offset": "0",
                "Content-Type": "application/offset+octet-stream",
            },
            data=raw,
            timeout=90,
        )
        if r2.status_code not in (200, 201, 204):
            logger.warning("Buffer tus upload failed HTTP %s: %s", r2.status_code, r2.text[:180])
            return None
        try:
            j = r2.json()
            return str(j.get("id") or (j.get("data") or {}).get("id") or "")
        except Exception:
            return r2.headers.get("Buffer-Asset-Id") or loc.rstrip("/").split("/")[-1]

    def _post_tiktok(
        self,
        title: str,
        text: str,
        target_url: str,
        image_path: Optional[str] = None,
        image_url: str = "",
        video_path: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Auto-render 9:16 HD MP4 video (with synth music) and publish directly to TikTok via Buffer 2026 GraphQL API!"""
        key = self.settings.buffer_api_key
        org = self.settings.buffer_org_id
        ch = self.settings.buffer_tiktok_channel_id
        if not key or not org or not ch:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "BUFFER_API_KEY / BUFFER_ORG_ID / BUFFER_TIKTOK_CHANNEL_ID belum diisi"}

        vid_file = video_path if (video_path and os.path.exists(video_path)) else None
        if not vid_file:
            try:
                from core.video_factory import generate_vertical_promo_video

                vres = generate_vertical_promo_video(
                    sku="PACK_SULTAN_ALL_ACCESS",
                    prod={"sku": "PACK_SULTAN_ALL_ACCESS", "name": self._plain_text(title)[:60], "price_idr": 19000, "accent_color": "#F59E0B"},
                    custom_hook=self._plain_text(title)[:32] or "KAZEPLAY STUDIO PRO!",
                )
                if vres.get("ok") and vres.get("video_path"):
                    vid_file = vres["video_path"]
            except Exception as exc:
                logger.warning("TikTok auto-video render fallback: %s", exc)

        assets_payload: List[Dict[str, Any]] = []
        if vid_file:
            aid = self._buffer_upload_asset(vid_file, "video/mp4")
            if aid:
                assets_payload.append({"video": {"id": aid, "metadata": {"thumbnailOffset": 1500}}})
        if not assets_payload and image_path and os.path.exists(image_path):
            mime = "image/jpeg" if image_path.lower().endswith((".jpg", ".jpeg")) else "image/png"
            aid = self._buffer_upload_asset(image_path, mime)
            if aid:
                assets_payload.append({"image": {"id": aid}})
        if not assets_payload:
            return {"ok": False, "status": "FAILED", "error": "Gagal upload video/foto ke Buffer (pastikan ffmpeg terpasang)"}

        clean_title = self._plain_text(title)[:120]
        clean_text = self._plain_text(text)[:1400]
        caption = f"🔥 {clean_title}\n\n{clean_text}" + (f"\n\n👉 {target_url}" if target_url else "") + "\n#kazeplay #templatecanva #umkmindonesia #fyp"
        mutation = (
            "mutation CreateTikTok($input: CreatePostInput!) {"
            "  createPost(input: $input) {"
            "    ... on PostActionSuccess { post { id status } }"
            "    ... on MutationError { message }"
            "  }"
            "}"
        )
        r = requests.post(
            "https://api.buffer.com",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json={
                "query": mutation,
                "variables": {
                    "input": {
                        "channelId": ch,
                        "text": caption[:2100],
                        "schedulingType": "automatic",
                        "mode": "shareNow",
                        "needsApproval": False,
                        "assets": assets_payload,
                        "metadata": {"tiktok": {"isBrandedContent": False}},
                    }
                },
            },
            timeout=30,
        ).json()
        cp = (r.get("data") or {}).get("createPost") or {}
        post_obj = cp.get("post") if isinstance(cp, dict) else None
        if post_obj and post_obj.get("id"):
            return {"ok": True, "status": "SENT", "external_id": f"buffer:tiktok:{post_obj['id']}"}
        return {"ok": False, "status": "FAILED", "error": str(cp.get("message") or r)[:220]}

    def _post_instagram(self, title: str, text: str, image_url: str) -> Dict[str, Any]:
        uid, tok = self.settings.ig_user_id, self.settings.ig_access_token
        if (not uid or not tok) and self.settings.make_social_webhook_url:
            return self._post_via_make_webhook("instagram", title, text, self.settings.public_base_url, image_url)
        if not uid or not tok:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "IG_USER_ID/IG_ACCESS_TOKEN atau MAKE_SOCIAL_WEBHOOK_URL belum diisi"}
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
        return {"ok": True, "status": "SENT", "external_id": str(p_res["id"])} if p_res.get("id") else {"ok": False, "status": "FAILED", "error": str(p_res)}

    def _post_threads(self, title: str, text: str, target_url: str, image_url: str) -> Dict[str, Any]:
        uid, tok = self.settings.threads_user_id, self.settings.threads_access_token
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
        return {"ok": True, "status": "SENT", "external_id": str(p_res["id"])} if p_res.get("id") else {"ok": False, "status": "FAILED", "error": str(p_res)}

    def _post_facebook(self, title: str, text: str, target_url: str, image_url: str = "") -> Dict[str, Any]:
        pid, tok = self.settings.fb_page_id, self.settings.fb_access_token
        if (not pid or not tok) and self.settings.make_social_webhook_url:
            return self._post_via_make_webhook("facebook", title, text, target_url, image_url)
        if not pid or not tok:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "FB_PAGE_ID/FB_ACCESS_TOKEN atau MAKE_SOCIAL_WEBHOOK_URL belum diisi"}
        if image_url and image_url.startswith("https://"):
            r = requests.post(
                f"https://graph.facebook.com/v21.0/{pid}/photos",
                data={"url": image_url, "caption": f"{title}\n\n{text}\n{target_url}", "access_token": tok},
                timeout=20,
            ).json()
        else:
            payload: Dict[str, Any] = {"message": f"{title}\n\n{text}", "access_token": tok}
            if target_url:
                payload["link"] = target_url
            r = requests.post(f"https://graph.facebook.com/v21.0/{pid}/feed", data=payload, timeout=20).json()
        return {"ok": True, "status": "SENT", "external_id": str(r["id"])} if r.get("id") else {"ok": False, "status": "FAILED", "error": str(r)}

    def _post_pinterest(self, title: str, text: str, target_url: str, image_url: str) -> Dict[str, Any]:
        tok, bid = self.settings.pinterest_access_token, self.settings.pinterest_board_id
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
        return {"ok": True, "status": "SENT", "external_id": str(r["id"])} if r.get("id") else {"ok": False, "status": "FAILED", "error": str(r)}

    @staticmethod
    def _oauth1_header(
        method: str,
        url: str,
        api_key: str,
        api_secret: str,
        access_token: str,
        access_token_secret: str,
    ) -> str:
        """Pure-stdlib RFC 5849 OAuth 1.0a HMAC-SHA1 Authorization header (zero extra Termux deps)."""
        def _pct(v: str) -> str:
            return quote(str(v), safe="")

        parts = urlsplit(url)
        base_url = urlunsplit((parts.scheme.lower(), parts.netloc.lower(), parts.path, "", ""))
        oauth_params = {
            "oauth_consumer_key": api_key,
            "oauth_nonce": secrets.token_hex(16),
            "oauth_signature_method": "HMAC-SHA1",
            "oauth_timestamp": str(int(time.time())),
            "oauth_token": access_token,
            "oauth_version": "1.0",
        }
        sig_pairs = [(_pct(k), _pct(v)) for k, v in parse_qsl(parts.query, keep_blank_values=True)]
        sig_pairs.extend((_pct(k), _pct(v)) for k, v in oauth_params.items())
        sig_pairs.sort()
        param_str = "&".join(f"{k}={v}" for k, v in sig_pairs)
        base_str = f"{method.upper()}&{_pct(base_url)}&{_pct(param_str)}"
        signing_key = f"{_pct(api_secret)}&{_pct(access_token_secret)}"
        digest = hmac.new(signing_key.encode("utf-8"), base_str.encode("utf-8"), hashlib.sha1).digest()
        oauth_params["oauth_signature"] = base64.b64encode(digest).decode("utf-8")
        return "OAuth " + ", ".join(f'{_pct(k)}="{_pct(v)}"' for k, v in sorted(oauth_params.items()))

    def _get_x_oauth2_tokens(self) -> tuple[str, str]:
        """Load active OAuth 2.0 (access, refresh) tokens, respecting fresh .env overrides and SQLite rotation."""
        env_acc = os.environ.get("X_BEARER_USER_TOKEN", "").strip()
        env_ref = os.environ.get("X_REFRESH_TOKEN", "").strip()
        seed_ref = self.db.get_runtime_kv("x_seed_refresh_token", "").strip()
        if env_ref and env_ref != seed_ref:
            self.db.set_runtime_kv("x_seed_refresh_token", env_ref)
            if env_acc:
                self.db.set_runtime_kv("x_access_token", env_acc)
            self.db.set_runtime_kv("x_refresh_token", env_ref)
            return env_acc, env_ref
        db_acc = self.db.get_runtime_kv("x_access_token", "").strip() or env_acc
        db_ref = self.db.get_runtime_kv("x_refresh_token", "").strip() or env_ref
        return db_acc, db_ref

    def _refresh_x_oauth2_token(self, refresh_token: str) -> Optional[str]:
        """Auto-rotate X OAuth 2.0 token via offline.access so Termux posts 24/7 without manual re-login."""
        cid = os.environ.get("X_CLIENT_ID", "").strip()
        csec = os.environ.get("X_CLIENT_SECRET", "").strip()
        if not refresh_token or not cid:
            return None
        headers = {"Content-Type": "application/x-www-form-urlencoded"}
        form: Dict[str, str] = {"grant_type": "refresh_token", "refresh_token": refresh_token}
        if csec:
            basic = base64.b64encode(f"{cid}:{csec}".encode("utf-8")).decode("utf-8")
            headers["Authorization"] = f"Basic {basic}"
        else:
            form["client_id"] = cid
        resp = requests.post("https://api.x.com/2/oauth2/token", headers=headers, data=form, timeout=15)
        if resp.status_code != 200:
            logger.warning("X OAuth2 refresh failed HTTP %s: %s", resp.status_code, resp.text[:180])
            return None
        data = resp.json()
        new_acc = str(data.get("access_token") or "").strip()
        new_ref = str(data.get("refresh_token") or "").strip()
        if new_acc:
            self.db.set_runtime_kv("x_access_token", new_acc)
            os.environ["X_BEARER_USER_TOKEN"] = new_acc
        if new_ref:
            self.db.set_runtime_kv("x_refresh_token", new_ref)
        return new_acc or None

    def _post_x_twitter(self, title: str, text: str, target_url: str) -> Dict[str, Any]:
        api_key = os.environ.get("X_API_KEY", "").strip()
        api_secret = os.environ.get("X_API_SECRET", "").strip()
        acc_tok = os.environ.get("X_ACCESS_TOKEN", "").strip()
        acc_sec = os.environ.get("X_ACCESS_TOKEN_SECRET", "").strip()

        endpoint = "https://api.x.com/2/tweets"
        tweet = self._plain_text(f"{title}\n{text}")
        if target_url:
            tweet = f"{tweet[:235]}\n{target_url}"
        body = {"text": tweet[:278]}

        if api_key and api_secret and acc_tok and acc_sec:
            auth_header = self._oauth1_header("POST", endpoint, api_key, api_secret, acc_tok, acc_sec)
            resp = requests.post(
                endpoint,
                headers={"Authorization": auth_header, "Content-Type": "application/json"},
                json=body,
                timeout=15,
            )
            r = resp.json() if resp.content else {}
            tid = (r.get("data") or {}).get("id")
            return {"ok": True, "status": "SENT", "external_id": str(tid)} if tid else {"ok": False, "status": "FAILED", "error": str(r)}

        bearer_tok, refresh_tok = self._get_x_oauth2_tokens()
        if not bearer_tok and refresh_tok:
            bearer_tok = self._refresh_x_oauth2_token(refresh_tok) or ""
        if not bearer_tok:
            return {
                "ok": False,
                "status": "NOT_CONFIGURED",
                "error": "Isi X_BEARER_USER_TOKEN + X_REFRESH_TOKEN (atau X_ACCESS_TOKEN)",
            }

        resp = requests.post(
            endpoint,
            headers={"Authorization": f"Bearer {bearer_tok}", "Content-Type": "application/json"},
            json=body,
            timeout=15,
        )
        if resp.status_code == 401 and refresh_tok:
            fresh_tok = self._refresh_x_oauth2_token(refresh_tok)
            if fresh_tok:
                resp = requests.post(
                    endpoint,
                    headers={"Authorization": f"Bearer {fresh_tok}", "Content-Type": "application/json"},
                    json=body,
                    timeout=15,
                )
        r = resp.json() if resp.content else {}
        tid = (r.get("data") or {}).get("id")
        return {"ok": True, "status": "SENT", "external_id": str(tid)} if tid else {"ok": False, "status": "FAILED", "error": str(r)}

    def _post_linkedin(self, title: str, text: str, target_url: str) -> Dict[str, Any]:
        tok = os.environ.get("LINKEDIN_ACCESS_TOKEN", "").strip()
        urn = os.environ.get("LINKEDIN_AUTHOR_URN", "").strip()
        if not tok or not urn:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "LINKEDIN_ACCESS_TOKEN/AUTHOR_URN belum diisi"}
        r = requests.post(
            "https://api.linkedin.com/v2/ugcPosts",
            headers={"Authorization": f"Bearer {tok}", "X-Restli-Protocol-Version": "2.0.0", "Content-Type": "application/json"},
            json={
                "author": urn,
                "lifecycleState": "PUBLISHED",
                "specificContent": {
                    "com.linkedin.ugc.ShareContent": {
                        "shareCommentary": {"text": f"{title}\n\n{text}\n{target_url}"[:2800]},
                        "shareMediaCategory": "NONE",
                    }
                },
                "visibility": {"com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"},
            },
            timeout=15,
        )
        return {"ok": r.status_code in (200, 201), "status": "SENT" if r.status_code in (200, 201) else "FAILED", "external_id": r.headers.get("x-restli-id", ""), "error": "" if r.status_code in (200, 201) else r.text[:160]}

    def _post_whatsapp_bridge(self, title: str, text: str, target_url: str, image_url: str) -> Dict[str, Any]:
        hook = os.environ.get("WHATSAPP_WEBHOOK_URL", "").strip()
        if not hook:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "WHATSAPP_WEBHOOK_URL belum diisi"}
        tok = os.environ.get("WHATSAPP_WEBHOOK_TOKEN", "").strip()
        headers = {"Content-Type": "application/json"}
        if tok:
            headers["Authorization"] = tok
        r = requests.post(
            hook,
            headers=headers,
            json={"target": os.environ.get("WHATSAPP_CHANNEL_TARGET", ""), "message": f"*{title}*\n\n{text}\n{target_url}", "url": image_url},
            timeout=15,
        )
        return {"ok": r.status_code in (200, 201, 204), "status": "SENT" if r.status_code in (200, 201, 204) else "FAILED", "error": "" if r.status_code < 300 else r.text[:160]}
