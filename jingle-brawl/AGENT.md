# Jingle Brawl: guide for the agent

You are helping someone who found this demo and wants it on their own computer. It is a snowball game for the phone: the elves have built towers out of presents, the player packs snowballs and knocks them down, and every present that lands on the ice plays the next note of a carol. Get all the glowing ones down before the snow runs out, pick a power-up, and go on to the next tower. They may not write code, so use plain words, do the work yourself, and ask before you install anything.

## 1. Get the files

If you are already in a copy of the repo, skip this.

```
git clone --depth 1 https://github.com/thom-reilly/opus-demos
cd opus-demos/jingle-brawl
```

No git? Download and unpack `https://github.com/thom-reilly/opus-demos/archive/refs/heads/main.zip`.

**If you can't download files or run commands,** say so, then go straight to "Build one from scratch" and use this page as your guide.

## 2. Run it

```
cd page
python3 -m http.server 8000
```

Keep that running and open http://localhost:8000 in their browser. If the port is taken, use another. If `python3` is missing, try `python`, or `npx serve` if they have Node.

To play on a phone, the phone and the computer must be on the same Wi-Fi: start the server with `--bind 0.0.0.0` and open the computer's local address on the phone. Tell them it is visible to everyone on that network while it runs.

Hold anywhere to pack a snowball, aim with the finger, let go to throw. On a computer the mouse does the same.

## 3. Ask what they want next

Offer these: their own tower, presents in their family's colors, another power-up, a birthday version with another song, or an easier or harder game.

## Change it

- **The towers:** `page/build.js`. Each one is a short function that puts down boxes, ice, candy canes, ornaments, lit presents and elves.
- **The rules, prices and power-ups:** `page/game.js`. `SIZE_R`, `SIZE_M` and `COST` at the top are the five snowballs: how big, how heavy, how much snow. `PAY` is the snow you get back for each tower, and `WT` is how much heavier they get. `UPS` is the list of power-ups. It draws nothing and makes no sound, it only reports what happened.
- **The physics:** `page/phys.js`. Boxes and balls with friction, in steps of 1/120 of a second.
- **The carols:** `page/songs.js`. Each line is a list of words with a note, a length and a chord. Only use songs that are free to use.
- **Presents, elves, trees and houses:** built from a few simple shapes in `page/prim.js`, colored in `page/kit.js`, put in place in `page/draw.js`.
- **The sky, ice, glow and snow:** `page/shaders.js` and `page/gl.js`. The four kinds of evening light are `MOODS` in `page/main.js`.
- **Fingers, camera, hints and every word on screen:** `page/main.js`. **Sound:** `page/snd.js`, all made in code.
- **Check the towers and the balance:** `node test/phys.js` checks the physics. `node test/bot.js 8` first makes sure no tower falls on its own, then sends pretend players through whole runs and prints how far they got.
- **Look at one moment:** with Playwright installed for Node, `node test/shot.js out.png 390x844 "go(5)" 1` saves a picture one second into tower 5. `T(4)` throws a size 4 ball at the first lit present.
- **Play it with real touches:** `node test/play.js 60`. It also changes the sharpness while the game runs and looks for blank pictures.

After a change, run the page and look at it before you say it works. After any change to the rules or towers, run `bot.js`.

Seven things that went wrong while making it:

- **A flash on phones.** The game lowers its sharpness when a phone is slow. Changing a canvas's size wipes it, so if that happens after drawing, one blank picture gets shown. It now happens right before drawing.
- **No sound on iPhone.** The silent switch mutes sound made in code, but not video or music players. The page tells Safari it is a player with `navigator.audioSession.type = 'playback'`, and starts the sound on the first touch.
- **It was a different game first.** Elves popped up and each hit sang a word. It worked and it was dull, because every throw did the same thing. Towers gave each throw a consequence you can watch.
- **Far too easy at first.** Pretend players cleared everything with small balls. Making the towers much heavier fixed that but killed the big collapses. Paying out less snow for later towers worked better.
- **Ornaments that touched pushed each other apart** and one tower fell by itself. Leave a small gap between round things.
- **Many colored waves at once added up to white.** They deepen the color now instead.
- **The iPhone simulator gets the graphics chip's own shadow check wrong.** A real phone might too. The page tries it on two known depths first and does the comparison itself if the answer is wrong. Add `?sh=0` to the address to test that path.

## Build one from scratch

Use this when they want something new rather than a change to this demo. Ask what they want to be different first. The files here show one way to do it, so read them when you get stuck.

> Make a Christmas snowball game for the phone, played with one thumb, that runs in the browser. Elves have stacked towers of presents on blocks of ice in the middle of a frozen lake. I hold to pack a snowball, and it grows through five sizes while I hold. I aim with my finger and let go to throw. The towers must fall with real physics: weight, spin, friction, things leaning on each other. Some presents glow, and I clear the tower when all of those are on the ice. Snow is the only thing I spend: it's my ammo and my health, a big ball costs far more than a small one, and I lose if it runs out. Here is the main idea: every present that lands plays the next note of a carol on the beat, sends a colored ring across the ice and a wave of the same color through the northern lights, so a big collapse plays the whole tune and lights up the sky. Drop into slow motion when the last glowing one falls, then blow up whatever is left. After each tower let me pick one of three power-ups that stack: exploding balls, triple throw, a snowman who helps, lights that shock each other. Have the elves throw back from the third tower on, and let me hit their snowballs in the air. Twelve different towers, then Christmas morning, then endless. Make it beautiful and still light on a phone: paint the sky once into a small picture and reuse it for the background, the ice and the shiny things, and draw the mirror as the same presents upside down under see-through ice. Make all the sound in code. Test it with pretend players so it's neither too easy nor too hard. Use only code: no game engine, 3D library, pictures or recordings.
