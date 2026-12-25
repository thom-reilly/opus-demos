# Build a roller coaster

![A red roller coaster train flying off its track above a seaside town, dummies' arms in the air](../images/roller-coaster.jpg)

**[Try it in your browser](https://tomreilly.dev/roller-coaster/)**

Draw a roller coaster with one line, hills and loops included. Then sit in the front seat and find out what you built.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Build a roller coaster" demo for me. Download https://github.com/thom-reilly/opus-demos, then read roller-coaster/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

Your line is the side view. The page bends it around a plan so the end meets the start, and works out the train's speed at every point.

- **Speed:** a chain pulls the train up the first hill. After that it only has gravity, minus friction and air. Draw a hill that's too tall and the train rolls back down.
- **G-forces:** they come from how tightly the track bends and how fast you go through it. Every seat is worked out separately, so the back car really does get a different ride.
- **The 1895 loop:** the first loops were round, and the train hit them at full speed. The [Flip Flap Railway](https://en.wikipedia.org/wiki/Flip_Flap_Railway) at Coney Island hurt people's necks. The round loop here reaches about 7 g.
- **"Have engineers fix it":** works backward from the riders. At each step it picks the bend that gives them a comfortable force at the speed they'll have there. Teardrop loops come out by themselves.
- **Safety wheels:** a second set of wheels rides under the rails and stops the train from lifting off a fast hill. Take them off and only weight holds the train down. The cars, couplers and riders are then loose bodies that fall, crash and float.

What's made up: the park, the train and the exact friction. The limits are simplified from published ride design rules, and the graying vision is a rough guess at how long blood stays in your head. Please don't build a real one with this.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. `track.js` turns a drawing into track, `ride.js` is the physics, `fix.js` is the engineers, `crash.js` is what happens without the safety wheels.
- `test/`: runs every ready-made ride without pictures, uses the page with a real pointer, and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.
