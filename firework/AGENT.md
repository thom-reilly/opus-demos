# Build a firework: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page where you pack a firework shell on a workbench, light it, and watch it burst over a city harbor. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

It is a toy about light and motion. Don't add real recipes, amounts or building steps for fireworks.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/firework
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

Drag across the stars to paint them, or open Draw and type a word. Then press Light it.

## 3. Ask what they want next

Offer these: add a ready-made shell or a color, change the place it bursts over, use the fireworks in their own project, or build a different one from scratch.

## Change it

- **Colors, star types, sizes and ready-made shells:** `page/design.js`. To add a shell, add a line to `PRE`.
- **Physics:** `page/sim.js`. It has no drawing code, so it can be reused elsewhere. `makeSim` gives you `launch` and `advance`.
- **The bay, city, water and smoke:** `page/sky.js`. **The workbench:** `page/bench.js`. **Sound:** `page/snd.js`, all made in code.
- **Buttons, cameras and the grand finale:** `page/main.js`.
- **Check:** with Node, `node test/physics.js` fires every size and every ready-made shell and prints how high, how wide and how long. With Playwright installed, `node test/play.js out desk` uses the page with a real pointer.

After a change, run the page and look at it before you say it works.

Two things that went wrong while making it:

- **Sparks are not simulated one by one.** Each spark stores where it was born and how fast, and the graphics card works out where it is now. That is what makes tens of thousands of them cheap.
- **Safari and `flat` shader values.** Without the `WEBGL_provoking_vertex` line in `gl.js`, Safari copies a lot of geometry and can run out of memory.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser page where I pack my own firework and set it off. Start on a workbench at night with half a shell open in front of me. Let me paint the stars inside by dragging, in an outer and an inner layer, or draw a picture or type a word in stars. Let me set the shell size, the fuse, the burst powder and the lift powder. When I light it, close the shell and launch it over a harbor with a city, a bridge and water. Every star must fly out in the direction I packed it, with weight, air drag and burning simulated, so a bad fuse or too much powder really goes wrong. Light the smoke, clouds and water from the burst. Add slow motion, a camera that rides the shell, long exposure, a grand finale, and booms that arrive late because of the distance. Use only code: no game engine, 3D library, images or sound files.
