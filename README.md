# 人格中心（astrbot_plugin_persona_hub）

AstrBot 的可视化人格管理中心：**把人格从配置档案里解耦出来**，让每个机器人可以独立选择/编辑自己的人格，同时保留对配置档案的完整编辑能力。

> 适用于 AstrBot 4.30.x（WebUI 插件页面）。

---

## 功能

### 1. 按机器人独立绑定人格
- 左侧列出所有机器人平台（如 `default_xxx`、`美琴`）
- 显示每个机器人当前生效的人格
- 选中人格 → 「绑定到机器人」：该机器人现有会话立即切换，新会话自动套用
- 也可「绑定到当前会话」做单独覆盖

### 2. 人格库管理
- 自动读取 AstrBot 已有人格（含系统默认人格）
- 在线编辑人格文本、新建人格、删除人格
- 支持搜索

### 3. 配置档案（独立模块）
- 下拉切换配置档案（`default`、自定义档案等）
- 「档案→机器人」「档案→会话」独立绑定
- **配置编辑**：按官方风格分栏（AI / 平台与消息 / 访问控制 / 插件 / 扩展功能）
  - 卡片式布局，每行左侧名称+说明、右侧控件
  - 开关、数字、文本、下拉、多选自动渲染
  - 提供商字段按类型过滤：对话模型只显示 LLM 提供商，TTS 只显示 TTS，STT 只显示 STT，不会混入音频接口
  - 中文标签（API Key、JWT 等专有名词保留原文）
- 保存时校验 JSON、自动备份 `.bak`、写盘后重载配置

### 4. 人格与配置解耦
- 人格由插件通过**会话级覆盖**管理，优先级高于配置档案里的 `persona` 字段
- 所以：可以「美琴档案 + 任意人格」自由组合

---

## 安装

1. 下载本仓库（或 Release 里的 `astrbot_plugin_persona_hub.zip`）
2. 解压到 AstrBot 的插件目录：
   - 源码部署：`data/plugins/astrbot_plugin_persona_hub/`
   - 确保目录下直接是 `metadata.yaml`、`main.py`、`views/`
3. 在 WebUI「插件」中重载插件，或重启 AstrBot
4. 打开 WebUI → 插件 → **人格中心**（扩展功能里也会出现）

也可以直接上传 zip：WebUI → 插件 → 安装插件 → 上传。

---

## 使用

1. 打开「人格中心」
2. 左侧选机器人 → 中间选人格 → 点「绑定到机器人」
3. 右侧编辑人格文本 → 「保存人格文本」
4. 下方「配置文件」可切换档案、编辑全部配置项

### 注意

- **修改模型提供商相关配置前**，请先在官方「模型提供商」页面把提供商配置好，插件里的下拉框会实时读取该列表
- 提供商下拉按字段类型过滤：对话模型不会出现 STT/TTS/Embedding 提供商
- 配置文件编辑会直接写入 `data/config/abconf_*.json`，保存前自动生成 `.bak` 备份

---

## 目录结构

```
astrbot_plugin_persona_hub/
├─ metadata.yaml
├─ main.py
├─ README.md
├─ LICENSE
└─ views/
   └─ persona-hub/
      ├─ index.html
      ├─ app.js
      ├─ style.css
      └─ icon.svg
```

## 数据存储

- 插件运行状态（平台→档案/人格绑定）保存在 data/plugin_data/astrbot_plugin_persona_hub/state.json`n- 不会写入插件自身目录，也不会上传到任何外部服务

## 依赖

- AstrBot 4.30.x
- 无额外 Python 依赖（仅使用 AstrBot 内置的 person_manager / config manager / web API）

## 已知限制

- 配置编辑器为中英混合的通用表单渲染，复杂嵌套结构（如平台列表）以 JSON 小框呈现
- 部分字段说明来自手工映射，未覆盖的字段只显示名称
- 仅适配 WebUI（桌面客户端内嵌 WebUI 与浏览器均可）

## License

MIT

