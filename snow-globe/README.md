# Your house in a snow globe

![A snow globe on a wooden table with a lit house and a Christmas tree inside](../images/snow-globe.jpg)

[Try it in your browser](https://tomreilly.dev/snow-globe/). A snow globe you can shake, with your own house inside. Start from a photo, or from your address. Put your name on it, turn it over, or step inside and walk around.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Your house in a snow globe" demo for me. Download https://github.com/thom-reilly/opus-demos, then read snow-globe/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **Snow:** the globe is full of simulated water. When you twist the glass, the water lags behind and swirls, and that lifts the flakes. Each one drifts, sinks and settles on roofs, trees and the ground.
- **Glass:** the view inside is bent the way water and glass bend light. The village looks bigger than it is, and the room behind shows upside down.
- **Your photo:** a small image model runs in the browser and finds the outline of the house. The page cuts it out, gives it depth, lights the windows and lays snow on every edge that faces up. The photo is never uploaded.
- **Your street:** the page takes the building outlines around your address from OpenStreetMap and builds them in snow.

A photo only shows the front of a house, so the back and sides are made up. So are the colors, windows and roofs of the street. How fast the flakes sink is set by eye.

## Privacy

The page doesn't save or track your address. If you type it, it goes to OpenStreetMap's address search to find the street. If you use your location instead, that stays on your device. Either way, the map comes from OpenFreeMap, which sees which square of the map was asked for, about a mile wide.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `snow.js` is the water and the flakes, `build.js` the village, `house.js` turns a photo into a house, `map.js` builds a street, and `draw.js` does the drawing.
- `page/ai/`: the outline finder. This is Google's MediaPipe, not my code. See [its note](page/ai/README.md).
- `test/physics.js`: runs the snow without drawing it. Use `node test/physics.js`.
- `clip/`: the scripts that recorded the video.
