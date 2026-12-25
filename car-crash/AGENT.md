# Crash a car in slow motion: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a crash test lab: they pick a speed, what the car hits, and whether it has a seat belt, an airbag and a crumple zone. Then they watch the crash in slow motion from several cameras, once at real speed, and get a report on the dummy. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

It is a toy with simplified physics. It says nothing about any real car, and must not be used to judge one.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/car-crash
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

"Crash it" runs the 35 mph wall test. For the wildest one, pick the steel pole and 70 mph. Drag to look around, drag the line at the bottom to any moment, and use "See inside" to take the near side of the car off.

## 3. Ask what they want next

Offer these: another thing to hit (a tree, a truck, a wall at an angle), a different car body, a second dummy in the passenger seat, a different color, or a car from before airbags.

## Change it

- **The car's shape and how thick each panel is:** `page/car.js`. Lengths are in meters, the nose is at x = 0 and the car drives toward positive x.
- **What it hits:** `page/lab.js` draws it (`Block`), `src/sim.cpp` pushes back on the car (look for `wall`).
- **Steel strength, welds, belt, airbag gas and when the bag fires:** `src/sim.cpp`. Compile with `sh src/mk.sh`, which needs `clang` and `wasm-ld`. Everything else runs without compiling.
- **The dummy:** `page/dummy.js`. **Shapes of the seats, wheels, dash and dummy:** `page/mesh.js`.
- **Color:** `PAINT` at the top of `page/main.js`.
- **Cameras, captions, how slow each moment plays, and the report:** `page/main.js`. **Sound:** `page/snd.js`, all made in code.
- **Drawing:** `page/gl.js` and `page/shaders.js`. **Glass, chips and dust:** `page/fx.js`.
- **Check the physics without pictures:** `node test/phys.js 35 0 1 1 1` is speed, what it hits (0 wall, 1 half a wall, 2 pole, 3 cushion, 4 same car), belt, bag, crumple zone. `test/all.sh` runs a dozen at once.
- **Look at one moment:** with Playwright installed, `node test/shot.js out.png 1280 720 "await all();K.go();K.set({t:55,phase:'slow',playing:false});K.frame(0)"` saves a picture 55 thousandths of a second in, and `node test/play.js out desk` uses the page with a real pointer (`desk`, or `m` for a phone size).

After a change, run the page and look at it before you say it works.

Five things that went wrong while making it:

- **Steps that are too long blow the car apart.** Stiff steel in small pieces needs tiny steps, here 25 millionths of a second. If parts fly off by themselves, shorten the step or soften the part.
- **The head went straight through the bag.** Thin cloth against a heavy ball needs a limit on how hard each point can push, and the bag's points must never end up on both sides of the head.
- **The dash followed the crushed front into the cabin** and took the steering wheel and bag through the roof. Real steering columns are built not to do that, so limit how far it can move.
- **Turning off the crumple zone did nothing at first.** Making the steel stiffer isn't enough at this step length. Hold everything behind the bumper together as one block.
- **A crash sensor that only looks at a jolt fires at random.** Ask for both a jolt or a crushed distance, and a real drop in speed.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a browser toy where I crash a car in slow motion. Set it in a crash test lab with a bright bank of lamps, a measuring board and a clock that counts thousandths of a second. Invent the car, with no real brand, and put a crash test dummy at the wheel. Let me set the speed with a slider and choose what it hits: a solid wall, half a wall, a steel pole, the same car head-on or a crash cushion. Give me switches for the seat belt, the airbag and the crumple zone. Work out the crash for real: thousands of small masses joined by sheet metal that stretches, folds, creases for good and tears at the welds, a heavy engine and wheels, a jointed dummy, a belt that tightens, and a cloth airbag filled with gas that fires only when the car decides the crash is real. Run it in compiled code on a background thread so the page never stops. Then play it slowly, lingering when the bag fires and when the head meets it, with short captions, and once more at real speed. Let me drag to any moment, look from the side, from the wall, from above, at the dummy, and with the near side of the car taken off. Crack the windshield, throw glass and dust, and give the paint real reflections of the lamps. At the end, score the head, chest, ribs and thighs against the published limits for crash dummies, say in one line whether the bag beat the head, and suggest one change to try next. Add sound that stretches with the slow motion, and a link that holds my crash. Keep it a test lab with a dummy, with no blood and no people. Use only code: no game engine, 3D library, images or sound files.
