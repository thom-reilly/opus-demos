# Inside a microwave: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page that shows the inside of a running microwave with 130 popcorn kernels on the glass tray. They bet on a kernel, press Start, see the hot and cold spots, and tap any kernel to watch it burst in slow motion. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/microwave
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

To play, they tap a kernel to bet on it and press Start. While it cooks, tapping any kernel slows time down and shows that one bursting, with a slider to run it backward. Dragging looks around, and dragging down lifts the view to look onto the tray. A good first try: cook once with the turntable off, then again with it on, and compare how many popped.

## 3. Ask what they want next

Offer these: other food on the tray (cheese, a potato, an egg), a metal spoon, a microwave of a different size, a real popcorn bag, or a different color of waves.

## Change it

- **The oven and the heating:** `page/oven.js`. The power, how fast the tray turns, when a kernel pops and how kernels are scattered are all here.
- **The size of the box and where the waves come in:** `src/wave.cpp`. After changing it, run `src/mk.sh`, which needs clang with WebAssembly support, and match the oven's shape in `page/meshes.js` and `page/shaders.js`.
- **The burst:** `page/pop.js`. It has the bubbles, the pieces of hull, the steam's push and the jump.
- **How the foam looks:** `src/foam.cpp` turns the bubbles into a small 3D picture, and `page/shaders.js` walks rays of light through it.
- **What runs in the background:** `page/worker.js` solves the waves and five different bursts while the page loads.
- **The camera, buttons and all the words on screen:** `page/main.js` and `page/index.html`.
- **Sound:** `page/snd.js`, all made in code.
- **Check the physics without pictures:** `node test/wave.js` looks at the waves, `node test/oven.js` checks that a liter of water takes 700 watts and counts how many kernels pop, and `node test/pop.js` checks the size, timing and jump of every burst.
- **Check the sharpness rule:** `node test/sharp.js` tries fast and slow made-up machines against the rule that softens the picture when frames are slow.
- **Look at one moment:** with Playwright installed, `node test/shot.js out 1280x720 "K.start();run(5)"` saves a picture 5 seconds after Start, and `SCALE=.22 node test/play.js out desk` uses the page with a real pointer (`desk`, or `m` for a phone size).

After a change, run the page and look at it before you say it works.

Four things that went wrong while making it:

- **The lobes of the popped kernel flew apart.** Give each lobe a few bubbles at its root that never let go of the others.
- **Showing the heat map before Start spoils the bet.** Keep it hidden until they have picked.
- **A burst that ends in mid-air looks broken.** Follow it until it lands. Once the foam has set, move it as one solid piece.
- **A time slider with even spacing hides the good part.** The burst takes a tenth of the whole clip, so give the first few hundredths of a second most of the slider.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a web page that puts me inside a running microwave. Show the metal box, the glass tray and about 130 popcorn kernels. Solve how real 2.45 GHz microwaves bounce around a box of that size, and draw them as glowing orange and blue clouds slowed down billions of times. Heat every kernel by how strong the waves are where it sits, and paint the tray so I can see the hot and dead spots. Let me bet on a kernel before I press Start, but hide the heat until then. Give me a panel like a real microwave with a clock, a turntable switch and 30 more seconds, and count how many pop so I can compare with and without the turntable. When I tap a kernel, slow time about a thousand times and move in close: the hull cracks at 180°C and ten times normal air pressure, steam shoots out, the starch puffs into lumpy white foam about eight times bigger, pieces of hull fly off, and it jumps and lands. Build the foam from sticky bubbles that push on each other, so no two bursts are the same. Give me a slider to run it backward and show the pressure and the milliseconds. Add sound made in code and a short plain explanation that says what's real and what's made up. Make it work with a finger on a phone. Use only code: no game engine, 3D library or downloaded models.
