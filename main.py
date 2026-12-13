import json
import os
import re
import shutil
import time
import uuid

from astrbot.api import logger
from astrbot.api.event import AstrMessageEvent, filter
from astrbot.api.star import Context, Star, register
from astrbot.api.web import json_response, request
from astrbot.core import sp
from astrbot.core.config.astrbot_config import ASTRBOT_CONFIG_PATH
from astrbot.core.config_bindings import BINDING_KEY
from astrbot.core.session_overrides import get_overrides, update_overrides
from astrbot.core.utils.astrbot_path import (
    get_astrbot_config_path,
    get_astrbot_plugin_data_path,
)

PLUGIN_NAME = "astrbot_plugin_persona_hub"
PERSONA_PATH = "agent.config.persona.persona_id"
STATE_DIR = os.path.join(get_astrbot_plugin_data_path(), PLUGIN_NAME)
os.makedirs(STATE_DIR, exist_ok=True)
STATE_FILE = os.path.join(STATE_DIR, "state.json")
_LEGACY_STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "state.json")
if not os.path.exists(STATE_FILE) and os.path.exists(_LEGACY_STATE):
    try:
        shutil.move(_LEGACY_STATE, STATE_FILE)
    except Exception:
        pass


def _load_state() -> dict:
    try:
        with open(STATE_FILE, encoding="utf-8") as fh:
            data = json.load(fh)
        if isinstance(data, dict):
            data.setdefault("platform_persona", {})
            data.setdefault("platform_profile", {})
            return data
    except Exception:
        pass
    return {"platform_persona": {}, "platform_profile": {}}


def _save_state(state: dict) -> None:
    try:
        with open(STATE_FILE, "w", encoding="utf-8") as fh:
            json.dump(state, fh, ensure_ascii=False, indent=2)
    except Exception as exc:
        logger.warning(f"[persona_hub] save state failed: {exc}")


def _slugify(text: str) -> str:
    text = re.sub(r"[^0-9a-zA-Z\u4e00-\u9fff_-]+", "-", text).strip("-")
    return text[:40] or f"persona-{int(time.time())}"


def _persona_from_conf(cfg) -> str | None:
    try:
        agent = cfg.get("agent", {}) or {}
        runner = agent.get("config", {}) or {}
        if agent.get("runtime") == "astrbot":
            return (runner.get("persona", {}) or {}).get("persona_id")
        return runner.get("persona_id")
    except Exception:
        return None


