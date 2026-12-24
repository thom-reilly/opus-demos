# What's inside your walls: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a house sliced open at the front. They can use the plumbing, power and heating, take the drywall off, and watch what happens inside the walls. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

It is one simplified, made-up house. Don't use it to plan real plumbing, electrical or gas work.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/walls
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

Click a toilet, a lamp or a breaker, or pick something from "Things to try". Drag to look around and scroll to zoom.

## 3. Ask what they want next

Offer these: add a fixture or a room, change the pipes or circuits to match a house they know, add something new that can go wrong, or build a different cutaway from scratch.

## Change it

- **Rooms, walls, windows, roof and the street:** `page/house.js`. **Furniture, fixtures and machines:** `page/stuff.js`. **Pipes, wires, gas and ducts:** `page/pipes.js`. Sizes are in meters. All of them use the small shape builder in `page/kit.js`.
- **How it behaves:** `page/sim.js`. It has no drawing code, so it can be reused elsewhere. Loads and breaker sizes are in `CIRC` and `loads()`. Fixture flows are in `supply()`.
- **Things to try, clicks and cameras:** `page/main.js`. **Materials and the heat camera:** `page/shaders.js`. **Sound:** `page/snd.js`, all made in code.
- **After you change any shape, light the house again.** The light is worked out ahead of time and stored by position, so an old light file gives wrong shadows. It needs Node, a C++ compiler, and Python with numpy and Pillow:

```
node bake/export.js /tmp/walls
g++ -O3 -march=native -ffast-math -std=c++17 -pthread bake/bake.cpp -o /tmp/bake
/tmp/bake /tmp/walls 48 8
python3 bake/pack.py /tmp/walls page 90
```

The two numbers after the folder are samples and processor threads. 48 is a rough look. Use 256 for the final one.

- **Check:** `node test/physics.js` prints pressures, trip times, how long a flush takes to reach the street and more. With Playwright installed, `node test/play.js out desk` uses the page with a real pointer.

After a change, run the page and look at it before you say it works.

Two things that went wrong while making it:

- **Every lamp needs its own light.** One stored picture can't go dark when a breaker trips. The baker keeps each lamp group apart, and each surface stores its strongest one in color and the next three in gray, which is enough to switch rooms on and off.
- **Clogged drains need pressure.** Water in a sloped pipe is simple until the pipe is full. Then it has to push back. Each piece of pipe in `drain()` acts as if it had a thin open slot on top, so a full pipe can back up without a separate method.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser page with a two story house, a basement and an attic, sliced open at the front on a snowy evening. Furnish every room and light it from its own lamps. Behind the drywall, put in real framing, insulation, water pipes, drains, wires, gas and ducts that connect the fixtures to the street. Let me slide the drywall off. Everything should work when I click it: toilets, faucets, the shower, lights, appliances, breakers, the thermostat and the main water valve. Simulate it: water pressure and hot water traveling through the pipes, waste running downhill to the sewer, breakers that heat up and trip, a furnace that warms the rooms. Then let me break it: overload a circuit, burst a pipe, clog the sewer, cut the power. Add a camera that follows a flush to the street and a heat camera view. Use only code: no game engine, 3D library, images or sound files.
