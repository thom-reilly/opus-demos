# Fly Santa's route

![Santa's sleigh and nine reindeer crossing in front of a full moon](../images/santas-route.jpg)

[Try it in your browser](https://tomreilly.dev/santa/). Fly the sleigh around the globe on Christmas Eve and try to reach a billion homes before sunrise. Or type a town and see what time Santa gets there.

## The prompt

Paste this into Claude Code, or any AI agent that can run commands on your computer:

```
Set up the "Fly Santa's route" demo for me. Download https://github.com/thom-reilly/opus-demos, then read santas-route/AGENT.md and follow it. Get it running first, then ask me what I want to change.
```

That's all you need. The agent downloads the files, runs the demo and helps you make your own version.

Using a chat app that can't download files? Paste in the contents of [AGENT.md](AGENT.md) instead.

## How it works

- **A billion homes:** about 2 billion people are under 15. At two kids to a home, that's a billion stops. The globe shows them as 250,000 dots, 4,000 homes each, placed using the population of 135,000 towns and each country's rough share of kids.
- **34 hours of night:** from 9 pm in Kiribati to 6 am in American Samoa. That works out to 8,170 homes a second.
- **The sun and moon** are where they really are that night. A home only counts between about 8:20 pm by the sun and its own sunrise.
- **Santa's route** was found by a search program that keeps the 5,000 best half-finished paths at every half second. It gets within reach of 99% of homes in time. The last 1% count at the moment Santa passes closest.
- **Speed and G-force** come from how far apart the homes are in each area, starting and stopping at every one.

Two kids to a home and the country shares are estimates, the clouds are from an ordinary day, the moon is drawn larger than it looks, and the sleigh is about 60 miles long so you can see it.

## Run it yourself

```
cd page
python3 -m http.server
```

Then open http://localhost:8000.

## What's here

- `AGENT.md`: the instructions your agent follows.
- `page/`: the web page. No libraries and no 3D model files from anywhere else.
- `build/`: makes the dots, the route and the sleigh. You only need it if you change those.
- `test/`: plays the page with a real pointer and takes pictures of any moment.
- `clip/`: the scripts that recorded the video.

## Credits

Earth pictures (land, city lights, clouds, height): NASA, by way of the [three-globe](https://github.com/vasturiano/three-globe) package. Towns: [GeoNames](https://www.geonames.org/), CC BY 4.0. Music: Carol of the Bells, Mykola Leontovych, played by code.
