# Pickable lock

![A padlock cut in half, with the shackle open](../images/lock.jpg)

[Pick it in your browser](https://claude.ai/artifact/5spVMmhCVRacEW3qK9dKMu). Put a little tension on the wrench, find the pin that feels stiff and lift it until it clicks.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Pickable lock" demo for me. Download https://github.com/thom-reilly/opus-demos, then read lock/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

Each pin hole is drilled slightly off, so when you turn the wrench only one pin gets squeezed. Lift that pin to the right height and the plug turns a hair, which leaves a ledge that holds it up. Then the next pin binds. None of this is scripted: it comes out of the forces on the pins.

## Run it yourself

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

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `sim.js` is the physics and `hand.js` is the picker behind "Show me".
- `test/`: `node rand.js five 1` picks random locks, `node abuse.js` tries to break the physics, `node play.js mouse` plays the real page. `play.js` needs Playwright.
- `film/geo/`: every part of the lock as code, plus the camera and sound. `pack.py` rebuilds the page's model and needs `bake.cpp` compiled with Intel Embree.
- `film/render/`: the path tracer, color and captions.
