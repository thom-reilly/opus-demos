# Tudor house: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a film of a home going up, drawn by code. There is no web page to play with, so the first result is a picture. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/tudor-house
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

You need Python, Node and Chrome. ffmpeg is only for video.

```
pip install numpy
npm install
python3 gen.py
mkdir -p out
OV=1 node shot.js 1280 720 16 out/test hero:0.2 roof:0.6
```

That draws two still pictures into `out/`. Show them. If Chrome isn't found, read the top of `shot.js` for where it looks.

## 3. Ask what they want next

Offer these: change the house, render the whole film (`bash run_1080.sh`, about 2 hours on an M3 Pro), or build a different one from scratch. Tell them the film has no sound, because the voice and music files are not in the repo.

## Change it

- **House:** `house.py`, `interior.py` and `site.py`. Run `python3 gen.py` afterwards.
- **Order and timing:** `sched.py`.
- **Cameras, titles and code callouts:** `film.js` and `overlay.js`.
- **Check:** draw stills of the stages you changed before you render any video.

The building code notes are for the 2021 IRC, climate zone 5. This is a demo, not construction advice.

After a change, run the page and look at it before you say it works.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Create a narrated 3D timelapse of a Tudor-style home being built, from bare lot to finished house. Show each stage in the order a real crew would do it: site work, foundation, framing, roof, rough-ins, insulation, finishes and landscaping. Follow the International Residential Code and show the relevant section on screen. Place every stud, rafter, brick and shingle as its own piece. Use only code: generate the geometry in Python and write your own WebGL renderer. Render a quick draft first, check it for building mistakes, then render the final in 1080p.
