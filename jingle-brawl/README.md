# Jingle Brawl

![A tower of glowing presents bursting apart over a frozen lake under the northern lights](../images/jingle-brawl.jpg)

**[Try it in your browser](https://tomreilly.dev/jingle-brawl/)**

The elves built towers out of presents. Knock them down with snowballs. Hold to pack a bigger one, let go to throw, and get every glowing present onto the ice before you run out of snow. After each tower you pick a power-up. There are twelve towers before Christmas morning, and then it keeps going. It's made for a phone, and works with a mouse too.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Jingle Brawl" demo for me. Download https://github.com/thom-reilly/opus-demos, then read jingle-brawl/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **The towers really fall.** Every present has weight, spin and friction, worked out 120 times a second by a small physics engine written for this game.
- **The mess plays the music.** Each present that lands on the ice plays the next note of a carol, snapped to the beat. A big collapse plays the whole tune.
- **One thing to spend.** Snow is your ammo and your health. A big ball costs nine times what a small one does, and an elf's snowball knocks some of it out of your hands.
- **The last light falls in slow motion.** Then whatever is left blows up, because you won.
- **No two runs match.** You pick one of three power-ups after every tower, and they stack.
- **The northern lights react.** Each note sends a wave of its color through the sky and across the ice.
- **It's light on your phone.** The sky is painted once into a small picture and reused for the background, the ice and everything shiny. The mirror is the same presents drawn upside down under see-through ice.

Everything is made by code while you play: the towers, the elves, the sky and the sound. No pictures, no recordings and no game engine. The carols are all old enough to be free for anyone to use.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `game.js` is the rules, `phys.js` is the physics, `build.js` holds the towers, `songs.js` the carols, `prim.js`, `kit.js` and `draw.js` make the presents, elves and village, `gl.js` and `shaders.js` draw them, `snd.js` makes the sound, and `main.js` handles fingers, the camera and the words on screen.
- `test/`: checks for the physics, pretend players that play whole runs, a script that plays the page with real touches, and one that takes a picture of any moment.
- `clip/`: the scripts that recorded the video.
