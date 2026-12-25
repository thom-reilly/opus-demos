# A beating heart you can cut open

![A human heart cut open mid-beat, the chambers dark inside, a blue wave of electricity crossing the muscle](../images/beating-heart.jpg)

**[Try it in your browser](https://tomreilly.dev/beating-heart/)**

A living heart on a web page. Slide a plane through it while it is still beating, and look inside: the chambers, the valves, the blood. Then make it sprint, scare it, or give it three coffees, and watch the pulse, the blood pressure and the trace answer.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "A beating heart you can cut open" demo for me. Download https://github.com/thom-reilly/opus-demos, then read beating-heart/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

Nothing here is a loop of animation. Four parts feed each other, about 2,000 times a second.

- **The spark.** A patch of cells at the top right fires on its own. The wave spreads cell to cell across 18,000 of them at measured speeds: about 0.9 m/s across the top chambers, 2.3 m/s down the fast wiring, 0.6 m/s through ordinary muscle. A cell that has just fired cannot fire again for about a quarter of a second, which is why a beat never runs backwards. The trace on the right is the sum of every cell's voltage read from one direction, which is all an ECG ever is.
- **The squeeze.** Each cell pulls about 20 ms after it fires, and each chamber stiffens in step with how many of its cells have gone. The shape you see is the sum of the wave, not a shape anybody drew.
- **The valves.** They have no motor. Each opens when the pressure behind it is higher than in front and slams when that turns around. The slam is the sound: two shutting is the "lub", the other two the "dub".
- **The loop.** Blood has nowhere else to go. Every drop that leaves comes back, through vessels with real stretch and resistance.

It settles on its own at about 62 beats a minute, 120/70, 94 ml a beat, 5.8 liters a minute, with 63% of the left ventricle emptied each beat. Nobody set those; they fall out of the loop. Sprinting takes it to about 170 beats and 16 liters a minute. Three coffees raise the top number by about 8 mmHg and barely touch the pulse, which is what the [trials](https://pubmed.ncbi.nlm.nih.gov/15834273/) find.

The shape is grown from formulas, not scanned: two blended cones for the ventricles, two sacs on top, four valve rings on one plane, coronary arteries traced over the surface. It is saved as a 0.8 mm grid of distances that the page turns into a surface when it loads, which is also what lets a plane cut it open at any depth and show real wall thickness.

What is made up: a generic adult heart from measurements, not a person. Muscle is a grid of cells 2.4 mm apart, with no scar, no disease and no variation between people. The lungs, the gut and the rest of you are one stretchy pipe. The blood cells you can watch are thousands of times too big and ride fixed routes rather than swirling.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `sim.js` is the electrics, the pressures and the nerves, `model.js` turns the saved grid into a surface and bends it, `parts.js` builds the valves and the blood, `gl.js` and `shaders.js` draw it, `snd.js` makes the sound from the valve slams, `main.js` is the page itself.
- `page/heart.dat`: the shape, 1.8 MB, built once by `src/heart.cpp`.
- `src/`: the C++ that grows the heart and writes that file. `sh src/mk.sh` builds and runs it.
- `test/`: `heart.js` checks the physiology against published numbers, `wall.js` checks no wall is ever squeezed to nothing, `play.js` clicks every control in a real browser, `shot.js` saves stills.
- `clip/`: how the video was recorded, frame by frame, with the page's own sound.

