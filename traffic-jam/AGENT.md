# Cause a traffic jam: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a busy highway around a lake at dusk. They press a brake pedal, a wave of braking runs backward through the cars behind them until somebody stops, and a jam grows from there. Then they try to clear it by calming drivers down one at a time. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/traffic-jam
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

The pedal or the space bar brakes. The first car stops after 35 to 60 seconds of traffic time, and the page speeds up while they wait. To fix the jam, they click cars or press "Calm a driver for me". Nine to twelve calm drivers clear it in two to six minutes, so the 10× button helps.

## 3. Ask what they want next

Offer these: more or fewer cars, slower or quicker drivers, more lanes, an on-ramp, self-driving cars, a different place or time of day, or a game where they have to clear the jam with as few calm drivers as they can.

## Change it

- **Drivers:** `HUMAN` at the top of `page/sim.js`. `v0` is the speed they'd like, `T` the seconds they leave to the car ahead, `lag` how late they react, `a` and `b` how hard they speed up and brake.
- **Your tap:** `TAP` in the same place. **How busy the road is:** `per`, the cars per kilometer in each lane.
- **Calm drivers:** `calm` in `page/sim.js`, plus `reach` and `keen` in `HUMAN` for how many cars behind they steady, and how much.
- **The loop:** `page/road.js`. **City, houses, trees, signs:** `page/world.js`. **Shapes of the cars:** `page/mesh.js`. **Paint colors:** `PAINT` in `page/main.js`.
- **Words, cameras, the order of events:** `page/main.js`. **Sound:** `page/snd.js`, all made in code.
- **Drawing:** `page/gl.js` and `page/shaders.js`. The sun, haze and brightness are in `picture()` in `page/main.js`.
- **Check the traffic without pictures:** `node test/phys.js 5` tries five different sets of drivers. With no tap the road must stay clear for ten minutes. With one tap, somebody must stop, and nobody may hit anybody. `node test/fix.js 6 200 12` checks that 12 calm drivers clear a jam that is 200 seconds old.
- **Check the sharpness rule:** `node test/sharp.js` tries fast and slow made-up machines against the rule that softens the picture when frames are slow.
- **Look at one moment:** with Playwright installed, `node test/shot.js out 1280x720 "5|90|jam"` saves a picture 90 seconds after the tap (`chase`, `jam`, `wave` or `air`), and `node test/play.js out desk` uses the page with a real pointer (`desk`, or `m` for a phone size).

After a change, run the page and look at it before you say it works.

Four things that went wrong while making it:

- **Uneven gaps at the start make their own jam.** Then the visitor's tap means nothing. Give every driver exactly the gap they'd like at one shared speed, and add no wobble until the tap.
- **The late reaction does the work.** Without it, waves stay thin and fade. With one second of it, one tap turns into a solid jam that crawls backward.
- **Calm drivers who only watch the gap ahead don't help.** They have to aim for the average speed of the lane.
- **Old jams are harder than new ones.** A fix that works after one minute can fail after five. Test several ages.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make an interactive web page about phantom traffic jams. Draw a three-lane highway that loops around a lake next to a city, in 3D, just after sunset on a wet road, with about 170 cars that have working headlights and brake lights. Put me in a yellow car in the middle lane with one big rubber brake pedal. Simulate every driver with a car-following model used in traffic research, a one-second reaction time and sensible lane changes, and never script the jam. With no input the road has to stay clear for ten minutes. After a short press on the pedal, let the camera travel back with the braking as each car brakes harder than the one before, and tell me which car stopped first and how long after my press. Then fly up so I can see the whole loop colored by speed, with the jam glowing red and creeping backward until I drive into it myself. Let me click cars to make those drivers hold the average speed, and check in tests that a few aren't enough and about one in twenty is. Keep score of stopped cars and the time everybody else lost. Add a strip that draws every car's path over time, views from my car, from inside the jam and from the air, pause and fast forward, a honk button that achieves nothing, and electronic signs over the road that comment on what I did. Explain the real track experiments behind it in plain words and say what's made up. Use only code: no game engine, 3D library, images or sound files.
