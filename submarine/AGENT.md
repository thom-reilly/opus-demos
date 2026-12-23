# Deep dive: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a three-minute browser game where you pilot a small submarine into a dark trench. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/submarine
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node. Opening `index.html` directly may not work, because browsers block some files that way.

It needs the internet, because it loads three.js. Suggest headphones, and don't spoil the ending.

## 3. Ask what they want next

Offer these: change the game, or build a different one from scratch.

## Change it

- **Source:** edit files in `src/`, never `page/index.html`. Then run `python3 build.py` and reload.
- **Trench shape:** `src/world.js`. **Story and controls:** `src/game.js`. **Creature:** `src/creature.js`. **Submarine, wreck and sea life:** `src/props.js`.
- **Check:** with Node, `node test/flood.js` must not print `BLOCKED` after a change to the trench. A trench can pass that and still trap a player, so also run the bot in `test/bot.js` with Playwright. The command is in [README.md](README.md).

After a change, run the page and look at it before you say it works.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Build a three-minute browser game where I pilot a small submarine down a dark ocean trench. My headlights are almost the only light, and they slowly reveal that something enormous lives down there. Give me five signals to find on the way, a sonar ping, one scare I bring on myself and a chase to the surface. Make it look like a high-budget game: light shafts, drifting particles, caustics, glowing creatures and film-like color. Generate every model, texture and sound in code, with three.js as the only library. Make it work with touch and run a lighter version on phones. Write a bot that plays it from start to finish, and use it to find places where a player could get stuck.
