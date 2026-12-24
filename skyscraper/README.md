# Build a skyscraper

![A half-built steel tower standing above a morning fog bank, with two cranes on top](../images/skyscraper.jpg)

[Try it in your browser](https://tomreilly.dev/skyscraper/). Drag a slider and a 73 story tower goes up in 12 steps, from the empty lot to the night the lights come on.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Build a skyscraper" demo for me. Download https://github.com/thom-reilly/opus-demos, then read skyscraper/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

The tower is about 23,000 separate pieces: beams, slabs, core walls, glass panels. Each one knows the day it goes in, and the slider just sets the day. That's why it runs backward too.

- **Order:** steel goes first, then metal deck and concrete, then the core, fireproofing and glass, all a few floors behind each other. That is how steel towers with a concrete core go up in New York.
- **Numbers:** the steel and concrete counters add up the pieces that are in place on that day.
- **Cranes, crews, trucks and traffic:** all worked out from the day and the clock, so any moment can be drawn without playing up to it.
- **Light:** the sun, sky, fog and city lights follow the time of day. The glass reflects the city around it.

What's made up: the building, the city and the pace of each step. The 1,427 days from groundbreaking to opening and the 27 hour pour come from [One Vanderbilt](https://en.wikipedia.org/wiki/One_Vanderbilt) in New York. The rebar is spaced out so you can see it, and a lot of jobs are simplified or left out.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `tower.js` is the building and its schedule, `site.js` is the crews and machines, and `city.js` is everything around them.
- `test/`: uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
