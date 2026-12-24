# Build a skyscraper: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page where a slider builds a skyscraper in 12 steps. They can look around, ride in the crane cab, stand on the top floor, slice the tower open and change the time of day. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

It is one simplified, made-up building. Don't use it to plan real construction.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/skyscraper
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

Press the yellow button to do one step, or drag the slider. Drag the picture to look around and scroll to zoom.

## 3. Ask what they want next

Offer these: change the shape or height of the tower, match a building they know, change the city around it, add a step, or build something else that goes up in stages.

## Change it

- **The tower and its schedule:** `page/tower.js`. `D` holds the day each floor gets its steel, deck, concrete, core, fireproofing and glass. Every piece is added with the day it appears and, if it is temporary, the day it goes away. Sizes are in meters.
- **Steps, text, cameras and time of day:** the `STAGES`, `CAM` and `TOD` lists at the top of `page/main.js`.
- **Crews, trucks, diggers and traffic:** `page/site.js`. **Buildings and streets:** `page/city.js`. **Basic shapes:** `page/mesh.js`.
- **Drawing:** `page/gl.js` and `page/shaders.js`. **Sound:** `page/snd.js`, all made in code.
- **Look at one moment:** open the page and run `__sky.at(7.1, 20)` in the console. The first number is the slider, 0 to 12, and the second is the clock in seconds. With Playwright installed, `node test/shot.js out 1280x720 "7.1,20"` saves a picture, and `node test/play.js out desk 1` uses the page with a real pointer (parts 1 to 4, `desk` or `m` for a phone size).

After a change, run the page and look at it before you say it works.

Three things that went wrong while making it:

- **Never step the building forward.** If each frame adds to the last one, dragging the slider backward breaks it. Work out everything from the day and the clock instead. Then any moment is one function call, and the graphics card can hide the pieces that aren't there yet.
- **Real schedules look slow.** At a steady pace, digging takes seconds and the tower seems stuck for the rest. Each step has its own speed, so the days run faster in some than in others.
- **Look at it on real graphics hardware.** Software drawing hides faults such as `pow()` of a slightly negative number, which turns into black dots on some computers.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a browser page that puts up a 73 story tower in a dense city, driven by one slider from an empty lot to opening night. Split it into 12 steps, each with a short plain explanation and a button that plays it. Follow the real order: hold back the street, dig to rock, tie down the rebar, pour the base in one go, build the basement, then raise steel with the deck, concrete, core, fireproofing and glass each trailing a few floors behind. Top out, add the crown, the spire and a damper, take the cranes down and light the floors. Build it from thousands of separate pieces that each know the day they appear, and work out everything from the day and the clock so it scrubs both ways. Add climbing cranes that lift real loads, crews, trucks and traffic. Give it sunrises, a fog bank, a pour at night and glass that reflects the city. Let me look around, stand on the street or the top floor, ride in the crane cab, change the time of day and slice the tower open. Count the steel and concrete from the pieces in place. Use only code: no game engine, 3D library, images or sound files.
