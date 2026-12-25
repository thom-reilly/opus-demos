# Drop an asteroid

![A fireball rising over a city at dusk, seen from a rooftop, with the towers downtown breaking up in front of it](../images/asteroid.jpg)

**[Try it in your browser](https://tomreilly.dev/asteroid/)**

Pick a size and a speed, drop it on a made-up city, and see what really happens. A 180 foot rock never lands and still takes out most of the city. A 7 mile one ends the dinosaurs.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Drop an asteroid" demo for me. Download https://github.com/thom-reilly/opus-demos, then read asteroid/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **The fall:** the rock is followed down through thicker and thicker air. When the air pushes harder than the rock is strong, it breaks and spreads out like a pancake. Small ones blow up in the sky.
- **The blast is not animated.** When you press the button, your computer solves the equations for moving air on a grid of 43,000 cells. The fireball, the shock wave, its echo off the ground and the mushroom cloud all come out of that.
- **Buildings:** each of about 18,000 breaks when the wave reaches it, if the pressure is more than that kind of building can take. Then its pieces fly with the wind.
- **The crater, the heat and the quake** use published formulas made for quick estimates: Collins, Melosh and Marcus, "Earth Impact Effects Program", 2005.
- **The really big ones** throw rock so high that it falls back all over the planet and makes the sky glow. Switch to the view from space for that.

What's made up: the city and everything around it. The rock always comes in at 45 degrees, but the blast is worked out as if it came straight down. Smoke, dust and brightness are drawn to look right. Time runs slow at first and faster later, and the clock shows real time. All of it is rough: real estimates for the same rock can differ by a factor of two or more.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `phys.js` is the fall, the breakup and the crater, `air.js` runs the blast, `world.js` builds the city, `gl.js` and `shaders.js` draw it all.
- `src/`: the blast itself, in C++, and the script that turns it into the file the page uses.
- `test/`: checks the blast against a published curve, uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
