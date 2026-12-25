# Cause a traffic jam

![Lanes of red brake lights at dusk under a highway sign that says JAM AHEAD, CAUSE: YOU](../images/traffic-jam.jpg)

**[Try it in your browser](https://tomreilly.dev/traffic-jam/)**

You're in the yellow car. Tap the brake pedal once, and about 30 cars back somebody stops dead. Then see if you can undo it.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Cause a traffic jam" demo for me. Download https://github.com/thom-reilly/opus-demos, then read traffic-jam/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

There are 168 drivers on a three-lane loop, and none of them knows what a jam is. Each one follows the car in front.

- **Following:** drivers keep a comfortable gap, using the [Intelligent Driver Model](https://arxiv.org/abs/cond-mat/0002177), a formula traffic researchers use. They see the car ahead about a second late.
- **Why it gets worse:** a late reaction means braking harder than the car ahead did. Pass that down a line of 30 cars and a small slowdown becomes a full stop.
- **Why it moves backward:** cars leave at the front of the jam while others join at the back. So the jam crawls the opposite way to the traffic.
- **Calm drivers:** they aim for the average speed of their lane and let the gap in front grow and shrink. On this road three aren't enough, and nine usually are.
- **The strip in the corner:** every line is one car in your lane, with time running down. Red is stopped, so you can see the jam lean backward.

It's based on two real tests. In 2008, researchers in Japan put 22 cars on a circular track and asked everyone to drive at a steady 30 km/h, and [jams formed with nothing in the way](https://www.eurekalert.org/news-releases/677375). Later, a US team showed that [one carefully driven car out of about 20](https://arxiv.org/abs/1705.01693) could smooth the waves out.

What's made up: the place, how much a calm car steadies the drivers behind it, and everyone holding their speed perfectly until you tap. Real drivers wobble, so a road this busy can jam without your help.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `sim.js` is the traffic, `road.js` the shape of the loop, `main.js` the buttons and the story, `gl.js` and `shaders.js` the drawing.
- `test/`: runs the traffic without pictures, uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
