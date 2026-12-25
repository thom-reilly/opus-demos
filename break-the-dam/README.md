# Break the dam

![A concrete dam split open with a lake pouring through the gap and sailboats drifting toward it](../images/break-the-dam.jpg)

**[Try it in your browser](https://tomreilly.dev/break-the-dam/)**

Click a dam anywhere and watch it come apart, then follow the lake down the valley to an evacuated town. Or pile up a wall of dirt first and see how many buildings you can save.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Break the dam" demo for me. Download https://github.com/thom-reilly/opus-demos, then read break-the-dam/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **The wall is about 500 concrete blocks.** The lake pushes on each one and its neighbors hold it. A joint pulled harder than concrete can take cracks, and the blocks around it have to carry the load. Turn on "Show the strain" to see who is carrying what.
- **The curve does the work.** The dam bows into the lake, so the water squeezes it into the rock on both sides. A hole breaks that squeeze, and then the rest goes.
- **Deeper is worse.** Water pushes harder the deeper it is. Crack the top of the wall and you lose one block. Crack it low and you lose the dam.
- **The flood is the shallow water equations**, which engineers use to map real dam breaks. The valley is split into hundreds of thousands of squares that hand water to each other, and none of it is lost along the way.
- **A building goes when depth times speed gets too high.** Studies of real floods put the limit for a brick house at about 7 square meters a second: a meter of water at 7 meters a second, or two meters at half that.

What's made up: the valley, the town and the dam. The edges of a hole wear away much faster than real concrete does, so you don't wait for hours. The wall bends more than a real one, the walls of dirt never wash out, and the spray is drawn by eye.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `land.js` makes the valley and the town, `dam.js` the wall, `water.js` the flood, `things.js` the houses, trees, cars and boats, `gl.js` and `shaders.js` draw it all.
- `src/`: the wall's physics in C++, and the script that turns it into the `sim-wasm.js` the page uses.
- `test/`: breaks the wall and runs the flood without a picture, tries out walls of dirt, uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
