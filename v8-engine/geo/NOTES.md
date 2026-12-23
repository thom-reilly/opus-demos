# How the parts are made

`layout.py` holds every dimension and where parts meet. `kit.py` is the modelling kit. Read both before you add or change a part. `view.py` draws a quick picture (it also needs `pip install pillow embreex`).

## Part files
Each `parts_<name>.py` calls `part(...)` per mesh and ends with `save('<name>')`. Import with `from kit import *` then `from layout import *`.
- Solids must be closed manifolds. Hollow castings must really be hollow (water jackets, ports, oil galleries, sump, float bowls): the page slices castings live with a plane and paints the cut, so inside shapes are the show.
- Neighbouring solids must not overlap: drill real holes (bolt hole = bolt radius + 0.3) and leave 0.05 to 0.3 mm gaps on mating faces instead of coincident ones (coincident faces flicker).
- Repeated parts are ONE mesh with many instances. Meshes with a right and left hand version: make two meshes (Manifold.mirror((0,1,0))). Instance matrices must be pure rotation + translation.
- Edges: use cext/rbox/ccyl/hexhead or SDF blends so nothing has a razor edge.
- Triangles: keep small parts under 3k, detailed ones under 12k, big castings under 60k.
- `info` text: for a curious person who knows nothing about engines. 1 to 3 short plain sentences, no jargon without explaining it, with a concrete true number or surprising fact. Correct at expert level. `label`: sentence case.
- `explode`: the pulled-apart view must read clearly, with no part passing through or hiding another: castings and covers go furthest, bank parts leave along their own bank's axis (left bank (0,.707,.707), right bank (0,-.707,.707)) or sideways, bottom parts down, front parts forward (+X), rear parts back (-X). Total spread up to about 700 mm. Set per-instance `explode` for left/right. Also set `order` as a real mechanic would strip it: 0 air cleaner, .1 to .25 belts, fan, wires, carb, .3 manifolds, .4 covers, .45 rockers, pushrods, .55 heads, .65 lifters, .7 timing set, pan, .8 pistons and rods, .9 crank and cam, 1 block (block itself stays put: distance 0).

## Animation names (`anim=`). Rest pose = crank angle phi 0 = cylinder 1 at top dead centre, firing
- `static`
- `crank`: modelled in world coordinates at phi=0 (throw k points at crank-style angle 45°+THROW_A[k]; use crank_M). Spins about the X axis. Balancer, pulley, crank sprocket, flexplate use this too.
- `cam`: world coordinates at phi=0, spins about (y=0, z=CAM_Z) at half speed, same direction. Lobe noses at lobe_angle(c,kind).
- `piston` (needs c): frame piston_M(c). Rings, pin, clips too. `rod` (c): frame rod_M(c). Cap, bolts, bearing shells too.
- `lifter`, `pushrod`, `rocker` (c,k): frames lifter_M, pushrod_M, rocker_M.
- `valve` (c,k): valve_M; retainers and keepers too, any frame whose +z is the stem direction; moves along -z by valve lift.
- `spring` (c,k): spring_M, modelled at installed height SPRING_H from z=0; the page squashes it in z.
- `dist`: world coordinates, spins about the vertical axis at DIST x,y, clockwise from above, at cam speed. Rotor tip points at the cylinder 1 terminal at phi=0; terminals go clockwise in firing order 1 8 4 3 6 5 7 2.
- `spin`, tags=dict(ratio=r): spins about the instance's local +z by r*phi (right-hand positive; phi is crank angle). For fan, water pump, alternator, oil pump gears, etc.
- `throttle`, tags=dict(open=deg): turns about local +z by open*throttle. `choke` same with choke amount.
- `chain`: one mesh per link type, modelled in its own frame: origin at the link centre, +x along travel, +z = outward from the loop, pitch CHAIN_P; tags=dict(link='inner'|'outer'); the page places the copies along the loop itself.
- `belt`: static mesh; its surface scrolls.
- `starter`: spins about local +z while cranking and slides along +z by tags slide (mm) to engage; ratio in tags.
- `fuelarm`: rocks about local +x, tags=dict(amp=deg), once per cam turn, phase tag (deg of phi at peak).
- `breaker`: ignition points arm, about local +z, tags amp, 8 times per distributor turn.
If you need another motion, invent a name and add it to `page/gl.js`.

## Cut classes (`cut=`)
`clip` for castings, covers, housings, gaskets, pan: sliced by the plane. `whole` for fixed parts: shown whole or not at all. `keep` for moving internals and anything whose sight is the lesson: never cut.

## Flow paths
The part files also write `out/flows_<name>.json`: {"name": {"kind":"oil|coolant|air|mix|exhaust|fuel|spark","label":"...","paths":[[[x,y,z],...],...],"r":radius_mm}} with smooth centre lines in world coordinates through the real passages you modelled (about 5 to 15 mm between points, in flow direction). Tag per-cylinder paths with "c":[cyl per path]. These become animated fluid in the page.

## Museum paint inside passages
Cutaway engines paint their passages. Subtract water jackets, oil drillings, intake and exhaust passages as separate boolean tools carrying M(tool,'jacket' | 'oilway' | 'inport' | 'export') so their walls get that colour and the cut explains itself. (Build the tool with g.solid(field) and cut() it out of the casting, instead of carving it in the same field.)
