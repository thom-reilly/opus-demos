# Mechanical watch

![A mechanical watch on wet black stone](../images/watch.jpg)

[Try the live version](https://claude.ai/artifact/CRQV1RmcjDV5w8T9H7fDGn). Stop the watch, then wind it until it starts itself.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Mechanical watch" demo for me. Download https://github.com/thom-reilly/opus-demos, then read watch/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The watch starts out stopped. A swinging weight winds the spring, and once the spring is strong enough the watch starts by itself. The rotor, spring, escapement and balance are simulated in steps of 2 millionths of a second, and the tick comes from parts actually touching.

- **Film:** the simulation drives a path tracer written for this, which follows light through metal, ruby and glass. The sound is made by code too, placed at the simulated contacts.
- **Live page:** the same physics, compiled for the browser, with a simpler renderer.

## Run the live page yourself

```
cd web/page
python3 -m http.server
```

Then open http://localhost:8000.

## Render the film

You need a Mac with Apple silicon, ffmpeg, a C++ compiler and Python.

```
pip install numpy scipy shapely mapbox_earcut matplotlib pillow
cd film
bash prepare.sh
bash render/mk_mac.sh
PY=python3 S5=32 bash render/run.sh 1920 1080 20 final
```

`mk_mac.sh` downloads Intel's Open Image Denoise. The 44-second film took about 1 hour 20 minutes on an M3 Pro.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `film/sim/sim.cpp`: the physics.
- `film/geo/`: every part of the watch, plus cameras and lights.
- `film/render/`: the path tracer, color and captions.
- `film/audio/`: the sound.
- `web/page/`: the live page. `web/build/` holds the scripts that made its model. `bake.cpp` in there needs Intel Embree.
