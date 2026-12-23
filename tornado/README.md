# Tornado

![A twister pulling the roof off a farmhouse](../images/tornado.jpg)

[Play it in your browser](https://claude.ai/artifact/9SbZjpct4vSVD8HbU963Ys). Drag to steer, and turn up the wind.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Tornado" demo for me. Download https://github.com/thom-reilly/opus-demos, then read tornado/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The farm is about 1,170 pieces, and each one knows what holds it up. Wind pushes on every piece, the load travels down to the ground, and a joint lets go when it carries too much. The order things fail in is not scripted.

The wind speeds where parts fail are sized from the [Enhanced Fujita damage tables](https://www.depts.ttu.edu/nwi/pubs/fscale/efscale.pdf). They are an input, not a prediction.

**Building a game?** [SKILL.md](SKILL.md) explains the method, the mistakes to avoid and how to use it with player-built structures. Your agent gets it with the prompt above.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `farm.js` describes the buildings.
- `sim.cpp`: the physics. `mk.sh` compiles it for the browser and needs clang with WebAssembly support.
- `test/ramp.js`: raises the wind slowly and prints when each part fails. Use `node test/ramp.js 1`.
- `clip/`: the scripts that recorded the video.
