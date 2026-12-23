# Tudor house

![A finished Tudor house at dusk](../images/tudor-house.jpg)

A 5 minute 42 second film of a home going up, from bare lot to move-in, with narration and building code callouts.

## Make your own

Give this to Claude:

> Create a narrated 3D timelapse of a Tudor-style home being built, from bare lot to finished house. Show each stage in the order a real crew would do it: site work, foundation, framing, roof, rough-ins, insulation, finishes and landscaping. Follow the International Residential Code and show the relevant section on screen. Place every stud, rafter, brick and shingle as its own piece. Use only code: generate the geometry in Python and write your own WebGL renderer. Render a quick draft first, check it for building mistakes, then render the final in 1080p.

## How it works

Python places about 45,000 separate pieces, such as studs, rafters, bricks and shingles, and gives each one a time to appear. A renderer written for this draws every frame in Chrome.

The callouts refer to the 2021 International Residential Code for climate zone 5. This is a demo, not construction advice, so check your local code before building anything.

## Run it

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

- `house.py`, `interior.py`, `site.py`: the house, the inside, and the yard, crew and machines.
- `sched.py`: when each step happens.
- `render.js`, `shaders.js`: the renderer.
- `film.js`, `overlay.js`: cameras, titles and code callouts.
