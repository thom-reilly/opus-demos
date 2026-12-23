# Storm in a jar: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a live thunderstorm growing in a glass jar. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/storm-jar
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. Opening `index.html` directly may not work, because browsers block some files that way.

The first cloud takes several seconds to appear. That is normal.

## 3. Ask what they want next

Offer these: change the storm or the jar, or build a different one from scratch.

## Change it

- **Weather:** `page/sim.js`. **Lightning:** `page/bolt.js`. **Jar and clouds:** `page/render.js`. **Controls:** `page/app.js`. None of them need a build step.
- **Check:** with Playwright, `node test/phys.js 48 5 40 1 0.8 0` prints updraft, cloud height and rain. Compare before and after your change.

After a change, run the page and look at it before you say it works.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser page with a thunderstorm growing inside a glass jar on a table. Simulate the air on the graphics chip: warm ground heats it, it rises, cools and forms cloud, and forming cloud releases heat that pushes it higher. Add rain, hail and electric charge, and start lightning only where the electric field gets strong enough. Never draw a cloud shape by hand. Start from a published storm sounding. Let me change heat, moisture and spin, move the warm patch and see the charge in color. Use only code: no 3D library or downloaded models. Add a test that prints updraft speed, cloud height and rain, so we can compare them with real storms. Say on the page what you simplified.
