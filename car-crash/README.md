# Crash a car in slow motion

![A red car wrapped around a striped steel pole at 70 mph, its front wheels in the air](../images/car-crash.jpg)

**[Try it in your browser](https://tomreilly.dev/car-crash/)**

A crash test lab you run yourself. Pick the speed and what the car hits, then watch a tenth of a second go by slowly enough to see the metal fold and the airbag beat the dummy's head.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Crash a car in slow motion" demo for me. Download https://github.com/thom-reilly/opus-demos, then read car-crash/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The car is about 8,600 small masses joined by strips of sheet steel. Nothing about the crash is drawn ahead of time.

- **Folding metal:** every strip can stretch, bend, crease for good and tear loose at its welds. The page works out all the pushes and pulls 40,000 times per second of crash, on a background thread.
- **The race:** the car needs about 15 thousandths of a second to decide it's a real crash. Then the airbag has to fill before the head arrives. At 35 mph into a wall it makes it with less than two hundredths of a second to spare.
- **The bag:** a cloth sack filled by gas, with vents. It gives way as the head sinks in. In a slow bump it stays shut.
- **The crumple zone:** switch it off and the car stops in a third of the time, so everything hits about three times as hard.
- **The dummy:** 13 limbs with stiff joints, held by a belt that pulls tight and then lets out a little. The report scores the head, chest, ribs and thighs against the [limits US regulators use](https://www.nhtsa.gov/sites/nhtsa.dot.gov/files/rev_criteria.pdf).
- **Twice the speed is four times the energy.** Go from 35 to 70 and see.

What's made up: the car, which is no real model. What's simplified: the steel is softer to small dents than real steel, the engine is one block, and flying glass, chips and dust are for looks. At 35 mph into a wall the scores land near those of a real car, but they don't predict anything about a real car or a person.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `car.js` cuts the car into pieces, `dummy.js` is the dummy, `skin.js` draws a smooth body over the pieces, and `sim-wasm.js` is the compiled physics.
- `src/`: the physics in C++, and the script that compiles it.
- `test/`: runs crashes without pictures, uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
