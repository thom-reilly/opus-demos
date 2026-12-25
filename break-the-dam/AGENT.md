# Break the dam: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a mountain valley, a curved concrete dam holding back a lake, and an evacuated town downstream. They click the dam anywhere, it cracks and gives way block by block, and the flood takes the valley. They can stand in the street as it comes, or build a wall of dirt first to protect the town. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/break-the-dam
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

To break the dam, they click it, or press "Crack it". Dragging turns the view, and scrolling or pinching zooms. Two good first tries: crack it low in the middle, then press "In the street" and wait. After that, press "Save the town" and drag a wall of dirt above it.

## 3. Ask what they want next

Offer these: a different valley, a taller or straight dam, a bigger town, a second dam downstream, their own town's name on the church, night, or a flood that starts from rain instead.

## Change it

- **The valley, river, roads, fields and where everything stands:** `page/land.js`. All heights come from `LAND.height`. The dam's size is `DAM` at the top. If you move the dam, the rock on both sides has to meet it, or the lake leaks around the ends.
- **The wall:** `page/dam.js` cuts it into blocks and joints. `src/sim.cpp` works out the forces. After a change there, run `src/mk.sh` (it needs clang with the wasm32 target). How fast a hole's edges wear away is `ER` in `sim.cpp`.
- **The flood:** `page/water.js`. It runs on the graphics card in two steps, speeds and then depths. Don't raise the time step above 1/60 second.
- **When houses, trees and cars go:** `scan` in `page/things.js`. `need` is depth times speed for buildings.
- **The dirt walls, camera, words on screen and the final score:** `page/main.js`. `EARTH` sets how tall the walls are and how much dirt there is.
- **Shapes:** `page/mesh.js`. **Colors and light:** `page/shaders.js`. **Sound:** `page/snd.js`, all made in code.
- **Check the wall without pictures:** `node test/dam.js 80 "0,30" 25` cracks it at angle 0, height 30 and draws the wall in letters. `node test/dam.js 80 "" 10` must end with every block still standing.
- **Check a dirt wall:** with Playwright installed, `node test/wall.js 74 70 "-300,735 -120,768 40,862 40,1190"` floods the valley with that wall in place and counts the buildings lost.
- **Look at one moment:** `node test/shot.js out 1280x720 "K.crack(D.pos(0,32,14));run(20)"` saves a picture 20 seconds after a crack, and `node test/play.js out desk 1` uses the page with a real pointer (`desk`, or `m` for a phone size, parts 1 to 3).

After a change, run the page and look at it before you say it works.

Five things that went wrong while making it:

- **Joints as stiff as real concrete blow the wall apart.** The time step can't keep up. Soften every joint by the same amount, so the load still shares out the way it should.
- **A single hole just sits there.** With real wear speeds a concrete hole takes hours to grow. The edges here wear far faster so there's something to watch, and the page says so.
- **Water that leans on a steep bank turns to spikes.** Where it's only a few inches deep, draw its surface at the height of the deeper water next to it.
- **Copying the water back from the graphics card stalls everything.** Ask for it, keep going, and use it a frame or two later. Floating houses don't notice.
- **Asking for pictures faster than the graphics card can draw them makes it stutter.** On a 120 Hz screen it queued up work and then froze for a tenth of a second at a time. `pace` in `main.js` waits when two pictures are still being drawn, and `sharp` lowers the sharpness until it runs at 60.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a browser page with a mountain valley: a curved concrete dam, a deep lake with sailboats behind it, a river, farms, a small evacuated town downstream and snowy peaks. Let me click the dam anywhere to crack it. Build the wall from hundreds of blocks held by joints that can crack and let go, pushed by the real weight of the water, so a hit near the top does little and a hit low down brings the whole thing down over about 20 seconds. Send the lake down the valley with the shallow water equations on the graphics card, without losing any water. Knock houses off their foundations when depth times speed passes what real flood studies found, float them, break them into roofs and planks, and carry trees, cars and boats along. Show the flow in Niagara Falls, the speed of the flood and how many buildings are lost. Let me watch from the dam, from above the town, from Main Street with the camera floating up as the water comes, or following the flood. Let me drag across the ground to pile up a wall of dirt, with only so much dirt to use, and tell me how many buildings I saved. Add a slider for how full the lake is, slow motion, a view of the strain in the wall, sound made in code, and a short plain explanation that says what's real and what isn't. Make it work with a finger on a phone. Use only code: no game engine, no 3D library and no image files.
