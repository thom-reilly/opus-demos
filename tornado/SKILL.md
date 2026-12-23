---
name: storm-destruction
description: Wind that takes buildings apart piece by piece in a game. Use when building storms, tornadoes, hurricanes or structural damage for player-built or placed structures.
---

# Storm destruction

Distilled from "Steer the tornado", a browser demo with about 1,170 breakable pieces, written by Claude Opus 5.6 in C++ compiled to WebAssembly.
Playable: https://claude.ai/artifact/9SbZjpct4vSVD8HbU963Ys
Reference files next to this guide: sim.cpp (the whole simulation, C++) and page/farm.js (how the house, barn and trees are described, JavaScript).

## The one idea that matters

Don't animate destruction and don't give buildings hit points. Give every piece a list of what holds it up, push wind load down that list to the ground, and let a joint go when it carries more than it can hold. The order things fail in, and most of the drama, then comes out by itself.

## 1. Describe a building as pieces with supports

Each piece has a pose, half size, mass, wind-facing area, a type, and up to 4 supports. A support is another piece or the ground.

    shingle -> roof deck -> truss -> wall -> floor or ground

Rules that made it work:
- A piece is always listed after its supports. Then one backwards pass over the array moves all load to the ground. No solver needed.
- Types behave differently: outer skin (shingles, siding, glass), panels (walls, roof deck), frame (posts, trusses), loose things (furniture, hay bales).
- Group pieces by building, so each building can track its own openings and bracing.

## 2. The wind

Wind is a function: position in, velocity out. Everything (buildings, debris, trees, dust) samples the same one. For a tornado, with r = distance from the centre / core radius:

    swirl  = Vmax * 2r / (1 + r^2)
    inflow = 0.45 * swirl, fading with height (e-fold 8 m)
    updraft = whatever carries the inflow away, so air is conserved

Slow it near the ground with a log profile and add about 10% turbulence. The core radius here is 9 to 16 m, much smaller than most real tornadoes, so it fits a small map. For an ordinary storm, use a steady direction with gusts instead; the rest stays the same.

## 3. Load on each standing piece

    pressure = 0.6125 * speed^2        (pascals, speed in m/s)
    force = pressure * area * coefficient

- Coefficients: windward wall +0.8, side -0.7, lee -0.5, flat roof -1.0. Negative means suction, and suction is what lifts roofs.
- A panel covered by skin takes no direct outside pressure. The skin does, and passes it on.
- Internal pressure: when a window or wall goes, set the building's inside pressure from the outside pressure at its openings. A break on the windward side then pushes the roof up from inside. This is cheap and adds a lot.
- Split a piece's load evenly over its surviving supports. When one fails, the others take more. That gives cascades.
- Weigh the direction: pulling a joint apart counts fully, pushing it together only 15%.

## 4. Breaking joints

Don't snap at the limit. Add damage while a joint is overloaded:

    x = load / strength
    if x > 1: damage += (x*x - 1) * dt / 0.13
    joint breaks at damage >= 1

A brief gust weakens a joint and a strong one breaks it at once. Show it: shake pieces that are above about 55% of their strength. Players read that as "about to go".

Walls lean on the roof: they keep 60% of their strength with the roof gone. Without this, roofless walls stand far too long.

## 5. Setting strengths

Hand-tuning joint numbers does not scale. Instead, write the wind speed at which each piece should fail and work backwards: run the load pass at that speed from 8 directions and store the worst load each joint saw as its strength. Then add random variation (about 17% per piece, 8% per joint) so no two runs match.

The demo takes those speeds from the Enhanced Fujita damage tables. So the failure speeds are an input, not a prediction. What the simulation works out is the order, the cascades and where things fly.

## 6. Pieces in the air

- When a piece loses its last support, everything that only it was holding leaves with it as one rigid body. Whole roof sections lift off, then break up in flight.
- Use wind relative to the piece at that point, including its spin.
- For flat sheets, push at a point ahead of the centre (about 35% of the half width). This is what makes sheets flip and tumble instead of sliding through the air.
- Contacts push back on standing buildings as load, so debris breaks walls.
- Sleep bodies that have stopped, and wake them when the wind could move them.

## Mistakes and guards

- Chimneys and floors fell down in light wind: strength was sized from wind load alone. Size it as the piece's own weight plus the wind load, with at least 2.2 times the weight.
- Roof failed after the walls: the target speeds of truss, deck and wall were too close. Keep clear gaps and test the order.
- Fast debris can pass through walls: sweep the centre along its path in small steps (0.12 m).
- New debris overlaps its neighbours and would burst apart: skip contacts for the first half second.
- Light sheets can spin without limit: cap spin (22 rad/s here) and speed (130 m/s).
- Dust as thick as fog hid the destruction. Use less than you think.

## Speed

Fixed step of 1/120 s. Contacts use a flat 2 m grid, piece corners against boxes, and 5 solver passes. On an M3 Pro laptop the whole page, graphics included, ran at 175 to 209 frames a second. Phones were not measured.

## Test it

Write a test with no graphics that raises the wind slowly and prints the speed at each stage: first shingles, windows, roof, walls, all gone. Run it on several random seeds after every change. It catches most tuning mistakes in seconds.

## Using this in a survival or crafting game (suggestions, not tested in the demo)

- Player-built structures fit well: each placed part already has neighbours. Record its supports when it is placed, and put it after them in the list. If removing or adding parts breaks that order, sort again.
- Give strength by material and joint (rope, nails, bolts) rather than by target wind speed. Then a better joint is an upgrade the player can feel.
- Bracing, closed shutters and a low roof help for physical reasons. Teach that through the storm, not a tooltip.
- For an early storm, script the wind speed over time and let the damage happen. Build up slowly: shaking first, then shingles, then one big loss.
- Run the load pass only for structures inside the storm. Turn settled debris into salvage and drop its physics.
- In multiplayer, let the server decide which joints break and let each client simulate small debris.
- In Unity, Unreal or Godot, keep sections 1 to 5 as your own code and give the flying pieces to the engine's rigid bodies, adding the forces in section 6.

## How to start

1. Build one hut of about 50 pieces with supports.
2. Add the wind function and the load pass. Print loads before drawing anything.
3. Add damage and breaking, then the rising-wind test.
4. Add flight, then contacts, then dust and sound last.
