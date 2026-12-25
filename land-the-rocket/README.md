# Land the rocket

![A rocket booster with its legs out, coming down on its flame over a ship at sea at night](../images/land-the-rocket.jpg)

**[Try it in your browser](https://tomreilly.dev/land-the-rocket/)**

A 14 story rocket booster is falling toward a ship at 500 miles an hour with 13 seconds of fuel left. Light the engine at the right moment, steer, and set it down. Then try it in a crosswind, at night, in a storm and on three engines.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Land the rocket" demo for me. Download https://github.com/thom-reilly/opus-demos, then read land-the-rocket/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **The ring shows where you'd stop** if you started burning now and kept going, with a little power to spare. When it sinks to the ship, light the engine. Hold to burn when the ring drops below the deck, let go when it floats above.
- **It can't hover.** Even turned all the way down, one engine pushes harder than the nearly empty rocket weighs. Stop too high and you go back up. You can shut it off and light it again, three times in all.
- **Waiting saves fuel.** Every second the engine spends fighting gravity costs fuel, so the best landing starts as late as you dare. People call it a hoverslam.
- **The ship really moves.** The list of waves that draws the sea is the same one that lifts and rolls the ship, so what you see is what you land on.
- **The legs crumple on purpose.** Each has a part that crushes once, like a car's bumper. Come in too hard and they snap, and the rocket tips over by itself.

What's real: the weight, push, fuel use and ship size are close to public figures for the Falcon 9 booster, and a few are estimates. Falling, wind, waves, leaning, legs and tipping over are worked out live, 240 times a second. What's made up: the ring, the easy steering, the weather, the names, and how it breaks apart.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `sim.js` is the flight, the legs and the computer pilot, `missions.js` lists the five landings and their waves, `mesh.js` builds the rocket and ship, `gl.js` and `shaders.js` draw the sea, clouds and flame, `fx.js` is smoke and debris, `snd.js` makes the sound.
- `test/`: lands the rocket dozens of ways without pictures, plays the page with real keys and touches, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
