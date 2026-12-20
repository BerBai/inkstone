#!/usr/bin/env node

import { createRequire } from "node:module";
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, join, normalize, relative, resolve } from "node:path";

const dependencyRoot = process.argv[2] ? resolve(process.argv[2]) : "";
const themeRoot = process.argv[3] ? resolve(process.argv[3]) : "";
if (!dependencyRoot || !themeRoot) {
  console.error("usage: node little-guy-interactions.mjs <dependency-root> <theme-root>");
  process.exit(2);
}

const require = createRequire(`${dependencyRoot}/`);
const { chromium } = require("playwright-core");
const fixture = `<!doctype html>
<meta charset="utf-8">
<title>Little Guy interaction checks</title>
<link rel="icon" href="data:,">
<style>
  html, body { margin: 0; }
  .content { position: absolute; left: 60px; top: 140px; width: 900px; }
  .content h1, .content p { line-height: 34px; margin: 18px 0; }
  .controls { position: absolute; left: 1010px; top: 30px; display: grid; gap: 12px; }
</style>
<main class="content">
  <h1 id="line1">Little Guy engine fixture heading for interaction checks</h1>
  <p id="p1">This is a deliberately long paragraph so the small character has plenty of room to stand, walk, run, hop and react to pointers without reaching an edge too quickly or losing its footing.</p>
  <p id="p2">A second paragraph gives him an upper line to climb toward when testing climbing and line-aware actions, while still keeping the whole fixture in a predictable part of the viewport.</p>
  <h2 id="far-heading" style="position:absolute;left:0;top:340px;width:900px;margin:0;line-height:34px">0. A short heading far below</h2>
  <p id="far-paragraph" style="position:absolute;left:0;top:620px;width:760px;margin:0;line-height:34px">A deliberately distant paragraph with enough words to form a clear landing line after a large gap containing no other selectable text at all.</p>
</main>
<div class="controls">
  <button id="button" type="button">Button</button>
  <a id="link" href="#clicked">Link</a>
  <input id="input" aria-label="Input">
</div>
<script type="module">
import "/assets/js/little-guy/core/engine.js";
import { builtInSkins } from "/assets/js/little-guy/skins/index.js";
import { registerSkins } from "/assets/js/little-guy/core/skin-registry.js";
import { createScarfState, updateScarfMotion } from "/assets/js/little-guy/accessories/scarf.js";
registerSkins(builtInSkins);
window.__scarf = { createScarfState, updateScarfMotion };
window.__fixtureReady = true;
</script>`;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
};
const server = createServer((request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    if (pathname === "/fixture.html") {
      response.setHeader("Content-Type", mimeTypes[".html"]);
      response.end(fixture);
      return;
    }
    const filePath = normalize(join(themeRoot, pathname));
    if (relative(themeRoot, filePath).startsWith("..") || !statSync(filePath).isFile()) throw new Error("missing");
    response.setHeader("Content-Type", mimeTypes[extname(filePath)] ?? "application/octet-stream");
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

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};
const problems = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") problems.push(`console: ${message.text()}`);
});

