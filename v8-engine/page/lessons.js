'use strict';
// Guided lessons. Each step sets the camera, the section cut, which systems show, and what moves.
// cam: [target x,y,z, azimuth deg, elevation deg, distance mm] · cut: [plane name, 0..1] · show: systems kept solid, the rest turns to x-ray · flow: fluids shown
// Numbers in {braces} are read live from the running engine.
const PLANES = {
  left: { label: 'Through the left cylinders', n: [0, Math.SQRT1_2, -Math.SQRT1_2], lo: 190, hi: -120 },
  across: { label: 'Across the engine', n: [1, 0, 0], lo: 330, hi: -290 },
  middle: { label: 'Down the middle', n: [0, 1, 0], lo: 330, hi: -330 },
  top: { label: 'From the top down', n: [0, 0, 1], lo: 500, hi: -130 },
};
const LESSONS = [
  { id: 'whole', name: 'Whole engine', hide: /^(plug_wire_[1357]|relief)/, steps: [
    { t: 'This engine is alive', b: 'Nothing here is a recording. Every fire, every valve and every turn of the crankshaft is worked out as you watch, from the gas pressure in each cylinder. Click any part to learn what it does.', cam: [0, 0, 130, 38, 20, 1880], cut: ['left', .612], speed: 2 }] },
  { id: 'strokes', name: 'Four strokes', hide: /^(plug_wire|wire_loom|plug_boot)/, steps: [
    { t: 'Suck, squeeze, bang, blow', b: 'You are looking through one bank of four cylinders. Each piston makes four trips to earn one push. Because the four are staggered, one of them is always near its turn.', cam: [0, 150, 170, 118, 14, 780], cut: ['left', .612], speed: 1, live: 'strokes' },
    { t: 'Intake: the piston pulls in air and fuel', b: 'The big valve opens and the falling piston leaves a near-vacuum behind it. Outside air rushes down the port to fill it, carrying a mist of gasoline.', cam: [67, 150, 172, 112, 12, 410], cut: ['left', .612], speed: 1, flow: ['mix'], hold: [3, 420], live: 'strokes' },
    { t: 'Compression: squeezed to a tenth', b: 'Both valves shut and the piston squeezes the mixture into about a tenth of its space. That alone heats it to roughly 400 °C and makes the coming burn far stronger.', cam: [67, 150, 172, 112, 12, 410], cut: ['left', .612], speed: 1, hold: [3, 660], live: 'strokes' },
    { t: 'Power: the only stroke that pays', b: 'The spark fires a little before the top. Flame crosses the chamber in a few thousandths of a second and the gas passes 2,000 °C. Cylinder 3 is at {p3} bar right now.', cam: [67, 148, 170, 112, 12, 350], cut: ['left', .612], speed: 0, hold: [3, 0], live: 'pv' },
    { t: 'Exhaust: out with the old', b: 'The smaller valve opens while the gas is still at high pressure, so it leaves with a crack. That crack, eight cylinders over, is the sound of a V8.', cam: [67, 150, 172, 112, 12, 410], cut: ['left', .612], speed: 1, flow: ['exhaust'], hold: [3, 200], live: 'strokes' }] },
  { id: 'crank', name: 'Crankshaft', steps: [
    { t: 'Up and down becomes round and round', b: 'Each connecting rod swings on its own offset journal, like a foot on a bicycle pedal. Two rods, one from each bank, share every journal.', cam: [0, 0, 60, 62, 12, 1000], show: ['bottom'], speed: 1 },
    { t: 'Why a V8 rumbles', b: 'The four crank throws point in four directions, a quarter turn apart. It runs smoothly, but each bank fires unevenly. That uneven beat is the famous burble. Firing order: 1 8 4 3 6 5 7 2.', cam: [0, 0, 40, 8, 6, 900], show: ['bottom'], speed: 1, live: 'strokes' },
    { t: 'The heavy lumps are there on purpose', b: 'Counterweights balance the pistons and rods. At 5,500 rpm a piston stops and reverses 183 times a second, and the pull on its rod is over a ton each time.', cam: [0, 0, 0, 74, -4, 700], show: ['bottom'], speed: 1 }] },
  { id: 'valves', name: 'Valvetrain', steps: [
    { t: 'The engine opens its own doors', b: 'A chain turns the camshaft at exactly half crank speed. Its egg-shaped lobes lift 16 lifters, which push 16 rods, which tip 16 rockers, which open 16 valves.', cam: [40, 60, 200, 60, 20, 900], show: ['valvetrain'], speed: 1 },
    { t: 'Follow one valve', b: 'Lobe, lifter, pushrod, rocker, valve. The rocker is a lever that multiplies the movement one and a half times, so a 7 mm bump opens the valve almost 11 mm.', cam: [175, 95, 250, 20, 18, 460], show: ['valvetrain'], speed: 1 },
    { t: 'Springs slam them shut', b: 'At {rpm} rpm each valve opens {vps} times a second. The spring must close it before the piston comes back up. Rev too high and the springs lose the race.', cam: [120, 200, 300, 70, 28, 380], show: ['valvetrain'], speed: 1 }] },
  { id: 'air', name: 'Air and fuel', steps: [
    { t: 'An engine is an air pump', b: 'Air is pulled through a pleated paper filter and down into the carburettor. At full song this engine swallows a small bedroom of air every two minutes.', cam: [0, 0, 400, 50, 22, 900], cut: ['middle', .464], speed: 1, flow: ['air', 'mix', 'fuel'] },
    { t: 'The carburettor: a perfume sprayer', b: 'Each barrel narrows in the middle. Air speeds up there and its pressure drops, which sucks fuel out of a tiny jet and shreds it into mist. No computer, no pump pressure, just moving air.', cam: [0, 0, 365, 62, 34, 330], cut: ['middle', .464], speed: 1, flow: ['air', 'fuel', 'mix'] },
    { t: 'The gas pedal only moves air', b: 'Your foot opens the throttle plates at the bottom of the barrels. Now they are {thr}% open, and the intake is at {map} bar, against 1 bar outside. Try the throttle below.', cam: [0, 0, 340, 60, 30, 330], cut: ['middle', .464], speed: 1, flow: ['air', 'fuel', 'mix'] },
    { t: 'Eight runners, two floors', b: 'The intake manifold is two sets of tunnels stacked on each other. Each feeds four cylinders, picked so neighbours in the firing order never fight for the same air.', cam: [0, 0, 270, 70, 48, 800], cut: ['top', .345], speed: 1, flow: ['mix'] }] },
  { id: 'spark', name: 'Spark', steps: [
    { t: '12 volts in, thousands of volts out', b: 'The coil is two windings around an iron core. Cut the power to the first one suddenly and the second jumps to some 20,000 volts.', cam: [-190, 0, 360, 150, 26, 620], show: ['spark'], speed: 1, flow: ['spark'] },
    { t: 'The distributor deals the sparks', b: 'A rotor sweeps past eight terminals, one for each cylinder. It is geared to the camshaft, so the right plug always gets its turn.', cam: [-243, -30, 330, 165, 30, 330], show: ['spark'], cut: ['middle', .545], speed: 1, flow: ['spark'] },
    { t: 'The whole explosion starts from a 1 mm spark', b: 'It jumps the tiny gap at the tip of the plug, and that is enough to light the whole cylinder. Try pulling a plug wire and watch the engine limp.', cam: [75, 184, 138, 76, 4, 330], show: ['spark', 'bottom'], hide: /^(rod|main|crank|flex|pan|oil|damper|harm)/, speed: 0, flow: ['spark'], hold: [3, 0], live: 'kill' }] },
  { id: 'oil', name: 'Oil', steps: [
    { t: 'Metal never touches metal', b: 'The crankshaft floats on a film of oil thinner than a hair. Oil pressure now: {oil} bar. If it drops to zero, the bearings are ruined within minutes.', cam: [0, 0, 40, 60, 4, 1050], show: ['oil'], speed: 1, flow: ['oil'] },
    { t: 'From the pan and back', b: 'A gear pump draws oil through a screen in the pan, pushes it through the filter, then along drilled tunnels to every bearing. It climbs the hollow pushrods to the rockers and drains home by gravity.', cam: [-90, 0, 60, 128, 6, 850], show: ['oil'], speed: 1, flow: ['oil'] }] },
  { id: 'water', name: 'Cooling', hide: /^(fan_|plug_wire|wire_loom|plug_boot)/, steps: [
    { t: 'Most of the heat is thrown away', b: 'Only about a quarter of the fuel’s energy reaches the wheels. A big share goes into the water that surrounds every cylinder. Coolant now: {cool} °C.', cam: [60, 60, 130, 48, 16, 1150], cut: ['left', .56], speed: 1, flow: ['coolant'] },
    { t: 'Round and round', b: 'The belt-driven pump pushes water into both sides of the block, up into the heads around the hottest spots, and out at the top. A wax-filled thermostat holds the door shut until the engine is warm.', cam: [230, 0, 190, 25, 14, 760], show: ['coolant'], speed: 1, flow: ['coolant'] }] },
  { id: 'start', name: 'Starting', steps: [
    { t: 'An engine cannot start itself', b: 'It needs to be spinning before it can suck in air. A small electric motor throws a gear into the big ring at the back and drags the crankshaft round until the first cylinder fires.', cam: [-200, -190, -50, 212, 8, 560], show: ['drive', 'electric'], speed: 3, flow: ['electric'], live: 'crank' },
    { t: 'Then it charges its own battery', b: 'The alternator spins a magnet inside copper windings. It turns about twice as fast as the engine and repays the starter’s big gulp of electricity.', cam: [340, -190, 230, 335, 16, 470], show: ['electric'], hide: /^alt_(fan|spacer)$/, speed: 1, flow: ['electric'] }] },
];
