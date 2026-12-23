# Out on a limb: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a browser game set in an oak wood, played as a squirrel, a bird or a person. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/out-on-a-limb
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. Opening `index.html` directly won't work, because browsers block some files that way.

It needs no internet. It draws a lot, so suggest Chrome or Safari on a computer. F shows the frame rate; the picture gets a little softer by itself if the computer can't keep up. Tell them that 4, 5 and 6 switch between squirrel, bird and person, and C shows the controls. Don't tell them what a person can find besides mushrooms.

## 3. Ask what they want next

Offer these: change the game, or build a different one from scratch.

## Change it

All of it is in `page/`. There is no build step: edit, then reload.

- **Light and weather:** `MODES` in `js/main.js`. Day, fog and moonlight are three lists of numbers. A new one, such as sunset, is a fourth list and a button.
- **Creatures:** `WHO` in `js/main.js` has the title, text, keys and eye height. How they move is in `js/squirrel.js`, `js/jay.js` (the bird) and `js/human.js`.
- **What there is to find, and where:** `js/things.js`. How it is picked up: `js/pick.js`.
- **Points and falls:** `js/score.js`, and `DEADLY` in `js/main.js` for how far you can fall.
- **Trees, floor and leaves:** `js/build.js` draws them, `js/world.js` knows where they are solid. Change both or the player will walk on air.
- **Look:** `js/glsl.js` for light and shadow, `js/post.js` for glow and color. **Sound:** `js/sound.js`.
- **The shapes and pictures themselves:** `forest/`. That needs a copy of the film and Blender's Python package. Read the top of `forest/make.sh` first, and offer it only if they want different trees.
- **Check:** with Node and Playwright, `node test/rounds.js` plays a whole round as each creature and must print no `FAIL`. `node test/start-over.js` checks every way to begin again. `node test/shot.js picture.jpg "BE('human')"` takes a picture.

Two things that went wrong while making it, so you don't repeat them:

- The forest floor looked like water. Leaves that appear and vanish at one fixed distance from the player make a ripple that follows them around, so every leaf has its own distance. A shiny floor and a bright hiss in the wind had the same effect.
- The camera felt violent when the squirrel ran onto a branch. The body may turn at once, but the head has to follow slowly.

After a change, run the page and look at it before you say it works.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser game where I am a squirrel in an autumn oak wood, seen through its own eyes. I wake up in a hollow high in an oak, run along mossy branches, climb trunks and leap from tree to tree to collect eleven acorns. Give points for height and for leaps between trees, and end the run after a long fall. Generate the trees, leaves, moss, fur and sounds in code, with three.js as the only library. Describe everything solid with one distance function, and use it for running, climbing and landing. Keep the camera calm when I run onto a branch. Point me to the next acorn with one small marker on the screen, not with effects in the world. Add day, fog and moonlight. Then let me switch to a bird that flies between feeders and a person who walks and picks mushrooms. Make it work with touch and run a lighter version on phones. Write a bot that plays a whole round as each creature, and use it to find places where a player could get stuck.
