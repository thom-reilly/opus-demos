// Reads the forest's data files, reporting real download progress. They come from this folder, unless the page sets window.FOREST_FILES to say where else each one is.
import * as THREE from 'three';

const SIZES = { 'data/forest.json': 9.3e6, 'data/steps.json': 1.12e6, 'img/bark.webp': 1.45e6, 'img/bark_n.webp': 3.6e6, 'img/leaf.webp': 2.5e5, 'img/litter.webp': 4.9e5, 'img/litter_n.webp': 1.7e6, 'img/moss.webp': 1.6e5, 'img/moss_n.webp': 6.6e5, 'img/fern.webp': 6e4 };
const total = Object.values(SIZES).reduce((a, b) => a + b, 0);
const got = {};

async function bytes(path, onProgress) {
  const res = await fetch(window.FOREST_FILES?.[path] || path);
  if (!res.ok) throw new Error(`${path} (${res.status})`);
  const chunks = [];
  if (res.body?.getReader) {
    const reader = res.body.getReader(); let n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); n += value.length;
      got[path] = Math.min(n, SIZES[path]);
      onProgress(Object.values(got).reduce((a, b) => a + b, 0) / total);
    }
  } else chunks.push(await res.arrayBuffer());
  got[path] = SIZES[path];
  return new Blob(chunks);
}

function decode(b64, Type) {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new Type(u.buffer);
}
const TYPES = { u16: Uint16Array, u32: Uint32Array, u8: Uint8Array, i8: Int8Array };

export async function loadAll(onProgress) {
  const data = {}, img = {}, steps = {};
  const jobs = Object.keys(SIZES).map(async (path) => {
    const blob = await bytes(path, onProgress);
    if (path.endsWith('.json')) {
      for (const r of JSON.parse(await blob.text())) {
        if (path.includes('steps')) { steps[r.n] = { rate: r.r, pcm: decode(r.b, Int16Array) }; continue; }
        if (r.j) { data[r.n] = r.j; continue; }
        const raw = decode(r.b, TYPES[r.t]);
        const isInt = r.o === 0 && r.s === 1;
        if (isInt) { data[r.n] = raw; continue; }
        const out = new Float32Array(raw.length), c = r.c;
        for (let i = 0; i < raw.length; i++) out[i] = raw[i] * (Array.isArray(r.s) ? r.s[i % c] : r.s) + (Array.isArray(r.o) ? r.o[i % c] : r.o);
        data[r.n] = out;
      }
    } else {
      const bmp = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      img[path.slice(4, -5)] = bmp;
    }
  });
  await Promise.all(jobs);
  return { data, img, steps };
}

export function texture(bmp, { srgb = false, wrap = true, aniso = 8 } = {}) {
  const t = new THREE.Texture(bmp);
  t.flipY = false;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
