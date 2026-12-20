---
title: "Meet Inky"
slug: "little-guy"
date: 2026-12-20
tags: ["demo", "character"]
description: "Preview Inky's year-round skins, automatic holiday calendar, sizes, and theme-aware palette."
translationKey: "little-guy-demo"
---

Inky is an optional reading companion that walks on the actual lines of the text. The example site enables the automatic holiday calendar: on page load, he selects a skin from today's date in `Asia/Shanghai`, then changes after local midnight.

The controls below restore the automatic calendar, fix any year-round skin, or recreate the character at another size. The status line shows the active skin, size, and holiday matched in automatic mode.

{{< little-guy-demo >}}

## Year-round skins

Inky ships with 16 skins: Everyday, New Year, Spring Festival, Lantern Festival, Valentine's Day, Qingming, Labor Day, Children's Day, Dragon Boat, Qixi, Mid-Autumn, National Day, Double Ninth, Halloween, Winter Solstice, and Christmas. Each composes the shared body with its own accessories, including scarves, hats, backpacks, lanterns, mooncakes, and handheld props. Automatic mode picks the highest-priority holiday for the date.

Spring Festival, Dragon Boat, Qixi, Mid-Autumn, and Double Ninth use the Chinese lunar calendar and ignore leap months; Qingming and Winter Solstice are calculated from apparent solar longitude. Dates without a holiday use the `default` everyday skin. The time zone, fallback skin, and overlap priority are configurable under `[params.littleGuy.calendar]`.

## Opening and daily motions

With `dropIn` enabled, Inky floats down under a red, paper-white, and gold parachute, lands on a line of text, waves hello, and enters his idle loop. He uses his energy and enabled behaviors to choose the next motion from walk, run, sit, wave, stretch, and dance; exploration such as climbing and jumping remains enabled at a low rate.

## Interactions and actions

Inky blinks at random and occasionally looks toward the pointer when calm. Every 15–31 seconds he may quietly talk to himself while idle. His red scarf responds to walking, running, airtime, dancing, stretching, sneezing, and sleeping.

- **Poke**: a short tap makes him hop, show a heart, and answer with a random line; press and drag still picks him up and throws him.
- **Double-click the page**: double-click any non-interactive area and he heads to that spot and calls back; when the target line sits clearly lower, he opens his Christmas canopy, glides across while descending, and calls back after landing. Higher or level targets still use his normal run and jump. Buttons, links, and inputs keep their native behavior.
- **Fast pass**: a quick pointer pass close to him makes him hop away in the opposite direction; slow movement does not trigger it.

The buttons above call actions directly: say hello (with “你好呀！”), jump, dance (with music notes), read (holding a book), sneeze, sleep (with z symbols), wake, and poke. More actions (climb a text edge, grapple hook, run or walk to a target, sit, cartwheel, sprint, and a custom bubble) are available through `window.inkstoneLittleGuy.actions()` and `action(name, ...args)`.

## Light and dark themes

Use the theme button in the sidebar. The character listens for the theme change and recolors itself for the active light or dark palette.

## Reduced motion

Enable “Reduce motion” in the operating system. With the default `reducedMotion = "respect"` setting, the character stays still and every accessory holds a static pose.

## More room to read

The character layer ignores pointer input and sits below the table of contents and dialogs. The sidebar switch destroys the canvas and stops calendar checks when the character is turned off, then creates it again when requested.