@register(PLUGIN_NAME, "ryuga", "人格中心：按机器人独立绑定与编辑人格", "1.0.1")
class PersonaHub(Star):
    def __init__(self, context: Context):
        super().__init__(context)
        self.context = context
        context.register_web_api(
            f"/{PLUGIN_NAME}/overview", self.api_overview, ["GET"], "人格总览"
        )
        context.register_web_api(
            f"/{PLUGIN_NAME}/apply", self.api_apply, ["POST"], "绑定人格"
        )
        context.register_web_api(
            f"/{PLUGIN_NAME}/bind_profile", self.api_bind_profile, ["POST"], "绑定配置档案"
        )
        context.register_web_api(
            f"/{PLUGIN_NAME}/profile", self.api_profile_get, ["GET"], "读取配置档案"
        )
        context.register_web_api(
            f"/{PLUGIN_NAME}/profile/save", self.api_profile_save, ["POST"], "保存配置档案"
        )
        context.register_web_api(
            f"/{PLUGIN_NAME}/providers", self.api_providers, ["GET"], "模型列表"
        )
        context.register_web_api(
            f"/{PLUGIN_NAME}/persona/save", self.api_save, ["POST"], "保存人格"
        )
        context.register_web_api(
            f"/{PLUGIN_NAME}/persona/create", self.api_create, ["POST"], "新建人格"
        )
        context.register_web_api(
            f"/{PLUGIN_NAME}/persona/delete", self.api_delete, ["POST"], "删除人格"
        )

    # ---------------- helpers ----------------

    async def _persona_list(self) -> list[dict]:
        personas = await self.context.persona_manager.get_all_personas()
        out = []
        for p in personas:
            prompt = p.system_prompt or ""
            out.append(
                {
                    "persona_id": p.persona_id,
                    "system_prompt": prompt,
                    "length": len(prompt),
                }
            )
        out.sort(key=lambda x: x["persona_id"])
        return out

    def _conf_info(self, umo: str) -> dict:
        try:
            info = self.context.astrbot_config_mgr.get_conf_info(umo)
            return {"id": info.get("id"), "name": info.get("name")}
        except Exception:
            return {"id": "default", "name": "default"}

    def _effective(self, umo: str) -> tuple[str | None, dict]:
        try:
            cfg = self.context.astrbot_config_mgr.get_conf(umo)
            return _persona_from_conf(cfg), self._conf_info(umo)
        except Exception as exc:
            logger.debug(f"[persona_hub] get_conf({umo}) failed: {exc}")
            return None, {"id": "default", "name": "default"}

    async def _chats(self) -> list[dict]:
        convs, _ = await self.context.conversation_manager.get_filtered_conversations(
            page=1, page_size=300, include_history=False
        )
        chats = []
        for conv in convs:
            umo = getattr(conv, "user_id", None) or getattr(conv, "umo", "")
            override = {}
            try:
                override = await get_overrides(umo) or {}
            except Exception:
                pass
            explicit = override.get(PERSONA_PATH)
            effective, profile = self._effective(umo)
            if explicit:
                source = "chat"
                persona_id = explicit
            elif effective:
                source = "profile"
                persona_id = effective
            else:
                source = "default"
                persona_id = getattr(conv, "persona_id", None) or None
            chats.append(
                {
                    "umo": umo,
                    "platform_id": getattr(conv, "platform_id", ""),
                    "title": getattr(conv, "title", "") or "",
                    "persona_id": persona_id,
                    "source": source,
                    "profile_name": profile.get("name") or profile.get("id") or "default",
                }
            )
        chats.sort(key=lambda x: (x["platform_id"], x["umo"]))
        return chats

    # ---------------- APIs ----------------

    async def api_overview(self):
        state = _load_state()
        cfg = self.context.get_config()
        try:
            chats = await self._chats()
        except Exception as exc:
            logger.warning(f"[persona_hub] list conversations failed: {exc}")
            chats = []
        try:
            personas = await self._persona_list()
        except Exception as exc:
            logger.warning(f"[persona_hub] list personas failed: {exc}")
            personas = []

        platforms = []
        for item in cfg.get("platform", []) or []:
            pid = item.get("id") or ""
            probe = next((c["umo"] for c in chats if c["platform_id"] == pid), None)
            if not probe:
                probe = f"{pid}:FriendMessage:probe"
            persona_id, profile = self._effective(probe)
            platforms.append(
                {
                    "id": pid,
                    "type": item.get("type", ""),
                    "enable": bool(item.get("enable", True)),
                    "persona_id": persona_id,
                    "profile_name": profile.get("name") or "default",
                    "profile_id": profile.get("id") or "default",
                }
            )
        profiles = []
        try:
            for info in self.context.astrbot_config_mgr.get_conf_list():
                profiles.append({"id": info.get("id"), "name": info.get("name")})
        except Exception as exc:
            logger.warning(f"[persona_hub] list profiles failed: {exc}")
        return json_response(
            {
                "platforms": platforms,
                "chats": chats,
                "personas": personas,
                "profiles": profiles,
                "platform_persona": state["platform_persona"],
                "platform_profile": state.get("platform_profile", {}),
            }
        )

    async def api_apply(self):
        body = await request.json() or {}
        persona_id = (body.get("persona_id") or "") or None
        umo = (body.get("umo") or "").strip()
        platform_id = (body.get("platform_id") or "").strip()

        if umo:
            await update_overrides(umo, {PERSONA_PATH: persona_id})
            logger.info(f"[persona_hub] {umo} -> {persona_id}")
            return json_response({"ok": True, "scope": "chat", "umo": umo})

        if platform_id:
            state = _load_state()
            if persona_id:
                state["platform_persona"][platform_id] = persona_id
            else:
                state["platform_persona"].pop(platform_id, None)
            _save_state(state)
            try:
                chats = await self._chats()
            except Exception:
                chats = []
            applied = 0
            for chat in chats:
                if chat["platform_id"] != platform_id:
                    continue
                try:
                    await update_overrides(chat["umo"], {PERSONA_PATH: persona_id})
                    applied += 1
                except Exception as exc:
                    logger.warning(f"[persona_hub] apply {chat['umo']} failed: {exc}")
            logger.info(f"[persona_hub] platform {platform_id} -> {persona_id} ({applied})")
            return json_response(
                {"ok": True, "scope": "platform", "platform_id": platform_id, "applied": applied}
            )

        return json_response({"ok": False, "error": "missing umo or platform_id"})

    async def api_bind_profile(self):
        body = await request.json() or {}
        profile_id = (body.get("profile_id") or "").strip() or None
        umo = (body.get("umo") or "").strip()
        platform_id = (body.get("platform_id") or "").strip()

        if umo:
            await update_overrides(umo, {}, profile_id=profile_id, update_profile=True)
            logger.info(f"[persona_hub] profile {umo} -> {profile_id}")
            return json_response({"ok": True, "scope": "chat", "umo": umo})

        if platform_id:
            state = _load_state()
            state.setdefault("platform_profile", {})
            if profile_id:
                state["platform_profile"][platform_id] = profile_id
            else:
                state["platform_profile"].pop(platform_id, None)
            _save_state(state)
            try:
                chats = await self._chats()
            except Exception:
                chats = []
            applied = 0
            for chat in chats:
                if chat["platform_id"] != platform_id:
                    continue
                try:
                    await update_overrides(
                        chat["umo"], {}, profile_id=profile_id, update_profile=True
                    )
                    applied += 1
                except Exception as exc:
                    logger.warning(f"[persona_hub] profile {chat['umo']} failed: {exc}")
            logger.info(f"[persona_hub] platform profile {platform_id} -> {profile_id} ({applied})")
            return json_response(
                {"ok": True, "scope": "platform", "platform_id": platform_id, "applied": applied}
            )

        return json_response({"ok": False, "error": "missing umo or platform_id"})

    async def api_providers(self):
        cfg = self.context.get_config()
        provs = []
        try:
            for p in cfg.get("provider", []) or []:
                provs.append(
                    {
                        "id": p.get("id"),
                        "type": p.get("type") or "chat_completion",
                        "model": p.get("model"),
                        "enable": bool(p.get("enable", True)),
                    }
                )
        except Exception as exc:
            logger.warning(f"[persona_hub] list providers failed: {exc}")
        return json_response({"providers": provs})

    async def api_profile_get(self):
        profile_id = (request.query.get("profile_id") or "").strip() or "default"
        path = self._profile_path(profile_id)
        if not path or not os.path.exists(path):
            return json_response({"ok": False, "error": f"profile {profile_id} not found"})
        try:
            with open(path, encoding="utf-8-sig") as fh:
                content = fh.read()
            data = json.loads(content)
            return json_response(
                {"ok": True, "profile_id": profile_id, "path": path, "content": json.dumps(data, ensure_ascii=False, indent=2)}
            )
        except Exception as exc:
            return json_response({"ok": False, "error": str(exc)})

    async def api_profile_save(self):
        body = await request.json() or {}
        profile_id = (body.get("profile_id") or "").strip() or "default"
        content = body.get("content") or ""
        path = self._profile_path(profile_id)
        if not path:
            return json_response({"ok": False, "error": f"profile {profile_id} not found"})
        try:
            data = json.loads(content)
        except Exception as exc:
            return json_response({"ok": False, "error": f"JSON 解析失败: {exc}"})
        if not isinstance(data, dict):
            return json_response({"ok": False, "error": "配置必须是 JSON 对象"})
        try:
            backup = path + ".bak"
            if os.path.exists(path):
                import shutil

                shutil.copy2(path, backup)
            with open(path, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False, indent=2)
            try:
                self.context.astrbot_config_mgr._load_all_configs()
            except Exception as exc:
                logger.warning(f"[persona_hub] reload configs failed: {exc}")
            logger.info(f"[persona_hub] saved profile {profile_id} ({len(content)} chars)")
            return json_response({"ok": True, "profile_id": profile_id, "path": path})
        except Exception as exc:
            return json_response({"ok": False, "error": str(exc)})

    def _profile_path(self, profile_id: str) -> str | None:
        try:
            for info in self.context.astrbot_config_mgr.get_conf_list():
                if info.get("id") == profile_id:
                    raw = info.get("path") or ""
                    if profile_id == "default" or os.path.isabs(raw):
                        return raw or ASTRBOT_CONFIG_PATH
                    return os.path.join(get_astrbot_config_path(), raw)
        except Exception as exc:
            logger.warning(f"[persona_hub] profile path failed: {exc}")
        return None

    async def api_save(self):
        body = await request.json() or {}
        persona_id = (body.get("persona_id") or "").strip()
        prompt = body.get("system_prompt")
        if not persona_id or prompt is None:
            return json_response({"ok": False, "error": "missing persona_id/system_prompt"})
        await self.context.persona_manager.update_persona(
            persona_id, system_prompt=prompt
        )
        logger.info(f"[persona_hub] saved persona {persona_id} ({len(prompt)} chars)")
        return json_response({"ok": True, "persona_id": persona_id, "length": len(prompt)})

    async def api_create(self):
        body = await request.json() or {}
        prompt = body.get("system_prompt") or ""
        name = (body.get("name") or "").strip()
        persona_id = (body.get("persona_id") or "").strip() or (
            _slugify(name) if name else f"persona-{uuid.uuid4().hex[:8]}"
        )
        existing = {p["persona_id"] for p in await self._persona_list()}
        if persona_id in existing:
            persona_id = f"{persona_id}-{uuid.uuid4().hex[:4]}"
        await self.context.persona_manager.create_persona(
            persona_id, prompt or "你是一个新的角色人格。"
        )
        logger.info(f"[persona_hub] created persona {persona_id}")
        return json_response({"ok": True, "persona_id": persona_id})

    async def api_delete(self):
        body = await request.json() or {}
        persona_id = (body.get("persona_id") or "").strip()
        if not persona_id:
            return json_response({"ok": False, "error": "missing persona_id"})
        await self.context.persona_manager.delete_persona(persona_id)
        return json_response({"ok": True, "persona_id": persona_id})

    # ---------------- hooks ----------------

    @filter.on_llm_request()
    async def ensure_platform_persona(self, event: AstrMessageEvent, req):
        """新会话自动套用该机器人绑定的配置档案与人格。"""
        try:
            platform_id = event.get_platform_id()
            state = _load_state()
            persona_id = state["platform_persona"].get(platform_id)
            profile_id = state.get("platform_profile", {}).get(platform_id)
            if not persona_id and not profile_id:
                return
            umo = event.unified_msg_origin
            binding = await sp.session_get(umo, BINDING_KEY, {}) or {}
            overrides = binding.get("overrides", {}) or {}
            changes = {}
            if persona_id and not overrides.get(PERSONA_PATH):
                changes[PERSONA_PATH] = persona_id
            update_profile = bool(profile_id and not binding.get("profile_id"))
            if not changes and not update_profile:
                return
            await update_overrides(
                umo, changes, profile_id=profile_id, update_profile=update_profile
            )
        except Exception as exc:
            logger.debug(f"[persona_hub] ensure persona skipped: {exc}")
