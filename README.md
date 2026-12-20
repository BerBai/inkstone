# Inkstone（砚）

> A minimal bilingual Hugo theme for longreads. Tailwind v4, CJK-native, 25+ content shortcodes.
> [中文](./README.md) · [English](./README.en.md)

![Inkstone screenshot](https://raw.githubusercontent.com/BerBai/inkstone/main/images/screenshot.png)

**Inkstone（砚）** 是一款为长文阅读、慢速写作、中英排版而生的极简 Hugo 主题。开箱即用的双语 i18n、25+ 内容 shortcode，以及对中文排版的细致打磨。

- 🌐 **双语 i18n** — 中文 / 英文 UI 字符串全套，可扩展任意语言
- 📐 **CJK 排版** — 自动检测中文，按字符计阅读时间，针对中英混排调优
- 🧩 **25+ shortcode** — admonition、callout、gallery、video、tab、mermaid、markmap、math 等
- 🎨 **Tailwind v4** — 通过 Hugo 0.128+ 内建 `css.TailwindCSS`，无需独立构建步骤
- 🔍 **Pagefind 搜索** — 内置 `⌘K` modal，搜索索引按需启用
- 🌓 **深色模式** — 尊重 `prefers-color-scheme`，切换持久化到 `localStorage`
- 🎄 **可选文章小人** — 全年 16 套节日皮肤，按日期自动换装，跟随正文排版并支持减少动态效果

## 稳定契约

升级或覆盖主题前，请先阅读 [`SHORT-CONTRACT.md`](./SHORT-CONTRACT.md)。它列出稳定 layouts、partials、shortcodes、params、CSS 行为，以及哪些文件属于内部实现。

## Quick Start

### 方式一：git submodule（推荐）

```bash
hugo new site mysite
cd mysite
git init
git submodule add https://github.com/BerBai/inkstone themes/inkstone
cat >> hugo.toml <<'EOF'
theme = "inkstone"

[security.exec]
  allow = ['^(dart-)?sass$', '^go$', '^git$', '^node$', '^postcss$', '^tailwindcss$']
EOF
hugo server
```

### 方式二：Hugo Modules

```bash
hugo new site mysite
cd mysite
hugo mod init github.com/<you>/mysite
```

在 `hugo.toml` 加：

```toml
[module]
  [[module.imports]]
    path = "github.com/BerBai/inkstone"

[security.exec]
  allow = ['^(dart-)?sass$', '^go$', '^git$', '^node$', '^postcss$', '^tailwindcss$']
```

然后：

```bash
hugo mod get github.com/BerBai/inkstone@latest
hugo server
```

### 方式三：直接克隆（不推荐用于生产）

```bash
git clone https://github.com/BerBai/inkstone themes/inkstone
cat >> hugo.toml <<'EOF'
theme = "inkstone"

[security.exec]
  allow = ['^(dart-)?sass$', '^go$', '^git$', '^node$', '^postcss$', '^tailwindcss$']
EOF
hugo server
```

## 依赖要求

- **Hugo extended ≥ 0.128**（用 `css.TailwindCSS`）
- **Tailwind v4 CLI**（详见下方 [Tailwind v4 Setup](#tailwind-v4-setup) 章节）
- **Node.js**（仅当用 npm 装 Tailwind 时；standalone CLI 无需 Node）
- **Pagefind**（可选，仅用搜索时）：`npm install -D pagefind`，构建时 `pagefind --site public`
- **fontTools + brotli**（可选，`pip install fonttools brotli`）：`npm run build` 会在 `hugo` 之后运行 `scripts/subset-fonts.mjs`，把随主题发布的 CJK 字体裁到站点实际用到的字形（实测 −75%～−87% 字节），并给字体/样式表加内容指纹以配合 `immutable` 缓存。没有 Python 环境时该步骤自动跳过，构建仍成功，只是字体保持全尺寸、文件名不带指纹。

## Tailwind v4 Setup

主题用 Hugo 0.128+ 内建的 `css.TailwindCSS` 函数处理 Tailwind v4。这个函数需要在 `PATH` 中找到 `tailwindcss` 二进制；Hugo 0.171+ 还必须在站点 `hugo.toml` 的 `security.exec.allow` 中允许 `tailwindcss`（下方 Quick Start 和最小配置已包含）。三种安装路径，按推荐度排序：

### 路径 A：npm 安装（开发常用）

最常见的方式，与 Hugo 生态最融合：

```bash
# 在你的站点根目录
npm init -y    # 如果还没有 package.json
npm install -D tailwindcss @tailwindcss/cli
```

Hugo 会自动从 `./node_modules/.bin/tailwindcss` 调用。无需手动配置 `PATH`，Hugo 0.128+ 会优先查 `node_modules/.bin`。

**优点**：版本可锁定（`package-lock.json`），与 npm/CI workflow 兼容
**缺点**：需要 Node.js + npm 环境（约 200MB `node_modules/`）

### 路径 B：standalone CLI（零 Node）

Tailwind 官方提供独立二进制，从 [tailwindlabs/tailwindcss releases](https://github.com/tailwindlabs/tailwindcss/releases) 下载：

```bash
# macOS arm64 示例（按你的平台换 URL）
curl -fsSL https://github.com/tailwindlabs/tailwindcss/releases/latest/download/tailwindcss-macos-arm64 \
  -o /usr/local/bin/tailwindcss
chmod +x /usr/local/bin/tailwindcss

# 验证
tailwindcss --help
```

或用 Homebrew：

```bash
brew install tailwindcss
```

**优点**：无 Node.js 依赖；CI 镜像可保持精简（不装 Node 就行）
**缺点**：版本不通过 `package.json` 管理，需要手动同步；不同机器/CI 间版本可能漂移

### 路径 C：CI 配置示例

GitHub Actions 跑 Hugo build：

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: '22'
- run: npm install         # 拉 tailwindcss 到 node_modules
- uses: peaceiris/actions-hugo@v3
  with:
    hugo-version: '0.171.0'
    extended: true
- run: hugo --gc --minify  # 自动从 node_modules/.bin 找 tailwindcss
```

注意：`peaceiris/actions-hugo` 不会把 `node_modules/.bin` 加到 PATH，但 Hugo 内部会查找 `node_modules/.bin/tailwindcss`，所以这种顺序工作。

### 故障排查

Hugo 0.171+ 报错 `access denied: "tailwindcss" is not whitelisted` 时，把上方最小配置中的 `[security.exec]` 白名单加入站点 `hugo.toml`。仅安装 Tailwind 或修改 `PATH` 不能解除这个安全限制。

`hugo` 报错 `binary with name "tailwindcss" not found in PATH`：

1. 检查 `which tailwindcss` 是否能找到。如果用 npm 安装，临时 export：`export PATH="./node_modules/.bin:$PATH"`
2. 检查 `tailwindcss --help` 能否运行（macOS 第一次跑可能要 `chmod +x`）
3. 检查 Hugo 版本 ≥ 0.128：`hugo version`

## Configuration

最少 `hugo.toml`：

```toml
baseURL = "https://example.com/"
title = "My Site"
theme = "inkstone"
defaultContentLanguage = "en"
defaultContentLanguageInSubdir = false
hasCJKLanguage = true   # 仅当内容含 CJK 时

[security.exec]
  allow = ['^(dart-)?sass$', '^go$', '^git$', '^node$', '^postcss$', '^tailwindcss$']

[languages.en]
  weight = 1
  [languages.en.params]
    description = "Site description"
    tagline = "Site tagline"

[taxonomies]
  tag = "tags"

[params]
  author = "Your Name"
  jsdelivrMirror = "https://cdn.jsdmirror.com"   # CDN 前缀（cn 友好）
```

完整可参考 [`exampleSite/hugo.toml`](./exampleSite/hugo.toml)。

### 多语言

```toml
[languages.en]
  label = "English"
  locale = "en"
  weight = 1
[languages.zh-cn]
  label = "中文"
  locale = "zh-cn"
  weight = 2
```

UI 字符串在 `themes/inkstone/i18n/en.toml` 和 `zh-cn.toml`，需要新增语言时复制一份并翻译值即可。

### Shortcode CDN 版本

主题集成的 CDN 库版本通过 `[params]` 配置：

```toml
[params]
  jsdelivrMirror   = "https://cdn.jsdmirror.com"
  g2Version        = "5.4.8"
  mathjaxVersion   = "4"
  mermaidVersion   = "11.14.0"
  markmapVersion   = "0.18.12"
  videojsVersion   = "8.10.0"
  swiperVersion    = "11.1.4"
  # 完整列表见 exampleSite/hugo.toml
```

## Shortcodes 一览

主题内置 25+ 内容 shortcode。完整 demo 与参数说明见 [`exampleSite/content/shortcodes-demo.md`](./exampleSite/content/shortcodes-demo.md)（启动 demo 后访问 `/shortcodes-demo/`）。

按分类速览：

- **Callouts**: `callout`, `admonition`
- **Layout**: `flex`, `flex-item`, `tab`, `tab-item`, `details`
- **Code & Text**: `highlight`, `include`, `include-code`, `copy-to-clipboard`, `pseudocode`, `button`, `pullquote`
- **Media**: `figure`, `image-compare`, `gallery`, `video`, `youtube`, `bilibili`, `song`, `swiper`
- **Diagrams**: `antv-g2`（fenced codeblock 支持 mermaid / markmap，自动识别）
- **External**: `iframe`（带主题桥接）, `douban-card`, `wechat-qr`

## 文章小人（Little Guy）

主题内置一个可选的阅读陪伴角色。他站在正文的文字行上，会跟随排版和页面滚动，也可以被拿起拖动。该功能默认关闭，只有站点显式启用后才会输出配置、模块脚本和侧栏按钮。

### 启用与范围

```toml
[params.littleGuy]
  enabled = true
  skin = "default"             # 关闭自动日历时使用的固定皮肤
  scope = ["home", "posts"]

  [params.littleGuy.calendar]
    enabled = true             # 按日期自动选择全年皮肤
    timeZone = "Asia/Shanghai"
    fallback = "default"
```

`scope` 决定哪些页面加载小人：`home` 匹配首页，`posts` 匹配 `posts` section，`page` 匹配没有 section 的普通页面，`all` 匹配全部页面；也可以只写一个字符串。对单个页面关闭时，在 front matter 加：

```yaml
littleGuy: false
```

站点必须先设置 `enabled = true`；单页的 `littleGuy: false` 只会关闭当前页面。

常用配置如下；主题默认配置见 [`hugo.toml`](./hugo.toml)，运行时回退值见 [`core/config.js`](./assets/js/little-guy/core/config.js)：

| 参数 | 作用 |
| --- | --- |
| `selector` / `start` | 小人可站立的正文元素，以及初始落点 |
| `skin` | 手动模式使用的皮肤；`calendar.enabled = true` 时由日历接管 |
| `calendar` | 全年节日皮肤日历，字段见下文 |
| `size` | 角色缩放，范围 `0.5`–`3` |
| `energy` / `adventure` | 精力偏向日常动作的节奏；`adventure` 控制攀爬、跳跃等探索行为的频率 |
| `draggable` | 是否允许拿起和拖动角色 |
| `reducedMotion` | `respect` 尊重系统“减少动态效果”设置；`ignore` 强制播放动作 |
| `zIndex` | 画布层级，默认 `30`，低于目录和弹窗 |
| `everyLine` | 是否允许站在空行上，默认 `true` |
| `lazy` | 空闲时初始化；设为 `false` 可立即初始化 |
| `color` | 可选的轮廓 CSS 颜色；留空时使用固定的墨色轮廓，不随明暗主题反转 |
| `behaviors` | 分别开关各自主行为，完整键名见下 |

`behaviors` 包含全部 22 项：`climb`、`jump`、`sit`、`hopOff`、`cursor`、`dropIn`、`cartwheel`、`sprint`、`trip`、`hook`、`swing`、`ragdoll`、`slide`、`dizzy`、`panic`、`fidget`、`startle`、`brace`、`talk`、`poke`、`call`、`skittish`。默认全部开启。其中 `talk`、`poke`、`call`、`skittish` 分别控制自言自语、戳一戳、双击页面跑来和快速划过受惊；`cursor` 控制看向鼠标，`dropIn` 控制开场降落伞；双击下方目标时的撑伞飘落属于 `call`。

### 开场与日常动作

开启 `dropIn` 时，小墨会撑着完整的红白纸伞从视口内飘下来，左右轻摆并悬在圣诞帽上方；落地后先挥手打招呼，再进入随机日常循环。`start` 指定的行如果离视口顶部太近、放不下整套降落伞和足够的下落空间，开场会改落在它下方有余量的可见行；没有其他行时仍回到指定行。

待机时会按精力和行为开关，从散步、跑步、坐下、挥手、伸懒腰、跳舞六种动作中随机选择下一步。坐下会先走到较近的行尾；`sprint`、`sit` 或 `fidget` 关闭后，对应动作不再进入候选。攀爬、跳跃、吊钩、侧手翻和零散小动作仍默认开启，但以低概率穿插，保持六种日常动作是主要节奏。

### 互动与动作

小墨会随机眨眼，并在平静时偶尔望向鼠标（`cursor`）。每 15–31 秒，他会在安静的状态下偶尔自言自语一句（`talk`），气泡会避开正文文字并自动消失。

- **戳一戳**（`poke`）：短按角色会跳起、冒出爱心并随机回话。按住并拖动仍是拎起与投掷，不会误触发戳一戳；触摸操作遵循相同的短按与拖动区分。
- **双击页面**（`call`）：双击任意非交互区域，小墨会跑向该处并回话；目标是明显更低的文字行时，他会撑开红、纸白、金色的降落伞横移飘落，落地后回话，向上或同高度仍沿正文跑跳。链接、按钮、输入框等交互控件保留原生双击行为；双击角色本身按两次戳一戳处理。
- **快速划过**（`skittish`）：鼠标以较快速度从小墨身边掠过时，他会朝反方向受惊跳开；慢速移动或直接经过角色命中区不会触发。
- **围巾**：红围巾会随走路、跑步、空中、跳舞、伸懒腰、打喷嚏和睡眠动作飘动；开启“减少动态效果”时保持静止。
- **动作**：打招呼（`greet`，回“你好呀！”）、挥手（`wave`）、跳一跳（`jump`）、跳舞（`dance`，冒音符）、看书（`read`，捧书）、打喷嚏（`sneeze`）、哄睡（`sleep`，冒 z）、叫醒（`wake`）、爬字边（`climb`）、钩索（`hook`）、戳一戳（`poke`）、跑向目标（`runTo`）、走到目标（`walkTo`）、坐下（`sit`）、侧手翻（`cartwheel`）、冲刺（`sprint`）和自定义气泡（`say`）。`sleep()` 不传时长会一直睡到被叫醒；`wake()` 或新命令会取消当前动作并让原 Promise 返回 `false`。

### 自动节日日历

`calendar.enabled = true` 时，页面加载会按 `timeZone` 对应的民用日期选择当天皮肤。角色跨过当地午夜后自动换装；页面恢复可见、重新获得焦点以及最多每 6 小时也会重新核对，因此休眠或后台节流后仍能追上日期。

`timeZone` 接受 IANA 时区名，默认 `Asia/Shanghai`；无效值会回退到上海时区。固定公历节日直接按当地月日判断，春节、元宵、端午、七夕、中秋、重阳使用 `Intl` 的中国农历（并排除闰月），清明和冬至按太阳黄经计算当地交节日。`fallback` 是没有节日时的全年日常皮肤，默认 `default`。

多个节日落在同一天时按 `priority` 取第一个可用节日；未列出的节日会按默认顺序补在后面。默认优先级为：

```toml
priority = [
  "winter-solstice", "spring-festival", "lantern-festival", "mid-autumn",
  "dragon-boat", "qixi", "double-ninth", "qingming", "new-year",
  "valentines-day", "national-day", "labor-day", "childrens-day",
  "halloween", "christmas",
]
```

只有已注册的皮肤才能被选中；缺少对应节日皮肤时会继续尝试下一项，最后使用 `fallback`。

全年内置皮肤如下，共 16 套：

| 皮肤 ID | 显示日期 |
| --- | --- |
| `default` | 其他日期，全年日常 |
| `new-year` | 1 月 1–3 日 |
| `spring-festival` | 除夕至正月初七 |
| `lantern-festival` | 正月十四至十六 |
| `valentines-day` | 2 月 14 日 |
| `qingming` | 清明交节日及前后各一天 |
| `labor-day` | 5 月 1–3 日 |
| `childrens-day` | 6 月 1 日 |
| `dragon-boat` | 五月初四至初六 |
| `qixi` | 七月初七 |
| `mid-autumn` | 八月十四至十六 |
| `national-day` | 10 月 1–3 日 |
| `double-ninth` | 九月初九 |
| `halloween` | 10 月 30–31 日 |
| `winter-solstice` | 冬至交节当天 |
| `christmas` | 12 月 20–26 日 |

### 配置校验

页面配置会先校验类型、有限数值、数值范围、皮肤名、行为名和日历字段。发现错误时，浏览器控制台输出以 `[inkstone] little-guy configuration:` 开头的警告，并使用该字段的默认值；`size`、`energy`、`adventure` 和 `zIndex` 超出范围时会钳制到有效区间。初始化时未知皮肤会回退到已注册的 `default`（没有它时使用第一个已注册皮肤）；运行时 `set({ skin })` 遇到未知名称则保留当前皮肤。无效的时区、回退皮肤和节日 ID 也会被忽略或回退。

配置 JSON 无法解析时同样会输出警告并回到完整默认值。`set({ size })` 收到非有限数值时会保留当前尺寸。`set({ ... })` 的其他字段沿用同一套校验规则。

### 声明式皮肤

内置皮肤由 `defineSkin()` 编译。每个配饰可以放在独立模块中，声明 `id`、`label`、`slot`、`anchor`、`priority`、`requires`、`headroom`、`createState`、`updateMotion` 和一个或多个 `layers`。例如：

```js
import { drawBody } from "../accessories/body.js";
import { defineSkin } from "../core/skin-definition.js";

const winter = defineSkin({
  id: "winter",
  label: "Winter",
  season: "winter",
  body: drawBody,
  accessories: [{
    id: "snow-crown",
    label: "雪冠",
    slot: "headwear",
    anchor: "head",
    priority: 10,
    requires: [],
    headroom: ({ S }) => 2 * S,
    createState: () => ({ crown: { tilt: 0 } }),
    updateMotion: ({ motion, dt, reduce }) => {
      if (reduce) motion.crown.tilt = 0;
      else motion.crown.tilt *= Math.max(0, 1 - 8 * dt);
    },
    layers: [
      { stage: "headwear", order: 10, draw: drawSnowCrown },
    ],
  }],
});
```

`body` 和每层的 `draw` 是必需函数。`slot` 是配饰占用的唯一槽位，`anchor` 是供组合和调试读取的附着点（省略时等于 `slot`）；`priority` 默认 `0`。`requires` 可以写字符串或数组。`headroom` 数字或 `({ S }) => number` 函数均可，参与编译后皮肤的头顶空间计算。`createState({ S })` 返回的状态片段会浅合并，`updateMotion(context)` 推进这些片段；不需要动作的静态配饰可以省略这两个函数。

绘制层按 `stage` 分组，可用阶段为 `behind`、`neckwear`、`chest`、`headwear`、`charm`、`handheld`，对应编译后的 `drawBehind`、`drawNeckwear`、`drawChest`、`drawHeadwear`、`drawCharm`、`drawHandheld`。同阶段先按 `order` 排序，再按配饰和层的声明顺序执行。引擎完整顺序为后景、骨架、颈部服饰、身体、胸前配饰、头部、头饰、挂饰、手持物；围巾尾、背包和伞等配饰因此能分别落在身体前后。

组合规则如下：

- `enabled: false` 的配饰不参与皮肤。同一槽位只保留 `priority` 最高的配饰；优先级相同时保留先声明的一个，并把丢弃记录写入编译结果的 `diagnostics.conflicts`。
- 槽位确定后检查 `requires`。缺少已选依赖的配饰会被裁掉，并重复检查连锁依赖；记录位于 `diagnostics.missingDependencies`。
- 编译结果保留只读的 `accessories`、`anchors`、`layers`、`diagnostics`、`headroom`、`createState`、`updateMotion`，并按有配饰的阶段生成绘制钩子。`skins/index.js` 是唯一内置清单，控制器通过 `registerSkins(builtInSkins)` 注册；`registerSkin()` 拒绝未经 `defineSkin()` 编译的对象。

### 模块布局

```text
assets/js/little-guy/
├── core/          # 引擎、配置校验、节日日历、配色、日常动作选择、皮肤编译与注册
├── accessories/   # 共享身体、圣诞与全年节日头饰/服饰/手持物、围巾、铃铛
├── skins/         # 16 套全年皮肤及唯一内置清单
└── index.js       # Hugo 配置、自动日历、注册、开关与主题同步
```

节日配件拆在 `festival-headwear.js`、`festival-wear.js`、`festival-handheld.js` 和共享的 `scarf.js` 中，由各皮肤组合；圣诞皮肤组合红白圣诞帽、红围巾和依赖帽尖的金色铃铛，日常皮肤不带配饰。新增内置皮肤时，从 `skins/` 导出 `defineSkin()` 结果，再加入 `skins/index.js` 的 `builtInSkins`。示例站点提供 `05-character.md` / `05-character.zh-cn.md`（访问 `/little-guy/`）以及 `little-guy-demo` shortcode，可预览自动节日、全部 16 套皮肤、尺寸、动作按钮、明暗主题和减少动态效果。

### 运行时

控制器可用作 `window.inkstoneLittleGuy`：

- `enable()`、`disable()` 和 `toggle()` 控制当前页面开关；关闭时销毁画布并停止日历定时检查。
- `refresh()` 重新测量正文行和画布。
- `set({ skin, size, color, everyLine, behaviors, calendar, ... })` 更新运行时选项。未知皮肤或无效 `size` 会输出警告并保留当前值；改变尺寸会销毁角色并按新比例重建。
- `set({ skin: "mid-autumn" })` 会选择固定皮肤并关闭自动日历；`set({ calendar: { enabled: true } })` 会恢复自动模式并立即应用当天节日。同一调用中显式传入 `calendar.enabled: true` 时，以自动模式为准。
- `skins()` 返回所有已注册皮肤的 `id`、`label`、`season` 和 `accessories` 摘要。
- `actions()` 返回可调用动作的白名单：`greet`、`wave`、`jump`、`dance`、`read`、`sneeze`、`sleep`、`wake`、`climb`、`poke`、`runTo`、`walkTo`、`sit`、`cartwheel`、`hook`、`sprint`、`say`。
- `action(name, ...args)` 调用白名单中的动作；未知名称或角色已关闭时返回 `false`。多数动作返回完成时解析为 `true` 或 `false` 的 Promise，`say()` 在气泡消失时解析，`poke()` 与 `wake()` 直接返回布尔值。
- `state()` 返回 `enabled`、`initialized`、当前 `skin`、`size`、引擎状态，以及 `calendar` 的 `enabled`、`timeZone`、`fallback`、`priority`、`holiday`、`label` 和 `date`。引擎状态包含当前 `action`（如 `stand`、`walk`、`dance`、`sleep`）和 `sleeping` 布尔值。

## 自定义

### 设计 token

颜色、间距、字号、字体栈都在 `assets/css/variable.css` 用 Tailwind v4 `@theme` 块声明。覆盖时在你站点的 `assets/css/main.css` 加：

```css
@theme {
  --color-accent: #your-color;
  --font-family-prose: "Your Serif", "LXGW WenKai", serif;
}
```

### Override base template / partials / shortcodes

Hugo 的主题继承：把同名文件放进站点 `layouts/partials/` 或 `layouts/shortcodes/` 即可替换主题版本。示例自定义页脚：

```html
<!-- layouts/partials/footer.html -->
<footer class="footer">
  <p>© {{ now.Format "2006" }} {{ .Site.Params.author }}. Custom footer here.</p>
</footer>
```

覆盖 `head.html`、`sidebar.html`、`scripts.html` 或某个 shortcode 时，整个文件会被替换；主题不会再自动补回其中的 CSS、JS、meta 或交互逻辑。要追加时，请先复制主题文件再修改。旧版本 `layouts/baseof.html` 覆盖文件应迁移到 `layouts/_default/baseof.html`。

如果覆盖 `assets/css/main.css`，它也会整体替换主题样式入口；应先复制 [`assets/css/main.css`](./assets/css/main.css)，再添加自己的 `@theme` 或规则。

## Testing

```bash
npm ci
npm test
```

验证包括 Hugo 0.128 / 0.171 构建、fixture 站点、生成 HTML、RSS、sitemap、本地链接、CSS 资源、`html-validate`、headless Chrome、axe、交互行为和性能预算。CI 若使用 Linux Chrome，可设置 `CHROME_PATH=/usr/bin/google-chrome`。完整边界见 [`SHORT-CONTRACT.md`](./SHORT-CONTRACT.md)。

## 启用 Pagefind 搜索

主题已经内置 `⌘K` modal UI；搜索索引由 Pagefind 在构建后生成：

```bash
npm install -D pagefind
# package.json scripts:
#   "build": "hugo --gc --minify && pagefind --site public"
```

构建产物 `public/pagefind/` 会被 `assets/js/search.js` 自动加载。

## 浏览器支持

主题用 Tailwind v4，目标 baseline：

- Chrome/Edge ≥ 120
- Safari ≥ 16.4
- Firefox ≥ 121

不支持 IE 11 / 老旧 Android Browser。

## License

MIT — 见 [LICENSE](./LICENSE)。

## Credits

- [LXGW WenKai](https://github.com/lxgw/LxgwWenKai) — © Lin Xiang Wei, OFL 1.1
- [Noto Serif SC](https://github.com/notofonts/noto-cjk) — © Google, OFL 1.1
- [Heroicons](https://heroicons.com/) / [Phosphor](https://phosphoricons.com/) — MIT

## Issues / 贡献

Issue 或 PR 欢迎到 [github.com/BerBai/inkstone](https://github.com/BerBai/inkstone) 提交。

## Author

[Jason](https://github.com/BerBai)

## 友链

- [LINUX DO - 新的理想型社区](https://linux.do/)
