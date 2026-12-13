const bridge = window.AstrBotPluginView;

const state = {
  platforms: [],
  chats: [],
  personas: [],
  profiles: [],
  providers: [],
  platformPersona: {},
  platformProfile: {},
  currentPlatform: null,
  currentChat: null,
  currentPersona: null,
  currentProfile: "default",
  configCategory: "ai",
  profileData: null,
  dirty: false,
};

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));

const LABELS = {
  agent: "AI / 智能体", provider: "模型提供商", provider_settings: "模型与对话设置",
  platform: "平台与消息", platform_settings: "平台通用设置", platform_specific: "平台专属设置",
  tts: "语音合成", provider_tts_settings: "语音合成设置", provider_stt_settings: "语音识别设置",
  kb_names: "知识库名称", wake_prefix: "唤醒前缀", reply_prefix: "回复前缀",
  segmented_reply: "分段回复", persona: "人格", persona_id: "人格 ID", persona_pool: "人格池",
  admins_id: "管理员 ID", admin: "管理员", dashboard: "WebUI 面板", timezone: "时区",
  log_level: "日志级别", log_file_enable: "启用日志文件", log_file_max_mb: "日志文件上限（MB）",
  log_file_path: "日志文件路径", http_proxy: "HTTP 代理", no_proxy: "不使用代理",
  proxy: "代理", temp_dir_max_size: "临时目录上限", pypi_index_url: "PyPI 镜像地址",
  pip_install_arg: "pip 安装参数", model: "模型", model_config: "模型配置", runtime: "运行方式",
  enable: "启用", enabled: "已启用", disable_access_log: "关闭访问日志",
  disable_builtin_commands: "禁用内置指令", disable_metrics: "禁用指标",
  disabled_plugins: "已禁用插件", plugin_set: "插件集",
  provider_id: "提供商 ID", provider_pool: "提供商池", provider_source_id: "提供商源 ID",
  provider_sources: "提供商源", provider_type: "提供商类型",
  provider_ltm_settings: "长期记忆设置", max_tokens: "最大 Token", temperature: "温度",
  timeout: "超时", request_max_retries: "最大重试次数", reasoning_effort: "推理强度",
  api_base: "接口地址", api_key: "API Key", key: "密钥", secret: "密钥", secret_key: "密钥",
  jwt_secret: "JWT 密钥", password: "密码", password_change_required: "需要修改密码",
  password_storage_upgraded: "密码存储已升级", pbkdf2_password: "PBKDF2 密码",
  username: "用户名", host: "主机", port: "端口", cert_file: "证书文件", ca_certs: "CA 证书",
  key_file: "密钥文件", ssl: "SSL", totp: "两步验证", recovery_code_hash: "恢复码哈希",
  auth_rate_limit: "登录频率限制", average_interval: "平均间隔", max_burst: "最大突发",
  trust_proxy_headers: "信任代理头", onboarding_pending: "引导待完成", locale: "语言",
  unique_session: "独立会话", rate_limit: "频率限制", count: "次数", strategy: "策略",
  time: "时间", id: "ID", identifier: "标识", type: "类型", method: "方式", misc: "杂项",
  app_id: "应用 ID", appid: "应用 ID", enable_group_c2c: "启用群聊 C2C",
  enable_guild_direct_message: "启用频道私信", member: "成员", content_safety: "内容安全",
  content_cleanup_rule: "内容清理规则", id_whitelist: "白名单", id_blacklist: "黑名单",
  whitelist: "白名单", enable_id_white_list: "启用白名单", id_whitelist_log: "白名单日志",
  wl_ignore_admin_on_friend: "私聊忽略管理员", wl_ignore_admin_on_group: "群聊忽略管理员",
  ignore_at_all: "忽略 @全体", ignore_bot_self_message: "忽略自身消息",
  friend_message_needs_wake_prefix: "私聊需要唤醒前缀", no_permission_reply: "无权限回复",
  empty_mention_waiting: "空提及等待", empty_mention_waiting_need_reply: "空提及需要回复",
  reply_with_mention: "回复带提及", reply_with_quote: "回复带引用", forward_threshold: "转发阈值",
  path_mapping: "路径映射", only_llm_result: "仅 LLM 结果", interval_method: "间隔方式",
  interval: "间隔", log_base: "日志底数", split_mode: "分段模式", regex: "正则表达式",
  split_words: "分段词", words_count_threshold: "字数阈值",
  group_message_max_cnt: "群消息上限", group_name_display: "显示群名",
  group_icl_enable: "群聊上下文学习", group_message_history_enable: "群聊历史记录",
  group_message_history_max_cnt: "群聊历史上限", display_reasoning_text: "显示推理过程",
  streaming_response: "流式回复", image_caption: "图片转文字",
  image_caption_prompt: "图片描述提示词", image_caption_provider_id: "图片描述模型",
  image_compress_options: "图片压缩选项",
  default_image_caption_provider_id: "默认图片转文字模型",
  fallback_provider_ids: "回退模型列表", fallback_max_tokens: "回退最大 Token",
  max_quoted_fallback_images: "引用备用图片数", quoted_message_parser: "引用消息解析",
  web_search: "联网搜索", web_search_link: "搜索链接", websearch_provider: "搜索提供商",
  kb_agentic_mode: "知识库智能模式", kb_final_top_k: "知识库最终条数",
  kb_fusion_top_k: "知识库融合条数", default_kb_collection: "默认知识库",
  t2i: "文转图", t2i_active_template: "文转图模板", t2i_endpoint: "文转图服务地址",
  t2i_strategy: "文转图策略", t2i_use_file_service: "文转图使用文件服务",
  t2i_word_threshold: "文转图字数阈值", use_file_service: "使用文件服务",
  trace_enable: "启用追踪", trace_db_max_mb: "追踪库上限（MB）", trace_db_path: "追踪库路径",
  trace_retention_days: "追踪保留天数", callback_api_base: "回调接口地址",
  config_version: "配置版本", config: "配置", config_ids: "配置 ID", subagents: "子智能体",
  skills: "技能", tools: "工具", tool_schema_mode: "工具模式",
  tool_call_timeout: "工具调用超时", show_tool_call_result: "显示工具结果",
  show_tool_use_status: "显示工具状态", warn_on_action_failure: "操作失败提醒",
  max_steps: "最大步数", max_turns: "最大轮数", max_concurrent_agents: "最大并发智能体",
  max_component_chain_depth: "组件链最大深度", max_forward_fetch: "最大转发拉取",
  max_forward_node_depth: "转发节点最大深度", trim_turns: "裁剪轮数",
  keep_recent_ratio: "保留最近比例", overflow_strategy: "溢出策略",
  sanitize_context_by_modalities: "按模态清理上下文", modalities: "模态",
  buffer_intermediate_messages: "缓冲中间消息", dual_output: "双输出",
  system_prompt: "系统提示词", datetime_system_prompt: "时间系统提示词",
  prompt_prefix: "提示词前缀", instruction: "指令", extra_keywords: "额外关键词",
  internal_keywords: "内部关键词", emojis: "表情", pre_ack_emoji: "预回复表情",
  possibility_reply: "可能回复", active_reply: "主动回复", proactive_capability: "主动能力",
  trigger_probability: "触发概率", also_use_in_response: "也用于回复",
  allow_execution: "允许执行", allow_network: "允许联网", filesystem_scope: "文件系统范围",
  sandbox: "沙盒", booter: "启动器", safety_mode: "安全模式",
  safety_mode_strategy: "安全模式策略", add_cron_tools: "添加定时任务工具",
  task_timeout: "任务超时", reachability_check: "可达性检查", compression: "压缩",
  max_size: "最大大小", file_extract: "文件提取",
  unsupported_streaming_strategy: "不支持的流式策略",
  computer_use_runtime: "Computer Use 运行时", computer_use_local_permissions: "本地权限",
  computer_use_require_admin: "需要管理员", cua_api_key: "CUA API Key",
  cua_idle_timeout: "CUA 空闲超时", cua_image: "CUA 镜像", cua_local: "CUA 本地",
  cua_os_type: "CUA 系统类型", cua_telemetry_enabled: "CUA 遥测",
  custom_extra_body: "自定义请求体", custom_headers: "自定义请求头",
};

