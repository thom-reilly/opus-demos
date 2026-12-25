# Bring down a building

![A 14 floor hotel collapsing into a cloud of dust between an apartment building and a church](../images/demolition.jpg)

[Try it in your browser](https://tomreilly.dev/demolition/). Strap charges to the columns of a 14 floor hotel, pick when each one goes off, and press the button. It drops straight, falls in the street, or lands on the neighbors.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Bring down a building" demo for me. Download https://github.com/thom-reilly/opus-demos, then read demolition/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The hotel is about 2,800 separate pieces: columns, beams, floors, walls and windows. No fall is recorded or animated.

- **Joints:** every piece is held to its neighbors by joints with the strength of the concrete and steel in them. A joint bends, then cracks, then hangs on its steel, then lets go.
- **Charges:** a charge only cuts one column. The weight it held moves to the columns next to it, and when those give out, gravity does the rest.
- **Timing:** a building falls toward the side that loses its legs first. Real crews use [delays](https://science.howstuffworks.com/building-implosion.htm) the same way.
- **Dust:** it is moving air. Falling floors push air out, and the dusty air rolls along the street and around corners.
- **Replay:** the physics gives the same answer every time for the same wiring, so a link to a plan replays the same fall on another computer.

What's made up: the building, the street and the size of the charges. The concrete is ten times bendier than real concrete so it can run live, there are no elevator shafts or stairs, and pieces break at their joints instead of anywhere. Please don't plan a real one with this.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `build.js` is the hotel and its neighbors, `sim-wasm.js` is the physics, `plans.js` is the ready-made wiring.
- `src/`: the physics in C++ and the script that turns it into `sim-wasm.js`.
- `test/`: runs a plan without pictures, uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
