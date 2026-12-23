# Deep dive

![A small yellow submarine in front of a giant glowing sea creature](../images/submarine.jpg)

[Play it in your browser](https://claude.ai/artifact/EQGnu4FXWrkpo2fpjAzNrY). It takes about three minutes. Best with sound.

## Make your own

Give this to Claude:

> Build a three-minute browser game where I pilot a small submarine down a dark ocean trench. My headlights are almost the only light, and they slowly reveal that something enormous lives down there. Give me five signals to find on the way, a sonar ping, one scare I bring on myself and a chase to the surface. Make it look like a high-budget game: light shafts, drifting particles, caustics, glowing creatures and film-like color. Generate every model, texture and sound in code, with three.js as the only library. Make it work with touch and run a lighter version on phones. Write a bot that plays it from start to finish, and use it to find places where a player could get stuck.

## How it works

The trench is a formula, so the same code draws the walls and stops the submarine hitting them. The creature, wreck, fish and coral are built from code when the page loads, and the sound is made live. Phones get fewer particles and simpler light.

## Run it

```
cd page
python3 -m http.server
```

Then open http://localhost:8000. It loads three.js from the internet.

## What's here

- `page/index.html`: the finished game in one file.
- `src/`: the source. Run `python3 build.py` to rebuild the page.
- `test/flood.js`: checks that the trench is open all the way down. Run it after any change to `world.js`.
- `test/bot.js`: plays the whole game. Paste it into `shot.js`, which needs Playwright: `node test/shot.js 960 540 "" "bot::$(cat test/bot.js)"`.
- `clip/`: the scripts that recorded the video.