const DESCS = {
  agent: "配置 AstrBot 的 AI 能力，包括模型、人格、知识库和工具。",
  provider_settings: "对话模型、回退模型、重试与推理等设置。",
  platform: "消息平台接入配置（QQ、Telegram、Discord 等）。",
  platform_settings: "回复方式、唤醒词、频率限制等通用消息设置。",
  provider_tts_settings: "语音合成提供商和语音参数。",
  provider_stt_settings: "语音识别提供商和语音参数。",
  wake_prefix: "唤醒机器人的消息前缀列表，也可以 @机器人 来唤醒。",
  reply_prefix: "回复消息时加在开头的前缀文本。",
  segmented_reply: "把较长的回复拆成多条消息发送。",
  admins_id: "拥有管理员权限的用户 ID 列表。",
  dashboard: "WebUI 面板的账号、端口与安全设置。",
  kb_names: "当前启用的知识库列表。",
  provider: "已配置的模型提供商列表。",
  runtime: "决定使用内置智能体还是第三方 Agent。",
  timeout: "单次请求超时时间（秒）。",
  api_key: "访问模型服务所需的密钥。",
  api_base: "模型服务的接口地址，例如 https://api.deepseek.com/v1。",
};

function labelOf(key) {
  return LABELS[key] || String(key).replace(/_/g, " ");
}

