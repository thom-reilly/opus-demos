# Mechanical watch

![A mechanical watch on wet black stone](../images/watch.jpg)

[Try the live version](https://claude.ai/artifact/CRQV1RmcjDV5w8T9H7fDGn). Stop the watch, then wind it until it starts itself.

## Make your own

Give this to Claude:

> Make a photoreal film, under 45 seconds, of a self-winding mechanical watch starting from stopped. Simulate the real mechanism first: rotor, mainspring, gear train, lever escapement and balance, with contact and friction. Take all motion and every tick from that simulation, with no hand animation. Build each part from code and render it with your own path tracer. Show me test stills and a low-resolution draft before the final render, and keep the final under 90 minutes on my computer.

Then, for the live page:

> Rebuild the same simulation so it runs live in a browser. Let me stop the watch, wind it by hand until it starts itself, and slow time down.

## How it works

The watch starts out stopped. A swinging weight winds the spring, and once the spring is strong enough the watch starts by itself. The rotor, spring, escapement and balance are simulated in steps of 2 millionths of a second, and the tick comes from parts actually touching.

- **Film:** the simulation drives a path tracer written for this, which follows light through metal, ruby and glass. The sound is made by code too, placed at the simulated contacts.
- **Live page:** the same physics, compiled for the browser, with a simpler renderer.

## Run the live page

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

- `film/sim/sim.cpp`: the physics.
- `film/geo/`: every part of the watch, plus cameras and lights.
- `film/render/`: the path tracer, color and captions.
- `film/audio/`: the sound.
- `web/page/`: the live page. `web/build/` holds the scripts that made its model. `bake.cpp` in there needs Intel Embree.
