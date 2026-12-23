# Storm in a jar

![A thunderstorm inside a glass jar, with lightning hitting the ground](../images/storm-jar.jpg)

[Try it in your browser](https://claude.ai/artifact/975NbuBvx1Axx8UgRzvX4i). Set the heat, moisture and spin, and move the warm patch on the ground.

## Make your own

Give this to Claude:

> Build a browser page with a thunderstorm growing inside a glass jar on a table. Simulate the air on the graphics chip: warm ground heats it, it rises, cools and forms cloud, and forming cloud releases heat that pushes it higher. Add rain, hail and electric charge, and start lightning only where the electric field gets strong enough. Never draw a cloud shape by hand. Start from a published storm sounding. Let me change heat, moisture and spin, move the warm patch and see the charge in color. Use only code: no 3D library or downloaded models. Add a test that prints updraft speed, cloud height and rain, so we can compare them with real storms. Say on the page what you simplified.

## How it works

The jar holds a patch of sky 7 miles wide and 9 miles tall, on a grid 80 cells across on a computer and 48 on a phone. One second is about two minutes of weather. The starting air comes from Weisman and Klemp (1982).

The finest cloud texture is added detail that moves with the simulated wind. The video used a finer grid than the live page.

## Run it

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `page/`: the web page. `sim.js` is the weather, `bolt.js` the lightning, `render.js` the jar and clouds.
- `test/`: needs Playwright. `node test/phys.js 48 5 40 1 0.8 0` runs 40 minutes of weather and prints what the storm does. `node test/flow.js 800 560` uses every control.
- `clip/`: the scripts that recorded the video.
