# Drop an asteroid: guide for the agent

You are helping someone who found this demo and wants it on their own computer. This web page has an asteroid hanging over a city by the sea. They pick its size, speed and what it's made of, press "Drop it", and watch the fall, the blast and the crater, then read what it did. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/asteroid
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

They tap the city to aim, drag to look around, and scroll or pinch to zoom. Two good first tries: "Tunguska, 1908", which never lands, and "Dinosaur killer" with the view from space.

## 3. Ask what they want next

Offer these: a comet with a tail, a hit in the ocean with a wave, their own city's skyline, a choice of angle, or a shield that tries to break the rock up on the way down.

## Change it

- **The fall, breakup, crater and quake:** `page/phys.js`. The numbers of the formulas from the paper are in the comments. A new material is one line in `MADE`.
- **The famous sizes under the slider:** `KNOWN` in `page/main.js`. **The camera, the timing, the report and all the words on screen** are in that file too. `FALL` and `LONG` are how many seconds the fall and the rest take.
- **The city:** `page/world.js`. It places every building and gives it a type. How much pressure each type can take is `LIMIT` in `page/main.js`.
- **The blast:** `src/air.cpp`. Build it with `sh src/mk.sh` (needs clang with WebAssembly), which writes `page/air-wasm.js`. Everything else works without building.
- **The look of the fireball and smoke:** `FS_VOL` in `page/shaders.js`. **The ground, the crater and the planet:** `FS_GROUND`.
- **Sound:** `page/snd.js`, all made in code.
- **Check the blast without pictures:** `node test/air.js 50 17 iron` prints the blast next to the published curve for a 50 meter iron rock at 17 km per second.
- **Check the sharpness rule:** `node test/sharp.js` tries fast and slow made-up machines against the rule that softens the picture when frames are slow.
- **Look at one moment:** with Playwright installed, `node test/shot.js out 1280x720 "K.set.L=50;K.set.mat='iron';K.drop();K.wait(20);K.tau=9;K.snap()"` saves a picture 9 screen seconds after the button. `node test/play.js out desk` uses the page with a real pointer (`desk`, or `m` for a phone size). On a computer without a graphics card, put `SCALE=.1 LO=1` in front of that one.

After a change, run the page and look at it before you say it works.

Five things that went wrong while making it:

- **A blast covers a huge range of time.** The flash takes a fraction of a second and the cloud takes minutes. Save moments that are close together early and far apart later, and play them back at a matching speed.
- **The simulation is perfectly round, and it shows.** Push the lookup around with 3D noise that is carried along by the simulated wind, so the cloud gets lumps that move with it.
- **Storing the wind in 8 bits drew rings like fingerprints on the fireball.** Use half floats for anything that moves the lookup.
- **Blending two saved moments made the fireball pulse.** The ball had grown in between, and its size was only known to the nearest grid cell. Stretch both to the same smooth size before you mix them, then check with `test/pulse.sh`.
- **Long steps through the cloud leave a woven pattern on it.** When a ray first meets the cloud, back up and take shorter steps.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a browser page where I drop an asteroid on a city. Fill the screen with a made-up city by the sea at dusk, with thousands of buildings and lit windows, and the rock hanging over it at its true size. Give me a slider from a house-sized rock to one several miles wide, a speed slider, and ice, stone or iron, with famous ones marked. When I press the button, follow the rock down through the air with real formulas, and let it break up in the sky if the air is stronger than the rock. Then solve the equations for moving air live, so the fireball, the shock wave, its echo and the mushroom cloud come from physics. Break each building when the wave gets there, if the pressure is more than it can take, and let the pieces fly. Dig the crater with published formulas and let me visit it in daylight a few days later. For planet-killers, show rock falling back all over the globe from space. Slow time down at the start and show a real clock. Let me watch from the air, from a rooftop or from space, scrub through time, and read a short report: buildings down, size of the crater, strength of the quake. Add sound made in code that arrives late, like the real thing, and a short plain explanation that says what's real and what isn't. Make it work with a finger on a phone. Use only code: no game engine or 3D library.
