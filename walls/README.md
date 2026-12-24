# What's inside your walls

![A two story house at dusk, sliced open, with the drywall off half of it](../images/walls.jpg)

[Try it in your browser](https://tomreilly.dev/walls/). A cutaway house you can use. Flush the toilet, run the shower, trip a breaker, and watch the pipes, wires and ducts respond.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "What's inside your walls" demo for me. Download https://github.com/thom-reilly/opus-demos, then read walls/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The house runs on a simulation, not a set of animations.

- **Water:** the flow in every pipe is worked out from its length, its width and what is open. Flush while the shower runs and the shower gets hotter, because the toilet takes some of the cold water.
- **Drains:** waste runs downhill with no pressure behind it. Block the sewer and it comes back up through the basement floor drain.
- **Power:** each circuit adds up what is plugged in. A space heater and a hair dryer on one 15 amp circuit trip the breaker in about 7 seconds.
- **Air:** the furnace heats the air, ducts carry it to each room, and it leaks out through the walls, windows and attic. The heat camera shows those temperatures.

The layout, the pipe and wire sizes and the leakiness of the walls are inputs chosen for one made-up house. The washer and furnace start faster than real ones. The moving glow in the wires and gas pipes is there so you can follow it; real current doesn't look like that. Don't use this to plan work on your own house.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `house.js`, `stuff.js` and `pipes.js` build the house, and `sim.js` is the simulation.
- `bake/`: works out how light spreads through the rooms. You only need it if you change the house.
- `test/physics.js`: runs the house without drawing it and prints what it did. Use `node test/physics.js`.
- `clip/`: the scripts that recorded the video.
