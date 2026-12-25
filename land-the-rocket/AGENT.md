# Land the rocket: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a browser game: a 14 story rocket booster falls toward a ship at sea with 13 seconds of fuel, and they light the engine, steer and touch down. There are five landings, from a calm morning to a storm, and the computer can fly any of them. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/land-the-rocket
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

Hold Space to burn, use the left and right arrows to steer, X to shut the engine off, R to restart. On a phone there are buttons. A good first try: press "Watch the computer do it", then start "First try" and light the engine when the ring reaches the ship.

## 3. Ask what they want next

Offer these: a new landing (fog, a smaller ship, a landing pad on shore, the Moon), a different rocket, their own name on the hull, less fuel, or a two-player race.

## Change it

- **The landings:** `page/missions.js`. Starting height, speed, distance, fuel, wind, waves, clouds and where the sun is. `cushion` is the share of full power the ring counts on, so .8 leaves a fifth to spare.
- **The rocket's weight, push, legs and fins, the crash rules and the computer pilot:** `page/sim.js`.
- **The rocket's and ship's shapes:** `page/mesh.js`. **The writing on the hull and the deck:** `pic()` in `page/gl.js`.
- **Sea, clouds, flame and light:** `page/shaders.js`. **Smoke, spray and flying pieces:** `page/fx.js`.
- **Controls, cameras, hints and all the words on screen:** `page/main.js`. **Sound:** `page/snd.js`, all made in code.
- **Check the flight without pictures:** `node test/phys.js` has the computer and a set of made-up, slightly clumsy people fly every landing, and drops the rocket at different speeds and angles.
- **Check the sharpness rule:** `node test/sharp.js` tries fast and slow made-up machines against the rule that softens the picture when frames are slow.
- **Look at one moment:** with Playwright installed, `node test/shot.js out 1280x720 "K.start(MISSIONS[0],{auto:true});run(12)"` saves a picture 12 seconds into the computer's landing, and `node test/play.js out desk` plays the page with real keys (`desk`, or `m` for a phone size).

After a change, run the page and look at it before you say it works. After any change to the flight, run `phys.js`.

Four things that went wrong while making it:

- **Without the ring, nobody can land it.** A rocket that can't hover gives you one moment to light the engine, and a person can't work that out by eye. Showing where they'd stop turns it into a game.
- **The ship and the sea must share one list of waves,** and the sea needs this frame's time before it is drawn. When it was a frame late, the ship looked like it floated over the water and seams showed between patches of sea.
- **A sea built from one repeating square looks like wallpaper from above.** Add the same waves again, turned and scaled, and fade the smallest ripples with distance.
- **A bar across the full width of the page, if it's completely solid, can leave a black band at the top of the picture.** It is very slightly see-through here for that reason.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a browser game where I land a 14 story rocket booster on a ship at sea. It starts a couple of miles up, falling at 500 miles an hour, with about 13 seconds of fuel. Use close to real numbers for its weight, push, fuel use and drag, and work out falling, wind, leaning and touchdown live. It must not be able to hover: even at lowest power it pushes harder than it weighs. Hold a key to burn at full power, let go for lowest power, another key shuts it off, and it can only be lit three times. Show a ring where I'd come to a stop if I burned from now on, so I know when to light it, and count me in on the first landing. Move the ship on the same waves you draw. Give the legs a part that crushes, let them snap when I come in too hard, and let the rocket tip over and fall off the edge if I land leaning. Add five landings: calm, crosswind, night, storm, and three engines at sunset. Make it look like a film: open ocean, clouds I fall through, a flame that lights up the deck and throws spray, big explosions, and cameras on the ship, the rocket and a drone. Let the computer fly any landing, replay mine, tell me why I crashed, and add one true story of a real landing. Make the sound in code. Make it work with thumbs on a phone. Use only code: no game engine, 3D library or image files.
