#!/usr/bin/env node

import { createRequire } from "node:module";
import { createServer } from "node:http";
import { statSync, createReadStream } from "node:fs";
import { join, normalize, relative, resolve } from "node:path";

const dependencyRoot = process.argv[2] ? resolve(process.argv[2]) : "";
const themeRoot = process.argv[3] ? resolve(process.argv[3]) : "";
if (!dependencyRoot || !themeRoot) {
  console.error("usage: node little-guy-check.mjs <dependency-root> <theme-root>");
  process.exit(2);
}

const require = createRequire(`${dependencyRoot}/`);
const { chromium } = require("playwright-core");
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

const fixture = `<!doctype html>
<meta charset="utf-8">
<title>Little Guy module checks</title>
<link rel="icon" href="data:,">
<script type="module">
import { LITTLE_GUY_BEHAVIORS, sanitizeGuyConfig } from "/assets/js/little-guy/core/config.js";
import { defineSkin } from "/assets/js/little-guy/core/skin-definition.js";
import {
  DEFAULT_CALENDAR_TIME_ZONE,
  millisecondsUntilNextCalendarDay,
  resolveHolidaySelection,
} from "/assets/js/little-guy/core/holiday-calendar.js";
import {
  getRegisteredSkin,
  registerSkin,
} from "/assets/js/little-guy/core/skin-registry.js";
import { builtInSkins } from "/assets/js/little-guy/skins/index.js";
import { inkstoneCharacterColors } from "/assets/js/little-guy/core/palette.js";
import { DAILY_ACTIONS, chooseDailyAction, dailyActionWeights } from "/assets/js/little-guy/core/daily-actions.js";

window.littleGuyTestApi = {
  LITTLE_GUY_BEHAVIORS,
  sanitizeGuyConfig,
  defineSkin,
  getRegisteredSkin,
  registerSkin,
  builtInSkins,
  inkstoneCharacterColors,
  DAILY_ACTIONS,
  chooseDailyAction,
  dailyActionWeights,
  DEFAULT_CALENDAR_TIME_ZONE,
  millisecondsUntilNextCalendarDay,
  resolveHolidaySelection,
};
window.littleGuyTestReady = true;
</script>`;

const controllerFixture = `<!doctype html>
<meta charset="utf-8">
<title>Little Guy calendar controller checks</title>
<link rel="icon" href="data:,">
<script>
(() => {
  const NativeDate = Date;
  let now = Date.parse("2026-12-26T15:59:58.500Z");
  class CalendarTestDate extends NativeDate {
    constructor(...args) {
      super(...(args.length ? args : [now]));
    }
    static now() { return now; }
  }
  window.Date = CalendarTestDate;
  window.__advanceCalendarTestClock = (milliseconds) => { now += milliseconds; };
})();
</script>
<script id="little-guy-config" type="application/json">{
  "enabled": true,
  "skin": "default",
  "lazy": false,
  "size": 0.85,
  "reducedMotion": "ignore",
  "calendar": {
    "enabled": true,
    "timeZone": "Asia/Shanghai",
    "fallback": "default"
  }
}</script>
<main class="content">
  <h1>Calendar controller</h1>
  <p>This paragraph gives the reading companion real text lines to stand on.</p>
</main>
<script type="module">
import "/assets/js/little-guy/index.js";
window.littleGuyControllerReady = true;
</script>`;

const server = createServer((request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    if (pathname === "/test.html" || pathname === "/controller.html") {
      response.setHeader("Content-Type", mimeTypes[".html"]);
      response.end(pathname === "/test.html" ? fixture : controllerFixture);
      return;
    }
    const filePath = normalize(join(themeRoot, pathname));
    if (relative(themeRoot, filePath).startsWith("..")) {
      response.statusCode = 403;
      response.end("forbidden");
      return;
    }
    if (statSync(filePath).isDirectory()) throw new Error("directory");
    response.setHeader("Content-Type", mimeTypes[filePath.slice(filePath.lastIndexOf("."))] ?? "application/octet-stream");
    createReadStream(filePath).pipe(response);
  } catch {
    response.statusCode = 404;
    response.end("not found");
  }
});

