# Zoom into your own hand

![A white blood cell among red blood cells, opening up to show the purple ball of DNA inside](../images/zoom-hand.jpg)

**[Try it in your browser](https://tomreilly.dev/zoom-hand/)**

One long zoom: palm, fingerprint, sweat pore, blood, white blood cell, chromosomes, DNA, a single atom, and the quarks inside it. Stop anywhere and poke things. Drop in a germ, unzip the DNA, catch an electron, or start from a photo of your own hand.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Zoom into your own hand" demo for me. Download https://github.com/thom-reilly/opus-demos, then read zoom-hand/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **Ten small worlds, not one giant one.** Each world is built in its own unit, from millimeters down to millionths of a billionth of a meter. Only one or two are drawn at a time, and the next one opens up inside a circle in the middle of the last.
- **One number runs the trip.** It sets how many meters fit on your screen, so the ruler and the "57,000× closer" counter come straight from it.
- **The fingerprint is grown.** Ridges start as noise and get combed again and again along the direction they should flow, until they turn into loops with the forks and dead ends real ones have. The page then swaps in a closer sheet of skin with pores and dead cells.
- **The DNA is real.** Its atoms sit where lab measurements put them, from Protein Data Bank entry 1LCD. The letters repeat TTAGGG, which is what the ends of your chromosomes say.
- **The electron cloud** is thousands of dots placed at random, with the odds from a textbook formula for carbon.
- **Your photo** never leaves your device. The page only uses it for the first bit of the zoom, and to match the skin tone.

What's made up: all the colors, since things this small don't have any. The cell is less crowded than a real one, and the strings of DNA are drawn thicker so you can see them. A sweat pore doesn't open into a blood vessel, so the page slips you through the wall. Nobody can see inside a proton, so that part is a cartoon of what the math says.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `scenes.js` holds every world, `main.js` runs the trip and the poking, `words.js` has all the text, `gl.js` and `shaders.js` draw it, `snd.js` makes the sound.
- `src/`: the Python that shapes the hand, grows the fingerprint and prepares the DNA.
- `test/`: uses the page with a real pointer and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
