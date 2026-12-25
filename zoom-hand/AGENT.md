# Zoom into your own hand: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with one long zoom, from a hand down to the quarks inside an atom, with twelve stops. At each stop there is something to poke: make the finger sweat, drop a germ in the blood, unzip DNA, catch an electron, pull a proton apart. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/zoom-hand
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. Opening the file directly won't work, because the page loads the hand from a separate file.

Scrolling or pinching zooms, dragging looks around, tapping pokes, and "Dive in" does the whole trip by itself in under a minute. Two good first tries: drop a germ at the "Blood" stop and watch the white cell catch it, then use "Use your own hand" with a photo of their palm.

## 3. Ask what they want next

Offer these: another place to start (an eye, a leaf, a coffee bean), new stops (a hair, a nerve, a virus), their own words at each stop, other colors, or a zoom that goes out to space instead.

## Change it

- **Words, numbers and stops:** `page/words.js`. "Your hand would be as tall as..." is the `SIZES` list there.
- **The trip:** `page/main.js`. `KEY` says how many meters fit on the screen at each point (as a power of ten), `YAW` and `PIT` say where the camera looks from, and `LAY` says which world is shown when and how the next one opens up.
- **The worlds:** `page/scenes.js`, one block each: `hand`, `duct`, `blood`, `cell`, `dna46`, `beads`, `helix`, `atom`, `core`, `quark`. Each has `step` (time passing), `draw` and `poke`. The unit is in the comment above it, and the thing you are heading for always sits at 0,0,0.
- **How things look:** `page/shaders.js`. Skin is `G_SKIN`. Cells, beads and atoms share `FS_BLOB`, where `uPat` picks the pattern.
- **Sound:** `page/snd.js`, all made in code.
- **The hand itself:** `src/handshape.py` is its shape. Run `skin.py` (grows the fingerprints, about half a minute), then `mesh.py`, which writes `page/hand.bin` and the ridge pictures. They need numpy, scipy, scikit-image and pillow.
- **The DNA:** `src/dna.py` reads `1LCD.pdb`, free from rcsb.org, and writes `page/dna.js`.
- **Look at one moment:** with Playwright installed, `node test/shot.js out 1280x720 "3" "7;K.poke();run(2)"` saves a picture of the blood, and one of the DNA two seconds after it was unzipped. The first number is how deep to go, from 0 to 11. `UI=1` in front shows the text too.
- **Use it like a person:** `node test/play.js out desk` clicks through everything (`desk`, or `m` for a phone size). `node test/sharp.js` checks the rule that softens the picture when frames are slow.

After a change, run the page and look at it before you say it works.

Four things that went wrong while making it:

- **One scene can't hold it all.** A graphics card runs out of digits long before you get from a hand to an atom. Give every world its own unit, and hand over when the next one is still small.
- **Things block the way.** Flying into a ball of yarn means yarn in your face. Strings close to the camera get thinner until they are out of the way.
- **Smooth tubes look like plastic up close.** The strands in the middle switch to a surface made of tiny bumps, the size the DNA spools really are, so the next world makes sense when it opens.
- **Light adds up to white.** Thousands of glowing dots in one place lose their color. Turn each dot down as they crowd together.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a web page that is one unbroken zoom into a human hand, all the way down to the quarks inside an atom. Start on an open palm with real-looking skin. Go through the fingerprint, down a sweat pore, into the blood, into a white blood cell, its nucleus, the tangled chromosomes, DNA wound on its spools, the double helix atom by atom, one carbon atom as a cloud of dots, the huge emptiness inside it, its core, and three quarks in a proton. Build each stop at its true size, and keep a ruler and a counter on screen that say how much closer you are and how big the whole hand would be at that zoom, like "as tall as Mount Everest". Let me scroll, pinch or press one button to dive, stop anywhere, drag to look around, and jump between stops. Give every stop one thing to poke: press the skin and it goes pale, make the finger sweat, drop in a germ and watch it get eaten, pick out one chromosome and hear how long it is, unwind a spool, unzip the DNA, catch an electron, add neutrons until the atom decays, pull a quark until the string snaps. Let me start from a photo of my own hand without it leaving my device. Make every world a different bright color, with soft focus like a close-up photo. Add sound made in code, with a tone that never stops sinking while I zoom. Explain things in a sentence or two, in plain words, and say what's real and what isn't. Make it work with a finger on a phone. Use only code: no 3D library, no pictures from elsewhere.
