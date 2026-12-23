# Pickable lock: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a web page with a padlock cut in half that you pick pin by pin. There is also a short film you can render on a Mac. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/lock
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. Opening `index.html` directly may not work, because browsers block some files that way.

Raise the tension, find the stiff pin and lift it until it clicks. "Show me" picks it for them.

## 3. Ask what they want next

Offer these: change the lock, render the film (Mac with Apple silicon only, about 15 minutes on an M3 Pro), or build a different one from scratch.

## Change it

- **Physics and lock types:** `page/sim.js`. The locks are in `LOCKS`.
- **Rules, controls and text:** `page/game.js`.
- **The hand that picks it:** `page/hand.js`.
- **Look:** `page/gl.js`.
- **Check:** with Node, `node test/rand.js five 1` picks random locks and `node test/abuse.js` tries to break the physics. Run both after any change to `sim.js`.
- **Film:** the steps are in [README.md](README.md).

After a change, run the page and look at it before you say it works.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a browser page where I pick a pin tumbler padlock that is cut in half so I can see inside. Simulate the pins, springs, plug and friction, including the small errors in the pin holes that make one pin bind before the others. A pin should count as set only when the physics leaves it resting on the ledge, never because of a rule. Let me move the pick and change the tension. Add a beginner lock, a normal one and one with spool pins, plus a button that shows me how it's done. Use only code: no 3D library or downloaded models. Test it by having a script pick many random locks.

For the film:

> Turn one run of that simulation into a photoreal film of about 12 seconds, in a single shot. Take all the motion and every click from the simulation. Render it with your own path tracer and keep the render under 20 minutes on my computer.
