# Your house in a snow globe: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a snow globe they can shake. They can put their own house in it from a photo or an address. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/snow-globe
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

Drag the glass to shake it. Drag beside it to look around. "Put your house in it" takes a photo or an address. A photo that shows the whole front of the house, with little in the way, works best.

## 3. Ask what they want next

Offer these: change the village or the base, make a globe for another season or place, give it to someone with their house and name already in it, or build a different globe from scratch.

## Change it

- **The village, trees, snowman and shop:** `page/build.js`. The globe has a radius of 1, and `landAt` gives the height of the ground.
- **Water and snow:** `page/snow.js`. It has no drawing code. The number of flakes is set where `makeSnow` is called in `page/main.js`.
- **Photo to house:** `page/house.js`. `AI.guess` finds the outline, `AI.windows` finds the windows, and `AI.solid` builds the shape.
- **Address to street:** `page/map.js` and `page/street.js`.
- **Glass, base, lights and room:** `page/draw.js`. **Holding, shaking and walking:** `page/main.js`. **Sound:** `page/snd.js`, all made in code.
- **Check:** `node test/physics.js` checks that the snow lifts and settles. With Playwright installed, `node test/play.js out desk photo.jpg` uses the page with a real pointer.

After a change, run the page and look at it before you say it works.

**If they put it online:**

- The address search is OpenStreetMap's free public one. Read its usage policy first: https://operations.osmfoundation.org/policies/nominatim/. The page asks only when someone presses the button, never while they type, and shows the credit. Keep that. A busy site needs its own search service.
- Keep the map credit on the page.
- Treat addresses as private. Don't log them, save them, or put them in links, file names or visit counters. Say on the page where a typed address goes.

Two things that went wrong while making it:

- **Drawing the inside of the globe at full size was too slow.** The village is drawn once into a picture that fits tightly around the glass. The glass then looks into that picture with a bent ray.
- **Flat snow looked fake.** Fallen flakes add to a height map, and the drawing code whitens roofs and ground from it, so snow piles up where it really landed.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser page with a snow globe on a wooden table, in a dark room with soft Christmas lights behind it. Inside is a small lit village: a house, a shop with a name on its sign, a church, pines, lamps and a snowman. Simulate the water in the globe, so shaking or turning it swirls the flakes, and let the snow settle on whatever it lands on. Bend the view through water and glass the way a real globe does. Let me grab it and shake it, turn it over, zoom in and step inside to walk around. Let me add a photo of my house: find its outline in the browser without uploading it, give it depth, light the windows, put snow on top and place it in the middle. Let me also use my address to build my street from open map data. Don't save or track the address, and say on the page where it goes. Add a name plate, a music box, and buttons to save a picture or a short video. Use only code for the drawing and sound: no game engine, 3D library, images or sound files.