function toast(message, kind = "ok") {
  const el = $("toast");
  el.textContent = message;
  el.className = `toast show ${kind}`;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (el.className = "toast"), 2600);
}

function getPath(obj, path) {
  return path.reduce((cur, key) => (cur && typeof cur === "object" ? cur[key] : undefined), obj);
}

function setPath(obj, path, value) {
  let cur = obj;
  for (let i = 0; i < path.length - 1; i += 1) {
    const key = path[i];
    if (typeof cur[key] !== "object" || cur[key] === null) cur[key] = {};
    cur = cur[key];
  }
  cur[path[path.length - 1]] = value;
}

function personaLabel(id) {
  if (!id) return "未绑定";
  const p = state.personas.find((x) => x.persona_id === id);
  if (!p) return id;
  const first = (p.system_prompt || "").split("\n")[0].replace(/^#+\s*/, "");
  return first.slice(0, 18) || id;
}

function renderBots() {
  const list = $("bot-list");
  $("bot-count").textContent = `${state.platforms.length} 个`;
  if (!state.platforms.length) {
    list.innerHTML = `<div class="empty">未发现机器人平台</div>`;
    return;
  }
  list.innerHTML = state.platforms
    .map((p) => {
      const active = state.currentPlatform === p.id;
      const bound = p.persona_id || state.platformPersona[p.id] || null;
      return `
      <button class="bot-card ${active ? "active" : ""}" data-id="${esc(p.id)}">
        <div class="bot-line">
          <span class="dot ${p.enable ? "on" : "off"}"></span>
          <span class="bot-name">${esc(p.id || "未命名")}</span>
        </div>
        <div class="bot-sub">${esc(p.type)} · ${p.enable ? "运行中" : "已停用"} · ${esc(p.profile_name || "default")}</div>
        <div class="bot-persona ${bound ? "bound" : ""}">${esc(personaLabel(bound))}</div>
      </button>`;
    })
    .join("");
  list.querySelectorAll(".bot-card").forEach((el) => {
    el.onclick = () => {
      state.currentPlatform = el.dataset.id;
      state.currentChat = null;
      const bot = state.platforms.find((x) => x.id === state.currentPlatform);
      if (bot) state.currentProfile = bot.profile_id || "default";
      renderBots();
      renderChats();
      renderProfiles();
      updateHeader();
    };
  });
}

function renderChats() {
  const list = $("chat-list");
  const chats = state.chats.filter(
    (c) => !state.currentPlatform || c.platform_id === state.currentPlatform
  );
  $("chat-count").textContent = `${chats.length} 个`;
  if (!chats.length) {
    list.innerHTML = `<div class="empty">该机器人暂无会话记录</div>`;
    return;
  }
  list.innerHTML = chats
    .map((c) => {
      const active = state.currentChat === c.umo;
      const label = c.title || c.umo.split(":").slice(-1)[0] || c.umo;
      return `
      <button class="chat-card ${active ? "active" : ""}" data-umo="${esc(c.umo)}">
        <div class="chat-title">${esc(label)}</div>
        <div class="chat-sub">${esc(c.umo)}</div>
        <div class="chat-persona ${c.source === "chat" ? "override" : ""}">
          ${esc(personaLabel(c.persona_id))}${c.source === "chat" ? " · 会话覆盖" : c.source === "profile" ? ` · ${esc(c.profile_name)}` : " · 默认"}
        </div>
      </button>`;
    })
    .join("");
  list.querySelectorAll(".chat-card").forEach((el) => {
    el.onclick = () => {
      state.currentChat = el.dataset.umo;
      const chat = state.chats.find((c) => c.umo === state.currentChat);
      if (chat) {
        state.currentPlatform = chat.platform_id;
        state.currentProfile = chat.profile_id || state.currentProfile;
        if (chat.persona_id) selectPersona(chat.persona_id, true);
      }
      renderBots();
      renderChats();
      renderProfiles();
      updateHeader();
    };
  });
}

function renderPersonas() {
  const q = $("search").value.trim().toLowerCase();
  const list = $("persona-list");
  const items = state.personas.filter((p) => {
    if (!q) return true;
    return (
      p.persona_id.toLowerCase().includes(q) ||
      (p.system_prompt || "").toLowerCase().includes(q)
    );
  });
  if (!items.length) {
    list.innerHTML = `<div class="empty">没有匹配的人格</div>`;
    return;
  }
  list.innerHTML = items
    .map((p) => {
      const active = state.currentPersona === p.persona_id;
      const title =
        (p.system_prompt || "").split("\n")[0].replace(/^#+\s*/, "").slice(0, 24) ||
        p.persona_id;
      return `
      <button class="persona-card ${active ? "active" : ""}" data-id="${esc(p.persona_id)}">
        <div class="persona-title">${esc(title)}</div>
        <div class="persona-sub">${esc(p.persona_id)} · ${p.length} 字</div>
      </button>`;
    })
    .join("");
  list.querySelectorAll(".persona-card").forEach((el) => {
    el.onclick = () => selectPersona(el.dataset.id);
  });
}

function renderProfiles() {
  const sel = $("profile-select");
  if (!sel) return;
  sel.innerHTML = state.profiles
    .map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`)
    .join("");
  if (state.currentProfile) sel.value = state.currentProfile;
  if (!sel.dataset.bound) {
    sel.dataset.bound = "1";
    sel.addEventListener("change", () => {
      state.currentProfile = sel.value;
      loadProfile();
    });
  }
  $("profile-status").textContent = state.profiles.length ? `${state.profiles.length} 个档案` : "";
  loadProfile();
}

function selectPersona(id, silent = false) {
  const p = state.personas.find((x) => x.persona_id === id);
  if (!p) return;
  if (!silent && state.dirty && !confirm("当前编辑尚未保存，确定切换？")) return;
  state.currentPersona = id;
  state.dirty = false;
  $("persona-id").value = p.persona_id;
  $("prompt").value = p.system_prompt || "";
  updateCharCount();
  renderPersonas();
}

function updateCharCount() {
  $("char-count").textContent = `${$("prompt").value.length} 字`;
}

function updateHeader() {
  $("current-bot").textContent = state.currentPlatform || "未选择";
  $("current-chat").textContent = state.currentChat || "未选择";
}

async function load() {
  try {
    $("status").textContent = "加载中…";
    const data = await bridge.apiGet("overview");
    state.platforms = data.platforms || [];
    state.chats = data.chats || [];
    state.personas = data.personas || [];
    state.profiles = data.profiles || [];
    state.platformPersona = data.platform_persona || {};
    state.platformProfile = data.platform_profile || {};
    if (!state.currentPlatform && state.platforms.length) {
      state.currentPlatform = state.platforms[0].id;
    }
    const bot = state.platforms.find((x) => x.id === state.currentPlatform);
    if (bot) state.currentProfile = bot.profile_id || "default";
    if (!state.currentPersona && state.personas.length) {
      selectPersona(state.personas[0].persona_id, true);
    }
    try {
      const prov = await bridge.apiGet("providers");
      state.providers = prov.providers || [];
    } catch {
      state.providers = [];
    }
    renderBots();
    renderChats();
    renderPersonas();
    renderProfiles();
    updateHeader();
    $("status").textContent = `已加载 ${state.platforms.length} 机器人 / ${state.personas.length} 人格 / ${state.profiles.length} 档案`;
  } catch (err) {
    console.error(err);
    $("status").textContent = "加载失败";
    toast(`加载失败：${err.message || err}`, "error");
  }
}

async function savePersona() {
  if (!state.currentPersona) return toast("请先选择人格", "error");
  const prompt = $("prompt").value;
  try {
    await bridge.apiPost("persona/save", {
      persona_id: state.currentPersona,
      system_prompt: prompt,
    });
    const p = state.personas.find((x) => x.persona_id === state.currentPersona);
    if (p) {
      p.system_prompt = prompt;
      p.length = prompt.length;
    }
    state.dirty = false;
    renderPersonas();
    updateCharCount();
    toast("人格已保存");
  } catch (err) {
    toast(`保存失败：${err.message || err}`, "error");
  }
}

async function applyPersona(scope) {
  const body =
    scope === "platform"
      ? { platform_id: state.currentPlatform, persona_id: state.currentPersona }
      : { umo: state.currentChat, persona_id: state.currentPersona };
  if (scope === "platform" && !state.currentPlatform) return toast("请先选择机器人", "error");
  if (scope === "chat" && !state.currentChat) return toast("请先选择会话", "error");
  try {
    const res = await bridge.apiPost("apply", body);
    if (scope === "platform") {
      state.platformPersona[state.currentPlatform] = state.currentPersona;
      state.platforms.forEach((p) => {
        if (p.id === state.currentPlatform) p.persona_id = state.currentPersona;
      });
      toast(`已绑定人格到 ${state.currentPlatform}（${res.applied || 0} 个会话）`);
    } else {
      const chat = state.chats.find((c) => c.umo === state.currentChat);
      if (chat) {
        chat.persona_id = state.currentPersona;
        chat.source = "chat";
      }
      toast("已绑定到当前会话");
    }
    renderBots();
    renderChats();
  } catch (err) {
    toast(`绑定失败：${err.message || err}`, "error");
  }
}

async function applyProfile(scope) {
  const profileId = $("profile-select").value;
  const body =
    scope === "platform"
      ? { platform_id: state.currentPlatform, profile_id: profileId }
      : { umo: state.currentChat, profile_id: profileId };
  if (scope === "platform" && !state.currentPlatform) return toast("请先选择机器人", "error");
  if (scope === "chat" && !state.currentChat) return toast("请先选择会话", "error");
  try {
    const res = await bridge.apiPost("bind_profile", body);
    if (scope === "platform") {
      state.platformProfile[state.currentPlatform] = profileId;
      toast(`已绑定档案 ${profileId}（${res.applied || 0} 个会话）`);
    } else {
      toast("档案已绑定到当前会话");
    }
    await load();
  } catch (err) {
    toast(`档案绑定失败：${err.message || err}`, "error");
  }
}

/* ---------------- 配置文件（官方风格） ---------------- */

const CONFIG_CATEGORIES = [
  { id: "ai", label: "AI", keys: ["agent", "provider", "provider_settings", "kb_names", "kb_agentic_mode", "kb_final_top_k", "kb_fusion_top_k", "default_kb_collection"] },
  { id: "platform", label: "平台与消息", keys: ["platform", "platform_settings", "platform_specific", "wake_prefix", "reply_prefix", "segmented_reply"] },
  { id: "access", label: "访问控制", keys: ["admins_id", "dashboard", "content_safety"] },
  { id: "plugins", label: "插件", keys: ["plugin_set", "disabled_plugins", "plugin"] },
  { id: "ext", label: "扩展功能", keys: ["provider_tts_settings", "provider_stt_settings", "t2i", "t2i_active_template", "t2i_endpoint", "t2i_strategy", "t2i_use_file_service", "t2i_word_threshold", "web_search", "websearch_provider", "trace_enable", "trace_db_max_mb", "trace_retention_days", "log_level", "log_file_enable", "log_file_path", "log_file_max_mb", "timezone", "http_proxy", "no_proxy", "temp_dir_max_size", "pip_install_arg", "pypi_index_url", "callback_api_base", "disable_builtin_commands", "disable_metrics", "config_version"] },
];

function configGroup(key) {
  for (const cat of CONFIG_CATEGORIES) {
    if (cat.keys.includes(key)) return cat.id;
  }
  return "other";
}

function providerKind(path, key) {
  const joined = path.join(".");
  if (joined.includes("provider_tts_settings") || /tts/i.test(key)) return "tts";
  if (joined.includes("provider_stt_settings") || /stt/i.test(key)) return "stt";
  if (/embedding/i.test(key)) return "embedding";
  if (/websearch/i.test(joined) || /websearch/i.test(key)) return "search";
  return "chat";
}

function providersFor(path, key) {
  const kind = providerKind(path, key);
  if (kind === "search") return [];
  const classify = (p) => {
    const t = String(p.type || "chat_completion").toLowerCase();
    if (t.includes("stt")) return "stt";
    if (t.includes("tts")) return "tts";
    if (t.includes("embedding")) return "embedding";
    return "chat";
  };
  const list = state.providers.filter((p) => classify(p) === kind);
  return list;
}

function buildRow(path, key, value) {
  const row = document.createElement("div");
  row.className = "cfg-row";
  const left = document.createElement("div");
  left.className = "cfg-info";
  const title = document.createElement("div");
  title.className = "cfg-title";
  title.textContent = labelOf(key);
  left.appendChild(title);
  const desc = DESCS[key];
  if (desc) {
    const d = document.createElement("div");
    d.className = "cfg-desc";
    d.textContent = desc;
    left.appendChild(d);
  }
  row.appendChild(left);

  const right = document.createElement("div");
  right.className = "cfg-control";
  const type = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;

  if (type === "boolean") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `toggle ${value ? "on" : "off"}`;
    btn.innerHTML = `<span class="knob"></span>`;
    btn.onclick = () => {
      setPath(state.profileData, path, !getPath(state.profileData, path));
      renderConfig();
    };
    right.appendChild(btn);
  } else if (type === "number") {
    const input = document.createElement("input");
    input.className = "input";
    input.type = "number";
    input.value = value;
    input.oninput = () => setPath(state.profileData, path, Number(input.value));
    right.appendChild(input);
  } else if (type === "string") {
    const providerLike = /provider/i.test(key);
    const pool = providersFor(path, key);
    if (providerLike && pool.length) {
      const select = document.createElement("select");
      select.className = "input";
      const ids = pool.map((p) => p.id);
      if (value && !ids.includes(value)) ids.unshift(value);
      select.innerHTML =
        `<option value="">（未选择）</option>` +
        ids.map((id) => `<option value="${esc(id)}">${esc(id)}</option>`).join("");
      select.value = value || "";
      select.onchange = () => setPath(state.profileData, path, select.value || null);
      right.appendChild(select);
    } else {
      const input = document.createElement("input");
      input.className = "input";
      input.type = "text";
      input.value = value;
      input.oninput = () => setPath(state.profileData, path, input.value);
      right.appendChild(input);
    }
  } else if (type === "array" && /provider|pool/i.test(key) && providersFor(path, key).length) {
    const select = document.createElement("select");
    select.className = "input";
    select.multiple = true;
    select.size = 4;
    const ids = providersFor(path, key).map((p) => p.id);
    (value || []).forEach((v) => {
      if (typeof v === "string" && !ids.includes(v)) ids.unshift(v);
    });
    select.innerHTML = ids
      .map((id) => `<option value="${esc(id)}">${esc(id)}</option>`)
      .join("");
    const selected = new Set(Array.isArray(value) ? value : []);
    Array.from(select.options).forEach((opt) => {
      opt.selected = selected.has(opt.value);
    });
    select.onchange = () => {
      const picked = Array.from(select.options)
        .filter((o) => o.selected)
        .map((o) => o.value);
      setPath(state.profileData, path, picked);
    };
    right.appendChild(select);
  } else {
    const ta = document.createElement("textarea");
    ta.className = "input json-mini";
    ta.value = JSON.stringify(value, null, 2);
    ta.oninput = () => {
      try {
        setPath(state.profileData, path, JSON.parse(ta.value));
        ta.classList.remove("invalid");
      } catch {
        ta.classList.add("invalid");
      }
    };
    right.appendChild(ta);
  }
  row.appendChild(right);
  return row;
}

function buildCard(key, value) {
  const card = document.createElement("div");
  card.className = "cfg-card";
  const head = document.createElement("div");
  head.className = "cfg-card-head";
  head.textContent = labelOf(key);
  card.appendChild(head);
  const body = document.createElement("div");
  body.className = "cfg-card-body";

  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [childKey, childValue] of Object.entries(value)) {
      if (childKey === "persona") continue;
      if (childValue && typeof childValue === "object" && !Array.isArray(childValue)) {
        const sub = document.createElement("details");
        sub.className = "cfg-sub";
        const sum = document.createElement("summary");
        sum.textContent = labelOf(childKey);
        sub.appendChild(sum);
        const subBody = document.createElement("div");
        subBody.className = "cfg-sub-body";
        for (const [k2, v2] of Object.entries(childValue)) {
          if (k2 === "persona") continue;
          subBody.appendChild(buildRow([key, childKey, k2], k2, v2));
        }
        sub.appendChild(subBody);
        body.appendChild(sub);
      } else {
        body.appendChild(buildRow([key, childKey], childKey, childValue));
      }
    }
  } else {
    body.appendChild(buildRow([key], key, value));
  }
  card.appendChild(body);
  return card;
}

function renderConfig() {
  const nav = $("config-nav");
  const pane = $("config-pane");
  if (!nav || !pane) return;
  if (!state.profileData) {
    pane.innerHTML = `<div class="empty">未加载配置</div>`;
    return;
  }
  const data = state.profileData;
  const present = new Set(Object.keys(data).filter((k) => k !== "persona").map(configGroup));
  const cats = CONFIG_CATEGORIES.filter((c) => present.has(c.id));
  if (present.has("other")) cats.push({ id: "other", label: "其他", keys: [] });
  if (!cats.some((c) => c.id === state.configCategory)) {
    state.configCategory = cats.length ? cats[0].id : "ai";
  }

  nav.innerHTML = cats
    .map(
      (c) =>
        `<button class="cfg-nav-item ${c.id === state.configCategory ? "active" : ""}" data-cat="${c.id}">${esc(c.label)}</button>`
    )
    .join("");
  nav.querySelectorAll(".cfg-nav-item").forEach((el) => {
    el.onclick = () => {
      state.configCategory = el.dataset.cat;
      renderConfig();
    };
  });

  const cat = cats.find((c) => c.id === state.configCategory);
  const keys =
    cat && cat.id !== "other"
      ? cat.keys.filter((k) => k in data && k !== "persona")
      : Object.keys(data).filter((k) => k !== "persona" && configGroup(k) === "other");

  pane.innerHTML = "";
  if (!keys.length) {
    pane.innerHTML = `<div class="empty">该分类暂无配置项</div>`;
    return;
  }
  for (const key of keys) {
    pane.appendChild(buildCard(key, data[key]));
  }
}

async function loadProfile() {
  const pid = state.currentProfile || "default";
  const st = $("profile-status");
  st.textContent = "加载中…";
  try {
    const data = await bridge.apiGet("profile", { profile_id: pid });
    if (data.ok === false) throw new Error(data.error || "读取失败");
    state.profileData = JSON.parse(data.content || "{}");
    renderConfig();
    st.textContent = `${pid} · 已加载`;
  } catch (err) {
    st.textContent = "读取失败";
    toast(`配置读取失败：${err.message || err}`, "error");
  }
}

async function saveProfile() {
  const pid = state.currentProfile || "default";
  try {
    const content = JSON.stringify(state.profileData, null, 2);
    const res = await bridge.apiPost("profile/save", { profile_id: pid, content });
    if (res.ok === false) throw new Error(res.error || "保存失败");
    $("profile-status").textContent = `${pid} · 已保存`;
    toast("配置已保存并重载");
    await load();
  } catch (err) {
    toast(`保存失败：${err.message || err}`, "error");
  }
}

async function createPersona() {
  const name = prompt("新人格名称（可留空）");
  if (name === null) return;
  try {
    const res = await bridge.apiPost("persona/create", {
      name: name || "",
      system_prompt: "你是一个新的角色人格。\n\n# 角色设定\n- 名字：\n- 性格：\n- 说话风格：",
    });
    await load();
    selectPersona(res.persona_id, true);
    toast("人格已创建");
  } catch (err) {
    toast(`创建失败：${err.message || err}`, "error");
  }
}

async function deletePersona() {
  if (!state.currentPersona) return toast("请先选择人格", "error");
  if (!confirm(`确定删除人格 ${state.currentPersona}？`)) return;
  try {
    await bridge.apiPost("persona/delete", { persona_id: state.currentPersona });
    state.currentPersona = null;
    $("prompt").value = "";
    $("persona-id").value = "";
    await load();
    toast("人格已删除");
  } catch (err) {
    toast(`删除失败：${err.message || err}`, "error");
  }
}

function showNotice() {
  const el = $("notice-modal");
  if (!el) return;
  el.classList.remove("hidden");
  $("notice-close").onclick = () => el.classList.add("hidden");
}

function bindEvents() {
  $("refresh").onclick = () => load();
  $("save").onclick = savePersona;
  $("apply-platform").onclick = () => applyPersona("platform");
  $("apply-chat").onclick = () => applyPersona("chat");
  $("new-persona").onclick = createPersona;
  $("delete").onclick = deletePersona;
  $("apply-profile").onclick = () => applyProfile("platform");
  $("apply-profile-chat").onclick = () => applyProfile("chat");
  $("save-profile").onclick = saveProfile;
  $("load-profile").onclick = loadProfile;
  $("search").oninput = () => renderPersonas();
  $("prompt").oninput = () => {
    state.dirty = true;
    updateCharCount();
  };
}

(async () => {
  try {
    await bridge.ready();
  } catch (err) {
    console.warn("bridge ready:", err);
  }
  bindEvents();
  showNotice();
  await load();
})();
