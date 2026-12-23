# Tornado: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page where you steer a twister through a farm and the buildings come apart piece by piece. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/tornado
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. Opening `index.html` directly may not work, because browsers block some files that way.

Drag to steer. The slider sets the wind.

## 3. Ask what they want next

Offer these: change something in this farm, use the same physics in their own project or game, or build a different one from scratch.

## Change it

- **Buildings:** `page/farm.js` lists every piece and what holds it up. Changes here need no build step.
- **Look:** `page/meshes.js`, `page/shaders.js` and `page/main.js`.
- **Physics:** `sim.cpp`. Run `bash mk.sh` afterwards, which needs clang with WebAssembly support. On a Mac, use the one from Homebrew's `llvm`, because Apple's own can't do this.
- **Check:** with Node, `node test/ramp.js 1` raises the wind slowly and prints when each part fails.

For their own game or project, read [SKILL.md](SKILL.md). It explains the method and the mistakes to avoid.

After a change, run the page and look at it before you say it works.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser page where I steer a tornado through a small farm. Make the house, barn, fences and trees out of separate pieces, each held up by others. Wind should load every piece, the load should travel through the joints to the ground, and joints should break when they carry too much. Don't script the destruction. Let me drag the tornado and change the wind speed. Size the joints from published tornado damage tables, and add a test that raises the wind slowly and prints when each part fails. Use only code: no game engine, 3D library or downloaded models.

Then follow [SKILL.md](SKILL.md).
