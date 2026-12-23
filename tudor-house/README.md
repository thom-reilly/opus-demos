# Tudor house

![A finished Tudor house at dusk](../images/tudor-house.jpg)

A 5 minute 42 second film of a home going up, from bare lot to move-in, with narration and building code callouts.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Tudor house" demo for me. Download https://github.com/thom-reilly/opus-demos, then read tudor-house/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

Python places about 45,000 separate pieces, such as studs, rafters, bricks and shingles, and gives each one a time to appear. A renderer written for this draws every frame in Chrome.

The callouts refer to the 2021 International Residential Code for climate zone 5. This is a demo, not construction advice, so check your local code before building anything.

## Run it yourself

You need Python, Node, Chrome, and ffmpeg for video.

```
pip install numpy
npm install
python3 gen.py
mkdir -p out
OV=1 node shot.js 1280 720 16 out/test hero:0.2 roof:0.6
```

That draws two still frames into `out/`. For the whole film, run `bash run_1080.sh`. It took roughly 2 hours on an M3 Pro.

## Sound is not included

The voice, music and site sounds came from ElevenLabs, so those files are not in this repo and the film renders silent. The words are in `narration.srt`, and `audio/` shows how they were cut and mixed.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `house.py`, `interior.py`, `site.py`: the house, the inside, and the yard, crew and machines.
- `sched.py`: when each step happens.
- `render.js`, `shaders.js`: the renderer.
- `film.js`, `overlay.js`: cameras, titles and code callouts.