try {
  await page.goto(`http://127.0.0.1:${port}/fixture.html`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__fixtureReady === true);
  await page.evaluate(() => {
    window.__ops = [];
    window.__styles = [];
    window.__fills = 0;
    const numericMethods = [
      "clearRect", "fillRect", "strokeRect", "moveTo", "lineTo", "bezierCurveTo",
      "quadraticCurveTo", "arc", "arcTo", "ellipse", "roundRect", "rect", "clip",
      "translate", "rotate", "scale", "setTransform", "transform", "drawImage",
    ];
    for (const name of numericMethods) {
      const original = CanvasRenderingContext2D.prototype[name];
      if (!original) continue;
      CanvasRenderingContext2D.prototype[name] = function (...args) {
        for (const arg of args) {
          if (typeof arg === "number" && !Number.isFinite(arg)) window.__ops.push({ name, args });
        }
        return original.apply(this, args);
      };
    }
    for (const name of ["fill", "stroke"]) {
      const original = CanvasRenderingContext2D.prototype[name];
      CanvasRenderingContext2D.prototype[name] = function (...args) {
        if (name === "fill") window.__fills += 1;
        window.__styles.push({
          name,
          style: String(name === "fill" ? this.fillStyle : this.strokeStyle).toLowerCase(),
          op: this.globalCompositeOperation,
        });
        return original.apply(this, args);
      };
    }

    window.__behaviorNames = [
      "climb", "jump", "sit", "hopOff", "cursor", "dropIn", "cartwheel", "sprint",
      "trip", "hook", "swing", "ragdoll", "slide", "dizzy", "panic", "fidget",
      "startle", "brace", "talk", "poke", "call", "skittish",
    ];
    window.__clicks = 0;
    window.addEventListener("click", () => { window.__clicks += 1; }, true);
    document.getElementById("link").addEventListener("click", (event) => event.preventDefault());
    window.__initGuy = (extra = {}) => {
      const behaviors = Object.fromEntries(window.__behaviorNames.map((name) => [name, false]));
      Object.assign(behaviors, extra.behaviors || {});
      window.guy = littleGuy.init({
        selector: "#line1,#p1,#p2",
        start: "#line1",
        reducedMotion: "ignore",
        draggable: true,
        size: 1,
        energy: 0,
        adventure: 0,
        ...extra,
        behaviors,
      });
      window.__events = [];
      for (const name of [
        "mode", "land", "jump", "climb", "sit", "wave", "arrive", "grab", "throw",
        "say", "talk", "poke", "call", "wake", "dance", "read", "sneeze", "sleep", "startle",
      ]) {
        guy.on(name, (detail) => window.__events.push({ name, detail, at: performance.now() }));
      }
      window.__styles.length = 0;
      window.__clicks = 0;
      return guy.state();
    };
    window.__point = () => {
      const state = guy.state();
      return { x: state.x - scrollX, y: state.y - scrollY - 15 };
    };
    window.__touch = (type, x, y) => {
      const target = document.body;
      const touch = new Touch({
        identifier: 7,
        target,
        clientX: x,
        clientY: y,
        pageX: x,
        pageY: y,
        screenX: x,
        screenY: y,
        radiusX: 4,
        radiusY: 4,
        force: 1,
      });
      const active = type === "touchend" || type === "touchcancel" ? [] : [touch];
      window.dispatchEvent(new TouchEvent(type, {
        touches: active,
        targetTouches: active,
        changedTouches: [touch],
        bubbles: true,
        cancelable: true,
      }));
    };
  });

  const initialize = (extra = {}) => page.evaluate((value) => window.__initGuy(value), extra);
  const eventSeen = (name, source = null) => page.waitForFunction(({ eventName, eventSource }) =>
    window.__events.some((event) => event.name === eventName
      && (eventSource == null || event.detail?.source === eventSource)),
  { eventName: name, eventSource: source });

  await initialize({ behaviors: { poke: true } });
  let point = await page.evaluate(() => window.__point());
  await page.mouse.click(point.x, point.y);
  await eventSeen("poke");
  await eventSeen("jump");
  await page.waitForFunction(() => window.__styles.some((style) => style.style === "#c94f4a"));
  const pokeResult = await page.evaluate(() => ({
    events: window.__events,
    mode: guy.state().mode,
    grabbed: window.__events.some((event) => event.name === "grab"),
  }));
  assert(pokeResult.events.some((event) => event.name === "say" && event.detail.source === "poke"), "poking him should produce a spoken reply");
  assert(pokeResult.events.some((event) => event.name === "poke"), "poking him should emit the poke event");
  assert(pokeResult.events.some((event) => event.name === "jump"), "poking him should make him jump");
  assert(!pokeResult.grabbed, "a short tap must not start a drag");

  await initialize({ draggable: true });
  point = await page.evaluate(() => window.__point());
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 36, point.y - 15, { steps: 3 });
  await eventSeen("grab");
  assert(await page.evaluate(() => guy.state().mode === "held"), "pressing and moving him should lift him out of the text");
  await page.mouse.up();
  await eventSeen("throw");
  await page.waitForTimeout(40);
  assert(await page.evaluate(() => !window.__events.some((event) => event.name === "poke")), "finishing a drag must not trigger the poke handler");

  await initialize({ behaviors: { call: true } });
  await page.mouse.dblclick(1120, 650);
  await eventSeen("call");
  await page.waitForFunction(() => ["walk", "run"].includes(guy.state().action));

  // Double-clicking the blank right side of a short heading still belongs to
  // that heading, even when a longer paragraph is vertically closer.
  await initialize({ selector: "#line1,#p1,#p2,#far-heading", behaviors: { call: true } });
  const farHeadingBox = await page.locator("#far-heading").boundingBox();
  await page.mouse.dblclick(farHeadingBox.x + farHeadingBox.width - 120, farHeadingBox.y + farHeadingBox.height / 2);
  await eventSeen("call");
  await page.waitForFunction(() => window.__events.some((event) => event.name === "arrive"), null, { timeout: 9000 });
  const headingArrival = await page.evaluate(() => ({
    element: guy.state().element?.id,
    y: guy.state().y,
    lands: window.__events.filter((event) => event.name === "land").map((event) => event.detail?.element?.id),
  }));
  assert(headingArrival.element === "far-heading", `heading double-click landed on ${headingArrival.element}`);
  assert(headingArrival.lands.includes("far-heading"), "heading double-click should emit a landing on the heading line");

  // There are no selectable lines between these two blocks. The destination
  // is farther down than the old intermediate-hop limit, but it is visible
  // and must still be reachable in one command.
  await initialize({ selector: "#line1,#far-paragraph", behaviors: { call: true } });
  const farParagraphBox = await page.locator("#far-paragraph").boundingBox();
  await page.mouse.dblclick(farParagraphBox.x + farParagraphBox.width - 100, farParagraphBox.y + 14);
  await eventSeen("call");
  await page.waitForFunction(() => window.__events.some((event) => event.name === "arrive"), null, { timeout: 9000 });
  const paragraphArrival = await page.evaluate(() => ({
    element: guy.state().element?.id,
    x: guy.state().x,
    y: guy.state().y,
    jumps: window.__events.filter((event) => event.name === "jump").length,
    modes: window.__events.filter((event) => event.name === "mode").map((event) => event.detail?.mode),
    lands: window.__events.filter((event) => event.name === "land").map((event) => event.detail?.element?.id),
  }));
  assert(paragraphArrival.element === "far-paragraph", `long drop double-click landed on ${paragraphArrival.element}`);
  assert(paragraphArrival.modes.includes("parachute"), "long drop double-click should open the parachute toward the lower paragraph");
  assert(paragraphArrival.jumps === 0, "long drop double-click should glide down instead of jumping");
  assert(Number.isFinite(paragraphArrival.x) && Number.isFinite(paragraphArrival.y), "canopy descent should leave finite coordinates");
  assert(paragraphArrival.lands.includes("far-paragraph"), "long drop double-click should emit a landing on the target paragraph");

  for (const selector of ["#button", "#link", "#input"]) {
    await initialize({ behaviors: { call: true } });
    const box = await page.locator(selector).boundingBox();
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(100);
    assert(!(await page.evaluate(() => window.__events.some((event) => event.name === "call"))), `double-click on ${selector} must be ignored`);
  }

  await initialize({ behaviors: { skittish: true } });
  point = await page.evaluate(() => window.__point());
  await page.mouse.move(point.x - 100, point.y);
  await page.waitForTimeout(25);
  await page.mouse.move(point.x - 30, point.y);
  await eventSeen("startle", "cursor");
  assert(await page.evaluate(() => window.__events.some((event) => event.name === "startle" && event.detail.source === "cursor")), "a fast pass near his body should startle him");

  await page.mouse.move(1120, 700);
  await initialize({ behaviors: { skittish: true } });
  point = await page.evaluate(() => window.__point());
  await page.mouse.move(point.x - 90, point.y);
  await page.waitForTimeout(140);
  await page.mouse.move(point.x - 32, point.y);
  await page.waitForTimeout(140);
  assert(!(await page.evaluate(() => window.__events.some((event) => event.name === "startle"))), "a slow pointer pass must not startle him");

  await page.mouse.move(1120, 700);
  await initialize({ behaviors: { skittish: true } });
  point = await page.evaluate(() => window.__point());
  await page.mouse.move(point.x - 100, point.y);
  await page.waitForTimeout(25);
  await page.mouse.move(point.x, point.y);
  await page.waitForTimeout(140);
  assert(!(await page.evaluate(() => window.__events.some((event) => event.name === "startle"))), "a fast pointer crossing his hit area must not count as a passing startle");

  await initialize({ behaviors: { poke: true } });
  point = await page.evaluate(() => window.__point());
  await page.evaluate(({ x, y }) => {
    window.__touch("touchstart", x, y);
    window.__touch("touchend", x, y);
  }, point);
  await eventSeen("poke");
  assert(await page.evaluate(() => !window.__events.some((event) => event.name === "grab")), "a touch tap should poke rather than grab");

  await initialize({ draggable: true });
  point = await page.evaluate(() => window.__point());
  await page.evaluate(({ x, y }) => {
    window.__touch("touchstart", x, y);
    window.__touch("touchmove", x + 22, y - 10);
  }, point);
  await eventSeen("grab");
  await page.evaluate(({ x, y }) => {
    window.__touch("touchmove", x + 54, y - 22);
    window.__touch("touchend", x + 54, y - 22);
  }, point);
  await eventSeen("throw");

  const actionResults = await page.evaluate(async () => {
    const assertLocal = (condition, message) => {
      if (!condition) throw new Error(message);
    };
    const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
    const finish = (promise, label, milliseconds = 8000) => Promise.race([
      promise,
      new Promise((resolve, reject) => setTimeout(() => reject(new Error(`${label} timed out`)), milliseconds)),
    ]);
    const styles = () => window.__styles.map((entry) => entry.style);
    const results = {};

    window.__initGuy();
    const dance = guy.dance(0.1);
    await pause(45);
    assertLocal(styles().includes("#b7892f"), "dancing should draw golden notes");
    results.dance = await finish(dance, "dance");

    window.__initGuy();
    const read = guy.read(0.12);
    await pause(50);
    assertLocal(styles().includes("#b91c1c") && styles().includes("#b7892f"), "reading should draw the red-and-gold book");
    results.read = await finish(read, "read");

    window.__initGuy();
    const sleep = guy.sleep(0.14);
    await pause(45);
    assertLocal(styles().includes("#64777d"), "sleeping should draw muted z symbols");
    assertLocal((await guy.state()).action === "sleep", "sleep action should enter the sleeping pose");
    results.sleep = await finish(sleep, "sleep");

    window.__initGuy();
    results.say = await finish(guy.say("hello", 0.04), "say");
    assertLocal(window.__events.some((event) => event.name === "say" && event.detail.text === "hello"), "say() should emit its text");

    for (const [name, args, timeout] of [
      ["wave", [0.08], 3000], ["greet", [0.08], 4000], ["jump", [], 8000], ["sneeze", [], 5000],
    ]) {
      window.__initGuy();
      const promise = guy[name](...args);
      results[name] = await finish(promise, name, timeout);
      if (name === "greet") {
        assertLocal(window.__events.some((event) => event.name === "say" && event.detail.text === "你好呀！"), "greet() should say hello");
      }
    }

    window.__initGuy();
    const first = guy.wave(1);
    const second = guy.dance(0.08);
    results.cancelFirst = await first;
    results.cancelSecond = await second;
    assertLocal(results.cancelFirst === false && results.cancelSecond === true, "a newer command should cancel the previous task");

    window.__initGuy();
    const sleeping = guy.sleep();
    await pause(50);
    assertLocal(guy.state().sleeping === true, "sleep() should stay asleep without a duration");
    results.wakeReturned = guy.wake();
    results.sleepAfterWake = await finish(sleeping, "sleep after wake", 1500);
    assertLocal(results.wakeReturned === true && results.sleepAfterWake === false, "wake() should resolve the interrupted sleep as false");
    assertLocal(guy.state().sleeping === false, "wake() should leave the sleeping pose");

    return results;
  });
  assert(actionResults.dance === true && actionResults.read === true && actionResults.sleep === true, "short command actions should finish successfully");
  assert(actionResults.say === undefined && actionResults.wave === true && actionResults.greet === true, "say, wave, and greeting should finish successfully");
  assert(actionResults.jump === true && actionResults.sneeze === true, "jump and sneeze should finish successfully");

  const scarfResult = await page.evaluate(() => {
    const sample = (state) => {
      const motion = window.__scarf.createScarfState();
      for (let frame = 0; frame < 24; frame += 1) {
        window.__scarf.updateScarfMotion(motion, {
          dt: 1 / 60,
          S: 1,
          reduce: false,
          state: { t: frame / 60, modeT: frame / 60, dir: 1, vx: 0, vy: 0, ...state },
        });
      }
      return motion;
    };
    const cases = {
      walk: sample({ mode: "walk", kind: "stand", vx: 34 }),
      run: sample({ mode: "walk", kind: "stand", vx: 92, run: true }),
      air: sample({ mode: "air", kind: "stand", vx: 70, vy: -24 }),
      dance: sample({ mode: "idle", kind: "dance", t: 0.42 }),
      sneeze: sample({ mode: "idle", kind: "sneeze", modeT: 1.1 }),
    };
    const still = window.__scarf.createScarfState();
    still.angle = 0.4;
    still.velocity = 2;
    window.__scarf.updateScarfMotion(still, {
      dt: 1 / 60,
      S: 1,
      reduce: true,
      state: { t: 1, modeT: 1, dir: 1, vx: 300, vy: -20, mode: "air", kind: "stand" },
    });
    return {
      moving: Object.fromEntries(Object.entries(cases).map(([name, motion]) => [
        name, Math.abs(motion.angle) > 0.002 || Math.abs(motion.velocity) > 0.02,
      ])),
      still: [still.angle, still.velocity],
    };
  });
  for (const [name, moving] of Object.entries(scarfResult.moving)) {
    assert(moving, `scarf should react during ${name}`);
  }
  assert(scarfResult.still[0] === 0 && scarfResult.still[1] === 0, "reduced motion should hold the scarf still");

  await page.evaluate(async () => {
    const settle = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    for (const skin of Object.keys(window.littleGuySkins)) {
      window.__initGuy({ skin });
      window.__styles.length = 0;
      await settle();
      if (!window.__styles.length) throw new Error(`${skin} did not draw`);
    }
  });

  // Self-talk waits 10-19 simulated seconds, so a dedicated page runs the same
  // fixture on an accelerated frame clock with a fixed random sequence. That
  // puts him in a quiet stretch at the first talk tick without a real wait.
  const talkPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  talkPage.on("pageerror", (error) => problems.push(`talk pageerror: ${error.message}`));
  talkPage.on("console", (message) => {
    if (message.type() === "error") problems.push(`talk console: ${message.text()}`);
  });
  try {
    await talkPage.addInitScript(() => {
      Math.random = () => 0.72;
      let fakeNow = performance.now();
      window.requestAnimationFrame = (callback) => setTimeout(() => {
        fakeNow = Math.max(fakeNow, performance.now()) + 50;
        callback(fakeNow);
      }, 0);
      window.cancelAnimationFrame = (id) => clearTimeout(id);
    });
    await talkPage.goto(`http://127.0.0.1:${port}/fixture.html`, { waitUntil: "networkidle" });
    await talkPage.waitForFunction(() => window.__fixtureReady === true);
    const talkResult = await talkPage.evaluate(() => new Promise((resolve) => {
      const behaviors = {
        climb: false, jump: false, sit: false, hopOff: false, cursor: false,
        dropIn: false, cartwheel: false, sprint: false, trip: false, hook: false,
        swing: false, ragdoll: false, slide: false, dizzy: false, panic: false,
        fidget: true, startle: false, brace: false, talk: true, poke: false,
        call: false, skittish: false,
      };
      const guy = littleGuy.init({
        selector: ".content h1,.content p",
        start: "#p1",
        reducedMotion: "ignore",
        size: 1,
        energy: 0,
        adventure: 0,
        behaviors,
      });
      const started = performance.now();
      const timer = setInterval(() => {
        const state = guy.state();
        if (window.__talkLine || performance.now() - started > 15000) {
          clearInterval(timer);
          resolve({ line: window.__talkLine || null, action: state.action });
        }
      }, 25);
      guy.on("talk", (detail) => { window.__talkLine = detail.text; });
    }));
    assert(talkResult.line, "idle self-talk should produce a bubble line");
    assert(talkResult.action === "stretch", `self-talk should happen in a quiet pose, got ${talkResult.action}`);
  } finally {
    await talkPage.close();
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await page.evaluate(async () => {
    const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
    window.__initGuy({ reducedMotion: "respect" });
    const results = {
      matches: matchMedia("(prefers-reduced-motion: reduce)").matches,
      initial: guy.state(),
      commands: {},
    };
    for (const name of ["wave", "greet", "jump", "dance", "read", "sneeze", "sleep", "poke"]) {
      const value = guy[name]();
      results.commands[name] = typeof value === "boolean" ? value : await value;
    }
    results.commands.runTo = await guy.runTo({ x: 300, y: 300 });
    results.say = await guy.say("quiet", 0.03);
    await pause(820);
    const before = window.__fills;
    await pause(120);
    const stopped = window.__fills === before;
    guy.resume();
    await pause(120);
    return { ...results, stopped, resumed: window.__fills > before };
  });
  assert(reduced.matches, "reduced-motion media preference did not activate");
  assert(reduced.initial.action === "sit", "reduced motion should start in the stationary seated pose");
  assert(Object.values(reduced.commands).every((value) => value === false), "reduced motion should reject every motion command");
  assert(reduced.stopped && reduced.resumed, "reduced-motion loop should stop when still and wake on resume");

  assert(await page.evaluate(() => window.__ops.length === 0), "canvas path received a non-finite coordinate");
  assert(problems.length === 0, problems.join("\n"));
  console.log("Little Guy interaction checks passed: pointer, touch, actions, self-talk, scarf, reduced motion, finite canvas");
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
