# Inkstone

> A minimal bilingual Hugo theme for longreads. Tailwind v4, CJK-native, 25+ content shortcodes.
> [中文](./README.md) · [English](./README.en.md)

![Inkstone screenshot](https://raw.githubusercontent.com/BerBai/inkstone/main/images/screenshot.png)

**Inkstone** is a minimal Hugo theme built for **longreads** — articles that reward slow reading. It ships with bilingual i18n, 25+ content shortcodes, and careful CJK typography out of the box.

- 🌐 **Bilingual i18n** — English / 中文 UI strings shipped; extensible to any language
- 📐 **CJK typography** — Auto-detects Chinese, character-based reading time, line-height tuned for mixed scripts
- 🧩 **25+ shortcodes** — admonition, callout, gallery, video, tab, mermaid, markmap, math, more
- 🎨 **Tailwind v4** — Uses Hugo 0.128+ built-in `css.TailwindCSS`, no separate build step needed
- 🔍 **Pagefind search** — Built-in `⌘K` modal; index opt-in via your build pipeline
- 🌓 **Dark mode** — Respects `prefers-color-scheme`, toggle persists to `localStorage`
- 🎄 **Optional reading companion** — 16 year-round festival skins selected automatically by date, with layout-aware movement and reduced-motion support

## Stable contract

Before upgrading or overriding the theme, read [`SHORT-CONTRACT.md`](./SHORT-CONTRACT.md). It lists stable layouts, partials, shortcodes, params, CSS behavior, and files that are implementation details.

## Quick Start

### Option 1: git submodule (recommended)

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

### Option 2: Hugo Modules

```bash
hugo new site mysite
cd mysite
hugo mod init github.com/<you>/mysite
```

In `hugo.toml` add:

```toml
[module]
  [[module.imports]]
    path = "github.com/BerBai/inkstone"

[security.exec]
  allow = ['^(dart-)?sass$', '^go$', '^git$', '^node$', '^postcss$', '^tailwindcss$']
```

Then:

```bash
hugo mod get github.com/BerBai/inkstone@latest
hugo server
```

### Option 3: direct clone (not recommended for production)

```bash
git clone https://github.com/BerBai/inkstone themes/inkstone
cat >> hugo.toml <<'EOF'
theme = "inkstone"

[security.exec]
  allow = ['^(dart-)?sass$', '^go$', '^git$', '^node$', '^postcss$', '^tailwindcss$']
EOF
hugo server
```

## Requirements

- **Hugo extended ≥ 0.128** (for `css.TailwindCSS`)
- **Tailwind v4 CLI** (see [Tailwind v4 Setup](#tailwind-v4-setup) below)
- **Node.js** (only if installing Tailwind via npm; standalone CLI needs no Node)
- **Pagefind** (optional, only for search): `npm install -D pagefind`, then `pagefind --site public` after `hugo`

## Tailwind v4 Setup

The theme uses Hugo 0.128+'s built-in `css.TailwindCSS` function for Tailwind v4 processing. The function needs the `tailwindcss` binary on `PATH`; Hugo 0.171+ also requires `tailwindcss` in the site's `security.exec.allow` list (already included in Quick Start and the minimal config below). Three installation paths, ranked by recommendation:

### Path A: npm install (most common)

Best for development environments already using Node tooling:

```bash
# In your site root
npm init -y    # if package.json doesn't exist
npm install -D tailwindcss @tailwindcss/cli
```

Hugo automatically picks up `./node_modules/.bin/tailwindcss`. No PATH config needed — Hugo 0.128+ searches `node_modules/.bin` first.

**Pros**: version locked via `package-lock.json`; integrates with npm/CI workflows
**Cons**: requires Node.js + npm (~200MB `node_modules/`)

### Path B: standalone CLI (zero Node)

Tailwind ships an official single binary at [tailwindlabs/tailwindcss releases](https://github.com/tailwindlabs/tailwindcss/releases):

```bash
# macOS arm64 example (replace URL for your platform)
curl -fsSL https://github.com/tailwindlabs/tailwindcss/releases/latest/download/tailwindcss-macos-arm64 \
  -o /usr/local/bin/tailwindcss
chmod +x /usr/local/bin/tailwindcss

# Verify
tailwindcss --help
```

Or via Homebrew:

```bash
brew install tailwindcss
```

**Pros**: no Node.js dependency; CI images stay small (skip Node entirely)
**Cons**: version not managed via `package.json`; manual sync; potential drift across machines/CI

### Path C: CI example

GitHub Actions running Hugo build:

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: '22'
- run: npm install         # fetches tailwindcss into node_modules
- uses: peaceiris/actions-hugo@v3
  with:
    hugo-version: '0.171.0'
    extended: true
- run: hugo --gc --minify  # finds tailwindcss in node_modules/.bin automatically
```

Note: `peaceiris/actions-hugo` doesn't add `node_modules/.bin` to PATH, but Hugo internally searches there, so this order works.

### Troubleshooting

If Hugo 0.171+ reports `access denied: "tailwindcss" is not whitelisted`, add the `[security.exec]` allowlist from the minimal configuration above to the site's `hugo.toml`. Installing Tailwind or changing `PATH` alone does not bypass this security policy.

`hugo` errors with `binary with name "tailwindcss" not found in PATH`:

1. Check `which tailwindcss` — if installed via npm, temp-export: `export PATH="./node_modules/.bin:$PATH"`
2. Check `tailwindcss --help` runs (macOS first run may need `chmod +x`)
3. Check Hugo version ≥ 0.128: `hugo version`

## Configuration

Minimal `hugo.toml`:

```toml
baseURL = "https://example.com/"
title = "My Site"
theme = "inkstone"
defaultContentLanguage = "en"
defaultContentLanguageInSubdir = false
hasCJKLanguage = true   # only if your content contains CJK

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
  jsdelivrMirror = "https://cdn.jsdmirror.com"   # CDN prefix (cn-friendly)
```

Full example: [`exampleSite/hugo.toml`](./exampleSite/hugo.toml).

### Multilingual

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

UI strings live in `themes/inkstone/i18n/en.toml` and `zh-cn.toml`. To add a language, copy a file and translate the values.

### Shortcode CDN versions

Library versions used by integration shortcodes are configured under `[params]`:

```toml
[params]
  jsdelivrMirror   = "https://cdn.jsdmirror.com"
  g2Version        = "5.4.8"
  mathjaxVersion   = "4"
  mermaidVersion   = "11.14.0"
  markmapVersion   = "0.18.12"
  videojsVersion   = "8.10.0"
  swiperVersion    = "11.1.4"
  # Full list: see exampleSite/hugo.toml
```

## Shortcodes

The theme ships with 25+ content shortcodes. Full demo and parameter reference: [`exampleSite/content/shortcodes-demo.md`](./exampleSite/content/shortcodes-demo.md) (after starting the demo, visit `/shortcodes-demo/`).

By category:

- **Callouts**: `callout`, `admonition`
- **Layout**: `flex`, `flex-item`, `tab`, `tab-item`, `details`
- **Code & Text**: `highlight`, `include`, `include-code`, `copy-to-clipboard`, `pseudocode`, `button`, `pullquote`
- **Media**: `figure`, `image-compare`, `gallery`, `video`, `youtube`, `bilibili`, `song`, `swiper`
- **Diagrams**: `antv-g2` (mermaid / markmap auto-detected from fenced codeblocks)
- **External**: `iframe` (with theme bridge), `douban-card`, `wechat-qr`

## Little Guy

The theme includes an optional reading companion. He stands on the real lines of the article, follows layout and scroll changes, and can be picked up and dragged. The feature is off by default; the site must explicitly enable it before the theme emits the configuration, module script, and sidebar control.

### Enable and scope

```toml
[params.littleGuy]
  enabled = true
  skin = "default"             # fixed skin when the automatic calendar is off
  scope = ["home", "posts"]

  [params.littleGuy.calendar]
    enabled = true             # select a year-round skin from the date
    timeZone = "Asia/Shanghai"
    fallback = "default"
```

`scope` selects the pages that load the character: `home` matches the home page, `posts` matches the `posts` section, `page` matches a regular page without a section, and `all` matches every page. A single string is also accepted. To opt one page out, add this to its front matter:

```yaml
littleGuy: false
```

The site must first set `enabled = true`; per-page `littleGuy: false` only turns the character off for that page.

Frequently used options are listed below; theme defaults live in [`hugo.toml`](./hugo.toml), and runtime fallback values live in [`core/config.js`](./assets/js/little-guy/core/config.js):

| Option | Purpose |
| --- | --- |
| `selector` / `start` | Article elements the character can stand on, and the initial landing target |
| `skin` | Fixed skin in manual mode; the calendar takes over when `calendar.enabled = true` |
| `calendar` | Year-round holiday skin calendar, described below |
| `size` | Character scale, from `0.5` to `3` |
| `energy` / `adventure` | `energy` biases the daily action rhythm; `adventure` controls exploration such as climbing and jumping |
| `draggable` | Whether the character can be picked up and dragged |
| `reducedMotion` | `respect` honors the system reduced-motion preference; `ignore` plays movement anyway |
| `zIndex` | Canvas layer, default `30`, below the table of contents and dialogs |
| `everyLine` | Whether the character may stand on blank lines; defaults to `true` |
| `lazy` | Initializes during idle time; set to `false` to initialize immediately |
| `color` | Optional outline CSS color; empty uses a fixed ink outline that does not invert with the light or dark theme |
| `behaviors` | Turns individual autonomous actions on or off; all keys are listed below |

`behaviors` contains all 22 keys: `climb`, `jump`, `sit`, `hopOff`, `cursor`, `dropIn`, `cartwheel`, `sprint`, `trip`, `hook`, `swing`, `ragdoll`, `slide`, `dizzy`, `panic`, `fidget`, `startle`, `brace`, `talk`, `poke`, `call`, and `skittish`. All are enabled by default. `talk`, `poke`, `call`, and `skittish` control self-talk, poking, running to a double-click, and hopping away from a fast cursor pass; `cursor` controls looking toward the pointer, and `dropIn` controls the opening parachute; canopy descents to a lower double-click target belong to `call`.

### Opening and daily motions

With `dropIn` enabled, Inky descends into the viewport under a complete red, paper-white, and gold paper canopy. He drifts from side to side, with the canopy clear of the hat, waves hello after landing, and then enters the random daily loop. If the line named by `start` is too close to the top of the viewport to fit the canopy and a visible descent, the opening lands on the next visible line with enough room instead; with no other candidate it still returns to the configured line.

When idle, he chooses the next motion from walk, run, sit, wave, stretch, and dance according to his energy and enabled behaviors. Sitting first walks to the nearer end of the line. Disabling `sprint`, `sit`, or `fidget` removes the corresponding choices. Climbing, jumping, hooking, cartwheels, and smaller idle gestures remain enabled by default and appear at a low rate, keeping the six daily actions as the main rhythm.

### Interactions and actions

Inky blinks at random and, when calm, occasionally looks toward the pointer (`cursor`). Every 15–31 seconds he may quietly talk to himself (`talk`) while idle; the bubble avoids body text and closes on its own.

- **Poke** (`poke`): a short tap makes him hop, show a heart, and answer with a random line. Pressing and dragging still picks him up and throws him without triggering a poke; touch uses the same tap-versus-drag threshold.
- **Double-click** (`call`): double-clicking any non-interactive page area makes him head to that spot and call back; when the target line sits clearly lower, he opens the red, paper-white, and gold canopy, glides across while descending, and calls back after landing. Higher or level targets still use his normal run and jump. Links, buttons, inputs, and other controls keep their native double-click behavior; double-clicking the character itself counts as two pokes.
- **Fast pass** (`skittish`): a quick pointer pass close to his body makes him hop away in the opposite direction. Slow movement or a pointer directly over his hit area does not trigger it.
- **Scarf**: the red scarf responds to walking, running, airtime, dancing, stretching, sneezing, and sleeping; it stays still when reduced motion is enabled.
- **Actions**: greet (`greet`, says “你好呀！”), wave (`wave`), jump (`jump`), dance (`dance`, with music notes), read (`read`, holding a book), sneeze (`sneeze`), sleep (`sleep`, with z symbols), wake (`wake`), climb a text edge (`climb`), grapple hook (`hook`), poke (`poke`), run to a target (`runTo`), walk to a target (`walkTo`), sit (`sit`), cartwheel (`cartwheel`), sprint (`sprint`), and a custom bubble (`say`). `sleep()` without a duration sleeps until woken; `wake()` or a new command cancels the current task and resolves its Promise with `false`.

### Automatic holiday calendar

When `calendar.enabled = true`, page load selects the skin for the current civil date in `timeZone`. The character changes skin after local midnight; it also rechecks when the page becomes visible or regains focus and at least every 6 hours, so it catches up after sleep or background-tab throttling.

`timeZone` accepts an IANA time-zone name and defaults to `Asia/Shanghai`; an invalid value falls back to Shanghai. Fixed Gregorian holidays use the local month and day. Spring Festival, Lantern Festival, Dragon Boat, Qixi, Mid-Autumn, and Double Ninth use `Intl`'s Chinese calendar and ignore leap months. Qingming and Winter Solstice are calculated from apparent solar longitude for the local civil date. `fallback` is the everyday skin used when no holiday matches; it defaults to `default`.

When holidays overlap, the first available entry in `priority` wins. Omitted holidays are appended in their default order. The default order is:

```toml
priority = [
  "winter-solstice", "spring-festival", "lantern-festival", "mid-autumn",
  "dragon-boat", "qixi", "double-ninth", "qingming", "new-year",
  "valentines-day", "national-day", "labor-day", "childrens-day",
  "halloween", "christmas",
]
```

Only registered skins can be selected. If a holiday skin is unavailable, the resolver tries the next matching holiday and eventually uses `fallback`.

There are 16 built-in skins for the full year:

| Skin ID | Dates |
| --- | --- |
| `default` | Every other day, all year |
| `new-year` | January 1–3 |
| `spring-festival` | Lunar New Year's Eve through lunar day seven |
| `lantern-festival` | Lunar month one, days 14–16 |
| `valentines-day` | February 14 |
| `qingming` | The Qingming solar-term date and one day on either side |
| `labor-day` | May 1–3 |
| `childrens-day` | June 1 |
| `dragon-boat` | Lunar month five, days 4–6 |
| `qixi` | Lunar month seven, day 7 |
| `mid-autumn` | Lunar month eight, days 14–16 |
| `national-day` | October 1–3 |
| `double-ninth` | Lunar month nine, day 9 |
| `halloween` | October 30–31 |
| `winter-solstice` | The Winter Solstice solar-term date |
| `christmas` | December 20–26 |

### Configuration validation

The page configuration is checked for types, finite numbers, numeric ranges, skin names, behavior names, and calendar fields. On an error, the browser console shows a warning beginning with `[inkstone] little-guy configuration:` and the affected field uses its default. Out-of-range `size`, `energy`, `adventure`, and `zIndex` values are clamped to the valid interval. At initialization, an unknown skin falls back to a registered `default` skin (or the first registered skin when `default` is unavailable); runtime `set({ skin })` keeps the current skin when the requested name is unknown. Invalid time zones, fallback skins, and holiday IDs are ignored or fall back as well.

Invalid configuration JSON also logs a warning and returns to the complete defaults. `set({ size })` keeps the current size when given a non-finite number. Other fields passed to `set({ ... })` use the same validation rules.

### Declarative skins

Built-in skins are compiled by `defineSkin()`. Each accessory can live in its own module and declare `id`, `label`, `slot`, `anchor`, `priority`, `requires`, `headroom`, `createState`, `updateMotion`, and one or more `layers`. For example:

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
    label: "Snow crown",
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

`body` and each layer's `draw` are required functions. `slot` is the single slot occupied by the accessory, and `anchor` is attachment metadata available to composition and diagnostics (it defaults to `slot`); `priority` defaults to `0`. `requires` accepts a string or array. `headroom` may be a number or a `({ S }) => number` function and contributes to the compiled skin's overhead calculation. State fragments returned by `createState({ S })` are shallow-merged, and `updateMotion(context)` advances them; static accessories can omit both functions.

Draw layers are grouped by `stage`, with `behind`, `neckwear`, `chest`, `headwear`, `charm`, and `handheld` available, compiled into `drawBehind`, `drawNeckwear`, `drawChest`, `drawHeadwear`, `drawCharm`, and `drawHandheld`. Within a stage, layers sort by `order`, then accessory and layer declaration order. The engine draws background, skeleton, neckwear, body, chest pieces, head, headwear, charms, and handheld pieces in that order, allowing scarf tails, backpacks, and umbrellas to sit behind or in front of the body as needed.

Composition follows these rules:

- Accessories with `enabled: false` are excluded. A slot keeps only its highest-priority accessory; ties keep the first declaration and record the discarded entry in `diagnostics.conflicts`.
- After slots are settled, `requires` is checked. An accessory missing a selected dependency is pruned, and cascading dependencies are rechecked until stable; records are available in `diagnostics.missingDependencies`.
- The compiled skin retains read-only `accessories`, `anchors`, `layers`, `diagnostics`, `headroom`, `createState`, and `updateMotion`, and exposes hooks only for stages that have layers. `skins/index.js` is the single built-in manifest and the controller registers it with `registerSkins(builtInSkins)`; `registerSkin()` rejects objects that were not compiled by `defineSkin()`.

### Module layout

```text
assets/js/little-guy/
├── core/          # Engine, config validation, holiday calendar, palette, daily action chooser, skin compiler/registry
├── accessories/   # Shared body, year-round headwear/wear/handheld pieces, scarf, and bell
├── skins/         # 16 year-round skin compositions and the single built-in manifest
└── index.js       # Hugo config, automatic calendar, registration, toggle, and theme sync
```

Festival accessories are split across `festival-headwear.js`, `festival-wear.js`, `festival-handheld.js`, and the shared `scarf.js`, then composed by each skin. The Christmas skin combines the red-and-white Santa hat, red scarf, and a golden bell attached to the hat tip; the everyday skin has no accessories. To add a built-in skin, export a `defineSkin()` result from `skins/`, then add it to `builtInSkins` in `skins/index.js`. The example site ships `05-character.md` / `05-character.zh-cn.md` (browse at `/little-guy/`) and the `little-guy-demo` shortcode for an interactive preview of the automatic calendar, all 16 skins, sizes, action buttons, light and dark themes, and reduced motion.

### Runtime

The controller is available as `window.inkstoneLittleGuy`:

- `enable()`, `disable()`, and `toggle()` control the current page switch; disabling destroys the canvas and stops the calendar timer.
- `refresh()` measures article lines and the canvas again.
- `set({ skin, size, color, everyLine, behaviors, calendar, ... })` updates runtime options. An unknown skin or invalid `size` logs a warning and keeps the current value; changing `size` destroys the character and recreates it at the new scale.
- `set({ skin: "mid-autumn" })` chooses a fixed skin and disables the automatic calendar. `set({ calendar: { enabled: true } })` restores automatic mode and immediately applies today's holiday. An explicit `calendar.enabled: true` in the same call keeps automatic mode in control.
- `skins()` returns each registered skin's `id`, `label`, `season`, and `accessories` summary.
- `actions()` returns the callable action whitelist: `greet`, `wave`, `jump`, `dance`, `read`, `sneeze`, `sleep`, `wake`, `climb`, `poke`, `runTo`, `walkTo`, `sit`, `cartwheel`, `hook`, `sprint`, and `say`.
- `action(name, ...args)` runs an action from that whitelist; an unknown name or a disabled character returns `false`. Most actions return a Promise resolving to `true` or `false` when finished, `say()` resolves when its bubble closes, and `poke()` and `wake()` return booleans directly.
- `state()` returns `enabled`, `initialized`, the active `skin` and `size`, the running engine state, and `calendar` fields `enabled`, `timeZone`, `fallback`, `priority`, `holiday`, `label`, and `date`. The engine state includes the current `action` (such as `stand`, `walk`, `dance`, or `sleep`) and a `sleeping` boolean.

## Customization

### Design tokens

Colors, spacing, font sizes, font stacks are declared in `assets/css/variable.css` using Tailwind v4's `@theme` block. To override, in your site's `assets/css/main.css`:

```css
@theme {
  --color-accent: #your-color;
  --font-family-prose: "Your Serif", "LXGW WenKai", serif;
}
```

### Override base template / partials / shortcodes

Hugo's theme inheritance: drop a same-named file into your site's `layouts/partials/` or `layouts/shortcodes/` to replace the theme version. Example:

```html
<!-- layouts/partials/footer.html -->
<footer class="footer">
  <p>© {{ now.Format "2006" }} {{ .Site.Params.author }}. Custom footer here.</p>
</footer>
```

When overriding `head.html`, `sidebar.html`, `scripts.html`, or a shortcode, the whole file is replaced. The theme does not automatically restore the CSS, JS, meta, or interaction logic it contains. To append, copy the theme file first and edit it. An old `layouts/baseof.html` override must move to `layouts/_default/baseof.html`.

If you override `assets/css/main.css`, you also replace the theme style entry. Copy [`assets/css/main.css`](./assets/css/main.css) before adding your own `@theme` or rules.

## Testing

```bash
npm ci
npm test
```

The suite builds with Hugo 0.128 and 0.171, checks fixture sites, generated HTML, RSS, sitemap, local links, CSS assets, `html-validate`, headless Chrome, axe, interaction behavior, and the performance budget. For Linux CI Chrome, set `CHROME_PATH=/usr/bin/google-chrome`. Full boundaries are in [`SHORT-CONTRACT.md`](./SHORT-CONTRACT.md).

## Enabling Pagefind search

The theme bundles the `⌘K` modal UI. The search index is generated by Pagefind after Hugo builds:

```bash
npm install -D pagefind
# package.json scripts:
#   "build": "hugo --gc --minify && pagefind --site public"
```

`assets/js/search.js` automatically loads from `public/pagefind/`.

## Browser support

Tailwind v4 baseline:

- Chrome/Edge ≥ 120
- Safari ≥ 16.4
- Firefox ≥ 121

No IE 11 / legacy Android Browser support.

## License

MIT — see [LICENSE](./LICENSE).

## Credits

- [LXGW WenKai](https://github.com/lxgw/LxgwWenKai) — © Lin Xiang Wei, OFL 1.1
- [Noto Serif SC](https://github.com/notofonts/noto-cjk) — © Google, OFL 1.1
- [Heroicons](https://heroicons.com/) / [Phosphor](https://phosphoricons.com/) — MIT

## Issues / Contributions

Issues or PRs welcome at [github.com/BerBai/inkstone](https://github.com/BerBai/inkstone).

## Author

[Jason](https://github.com/BerBai)
