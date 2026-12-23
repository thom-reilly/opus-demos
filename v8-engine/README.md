# Live V8 engine

![A V8 engine pulled apart, with every piece floating in place](../images/v8-engine.jpg)

[Try it in your browser](https://tomreilly.dev/v8/). Start it cold, slow it down, slice it open or take it apart. Click any part to learn what it does.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Live V8 engine" demo for me. Download https://github.com/thom-reilly/opus-demos, then read v8-engine/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The engine has about 1,300 parts, all made in code at real sizes. The simulation works out the gas pressure in each cylinder, and that pressure turns the crankshaft. The speed, power and sound all come from it.

It is a generic 5.7 liter American V8. Some settings were tuned to land on typical figures, such as about 300 horsepower, so those numbers are not predictions. The flame follows the simulated burn, but its wispy texture is added.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `engine-sim.js` is the physics and sound, and `lessons.js` is the guided tour.
- `geo/`: every part, in Python. `build.sh` rebuilds the model.
- `test/`: `sim-basic.js` runs the engine without graphics. `flow.js` and `shot.js` need Playwright. `sim-wav.js` saves the sound to a file.
- `clip/`: the scripts that recorded the video.
