# Tornado

![A twister pulling the roof off a farmhouse](../images/tornado.jpg)

[Play it in your browser](https://claude.ai/artifact/9SbZjpct4vSVD8HbU963Ys). Drag to steer, and turn up the wind.

## Make your own

Give this to Claude:

> Build a browser page where I steer a tornado through a small farm. Make the house, barn, fences and trees out of separate pieces, each held up by others. Wind should load every piece, the load should travel through the joints to the ground, and joints should break when they carry too much. Don't script the destruction. Let me drag the tornado and change the wind speed. Size the joints from published tornado damage tables, and add a test that raises the wind slowly and prints when each part fails. Use only code: no game engine, 3D library or downloaded models.

## How it works

The farm is about 1,170 pieces, and each one knows what holds it up. Wind pushes on every piece, the load travels down to the ground, and a joint lets go when it carries too much. The order things fail in is not scripted.

The wind speeds where parts fail are sized from the [Enhanced Fujita damage tables](https://www.depts.ttu.edu/nwi/pubs/fscale/efscale.pdf). They are an input, not a prediction.

**Building something similar?** Give [SKILL.md](SKILL.md) to your AI. It explains the method, the mistakes to avoid and how to use it in a game.

## Run it

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `page/`: the web page. `farm.js` describes the buildings.
- `sim.cpp`: the physics. `mk.sh` compiles it for the browser and needs clang with WebAssembly support.
- `test/ramp.js`: raises the wind slowly and prints when each part fails. Run `mk.sh` first, then `node test/ramp.js 1`.
- `clip/`: the scripts that recorded the video.
