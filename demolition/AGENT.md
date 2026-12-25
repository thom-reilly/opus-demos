# Bring down a building: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page where they strap charges to the columns of a 14 story hotel, choose when each one goes off, and watch it fall. They can replay it from a drone, from the crowd, from above or from the roof, slow it down, and color the columns by load. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

It is a game with simplified physics and a made-up building. It must not be used to plan a real demolition, and it holds no information on making or handling explosives. Keep it that way.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/demolition
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

"Blow it up" sets off the explosives that are already there, which is a bad plan on purpose. "Place the explosives" lets them make their own.

## 3. Ask what they want next

Offer these: change the hotel's height or shape, put something else next door, add a different structure such as a chimney or a parking garage, change the ready-made plans, or build something else that breaks.

## Change it

- **The hotel and its neighbors:** `page/build.js`. `World()` adds boxes and the joints between them. Sizes are in meters, weights in kilograms, strengths in newtons.
- **Ready-made plans:** `page/plans.js`. A plan is a list of columns and the wave each one goes off in.
- **Verdicts, cameras, buttons and timing:** `page/main.js`. **The city, trees and crowd:** `page/city.js`.
- **Physics:** `src/sim.cpp`, built with `sh src/mk.sh` (needs clang with WebAssembly support). Most changes don't need it.
- **Drawing and dust:** `page/gl.js` and `page/shaders.js`. **Sound:** `page/snd.js`, all made in code.
- **Try a plan without pictures:** `node test/phys.js hotel straight 11` prints how many pieces of each neighbor moved. Always run `node test/phys.js hotel none 9` after changing the hotel: nothing may break or move.
- **Look at one moment:** with Playwright installed, `node test/shot.js out 1280x720 "hotel|straight|3.5|drone"` saves a picture 3.5 seconds in, and `node test/play.js out desk 1` uses the page with a real pointer (parts 1 to 4, `desk` or `m` for a phone size).

After a change, run the page and look at it before you say it works.

Four things that went wrong while making it:

- **A building must stand up before it can fall down.** Joints that are too stiff for the time step blow the whole thing apart with no charges at all. Let it settle under its own weight first, then hang the walls and windows on it.
- **Contacts can add energy.** Pushing pieces apart while they are already separating threw concrete 200 meters into the air. Fade the push out as they separate, and check that the total never grows.
- **Slender columns creep.** A tower that leans half a meter by itself ruins every plan. Give the columns more bending stiffness and check it stands still for 9 seconds.
- **Look at it on real graphics hardware.** Software drawing hides faults such as `pow()` of a slightly negative number, which turns into black dots on some computers.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a browser game where I bring down a 14 story hotel that stands between an old apartment building and a church. Build the hotel from a few thousand rigid pieces (columns, beams, floor slabs, wall panels, windows) held together by joints that carry load, bend, crack and hang on their steel before letting go. It must stand by itself, and the load must move to the next columns when one is cut. Let me pick a floor, see through the ones above it, tap columns to add charges and choose when each goes off, in half-second steps. Start with a bad plan that is already in place so the first press of the button is a disaster. The neighbors are built the same way and can really be hit. Run the physics in WebAssembly on a background thread and make it give the same answer every time, so a link to a plan replays the same fall. Make the dust from real moving air on the graphics card: falling floors push it out, it rolls down the street and swallows the crowd. Let me replay it, scrub, slow it down, watch from a drone, the crowd, above or the roof, and color the columns by load. Finish with a plain verdict on who got hit. Use only code: no game engine, 3D library, images or sound files.
