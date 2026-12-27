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
import html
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
        self._zernio_cache: Dict[str, str] = {}
        self._zernio_cache_ts: float = 0.0
        self._buffer_ch_cache: Dict[str, str] = {}
        self._buffer_ch_cache_ts: float = 0.0

    def _get_buffer_channels(self, force: bool = False) -> Dict[str, str]:
        """Auto-discover connected channels (instagram, tiktok, twitter, etc.) on the configured Buffer organization."""
        key = self.settings.buffer_api_key
        org = self.settings.buffer_org_id
        if not key or not org:
            return {}
        now = time.time()
        if not force and self._buffer_ch_cache and (now - self._buffer_ch_cache_ts) < 600:
            return dict(self._buffer_ch_cache)
        try:
            r = requests.post(
                "https://api.buffer.com",
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                json={
                    "query": "query($oid: OrganizationId!) { channels(input: { organizationId: $oid }) { id service name } }",
                    "variables": {"oid": org},
                },
                timeout=12,
            )
            if r.ok:
                chs = ((r.json() or {}).get("data") or {}).get("channels") or []
                mapped: Dict[str, str] = {}
                for c in chs:
                    if not isinstance(c, dict):
                        continue
                    svc = str(c.get("service") or "").lower().strip()
                    cid = str(c.get("id") or "").strip()
                    if svc and cid and svc not in mapped:
                        mapped[svc] = cid
                self._buffer_ch_cache = mapped
                self._buffer_ch_cache_ts = now
                return dict(mapped)
        except Exception as exc:
            logger.debug("Buffer channel auto-discovery skipped: %s", exc)
        return dict(self._buffer_ch_cache)

    def _zernio_key(self) -> str:
        return (self.settings.zernio_api_key or os.environ.get("ZERNIO_API_KEY", "")).strip()

    def _get_zernio_accounts(self, force: bool = False) -> Dict[str, str]:
        """Auto-discover active Zernio social accounts (platform -> accountId), cached 10 minutes."""
        key = self._zernio_key()
        if not key:
            return {}
        now = time.time()
        if not force and self._zernio_cache and (now - self._zernio_cache_ts) < 600:
            return dict(self._zernio_cache)
        try:
            r = requests.get(
                "https://zernio.com/api/v1/accounts",
                headers={"Authorization": f"Bearer {key}", "User-Agent": "KazePlay/1.0"},
                timeout=12,
            )
            if r.ok:
                accs = (r.json() or {}).get("accounts") or []
                mapped: Dict[str, str] = {}
                for a in accs:
                    if not isinstance(a, dict) or a.get("isActive") is False:
                        continue
                    plat = str(a.get("platform") or "").lower().strip()
                    aid = str(a.get("_id") or a.get("id") or "").strip()
                    if plat and aid and plat not in mapped:
                        mapped[plat] = aid
                self._zernio_cache = mapped
                self._zernio_cache_ts = now
                return dict(mapped)
        except Exception as exc:
            logger.debug("Zernio accounts fetch skipped: %s", exc)
        return dict(self._zernio_cache)

    def _zernio_upload_media(self, file_path: str, content_type: str) -> Optional[str]:
        """Upload local MP4/JPEG/PNG to Zernio via official 2-step presigned URL and return publicUrl."""
        key = self._zernio_key()
        if not key or not file_path or not os.path.exists(file_path):
            return None
        try:
            r1 = requests.post(
                "https://zernio.com/api/v1/media/presign",
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                json={"filename": os.path.basename(file_path), "contentType": content_type},
                timeout=20,
            )
            if not r1.ok:
                logger.warning("Zernio presign HTTP %s: %s", r1.status_code, r1.text[:160])
                return None
            j = r1.json() or {}
            up_url = str(j.get("uploadUrl") or "").strip()
            pub_url = str(j.get("publicUrl") or "").strip()
            if not up_url or not pub_url:
                return None
            with open(file_path, "rb") as fh:
                r2 = requests.put(up_url, headers={"Content-Type": content_type}, data=fh, timeout=90)
            if 200 <= r2.status_code < 300:
                return pub_url
            logger.warning("Zernio media PUT HTTP %s: %s", r2.status_code, r2.text[:160])
        except Exception as exc:
            logger.warning("Zernio media upload error: %s", exc)
        return None

    def _post_via_zernio(
        self,
        platform: str,
        title: str,
        text: str,
        target_url: str = "",
        image_path: Optional[str] = None,
        image_url: str = "",
        video_path: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        """Publish text + HD MP4 video / image to any connected Zernio social platform."""
        key = self._zernio_key()
        if not key:
            return None
        accs = self._get_zernio_accounts()
        acc_id = accs.get(platform.lower())
        if not acc_id:
            return None

        clean_t = self._plain_text(title)[:180]
        clean_b = self._plain_text(text)[:2200]
        plat_l = platform.lower()
        plat_tags = ""
        if "#kazeplay" not in clean_b.lower():
            if plat_l == "linkedin":
                plat_tags = "\n\n#BrandingIndonesia #DesignSystems #UMKMNaikKelas #CreativeAgency #Marketing2027 #KazePlay"
            elif plat_l == "facebook":
                plat_tags = "\n\n#KazePlay #UMKMIndonesia #DesainEditorial #TahunBaru2027 #BrandLokal"
            elif plat_l == "instagram":
                plat_tags = "\n\n#KazePlay #DesainEditorial #UMKMIndonesia #BrandLokal #TanpaCanvaPro #TahunBaru2027"
        caption = f"{clean_t}\n\n{clean_b}" + (f"\n\n👉 {target_url}" if target_url else "") + plat_tags

        media_items: List[Dict[str, str]] = []
        if video_path and os.path.exists(video_path):
            v_url = self._zernio_upload_media(video_path, "video/mp4")
            if v_url:
                media_items.append({"type": "video", "url": v_url})
        if not media_items and image_path and os.path.exists(image_path):
            mime = "image/jpeg" if image_path.lower().endswith((".jpg", ".jpeg")) else "image/png"
            i_url = self._zernio_upload_media(image_path, mime)
            if i_url:
                media_items.append({"type": "image", "url": i_url})
        if not media_items and image_url:
            pub_jpg = self._resolve_public_jpeg_url(image_url, clean_t, clean_b)
            if pub_jpg.startswith("https://"):
                media_items.append({"type": "image", "url": pub_jpg})

        payload: Dict[str, Any] = {
            "content": caption[:2800],
            "platforms": [{"platform": platform.lower(), "accountId": acc_id}],
            "publishNow": True,
        }
        if media_items:
            payload["mediaItems"] = media_items

        r = requests.post(
            "https://zernio.com/api/v1/posts",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json=payload,
            timeout=45,
        )
        j = r.json() if r.content else {}
        if 200 <= r.status_code < 300:
            post_obj = j.get("post") if isinstance(j, dict) else None
            pid = str((post_obj or {}).get("_id") or (post_obj or {}).get("id") or j.get("id") or r.status_code)
            return {"ok": True, "status": "SENT", "external_id": f"zernio:{platform}:{pid}"}
        err_msg = str(j.get("error") or j.get("message") or r.text)[:220]
        # Auto-fallback to HD image if platform (e.g. Instagram) rejects video aspect/format
        if media_items and media_items[0].get("type") == "video":
            fallback_img = ""
            if image_path and os.path.exists(image_path):
                mime = "image/jpeg" if image_path.lower().endswith((".jpg", ".jpeg")) else "image/png"
                fallback_img = self._zernio_upload_media(image_path, mime) or ""
            if not fallback_img and image_url:
                cand = self._resolve_public_jpeg_url(image_url, clean_t, clean_b)
                if cand.startswith("https://"):
                    fallback_img = cand
            if fallback_img:
                payload_img = {**payload, "mediaItems": [{"type": "image", "url": fallback_img}]}
                r2 = requests.post(
                    "https://zernio.com/api/v1/posts",
                    headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                    json=payload_img,
                    timeout=45,
                )
                j2 = r2.json() if r2.content else {}
                if 200 <= r2.status_code < 300:
                    post_obj2 = j2.get("post") if isinstance(j2, dict) else None
                    pid2 = str((post_obj2 or {}).get("_id") or (post_obj2 or {}).get("id") or j2.get("id") or r2.status_code)
                    return {"ok": True, "status": "SENT", "external_id": f"zernio:{platform}:img:{pid2}"}
        logger.warning("Zernio %s post HTTP %s: %s", platform, r.status_code, err_msg)
        return {"ok": False, "status": "FAILED", "error": f"Zernio {platform} HTTP {r.status_code}: {err_msg}"}

    def connected_platforms(self) -> List[str]:
        active: List[str] = []
        zernio_accs = self._get_zernio_accounts()
        buf_chs = self._get_buffer_channels()
        if self.settings.telegram_bot_token and self.settings.telegram_channel_id:
            active.append("telegram")
        if self.settings.discord_webhook_urls:
            active.append("discord")
        if self.settings.bluesky_handle and self.settings.bluesky_app_password:
            active.append("bluesky")
        has_ig_buffer = bool(
            self.settings.buffer_api_key
            and self.settings.buffer_org_id
            and (os.environ.get("BUFFER_INSTAGRAM_CHANNEL_ID", "").strip() or buf_chs.get("instagram"))
        )
        if has_ig_buffer or ("instagram" in zernio_accs) or (self.settings.ig_user_id and self.settings.ig_access_token):
            active.append("instagram")
        elif self.settings.make_social_webhook_url:
            active.append("instagram")
        if ("threads" in zernio_accs) or buf_chs.get("threads") or (self.settings.threads_user_id and self.settings.threads_access_token):
            active.append("threads")
        has_fb_buffer = bool(
            self.settings.buffer_api_key
            and self.settings.buffer_org_id
            and (os.environ.get("BUFFER_FACEBOOK_CHANNEL_ID", "").strip() or buf_chs.get("facebook"))
        )
        if ("facebook" in zernio_accs) or has_fb_buffer or (self.settings.fb_page_id and self.settings.fb_access_token) or self.settings.fb_access_token:
            active.append("facebook")
        elif self.settings.make_social_webhook_url:
            active.append("facebook")
        if ("tiktok" in zernio_accs) or (self.settings.buffer_api_key and self.settings.buffer_org_id and (self.settings.buffer_tiktok_channel_id or buf_chs.get("tiktok"))):
            active.append("tiktok")
        if ("pinterest" in zernio_accs) or (self.settings.pinterest_access_token and self.settings.pinterest_board_id):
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
        has_x_buffer = bool(
            self.settings.buffer_api_key and self.settings.buffer_org_id and (self.settings.buffer_x_channel_id or buf_chs.get("twitter"))
        )
        if ("twitter" in zernio_accs) or has_x_buffer or has_x_oauth1 or has_x_oauth2:
            active.append("twitter")
        if ("linkedin" in zernio_accs) or buf_chs.get("linkedin") or (os.environ.get("LINKEDIN_ACCESS_TOKEN", "").strip() and os.environ.get("LINKEDIN_AUTHOR_URN", "").strip()):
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
                    res = self._post_telegram(title, text, target_url, image_path, image_url, pin_telegram, cta_label, video_path)
                elif p == "discord":
                    res = self._post_discord(title, text, target_url, image_url, video_path)
                elif p == "tiktok":
                    res = self._post_tiktok(title, text, target_url, image_path, image_url, video_path)
                elif p == "bluesky":
                    res = self._post_bluesky(title, text, target_url, image_path)
                elif p == "instagram":
                    res = self._post_instagram(title, text, image_url, video_path, image_path)
                elif p == "threads":
                    res = self._post_threads(title, text, target_url, image_url, image_path, video_path)
                elif p == "facebook":
                    res = self._post_facebook(title, text, target_url, image_url, image_path, video_path)
                elif p == "pinterest":
                    res = self._post_pinterest(title, text, target_url, image_url)
                elif p in ("twitter", "x"):
                    res = self._post_x_twitter(title, text, target_url, image_path, video_path)
                elif p == "linkedin":
                    res = self._post_linkedin(title, text, target_url, image_path, image_url, video_path)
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
        self,
        title: str,
        text: str,
        target_url: str,
        image_path: Optional[str],
        image_url: str,
        pin_post: bool,
        cta_label: str,
        video_path: Optional[str] = None,
    ) -> Dict[str, Any]:
        tok = self.settings.telegram_bot_token
        cid = self.settings.telegram_channel_id
        if not tok or not cid:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "TELEGRAM_CHANNEL_ID belum diisi"}

        api = f"https://api.telegram.org/bot{tok}"
        clean_title = self._plain_text(title)[:180]
        clean_body = self._telegram_clean_html(text)
        caption = f"<b>{html.escape(clean_title)}</b>\n\n{clean_body}"
        reply_markup = {"inline_keyboard": [[{"text": self._plain_text(cta_label) or "Buka KazePlay", "url": target_url}]]} if target_url else None

        if video_path and os.path.exists(video_path):
            with open(video_path, "rb") as vfh:
                payload: Dict[str, Any] = {
                    "chat_id": cid,
                    "caption": caption[:1020],
                    "parse_mode": "HTML",
                    "supports_streaming": "true",
                }
                if reply_markup:
                    payload["reply_markup"] = json.dumps(reply_markup)
                r = requests.post(
                    f"{api}/sendVideo",
                    data=payload,
                    files={"video": (os.path.basename(video_path), vfh, "video/mp4")},
                    timeout=60,
                )
        elif image_path and os.path.exists(image_path):
            with open(image_path, "rb") as fh:
                payload = {"chat_id": cid, "caption": caption[:1020], "parse_mode": "HTML"}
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

    def _post_discord(
        self, title: str, text: str, target_url: str, image_url: str, video_path: Optional[str] = None
    ) -> Dict[str, Any]:
        hooks = self.settings.discord_webhook_urls
        if not hooks:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "DISCORD_WEBHOOK_URLS kosong"}
        clean_title = self._plain_text(title)[:240]
        clean_desc = self._discord_markdown(text)[:3800]
        pub_img = self._resolve_public_jpeg_url(image_url, clean_title, clean_desc)
        has_vid = bool(video_path and os.path.exists(video_path) and os.path.getsize(video_path) < 7_500_000)
        embed: Dict[str, Any] = {
            "title": clean_title,
            "description": clean_desc,
            "color": 0x123C2D,
            "footer": {"text": f"{self.settings.brand_name} Editorial & Motion Studio"},
        }
        if target_url:
            embed["url"] = target_url
        if pub_img and not has_vid:
            embed["image"] = {"url": pub_img}
        sent = 0
        last_err = ""
        for url in hooks:
            if has_vid and video_path:
                with open(video_path, "rb") as vf:
                    r = requests.post(
                        url,
                        data={"payload_json": json.dumps({"username": self.settings.brand_name, "embeds": [embed]})},
                        files={"files[0]": (os.path.basename(video_path), vf, "video/mp4")},
                        timeout=45,
                    )
            else:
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
        if image_path and os.path.exists(image_path):
            try:
                raw_img = b""
                mime = "image/jpeg"
                if os.path.getsize(image_path) < 920_000 and image_path.lower().endswith((".jpg", ".jpeg")):
                    with open(image_path, "rb") as fh:
                        raw_img = fh.read()
                else:
                    # Convert/compress to crisp JPEG < 900KB so Bluesky ALWAYS displays the visual!
                    import io
                    from PIL import Image
                    im = Image.open(image_path).convert("RGB")
                    im.thumbnail((1080, 1080), Image.Resampling.LANCZOS)
                    buf = io.BytesIO()
                    im.save(buf, format="JPEG", quality=86, optimize=True)
                    raw_img = buf.getvalue()
                if raw_img and len(raw_img) < 950_000:
                    up = requests.post(
                        "https://bsky.social/xrpc/com.atproto.repo.uploadBlob",
                        headers={"Authorization": f"Bearer {jwt}", "Content-Type": mime},
                        data=raw_img,
                        timeout=20,
                    ).json()
                    if up.get("blob"):
                        embed_obj = {"$type": "app.bsky.embed.images", "images": [{"alt": self._plain_text(title)[:120], "image": up["blob"]}]}
            except Exception:
                pass

        body = self._plain_text(f"{title}\n\n{text}")
        if target_url:
            body = f"{self._smart_trim(body, 232)}\n\n{target_url}"
        record: Dict[str, Any] = {
            "$type": "app.bsky.feed.post",
            "text": self._smart_trim(body, 298),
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
    def _smart_trim(txt: str, max_len: int) -> str:
        s = str(txt or "").strip()
        if len(s) <= max_len:
            return s
        cut = s[: max(10, max_len - 1)].rsplit(" ", 1)[0].rstrip(" ,;:-•\n")
        return (cut or s[: max_len - 1]) + "…"

    @staticmethod
    def _strip_code_artifacts(s: str, keep_slash_cmds: bool = False) -> str:
        """Guarantee ZERO coding artifacts (HTML, entities, backticks, SKUs, bot slash cmds) ever enter public ads."""
        out = html.unescape(str(s or ""))
        out = re.sub(r"```[\s\S]*?```", "", out)
        out = out.replace("`", "")
        out = re.sub(r"\bPACK_[A-Z0-9_]+\b", "KazePlay Studio", out)
        out = re.sub(r"\bSVC_[A-Z0-9_]+\b", "Layanan Pro KazePlay", out)
        if not keep_slash_cmds:
            out = re.sub(r"\(\s*/[a-z_]+\s*\)", "", out, flags=re.I)
            out = re.sub(r"\b(?:klik|ketik)\s+/[a-z_]+!?", "kunjungi kazeplay.vercel.app", out, flags=re.I)
            out = re.sub(r"(?<!\S)/[a-z_]{3,}\b", "", out, flags=re.I)
        out = re.sub(r"[ \t]{2,}", " ", out)
        out = re.sub(r"\n{3,}", "\n\n", out)
        return out.strip()

    @classmethod
    def _plain_text(cls, txt: str) -> str:
        """Pure natural human copy — ZERO HTML tags, ZERO HTML entities, ZERO markdown code, ZERO bot commands."""
        s = re.sub(r"<br\s*/?>", "\n", str(txt or ""), flags=re.I)
        s = re.sub(r"<[^>]+>", "", s)
        return cls._strip_code_artifacts(s, keep_slash_cmds=False)

    @classmethod
    def _discord_markdown(cls, txt: str) -> str:
        """Convert safe emphasis to native Discord Markdown while stripping ALL HTML/code tags."""
        s = str(txt or "")
        s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
        s = re.sub(r"</?(?:b|strong)>", "**", s, flags=re.I)
        s = re.sub(r"</?(?:i|em)>", "*", s, flags=re.I)
        s = re.sub(r"</?code>", "", s, flags=re.I)
        s = re.sub(r"<[^>]+>", "", s)
        return cls._strip_code_artifacts(s, keep_slash_cmds=False)

    @classmethod
    def _telegram_clean_html(cls, txt: str) -> str:
        """Keep clean editorial Telegram bold/italic ONLY — strip <code> tags & internal SKUs."""
        s = str(txt or "")
        s = re.sub(r"</?code>", "", s, flags=re.I)
        s = re.sub(r"\bPACK_[A-Z0-9_]+\b", "KazePlay Studio", s)
        s = re.sub(r"```[\s\S]*?```", "", s)
        s = s.replace("`", "")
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
                from core.video_factory import generate_motion_graphic_ad_video

                vres = generate_motion_graphic_ad_video(
                    title=self._plain_text(title)[:56] or "Butuh desain kelas dunia?",
                    subtitle=self._plain_text(text)[:110],
                    brand="KAZEPLAY",
                    cta="KAZEPLAY.VERCEL.APP",
                    style_preset="newyear_before_after",
                    duration_sec=15.0,
                    aspect="9:16",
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
        tags = "#KazePlay #DesainEditorial #UMKMIndonesia #BrandLokal #TanpaCanvaPro #TahunBaru2027 #FYPIndonesia"
        has_tags = "#kazeplay" in clean_text.lower()
        caption = f"{clean_title}\n\n{clean_text}" + (f"\n\nCoba Starter Rp 0 di {target_url}" if target_url else "") + ("" if has_tags else f"\n\n{tags}")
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

    def _post_instagram(
        self,
        title: str,
        text: str,
        image_url: str,
        video_path: Optional[str] = None,
        image_path: Optional[str] = None,
    ) -> Dict[str, Any]:
        # Priority 1: Zernio Official API (if Instagram is connected on Zernio!)
        z_ig = self._post_via_zernio("instagram", title, text, self.settings.public_base_url, image_path, image_url, video_path)
        if z_ig and z_ig.get("ok"):
            return z_ig
        # Priority 2: Buffer Instagram Channel (auto-discovered from BUFFER_API_KEY + BUFFER_ORG_ID!)
        ig_buf_ch = os.environ.get("BUFFER_INSTAGRAM_CHANNEL_ID", "").strip() or self._get_buffer_channels().get("instagram", "")
        if self.settings.buffer_api_key and self.settings.buffer_org_id and ig_buf_ch:
            clean_ig_body = self._plain_text(text)
            ig_tags = "" if "#kazeplay" in clean_ig_body.lower() else "\n\n💾 Save postingan ini biar gampang ketemu!\n#KazePlay #DesainEditorial #UMKMIndonesia #BrandLokal #TanpaCanvaPro #TahunBaru2027"
            caption = f"{self._plain_text(title)}\n\n{clean_ig_body}{ig_tags}"[:2100]
            mutation = (
                "mutation CreateIG($input: CreatePostInput!) {"
                "  createPost(input: $input) {"
                "    ... on PostActionSuccess { post { id status } }"
                "    ... on MutationError { message }"
                "  }"
                "}"
            )
            attempts: List[tuple[str, List[Dict[str, Any]]]] = []
            if video_path and os.path.exists(video_path):
                aid = self._buffer_upload_asset(video_path, "video/mp4")
                if aid:
                    attempts.append(("reel", [{"video": {"id": aid, "metadata": {"thumbnailOffset": 1500}}}]))
            if image_path and os.path.exists(image_path):
                mime = "image/jpeg" if image_path.lower().endswith((".jpg", ".jpeg")) else "image/png"
                aid = self._buffer_upload_asset(image_path, mime)
                if aid:
                    attempts.append(("post", [{"image": {"id": aid}}]))
            last_buf_err = ""
            for ig_type, assets_payload in attempts:
                rb = requests.post(
                    "https://api.buffer.com",
                    headers={"Authorization": f"Bearer {self.settings.buffer_api_key}", "Content-Type": "application/json"},
                    json={
                        "query": mutation,
                        "variables": {
                            "input": {
                                "channelId": ig_buf_ch,
                                "text": caption,
                                "schedulingType": "automatic",
                                "mode": "shareNow",
                                "needsApproval": False,
                                "assets": assets_payload,
                                "metadata": {"instagram": {"type": ig_type, "shouldShareToFeed": True}},
                            }
                        },
                    },
                    timeout=30,
                ).json()
                cp = (rb.get("data") or {}).get("createPost") or {}
                pobj = cp.get("post") if isinstance(cp, dict) else None
                if pobj and pobj.get("id"):
                    return {"ok": True, "status": "SENT", "external_id": f"buffer:instagram:{ig_type}:{pobj['id']}"}
                last_buf_err = str(cp.get("message") or rb)[:220]
                logger.warning("Buffer IG (%s) failed: %s", ig_type, last_buf_err)
            if last_buf_err:
                return {"ok": False, "status": "FAILED", "error": f"Buffer IG: {last_buf_err}"}
        if z_ig:
            return z_ig
        uid, tok = self.settings.ig_user_id, self.settings.ig_access_token
        if (not uid or not tok) and self.settings.make_social_webhook_url:
            return self._post_via_make_webhook("instagram", title, text, self.settings.public_base_url, image_url)
        if not uid or not tok:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "IG_USER_ID/IG_ACCESS_TOKEN, BUFFER_INSTAGRAM_CHANNEL_ID, atau MAKE_SOCIAL_WEBHOOK_URL belum diisi"}
        pub_img = self._resolve_public_jpeg_url(image_url, title, text)
        if not pub_img.startswith("https://"):
            return {"ok": False, "status": "NEEDS_PUBLIC_HTTPS_IMAGE", "error": "IG Graph API memerlukan image_url HTTPS publik"}
        clean_t = self._plain_text(title)
        clean_b = self._plain_text(text)
        c_res = requests.post(
            f"https://graph.facebook.com/v21.0/{uid}/media",
            data={"image_url": pub_img, "caption": f"{clean_t}\n\n{clean_b}"[:2100], "access_token": tok},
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

    def _post_threads(
        self,
        title: str,
        text: str,
        target_url: str,
        image_url: str,
        image_path: Optional[str] = None,
        video_path: Optional[str] = None,
    ) -> Dict[str, Any]:
        z_th = self._post_via_zernio("threads", title, text, target_url, image_path, image_url, video_path)
        if z_th and z_th.get("ok"):
            return z_th
        uid, tok = self.settings.threads_user_id, self.settings.threads_access_token
        if not uid or not tok:
            return {"ok": False, "status": "NOT_CONFIGURED", "error": "THREADS_USER_ID/THREADS_ACCESS_TOKEN belum diisi"}
        clean_t = self._plain_text(title)
        clean_b = self._plain_text(text)
        msg = f"{clean_t}\n\n{clean_b}" + (f"\n{target_url}" if target_url else "")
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

    def _resolve_facebook_page_credentials(self) -> tuple[str, str]:
        """Auto-exchange Meta User Access Token -> Page Access Token & Page ID via /me/accounts (fixes #200 error!)."""
        pid = (self.settings.fb_page_id or "").strip()
        tok = (self.settings.fb_access_token or "").strip()
        if not tok:
            return "", ""
        cached_pid = self.db.get_runtime_kv("fb_resolved_page_id", "").strip()
        cached_tok = self.db.get_runtime_kv("fb_resolved_page_token", "").strip()
        cached_src = self.db.get_runtime_kv("fb_source_token_hash", "").strip()
        src_hash = hashlib.sha256(tok.encode("utf-8")).hexdigest()[:16]
        if cached_src == src_hash and cached_pid and cached_tok and (not pid or pid == cached_pid):
            return cached_pid, cached_tok
        try:
            r = requests.get(
                "https://graph.facebook.com/v21.0/me/accounts",
                params={"fields": "id,name,access_token", "access_token": tok},
                timeout=15,
            ).json()
            pages = r.get("data") if isinstance(r, dict) else None
            if isinstance(pages, list) and pages:
                chosen = next((pg for pg in pages if pid and str(pg.get("id")) == pid), pages[0])
                rp_id = str(chosen.get("id") or pid)
                rp_tok = str(chosen.get("access_token") or tok)
                if rp_id and rp_tok:
                    self.db.set_runtime_kv("fb_resolved_page_id", rp_id)
                    self.db.set_runtime_kv("fb_resolved_page_token", rp_tok)
                    self.db.set_runtime_kv("fb_source_token_hash", src_hash)
                    return rp_id, rp_tok
        except Exception as exc:
            logger.debug("FB /me/accounts page token auto-resolve skipped: %s", exc)
        return pid, tok

    def _post_facebook(
        self,
        title: str,
        text: str,
        target_url: str,
        image_url: str = "",
        image_path: Optional[str] = None,
        video_path: Optional[str] = None,
    ) -> Dict[str, Any]:
        clean_t = self._plain_text(title)
        clean_b = self._plain_text(text)
        caption = f"{clean_t}\n\n{clean_b}" + (f"\n\n{target_url}" if target_url else "")

        # Priority 1: Zernio Official API (auto-posts Full HD Motion Graphics MP4 + Photos to Facebook Page!)
        z_fb = self._post_via_zernio("facebook", title, text, target_url, image_path, image_url, video_path)
        if z_fb and z_fb.get("ok"):
            return z_fb

        # Priority 2: Buffer Facebook Channel (supports Motion Graphic MP4 Video + Image!)
        fb_buf_ch = os.environ.get("BUFFER_FACEBOOK_CHANNEL_ID", "").strip()
        if self.settings.buffer_api_key and self.settings.buffer_org_id and fb_buf_ch:
            assets_payload: List[Dict[str, Any]] = []
            if video_path and os.path.exists(video_path):
                aid = self._buffer_upload_asset(video_path, "video/mp4")
                if aid:
                    assets_payload.append({"video": {"id": aid}})
            if not assets_payload and image_path and os.path.exists(image_path):
                mime = "image/jpeg" if image_path.lower().endswith((".jpg", ".jpeg")) else "image/png"
                aid = self._buffer_upload_asset(image_path, mime)
                if aid:
                    assets_payload.append({"image": {"id": aid}})
            mutation = (
                "mutation CreateFB($input: CreatePostInput!) {"
                "  createPost(input: $input) {"
                "    ... on PostActionSuccess { post { id status } }"
                "    ... on MutationError { message }"
                "  }"
                "}"
            )
            post_in: Dict[str, Any] = {
                "channelId": fb_buf_ch,
                "text": caption[:2100],
                "schedulingType": "automatic",
                "mode": "shareNow",
                "needsApproval": False,
            }
            if assets_payload:
                post_in["assets"] = assets_payload
            rb = requests.post(
                "https://api.buffer.com",
                headers={"Authorization": f"Bearer {self.settings.buffer_api_key}", "Content-Type": "application/json"},
                json={"query": mutation, "variables": {"input": post_in}},
                timeout=30,
            ).json()
            cp = (rb.get("data") or {}).get("createPost") or {}
            pobj = cp.get("post") if isinstance(cp, dict) else None
            if pobj and pobj.get("id"):
                return {"ok": True, "status": "SENT", "external_id": f"buffer:facebook:{pobj['id']}"}

        # Priority 2: Official Meta Graph API with automatic User->Page Access Token exchange + Video/Photo upload!
        pid, tok = self._resolve_facebook_page_credentials()
        if pid and tok:
            # Prefer Motion Graphics MP4 Video Post directly to Facebook Page!
            if video_path and os.path.exists(video_path):
                try:
                    with open(video_path, "rb") as vf:
                        rv = requests.post(
                            f"https://graph-video.facebook.com/v21.0/{pid}/videos",
                            data={"title": clean_t[:120], "description": caption[:2200], "access_token": tok},
                            files={"source": (os.path.basename(video_path), vf, "video/mp4")},
                            timeout=90,
                        ).json()
                    if rv.get("id"):
                        return {"ok": True, "status": "SENT", "external_id": f"fb_video:{rv['id']}"}
                except Exception as exc:
                    logger.warning("FB video upload fallback to photo: %s", exc)

            # Fallback to verified local JPEG upload or public HTTPS JPEG URL
            if image_path and os.path.exists(image_path):
                try:
                    with open(image_path, "rb") as fh:
                        rp = requests.post(
                            f"https://graph.facebook.com/v21.0/{pid}/photos",
                            data={"caption": caption[:2200], "access_token": tok},
                            files={"source": (os.path.basename(image_path), fh)},
                            timeout=30,
                        ).json()
                    if rp.get("id"):
                        return {"ok": True, "status": "SENT", "external_id": str(rp["id"])}
                except Exception:
                    pass
            pub_jpg = self._resolve_public_jpeg_url(image_url, clean_t, clean_b)
            r = requests.post(
                f"https://graph.facebook.com/v21.0/{pid}/photos",
                data={"url": pub_jpg, "caption": caption[:2200], "access_token": tok},
                timeout=20,
            ).json()
            if r.get("id"):
                return {"ok": True, "status": "SENT", "external_id": str(r["id"])}
            # Final fallback to Make.com webhook if Meta token expired/missing scope
            if self.settings.make_social_webhook_url:
                mk = self._post_via_make_webhook("facebook", title, text, target_url, pub_jpg)
                if mk.get("ok"):
                    return mk
            return {"ok": False, "status": "FAILED", "error": str(r)[:220]}

        # Priority 3: Make.com Webhook
        if self.settings.make_social_webhook_url:
            return self._post_via_make_webhook("facebook", title, text, target_url, image_url)
        return {"ok": False, "status": "NOT_CONFIGURED", "error": "Isi FB_ACCESS_TOKEN (otomatis deteksi Page) atau BUFFER_FACEBOOK_CHANNEL_ID atau MAKE_SOCIAL_WEBHOOK_URL"}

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
                "title": self._plain_text(title)[:95],
                "description": self._plain_text(text)[:490],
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

    def _post_x_twitter(
        self, title: str, text: str, target_url: str, image_path: Optional[str] = None, video_path: Optional[str] = None
    ) -> Dict[str, Any]:
        tweet = self._plain_text(f"{title}\n\n{text}")
        if target_url:
            tweet = f"{self._smart_trim(tweet, 224)}\n\n{target_url}"
        tweet_text = self._smart_trim(tweet, 276)

        # Priority 1: Buffer Free Plan (attaches Motion Graphic MP4 Video first, fallback to image!)
        if self.settings.buffer_api_key and self.settings.buffer_org_id and self.settings.buffer_x_channel_id:
            assets_payload: List[Dict[str, Any]] = []
            if video_path and os.path.exists(video_path):
                aid = self._buffer_upload_asset(video_path, "video/mp4")
                if aid:
                    assets_payload.append({"video": {"id": aid}})
            if not assets_payload and image_path and os.path.exists(image_path):
                mime = "image/jpeg" if image_path.lower().endswith((".jpg", ".jpeg")) else "image/png"
                aid = self._buffer_upload_asset(image_path, mime)
                if aid:
                    assets_payload.append({"image": {"id": aid}})
            mutation = (
                "mutation CreateX($input: CreatePostInput!) {"
                "  createPost(input: $input) {"
                "    ... on PostActionSuccess { post { id status } }"
                "    ... on MutationError { message }"
                "  }"
                "}"
            )
            post_input: Dict[str, Any] = {
                "channelId": self.settings.buffer_x_channel_id,
                "text": tweet_text,
                "schedulingType": "automatic",
                "mode": "shareNow",
                "needsApproval": False,
            }
            if assets_payload:
                post_input["assets"] = assets_payload
            resp_b = requests.post(
                "https://api.buffer.com",
                headers={"Authorization": f"Bearer {self.settings.buffer_api_key}", "Content-Type": "application/json"},
                json={"query": mutation, "variables": {"input": post_input}},
                timeout=30,
            ).json()
            cp = (resp_b.get("data") or {}).get("createPost") or {}
            post_obj = cp.get("post") if isinstance(cp, dict) else None
            if post_obj and post_obj.get("id"):
                return {"ok": True, "status": "SENT", "external_id": f"buffer:twitter:{post_obj['id']}"}
            return {"ok": False, "status": "FAILED", "error": str(cp.get("message") or resp_b)[:220]}

        api_key = os.environ.get("X_API_KEY", "").strip()
        api_secret = os.environ.get("X_API_SECRET", "").strip()
        acc_tok = os.environ.get("X_ACCESS_TOKEN", "").strip()
        acc_sec = os.environ.get("X_ACCESS_TOKEN_SECRET", "").strip()

        endpoint = "https://api.x.com/2/tweets"
        body = {"text": tweet_text}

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

    def _post_linkedin(
        self,
        title: str,
        text: str,
        target_url: str,
        image_path: Optional[str] = None,
        image_url: str = "",
        video_path: Optional[str] = None,
    ) -> Dict[str, Any]:
        # Priority 1: Zernio Official API (supports Full HD Motion Graphics MP4 + Photo + Editorial Text!)
        z_li = self._post_via_zernio("linkedin", title, text, target_url, image_path, image_url, video_path)
        if z_li:
            return z_li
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
                        "shareCommentary": {"text": f"{self._plain_text(title)}\n\n{self._plain_text(text)}\n{target_url}"[:2800]},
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
            json={"target": os.environ.get("WHATSAPP_CHANNEL_TARGET", ""), "message": f"*{self._plain_text(title)}*\n\n{self._plain_text(text)}\n{target_url}", "url": image_url},
            timeout=15,
        )
        return {"ok": r.status_code in (200, 201, 204), "status": "SENT" if r.status_code in (200, 201, 204) else "FAILED", "error": "" if r.status_code < 300 else r.text[:160]}
