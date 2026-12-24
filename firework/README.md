# Build a firework

![Red, blue and gold fireworks over a city harbor at night](../images/firework.jpg)

[Try it in your browser](https://tomreilly.dev/firework/). Pack a shell with colored stars, light it, and see what it does in the sky.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Build a firework" demo for me. Download https://github.com/thom-reilly/opus-demos, then read firework/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

Each colored dot, called a star, flies out along the line from the middle of the shell to where it was packed. So the way you pack it is the way it looks: red on the left turns the left of the sky red, and stars laid in a heart make a heart.

The shell and every star have weight and air drag. Stars get lighter as they burn, so they shoot out, slow down and hang. A short fuse bursts the shell on the way up, and too much powder blows the stars out. The smoke, the water and the clouds are lit by whatever is burning.

Shells reach a little over 100 feet per inch of width, a [common rule of thumb](https://pyroinnovations.com/display-fireworks-facts). That is an input, not a prediction. Burst speeds and burn times are chosen to look right, not measured.

This is a toy, not instructions for making fireworks.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `design.js` holds the colors and the ready-made shells, and `sim.js` is the physics.
- `test/physics.js`: fires every size and every ready-made shell and prints what they did. Use `node test/physics.js`.
- `clip/`: the scripts that recorded the video.
