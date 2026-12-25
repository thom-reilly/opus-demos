# Throw it in a black hole

![Earth pulled into a long blue string and wrapped around a black hole with a glowing orange disk](../images/black-hole.jpg)

**[Try it in your browser](https://tomreilly.dev/black-hole/)**

Pull back Earth, Saturn, the Sun, a school bus or any words you type, let go, and see what a black hole does to them. Then jump in yourself.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Throw it in a black hole" demo for me. Download https://github.com/thom-reilly/opus-demos, then read black-hole/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **The halo is one flat disk.** Light curves near the hole, so you see the far side of the disk lifted over the top and tucked under the bottom. The page works out the path of light for every pixel. Things you throw are bent the same way, which is why you see them twice.
- **Spaghetti:** the near side of a thing is closer to the hole, so it falls faster than the far side. Its real mass and size decide where that difference beats what holds it together. From there each of about 19,000 pieces follows its own path.
- **Big holes are gentler.** Move the size slider. A hole left by one dead star shreds an astronaut a thousand miles out. The one in the middle of our galaxy lets them cross the edge in one piece.
- **Nothing sucks.** From far away it pulls like anything else of that weight. Throw wide and things swing around and come back out.
- **You never see anything cross.** Its light takes longer and longer to climb out, so it slows, reddens and fades. Jump in yourself and there's nothing to notice at the edge.

What's made up: things are drawn far bigger than they really are. The disk's colors are cooler than the real thing so you can see it, its gas slides inward much faster, one planet brightens it more than it should, and the jets are drawn by eye. The light paths and the falling are exact for a hole that doesn't spin, and most real ones do.

Earth's picture is from NASA's Blue Marble, which is free to use.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `light.js` bends light, `fall.js` is falling and tearing, `things.js` lists what you can throw, `shapes.js` builds their shapes, `gl.js` and `shaders.js` draw it all.
- `test/`: checks the light and the orbits against known answers, uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
