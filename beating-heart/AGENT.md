# A beating heart you can cut open: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a living human heart on it. They can slide a plane through it while it beats and look inside, make it sprint, scare it or give it coffee, and watch the pulse, the blood pressure and the heart trace answer. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/beating-heart
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. It needs WebGL 2, which every current browser has. The first load builds the surface from a 1.8 MB grid of distances and takes a second or two.

Two good first tries: press "Cut it open" and drag the "How deep" slider slowly from one end to the other, then press "Slow motion" and "The spark" and watch the blue wave cross the muscle before the squeeze follows it.

## 3. Ask what they want next

Offer these: a faster or slower resting heart, a leaky valve, a blocked artery that stops part of the muscle firing, a different drug, a second heart beside it, or a view that follows one drop of blood all the way round.

## Change it

- **The electrics, the pressures and the nerves:** `page/sim.js`. `SPEED` is how fast the wave travels in cm/s. `fire()` holds the rule that a cell cannot fire again straight away. `hemo()` is the pressures and the valves, `VALVE` is how fast each one swings. `nerves()` is the baroreflex, exercise, fright and caffeine; `QUICK` there is how much faster than life the body outside the heart settles.
- **The shape, and how it bends when it squeezes:** `page/model.js`. `deform()` is the squeeze. **The same squeeze runs on the graphics card** in `DEFORM` in `page/shaders.js`, so change both or the picture and the cut will disagree.
- **Valves, chordae and blood:** `page/parts.js`. Blood cells ride fixed routes; `Blood` builds them.
- **Colours, lighting and the spark:** `page/shaders.js`. `FS_SKIN` is the outside, `FS_CUT` is the face of the cut, `spark()` is the blue wave. `page/gl.js` sets up WebGL and the bloom.
- **The page, the camera, the cut plane and all the words:** `page/main.js`. The captions under the cut slider are in `DEEP`.
- **Sound:** `page/snd.js`, all made in code from the valves slamming shut.
- **The shape itself:** `src/heart.cpp` grows it from formulas and writes `page/heart.dat`. `sh src/mk.sh` rebuilds it; it needs a C++ compiler and takes about a minute. Only touch this if they want a different shape.
- **Check the physiology:** `node test/heart.js rest sprint scare coffee poke` compares the model with published numbers and prints what fails.
- **Check no wall is squeezed to nothing:** `node test/wall.js` walks pairs of points across the walls through four phases of a beat. Run it after any change to `deform()`.
- **Use the page like a visitor:** with Playwright installed, `node test/play.js out desk` clicks every control in a real browser (`m` for a phone size), and `node test/shot.js out 1280x800 "K.setCut(1);run(3)"` saves a still.

After a change, run the page and look at it before you say it works.

Four things that went wrong while making it:

- **A hole in the heart.** The grid of distances was one voxel too small for the right ventricle, so the surface stopped at the edge of the box and left a gap. If the surface tears, check the box in `heart.cpp` before you suspect the surface builder.
- **Walls squeezed to nothing.** The term that pulls the right ventricle in changed too fast across the thickness of its own wall, so the outside moved further than the inside and the wall vanished. Any squeeze whose strength changes over a shorter distance than a wall is thick will do this.
- **The spark was there and invisible.** The wave was being written to the graphics card correctly the whole time; the glow simply lasted longer than the wave took to cross, so the whole heart lit at once and looked like nothing. A short tail is what makes a wave look like a wave.
- **The inside of a chamber lit up like the outside.** Nothing shadows a cavity, so the far wall came back as bright as the near one and the heart looked solid. Dimming anything marked as inner lining fixed it.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a web page with a living human heart on it, built from physics rather than animation. Grow the shape from formulas: two blended cones for the ventricles with the left wall three times thicker, two sacs on top, four valve rings on one plane, the great vessels, a skin of fat and coronary arteries and veins traced over the surface. Save it as a grid of distances and turn that into a surface in the browser, so a plane can cut it open at any depth and show real wall thickness. Lay about 18,000 muscle cells on a 2.4 mm grid and let a beat spread from cell to cell at measured speeds, with a patch at the top right that fires on its own, a delay at the gate between top and bottom, fast wiring down the middle, and a quarter second where a cell that has fired cannot fire again. Sum every cell's voltage along one direction and draw it as a live heart trace. Let each cell pull about 20 ms after it fires, so the squeeze is the sum of the wave. Give each chamber a pressure, give the four valves no motor so they open only when the pressure behind is higher and slam when it turns around, and close the circulation into a loop with real stretch and resistance, so it settles at about 120 over 80 on its own. Add nerves that read the pressure and hold the rate down, and let me make it sprint, scare it, or give it three coffees and see the pulse, the pressure and the trace answer the way the trials say they do. Let me drag to turn it, slide a plane through it while it beats, watch blood cells go round, tap the muscle to set off a beat of my own and hear the valves slam. Show the blue wave crossing the muscle, with a slow motion button. Add an honest page that says which numbers are real and what is made up. Make it work with a finger on a phone. Use only code: raw WebGL 2, no game engine or 3D library.
