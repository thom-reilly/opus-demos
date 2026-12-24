# Fly Santa's route: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with the Earth at night. They fly Santa's sleigh over the city lights and race the sunrise, watch Santa do it, or look up when Santa reaches their town. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/santas-route
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

Click "Fly the sleigh" and steer with the mouse, a finger or the arrow keys. Hold the button or space to go faster.

On December 24 and 25 the start screen shows where Santa is at that moment. Add `?nolive` to the address to turn that off.

## 3. Ask what they want next

Offer these: change who gets a visit, make the night shorter or longer, swap the sleigh for something else, use the globe for a different trip, or build a new one from scratch.

## Change it

- **The rules:** the top of `page/main.js`. `PLAY` is how many seconds the night lasts, `HOURS` is the real night, `PER` is homes per dot, `RAD` is how far presents reach.
- **Flying, cameras, counters, screens:** `page/main.js`. **Globe, sky, northern lights, materials:** `page/shaders.js`. **Drawing:** `page/gl.js`. **Music and sound:** `page/snd.js`, all made in code.
- **The sleigh, Santa and reindeer:** `build/sculpt.py`, sizes in meters. Needs Python with numpy, scipy and scikit-image. Run `python3 build/sculpt.py models.bin 1.28`, then gzip the result and save it as `page/models.bin`.
- **Where the homes are:** `build/data.py`. It reads the npm packages `three-globe` and `all-the-cities`; the top of the file shows the layout it expects. `page/dots.bin` is gzipped too.
- **Santa's route:** `build/route.c`, then `build/mkroute.py`. Both read the unzipped dots file. Rerun them after changing the dots, the reach or the length of the night.
- **Check:** with Playwright installed, `node test/play.js out desk 1` uses the page with a real pointer (parts 1 to 3, `desk` or `m` for phone size). `node test/shot.js out 1280x720 '{"mode":"watch","p":44}'` takes a picture at any second of the night. `node test/times.js PATH_TO_ASTRONOMY_ENGINE` lists arrival times and checks the sun and moon.

After a change, run the page and look at it before you say it works.

Two things that went wrong while making it:

- **The first route went the wrong way.** No home is open in the first few seconds, so the search wandered off over Antarctica. It now has to leave the pole toward the date line.
- **City lights turned into white blobs up close.** Thousands of glowing dots add up. Each dot now gets dimmer as it gets bigger on screen.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser page where I fly Santa's sleigh around the Earth on Christmas Eve. Show the globe at night with real city lights, moonlit clouds, northern lights, a thin glowing atmosphere, and the sun and moon where they really are on that date. Place a billion homes using real population data and work out from real numbers how fast Santa has to go. Let me steer over the lights: presents tumble out, and each town turns gold, red and green as its presents land. The sunrise chases me from the east, and homes in daylight are gone. Show live counters for homes, speed, G-force and cookies, the local time in the town below, and a small world map with the day and night on it. Add a route Santa flies on his own that reaches nearly everyone, and let me type my town to see what time he gets there. Sculpt the sleigh, Santa and nine galloping reindeer in code. End on the whole globe lit up with my score. Use only code: no game engine, 3D library, downloaded models or sound files.
