# Live V8 engine: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a running V8 engine, about 1,300 parts, that you can start, slow down, slice open and take apart. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/v8-engine
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. Opening `index.html` directly may not work, because browsers block some files that way.

The model is about 12 MB, so give it a moment to load. Then press "Start it cold" and try the "Take apart" and "Slice" sliders.

## 3. Ask what they want next

Offer these: change the lessons or the engine, or build a different machine from scratch.

## Change it

- **Lessons and text:** `page/lessons.js`. **Controls:** `page/app.js`. **Look:** `page/gl.js` and `page/shaders.js`. None of them need a build step.
- **Engine physics and sound:** `page/engine-sim.js`. The settings are in `EngineSim.TUNE`.
- **Parts:** `geo/`. Read [geo/NOTES.md](geo/NOTES.md) first. Then `bash geo/build.sh` rebuilds the model, which takes several minutes.
- **Check:** with Node, `node test/sim-basic.js idle` shows whether the engine still idles. With Playwright, `node test/flow.js` uses every control and reports errors.
- **Watch out for Safari:** WebGL shaders that use `flat` values can make Safari copy the whole model for every part. This page once used 17 GB that way and kept reloading. The fix is the `WEBGL_provoking_vertex` lines in `page/gl.js`, so keep them. On a Mac with Xcode tools, `test/safari.sh` measures the memory.

After a change, run the page and look at it before you say it works.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser page with a running V8 engine that I can take apart. Model a classic carbureted American V8 with every part in it, down to the bolts, springs and seals, all at real sizes and made in code. Run a live simulation of the gas pressure in each cylinder, and let that drive the crankshaft, the valves, the readouts and the sound. Let me start it cold, use the throttle, slow time down, pull it apart, slice through it and click any part to read what it does. Add short guided lessons in plain language. No brand names, 3D libraries or downloaded models. Test that parts don't overlap, and check memory use in Safari as well as Chrome.
