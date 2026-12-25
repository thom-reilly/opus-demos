# Build a roller coaster: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page where they draw a roller coaster as one line on graph paper, watch it go up beside the sea, and ride it from the front seat, the back seat, facing the riders, from a drone or from the ground. The page shows the G-forces as they ride and what those did to their body. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

It is a toy with simplified physics. It must not be used to design a real ride.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/roller-coaster
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

"Ride it" rides the coaster that is already there. To draw their own, they start at the left edge of the graph paper. Starting anywhere else redraws only that part. For the best crash, pick "All airtime", untick "Safety wheels" and ride.

## 3. Ask what they want next

Offer these: new ready-made rides, a different place (mountains, a city, the moon's gravity), a longer or taller ride, a different train, or their own limits for what counts as too rough.

## Change it

- **Ready-made rides:** `page/presets.js`. A ride is a list of points: x from 0 to 4, height from 0 to 1.
- **Size, length and the plans seen from above:** the top of `page/track.js`. `HM` is how many meters tall the graph paper is, `UT` is how long the plan is.
- **Train, friction, chain speed and brakes:** `page/ride.js`. **What counts as too much force:** `okG` there and `isFine` in `page/fix.js`.
- **Crashes:** `page/crash.js`. **The park, supports and big wheel:** `page/world.js`. **Shapes of the cars and riders:** `page/mesh.js`.
- **Buttons, cameras and the words in the report:** `page/main.js`. **Sound:** `page/snd.js`, all made in code.
- **Drawing:** `page/gl.js` and `page/shaders.js`. The sun's height for day and night is in `picture()` in `page/main.js`.
- **Check the sharpness rule:** `node test/sharp.js` tries fast and slow made-up machines against the rule that softens the picture when frames are slow.
- **Check the rides without pictures:** `node test/phys.js` prints the top speed, forces and airtime of every ready-made ride before and after the engineers, and `node test/crash.js` does the same with the safety wheels off.
- **Look at one moment:** with Playwright installed, `node test/shot.js out 1280x720 "starter|front|18"` saves a picture 18 seconds into the ride, and `node test/play.js out desk` uses the page with a real pointer (`desk`, or `m` for a phone size).

After a change, run the page and look at it before you say it works.

Four things that went wrong while making it:

- **Smoothing a bad track doesn't make it safe.** Nudging the line again and again until the forces look fine makes loops drift and valleys climb. Go the other way: choose the force, and let it decide the bend.
- **A loop needs its own scale.** Stretching the whole drawing to fill the plan squashes loops into ovals. Find the parts that go backward and keep those the shape they were drawn.
- **A train on one contact point per axle rolls over.** With the contact in the middle of the car, it swung around under the rail like a bead. Give each axle a contact on both rails.
- **Drawing has to feel instant.** Work the ride out again about ten times a second while the pen moves, and don't let that hold up the line itself.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a browser toy where I draw a roller coaster with one line and then ride it. Put graph paper along the bottom of the screen and a seaside park at sunset behind it. My line is the side view: hills, drops and loops. Bend it around a plan so it closes, bank the turns for the speed the train will really have, add supports down to the sand and sea, and make the track grow while I draw. Work out the ride properly: a chain up the first hill, then only gravity, friction and air. Get the forces on every seat from the bend of the track, show the number big while I ride, and color the track by it. Let hills that are too tall send the train back. Give me the front seat, the back seat, a view of the riders, a chasing drone and the ground, plus slow motion and a way to jump to any moment. Fill the seats with crash test dummies whose arms, heads and bodies react. Gray out my view when I hold high forces for too long. After the ride, show on a body where it hurt and let me jump to that moment. Add a button that has engineers redesign my line around what people can take, keeping my hills and loops in order. Add a switch that takes off the wheels under the rails, and then let the train really fly off, land in the sea and throw the dummies. Add night with lights on the track, timber or steel, sound, and a link that holds my drawing. Use only code: no game engine, 3D library, images or sound files.
