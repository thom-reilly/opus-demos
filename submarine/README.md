# Deep dive

![A small yellow submarine in front of a giant glowing sea creature](../images/submarine.jpg)

[Play it in your browser](https://claude.ai/artifact/EQGnu4FXWrkpo2fpjAzNrY). It takes about three minutes. Best with sound.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Deep dive" demo for me. Download https://github.com/thom-reilly/opus-demos, then read submarine/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The trench is a formula, so the same code draws the walls and stops the submarine hitting them. The creature, wreck, fish and coral are built from code when the page loads, and the sound is made live. Phones get fewer particles and simpler light.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000. It loads three.js from the internet.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/index.html`: the finished game in one file.
- `src/`: the source. Run `python3 build.py` to rebuild the page.
- `test/flood.js`: checks that the trench is open all the way down. Run it after any change to `world.js`.
- `test/bot.js`: plays the whole game. Paste it into `shot.js`, which needs Playwright: `node test/shot.js 960 540 "" "bot::$(cat test/bot.js)"`.
- `clip/`: the scripts that recorded the video.
