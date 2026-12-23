// Quality tier: phones and tablets get a lighter build of the same scene.
const hash = location.hash, small = matchMedia('(pointer: coarse)').matches || /[#&]low/.test(hash);
const Q = small
  ? { hi: false, cell: 2, tex: 512, aniso: 2, shadow: 1024, points: 5, steps: 14, volDiv: 3, msaa: 0, snow: 1600, dpr: 1.5, maxPx: 900000 }
  : { hi: true, cell: 1.5, tex: 1024, aniso: 8, shadow: 2048, points: 8, steps: 26, volDiv: 2, msaa: 4, snow: 4200, dpr: 2, maxPx: 2300000 };
