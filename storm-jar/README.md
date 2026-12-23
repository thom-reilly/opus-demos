# Storm in a jar

![A thunderstorm inside a glass jar, with lightning hitting the ground](../images/storm-jar.jpg)

[Try it in your browser](https://claude.ai/artifact/975NbuBvx1Axx8UgRzvX4i). Set the heat, moisture and spin, and move the warm patch on the ground.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Storm in a jar" demo for me. Download https://github.com/thom-reilly/opus-demos, then read storm-jar/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The jar holds a patch of sky 7 miles wide and 9 miles tall, on a grid 80 cells across on a computer and 48 on a phone. One second is about two minutes of weather. The starting air comes from Weisman and Klemp (1982).

The finest cloud texture is added detail that moves with the simulated wind. The video used a finer grid than the live page.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `sim.js` is the weather, `bolt.js` the lightning, `render.js` the jar and clouds.
- `test/`: needs Playwright. `node test/phys.js 48 5 40 1 0.8 0` runs 40 minutes of weather and prints what the storm does. `node test/flow.js 800 560` uses every control.
- `clip/`: the scripts that recorded the video.
