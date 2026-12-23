# Pickable lock

![A padlock cut in half, with the shackle open](../images/lock.jpg)

[Pick it in your browser](https://claude.ai/artifact/5spVMmhCVRacEW3qK9dKMu). Put a little tension on the wrench, find the pin that feels stiff and lift it until it clicks.

## Make your own

Give this to Claude:

> Build a browser page where I pick a pin tumbler padlock that is cut in half so I can see inside. Simulate the pins, springs, plug and friction, including the small errors in the pin holes that make one pin bind before the others. A pin should count as set only when the physics leaves it resting on the ledge, never because of a rule. Let me move the pick and change the tension. Add a beginner lock, a normal one and one with spool pins, plus a button that shows me how it's done. Use only code: no 3D library or downloaded models. Test it by having a script pick many random locks.

For the film:

> Turn one run of that simulation into a photoreal film of about 12 seconds, in a single shot. Take all the motion and every click from the simulation. Render it with your own path tracer and keep the render under 20 minutes on my computer.

## How it works

Each pin hole is drilled slightly off, so when you turn the wrench only one pin gets squeezed. Lift that pin to the right height and the plug turns a hair, which leaves a ledge that holds it up. Then the next pin binds. None of this is scripted: it comes out of the forces on the pins.

## Run it

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## Render the film

You need a Mac with Apple silicon, Node, ffmpeg, a C++ compiler and Python.

```
pip install numpy scipy manifold3d mapbox_earcut matplotlib pillow
cd film
bash prepare.sh
bash render/mk_mac.sh
bash render/run.sh 1920 1080 20 final 17
```

`mk_mac.sh` downloads Intel's Open Image Denoise. The film took about 15 minutes on an M3 Pro. Captions use a different font from the original.

## What's here

- `page/`: the web page. `sim.js` is the physics and `hand.js` is the picker behind "Show me".
- `test/`: `node rand.js five 1` picks random locks, `node abuse.js` tries to break the physics, `node play.js mouse` plays the real page. `play.js` needs Playwright.
- `film/geo/`: every part of the lock as code, plus the camera and sound. `pack.py` rebuilds the page's model and needs `bake.cpp` compiled with Intel Embree.
- `film/render/`: the path tracer, color and captions.
