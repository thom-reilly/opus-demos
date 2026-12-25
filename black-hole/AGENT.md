# Throw it in a black hole: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a black hole in the middle. They pull a planet, a star, a bus, an astronaut or their own words back like a slingshot, let go, and watch it stretch into a string around the hole. A slider sets how heavy the hole is, and "Jump in yourself" takes them through the edge. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/black-hole
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

To throw, they drag the thing at the bottom back and let go, or press "Throw it". Dragging anywhere else turns the view, and scrolling or pinching zooms. Two good first tries: throw the Sun twice and watch the disk light up, then slide the hole to its smallest and throw the astronaut.

## 3. Ask what they want next

Offer these: new things to throw (the Moon, a car, their logo), two black holes, a hole that spins, a neutron star with a hard surface, or a different color of disk.

## Change it

- **What you can throw:** `page/things.js`. Planets and stars need a real mass and radius. Small things need a length and a strength. `size` is only how big it is drawn.
- **Shapes:** `page/shapes.js`. The astronaut and bus are made from rounded boxes and balls joined by formulas. Typed words are drawn to a hidden canvas and given thickness. **Their colors:** `FS_MESH` in `page/shaders.js`.
- **Falling, tearing and the disk's gas:** `page/fall.js`. The same falling runs on the graphics card in `FS_SIM` in `page/shaders.js`, so change both.
- **Light:** `page/light.js`. It builds three small tables whenever the distance to the hole changes, and the graphics card only looks things up in them.
- **Throwing, the camera, the dive and all the words on screen:** `page/main.js`. **Speed of time:** `rate` in `S` there.
- **Sound:** `page/snd.js`, all made in code.
- **Check the physics without pictures:** `node test/light.js` and `node test/fall.js` compare with known answers: the size of the shadow, how much starlight bends, how long an orbit takes and how far it turns each time.
- **Check the sharpness rule:** `node test/sharp.js` tries fast and slow made-up machines against the rule that softens the picture when frames are slow.
- **Look at one moment:** with Playwright installed, `node test/shot.js out 1280x720 "K.setObj('sun');K.toss();run(8)"` saves a picture 8 seconds after a throw, and `node test/play.js out desk` uses the page with a real pointer (`desk`, or `m` for a phone size).

After a change, run the page and look at it before you say it works.

Four things that went wrong while making it:

- **Following light for every pixel in every frame is too slow.** The bending depends on only two numbers, so work it out once in a table and look it up.
- **Bend the shapes, not the picture.** Moving each corner of a planet to where its light arrives keeps edges sharp and gives the second image for free. Draw everything once for each way around the hole.
- **A triangle straight behind the hole becomes a ring.** Its corners land on opposite sides and it fills the middle with flat color. Throw away triangles that cut across the ring.
- **A sheet of points turns to dust too early.** While a thing is mostly in one piece, move it as one stretching ball. Let each piece go its own way only once the stretch is under way.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a browser toy with a black hole that fills the screen: a black circle, a glowing orange disk of gas around it, and a sky of stars. Work out how light really curves near a hole that doesn't spin, so the far side of the disk shows above and below, one side is brighter, and stars smear into arcs near the edge. Let me grab Earth, Saturn with its rings, the Sun, an astronaut, a school bus or any words I type, pull it back like a slingshot with a dotted line showing where it will go, and let it fly. Use real orbits, so a wide throw swings around and escapes. Use each thing's real mass and size to decide where it comes apart, then let thousands of pieces follow their own paths until it's a string wrapped around the hole. Let what falls in heat the disk and fire jets when I feed it a star. Add a slider from one dead star to billions of suns, with the real width of the hole in miles, and show that small holes shred an astronaut while giant ones let them in whole. Let me jump in myself and look around, with the distance to the edge and how hard I'm being stretched, right through the edge to the center. Add slow motion, a view from above, sound made in code, and a short plain explanation that says what's real and what isn't. Make it work with a finger on a phone. Use only code: no game engine or 3D library. A NASA picture of Earth is fine.