await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const { port } = server.address();
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  channel: "chrome",
});

const problems = [];
const watchPage = (page, label) => {
  page.on("pageerror", (error) => problems.push(`${label} pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`${label} console: ${message.text()}`);
  });
};

try {
  const page = await browser.newPage();
  watchPage(page, "modules");
  await page.goto(`http://127.0.0.1:${port}/test.html`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.littleGuyTestReady === true);

  const result = await page.evaluate(() => {
    const assert = (condition, message) => {
      if (!condition) throw new Error(message);
    };
    const {
      LITTLE_GUY_BEHAVIORS,
      sanitizeGuyConfig,
      defineSkin,
      getRegisteredSkin,
      registerSkin,
      builtInSkins,
      inkstoneCharacterColors,
      DAILY_ACTIONS,
      chooseDailyAction,
      dailyActionWeights,
      DEFAULT_CALENDAR_TIME_ZONE,
      millisecondsUntilNextCalendarDay,
      resolveHolidaySelection,
    } = window.littleGuyTestApi;

    assert(Object.keys(LITTLE_GUY_BEHAVIORS).length === 22, "expected all 22 engine behaviors");
    assert(Object.values(LITTLE_GUY_BEHAVIORS).every((enabled) => enabled === true), "all behaviors should be enabled by default");
    const characterColors = inkstoneCharacterColors();
    assert(characterColors.ink === "#292524" && characterColors.paper === "#FFFEFC", "character body colors must stay stable across themes");

    assert(DAILY_ACTIONS.join(",") === "walk,run,sit,wave,stretch,dance", "daily action order changed");
    const dailyOptions = { energy: 0.5, canRun: true, canSit: true, canFidget: true };
    const dailyWeights = dailyActionWeights(dailyOptions);
    assert(dailyWeights.every(({ weight }) => weight > 0), "every daily action needs a positive default weight");
    const dailyTotal = dailyWeights.reduce((sum, choice) => sum + choice.weight, 0);
    let dailyCursor = 0;
    for (const { action, weight } of dailyWeights) {
      const sample = (dailyCursor + weight / 2) / dailyTotal;
      dailyCursor += weight;
      assert(chooseDailyAction(dailyOptions, () => sample) === action, `daily chooser could not select ${action}`);
    }
    for (const [option, blocked] of [
      ["canRun", "run"],
      ["canSit", "sit"],
      ["canFidget", "stretch"],
      ["canFidget", "dance"],
    ]) {
      for (let i = 0; i < 50; i++) {
        const picked = chooseDailyAction({ ...dailyOptions, [option]: false }, () => (i + 0.5) / 50);
        assert(picked !== blocked, `${blocked} should be unavailable when ${option} is false`);
      }
    }

    const warnings = [];
    const invalid = sanitizeGuyConfig({
      enabled: "yes",
      skin: "missing",
      selector: "",
      start: 42,
      color: "",
      size: "large",
      energy: 4,
      adventure: Number.NaN,
      draggable: 0,
      reducedMotion: "fast",
      zIndex: Infinity,
      everyLine: "yes",
      lazy: "no",
      calendar: {
        enabled: "yes",
        timeZone: "Mars/Olympus_Mons",
        fallback: "missing",
        priority: ["christmas", "not-a-holiday"],
      },
      behaviors: { dropIn: false, brace: "no", slide: true, unexpected: true },
    }, {
      skins: ["default", "christmas"],
      onWarning: (message) => warnings.push(message),
    });
    assert(invalid.enabled === false, "invalid enabled should fall back to false");
    assert(invalid.skin === "default", "unknown skin should fall back to default");
    assert(invalid.selector.startsWith(".content h1"), "invalid selector should fall back");
    assert(invalid.start === ".content h1", "invalid start should fall back");
    assert(invalid.color === null, "invalid color should fall back to theme text");
    assert(invalid.size === 0.85, "invalid size should fall back");
    assert(invalid.energy === 1, "out-of-range energy should clamp");
    assert(invalid.adventure === 0.2, "non-finite adventure should fall back");
    assert(invalid.draggable === true, "invalid draggable should fall back");
    assert(invalid.reducedMotion === "respect", "invalid reducedMotion should fall back");
    assert(invalid.zIndex === 30, "non-finite zIndex should fall back");
    assert(invalid.everyLine === true, "invalid everyLine should fall back");
    assert(invalid.lazy === true, "invalid lazy should fall back");
    assert(invalid.calendar.enabled === false, "invalid calendar.enabled should fall back to false");
    assert(invalid.calendar.timeZone === DEFAULT_CALENDAR_TIME_ZONE, "invalid calendar time zone should fall back");
    assert(invalid.calendar.fallback === "default", "invalid calendar fallback should use default skin");
    assert(invalid.calendar.priority[0] === "christmas" && invalid.calendar.priority.length === 15, "calendar priority should be deduplicated and completed");
    assert(invalid.behaviors.dropIn === false, "valid behavior override should survive");
    assert(invalid.behaviors.slide === true, "valid slide behavior should survive");
    assert(invalid.behaviors.brace === true, "invalid brace value should use default");
    assert(!("unexpected" in invalid.behaviors), "unknown behavior should be ignored");
    assert(warnings.length >= 16, "invalid config values should produce diagnostics");

    const valid = sanitizeGuyConfig({
      enabled: true,
      skin: "winter",
      selector: ".prose p",
      start: ".prose h1",
      color: "#123456",
      size: 2,
      energy: 0.7,
      adventure: 0,
      draggable: false,
      reducedMotion: "ignore",
      zIndex: 42.9,
      everyLine: false,
      lazy: false,
      calendar: {
        enabled: true,
        timeZone: "America/New_York",
        fallback: "winter",
        priority: ["christmas", "spring-festival"],
      },
      behaviors: { dropIn: false, brace: false },
    }, { skins: ["default", "winter", "christmas", "spring-festival"] });
    assert(valid.enabled === true && valid.skin === "winter", "valid enabled and skin rejected");
    assert(valid.size === 2 && valid.energy === 0.7 && valid.adventure === 0, "valid numeric options rejected");
    assert(valid.zIndex === 42 && valid.draggable === false && valid.everyLine === false, "valid scalar options rejected");
    assert(valid.reducedMotion === "ignore" && valid.lazy === false && valid.color === "#123456", "valid mode options rejected");
    assert(valid.calendar.enabled === true && valid.calendar.timeZone === "America/New_York", "valid calendar mode rejected");
    assert(valid.calendar.fallback === "winter", "valid calendar fallback rejected");
    assert(valid.calendar.priority.slice(0, 2).join(",") === "christmas,spring-festival", "custom calendar priority order lost");
    assert(valid.calendar.priority.length === 15, "calendar priority should include every holiday");
    assert(valid.behaviors.dropIn === false && valid.behaviors.brace === false, "valid behavior options rejected");

    const expectedSkinIds = [
      "default", "new-year", "spring-festival", "lantern-festival",
      "valentines-day", "qingming", "labor-day", "childrens-day",
      "dragon-boat", "qixi", "mid-autumn", "national-day",
      "double-ninth", "halloween", "winter-solstice", "christmas",
    ];
    assert(builtInSkins.map((skin) => skin.id).join(",") === expectedSkinIds.join(","), "built-in skin manifest changed");
    const expectedAccessories = {
      default: "",
      "new-year": "new-year-hat,new-year-star",
      "spring-festival": "spring-cap,spring-collar",
      "lantern-festival": "lantern",
      "valentines-day": "valentines-bow,love-letter",
      qingming: "paper-umbrella",
      "labor-day": "labor-backpack",
      "childrens-day": "pinwheel",
      "dragon-boat": "leaf-cap,dragon-boat-cord",
      qixi: "qixi-star",
      "mid-autumn": "bunny-ears,moon-brooch,mooncake",
      "national-day": "national-backpack,national-star",
      "double-ninth": "zhuyu-sprig,double-ninth-staff",
      halloween: "wizard-hat,halloween-bat",
      "winter-solstice": "knit-hat,winter-scarf",
      christmas: "santa-hat,scarf,bell",
    };
    for (const skin of builtInSkins) {
      assert(skin.accessories.join(",") === expectedAccessories[skin.id], `${skin.id} accessory composition changed`);
      assert(skin.diagnostics.conflicts.length === 0, `${skin.id} has an accessory slot conflict`);
      assert(skin.diagnostics.missingDependencies.length === 0, `${skin.id} has a missing accessory dependency`);
      assert(registerSkin(skin) === skin && getRegisteredSkin(skin.id) === skin, `${skin.id} registration failed`);
    }
    const [defaultSkin, , , , , , , , , , midAutumn, , , , , christmas] = builtInSkins;
    assert(defaultSkin.label === "Everyday" && defaultSkin.season === null, "default skin metadata invalid");
    assert(defaultSkin.accessories.length === 0 && defaultSkin.headroom(1) === 0, "default skin should have no accessories");
    assert(midAutumn.season === "autumn" && midAutumn.anchors["bunny-ears"] === "head", "Mid-Autumn metadata invalid");
    assert(christmas.label === "Christmas" && christmas.season === "winter", "Christmas metadata invalid");
    assert(
      christmas.anchors["santa-hat"] === "head"
        && christmas.anchors.scarf === "neck"
        && christmas.anchors.bell === "santa-hat-tip",
      "Christmas accessory anchors changed",
    );
    assert(christmas.headroom(1) === 5.5 && christmas.headroom({ S: 2 }) === 11, "Christmas headroom should come from accessories");
    assert(typeof christmas.drawBehind === "function" && typeof christmas.drawNeckwear === "function", "scarf stages missing");
    assert(typeof christmas.drawHeadwear === "function" && typeof christmas.drawCharm === "function", "head and charm stages missing");

    const calls = [];
    const lowHat = {
      id: "hat-low",
      slot: "headwear",
      priority: 1,
      createState: () => ({ chosen: "low" }),
      updateMotion: () => calls.push("low-motion"),
      layers: [{ stage: "headwear", draw: () => calls.push("low-draw") }],
    };
    const highHat = {
      id: "hat-high",
      label: "High hat",
      slot: "headwear",
      priority: 5,
      headroom: ({ S }) => 3 * S,
      createState: () => ({ chosen: "high" }),
      updateMotion: () => calls.push("high-motion"),
      layers: [
        { stage: "headwear", order: 20, draw: () => calls.push("high-late") },
        { stage: "headwear", order: 10, draw: () => calls.push("high-early") },
      ],
    };
    const scarf = {
      id: "scarf",
      slot: "neckwear",
      headroom: ({ S }) => 1 * S,
      layers: [{ stage: "neckwear", order: 5, draw: () => calls.push("neck") }],
    };
    const chestCharm = {
      id: "chest-charm",
      slot: "chest",
      layers: [{ stage: "chest", draw: () => calls.push("chest") }],
    };
    const handheld = {
      id: "handheld-prop",
      slot: "handheld",
      layers: [{ stage: "handheld", draw: () => calls.push("handheld") }],
    };
    const orphan = {
      id: "orphan",
      slot: "charm",
      requires: ["hat-low"],
      layers: [{ stage: "charm", draw: () => calls.push("orphan") }],
    };
    const custom = defineSkin({
      id: "test-winter",
      label: "Test winter",
      season: "winter",
      body: () => calls.push("body"),
      accessories: [lowHat, highHat, scarf, chestCharm, handheld, orphan],
    });
    assert(custom.accessories.join(",") === "hat-high,scarf,chest-charm,handheld-prop", "slot conflict or dependency pruning failed");
    assert(custom.diagnostics.conflicts.length === 1, "conflict diagnostics missing");
    assert(custom.diagnostics.missingDependencies[0]?.accessory === "orphan", "dependency diagnostic missing");
    assert(custom.headroom(2) === 8, "headroom should sum selected accessories");
    assert(custom.createState({}).chosen === "high", "selected accessory state missing");
    custom.drawBehind?.({});
    custom.drawNeckwear?.({});
    custom.drawBody({});
    custom.drawChest?.({});
    custom.drawHeadwear?.({});
    custom.drawCharm?.({});
    custom.drawHandheld?.({});
    custom.updateMotion({});
    assert(
      calls.join(",") === "neck,body,chest,high-early,high-late,handheld,high-motion",
      `draw or motion order invalid: ${calls.join(",")}`,
    );

    let throws = 0;
    try {
      defineSkin({
        id: "bad-skin",
        body: () => {},
        accessories: [{ id: "bad", slot: "headwear", layers: [{ stage: "unknown", draw: () => {} }] }],
      });
    } catch {
      throws += 1;
    }
    assert(throws === 1, "unknown draw stage should be rejected");
    assert(registerSkin({ id: "raw" }) === null, "uncompiled skin should be rejected");

    let ctxOps = 0;
    const checkingContext = () => {
      const context = {};
      for (const name of [
        "save", "restore", "translate", "rotate", "scale", "beginPath", "moveTo", "lineTo",
        "bezierCurveTo", "quadraticCurveTo", "closePath", "fill", "stroke", "roundRect", "arc",
        "rect", "clip", "ellipse",
      ]) {
        context[name] = (...args) => {
          for (const arg of args) {
            if (typeof arg === "number" && !Number.isFinite(arg)) {
              throw new Error(`${name} received a non-finite coordinate`);
            }
          }
          ctxOps += 1;
        };
      }
      context.lineCap = context.lineJoin = context.strokeStyle = context.fillStyle = "";
      context.lineWidth = 1;
      return context;
    };
    const drawContextFor = (skin) => ({
      ctx: checkingContext(),
      pose: { lean: 0.1, arms: [[0.12, 0.15], [-0.12, 0.15]] },
      state: { mode: "idle", rot: 0.08, vx: 14, vy: -3, dir: 1 },
      S: 1,
      reduce: false,
      ink: "#111",
      paper: "#fff",
      hx: 2,
      hy: 4,
      headR: 6.5,
      neckX: 0.3,
      neckY: 11,
      lineWidth: 2,
      motion: skin.createState({ S: 1 }),
    });
    for (const skin of builtInSkins) {
      const context = drawContextFor(skin);
      for (let index = 0; index < 5; index += 1) {
        skin.updateMotion({ ...context, dt: 1 / 60, state: { ...context.state, vx: 160, vy: -24 } });
      }
      const before = ctxOps;
      skin.drawBehind?.(context);
      skin.drawNeckwear?.(context);
      skin.drawBody(context);
      skin.drawChest?.(context);
      skin.drawHeadwear?.(context);
      skin.drawCharm?.(context);
      skin.drawHandheld?.(context);
      assert(ctxOps > before, `${skin.id} did not draw`);
    }

    for (const skin of builtInSkins) {
      const context = drawContextFor(skin);
      const still = skin.createState({ S: 1 });
      for (let index = 0; index < 4; index += 1) {
        skin.updateMotion({ ...context, dt: 1 / 30, motion: still, state: { ...context.state, vx: 260, vy: -30, rot: 0.8 } });
      }
      skin.updateMotion({
        ...context,
        dt: 1 / 60,
        reduce: true,
        motion: still,
        state: { ...context.state, vx: 260, vy: -30, rot: 0.8 },
      });
      const visit = (value) => {
        if (!value || typeof value !== "object") return;
        for (const [key, entry] of Object.entries(value)) {
          if (/^(angle|tilt|velocity|lag)$/.test(key)) {
            assert(entry === 0, `${skin.id} ${key} should reset for reduced motion`);
          } else if (entry && typeof entry === "object") {
            visit(entry);
          }
        }
      };
      visit(still);
    }

    const holiday = (iso, options = {}) => resolveHolidaySelection(new Date(iso), options);
    assert(holiday("2026-02-16T04:00:00Z").holiday === "spring-festival", "Spring Festival should include New Year's Eve");
    assert(holiday("2026-02-23T04:00:00Z").holiday === "spring-festival", "Spring Festival should include lunar day seven");
    assert(holiday("2026-02-24T04:00:00Z").holiday === null, "Spring Festival should end after lunar day seven");
    assert(holiday("2026-03-03T04:00:00Z").holiday === "lantern-festival", "Lantern Festival date mismatch");
    assert(holiday("2026-06-19T04:00:00Z").holiday === "dragon-boat", "Dragon Boat date mismatch");
    assert(holiday("2026-08-19T04:00:00Z").holiday === "qixi", "Qixi date mismatch");
    assert(holiday("2026-09-25T04:00:00Z").holiday === "mid-autumn", "Mid-Autumn date mismatch");
    assert(holiday("2026-10-18T04:00:00Z").holiday === "double-ninth", "Double Ninth date mismatch");
    assert(holiday("2025-08-01T04:00:00Z").holiday !== "dragon-boat", "leap lunar month must not match a regular festival month");
    assert(holiday("2026-04-04T04:00:00Z").holiday === "qingming", "Qingming window should start one day early");
    assert(holiday("2026-04-06T04:00:00Z").holiday === "qingming", "Qingming window should end one day late");
    assert(holiday("2026-04-03T04:00:00Z").holiday === null, "Qingming window should not extend to day minus two");
    assert(holiday("2026-12-21T04:00:00Z").holiday === "christmas", "Christmas window should cover December 21");
    assert(holiday("2026-12-22T04:00:00Z").holiday === "winter-solstice", "Winter Solstice should outrank Christmas by default");
    assert(
      holiday("2026-12-22T04:00:00Z", { priority: ["christmas", "winter-solstice"] }).holiday === "christmas",
      "custom calendar priority should reorder colliding holidays",
    );
    assert(
      holiday("2026-12-31T16:30:00Z", { timeZone: "Asia/Shanghai" }).holiday === "new-year"
        && holiday("2026-12-31T16:30:00Z", { timeZone: "UTC" }).holiday === null,
      "calendar should use the configured civil time zone",
    );
    assert(
      holiday("2026-12-22T04:00:00Z", { availableSkins: ["default", "christmas"] }).holiday === "christmas",
      "calendar should skip holidays whose skin is unavailable",
    );
    assert(
      holiday("2026-01-01T04:00:00Z", { availableSkins: ["christmas"] }).skin === "christmas",
      "calendar should use the first available skin when default fallback is unavailable",
    );
    assert(
      holiday("2026-12-22T04:00:00Z", { timeZone: "Not/A_Zone" }).timeZone === DEFAULT_CALENDAR_TIME_ZONE,
      "invalid time zone should use the Shanghai fallback",
    );
    assert(
      millisecondsUntilNextCalendarDay(new Date("2026-12-20T15:59:59Z"), "Asia/Shanghai") === 1000,
      "next-day delay should reach Shanghai midnight",
    );
    assert(
      millisecondsUntilNextCalendarDay(new Date("2026-12-20T16:00:00Z"), "Asia/Shanghai") === 86400000,
      "next-day delay should span a full Shanghai day",
    );

    return { warnings: warnings.length, drawOperations: ctxOps };
  });

  const controllerPage = await browser.newPage();
  watchPage(controllerPage, "controller");
  await controllerPage.goto(`http://127.0.0.1:${port}/controller.html`, { waitUntil: "networkidle" });
  await controllerPage.waitForFunction(() => window.littleGuyControllerReady === true && window.inkstoneLittleGuy?.state().initialized);
  const controllerResult = await controllerPage.evaluate(async () => {
    const assert = (condition, message) => {
      if (!condition) throw new Error(message);
    };
    const api = window.inkstoneLittleGuy;
    const initial = api.state();
    assert(initial.skin === "christmas" && initial.calendar.enabled, "initial automatic Christmas skin missing");
    assert(initial.calendar.holiday === "christmas" && initial.calendar.date === "2026-12-26", "initial calendar state invalid");
    assert(api.skins().length === 16, "controller should register all 16 skins");
    assert(initial.engine?.skin === "christmas", "engine did not receive the automatic skin");
    assert(
      api.actions().join(",") === "greet,wave,jump,dance,read,sneeze,sleep,wake,climb,poke,runTo,walkTo,sit,cartwheel,hook,sprint,say",
      "controller action whitelist changed",
    );
    assert(typeof initial.engine?.action === "string" && initial.engine?.sleeping === false, "engine state should expose action and sleeping");

    window.__advanceCalendarTestClock(2000);
    await new Promise((resolve) => setTimeout(resolve, 2400));
    const nextDay = api.state();
    assert(nextDay.skin === "default" && nextDay.engine?.skin === "default", "midnight check did not switch to the fallback skin");
    assert(nextDay.calendar.date === "2026-12-27" && nextDay.calendar.holiday === null, "midnight check did not refresh the calendar date");

    api.set({ skin: "mid-autumn" });
    const fixed = api.state();
    assert(fixed.skin === "mid-autumn" && fixed.engine?.skin === "mid-autumn", "fixed skin selection failed");
    assert(fixed.calendar.enabled === false, "fixed skin selection should disable automatic mode");

    api.set({ calendar: { enabled: true } });
    const automatic = api.state();
    assert(automatic.calendar.enabled && automatic.skin === "default", "calendar.enabled should restore automatic mode");
    assert(automatic.calendar.timeZone === "Asia/Shanghai", "calendar time zone was not preserved");

    api.set({ size: 0.7 });
    const resized = api.state();
    assert(resized.initialized && resized.size === 0.7 && resized.skin === "default", "calendar skin was lost after a size rebuild");

    api.disable();
    assert(api.state().enabled === false, "disable should turn off the controller");
    assert(api.action("wave") === false, "disabled controller should reject actions");
    api.enable();
    const reenabled = api.state();
    assert(reenabled.enabled && reenabled.initialized && reenabled.calendar.enabled, "enable should restore automatic mode");

    const canvasHas = (rgb) => {
      const canvas = document.querySelector('body > div[aria-hidden="true"] canvas');
      if (!canvas) return false;
      const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index + 3] > 200 && pixels[index] === rgb[0] && pixels[index + 1] === rgb[1] && pixels[index + 2] === rgb[2]) return true;
      }
      return false;
    };
    const settle = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    // The opening starts above the viewport so the canopy enters first. Let
    // the character come into frame before sampling the theme-driven pixels.
    for (let frame = 0; frame < 120 && !(canvasHas([41, 37, 36]) && canvasHas([255, 254, 252])); frame++) {
      await settle();
    }
    for (const theme of ["dark", "light", "dark"]) {
      document.documentElement.dataset.theme = theme;
      document.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
      await settle();
      assert(canvasHas([41, 37, 36]), `character ink inverted in ${theme} theme`);
      assert(canvasHas([255, 254, 252]), `character paper fill inverted in ${theme} theme`);
    }
    return { skin: reenabled.skin, holiday: reenabled.calendar.holiday };
  });

  await new Promise((resolve) => setTimeout(resolve, 100));
  if (problems.length) throw new Error(problems.join("\n"));
  console.log(
    `Little Guy checks passed: ${result.warnings} config warnings, ${result.drawOperations} finite draw operations, controller ${controllerResult.skin}`,
  );
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
