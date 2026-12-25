# Inside a microwave

![A popcorn kernel bursting into white foam on a glass tray, pieces of orange hull flying off](../images/microwave.jpg)

**[Try it in your browser](https://tomreilly.dev/microwave/)**

Look inside a running microwave, see where the waves pile up, bet on a popcorn kernel, and watch it burst about a thousand times slower than life.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Inside a microwave" demo for me. Download https://github.com/thom-reilly/opus-demos, then read microwave/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **The waves are solved, not drawn.** The page works out how microwaves bounce around a metal box, in about 200,000 little cells. They come in through a panel on the right wall and settle into a fixed pattern of strong and weak spots.
- **Hot spots** are where the waves pile up, roughly 6 cm (2½ inches) apart. In between, food barely warms.
- **That's why there's a turntable.** Leave it off for three minutes and fewer than half of the 130 kernels pop. Switch it on and it's more than 90.
- **Popcorn is a pressure cooker.** Water sealed inside the hull turns to steam. At 180°C (356°F) it pushes about 10 times harder than the air around you, and the hull splits.
- **Then it turns inside out.** The hot, soft starch puffs up like foam to about eight times its size and sets hard in around a hundredth of a second. The push against the glass makes it jump.

The temperature, pressure, timing and size follow [a 2015 study of popcorn by Virot and Ponomarenko](https://pmc.ncbi.nlm.nih.gov/articles/PMC4345489/).

What's made up or simplified: this oven, and how well corn soaks up microwaves, which is an estimate. The kernels don't disturb the waves, and there's no bag. The burst is about 1,300 sticky bubbles, tuned to look and move like the real thing.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `oven.js` is the waves and the heating, `pop.js` is the burst, `gl.js` and `shaders.js` draw it all.
- `src/`: the C++ behind the two heavy parts, the waves and the foam. It's already compiled into the page.
- `test/`: checks the heating and the burst against known numbers, uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
