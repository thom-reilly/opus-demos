# Mechanical watch: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a self-winding watch that runs on simulated physics. There is a live web page, and a film you can render on a Mac. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/watch
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd web/page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. Opening `index.html` directly may not work, because browsers block some files that way.

Start with the page. The film takes much longer.

## 3. Ask what they want next

Offer these: change something on the page, render the film (Mac with Apple silicon only, over an hour), or build a different machine from scratch.

## Change it

- **Page:** `web/page/app.js` and `web/page/shaders.js`. Changes here need no build step.
- **Page physics:** `web/build/sim.cpp`. Run `web/build/mk.sh` afterwards, which needs clang with WebAssembly support. On a Mac, use the one from Homebrew's `llvm`, because Apple's own can't do this.
- **Film:** `film/geo/` has the parts, cameras and lights. [README.md](README.md) has the render steps. Try a small size first, such as `640 360 4 test`, before a full render.
- **Watch out:** the film simulation needs `W0=.09`, which `film/prepare.sh` already sets.

After a change, run the page and look at it before you say it works.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a photoreal film, under 45 seconds, of a self-winding mechanical watch starting from stopped. Simulate the real mechanism first: rotor, mainspring, gear train, lever escapement and balance, with contact and friction. Take all motion and every tick from that simulation, with no hand animation. Build each part from code and render it with your own path tracer. Show me test stills and a low-resolution draft before the final render, and keep the final under 90 minutes on my computer.

Then, for the live page:

> Rebuild the same simulation so it runs live in a browser. Let me stop the watch, wind it by hand until it starts itself, and slow time down.
