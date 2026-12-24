'use strict';
// gives every flat surface its place in the light map: tallest first, in rows
function packCharts(K) { const W = 2048, a = K.charts.map((c, i) => i).sort((i, j) => K.charts[j].h - K.charts[i].h || K.charts[j].w - K.charts[i].w || i - j), rows = []; let H = 0; for (const i of a) { const c = K.charts[i]; let r = rows.find(r => W - r.x >= c.w && r.h - c.h <= Math.max(1, r.h * .22)); if (!r) { r = { x: 0, y: H, h: c.h }; H += c.h; rows.push(r); } c.x = r.x; c.y = r.y; r.x += c.w; } return { w: W, h: Math.ceil(H / 16) * 16 }; }
