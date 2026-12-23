// Opens the game in a browser without a screen, for the tests. Needs Playwright: npm i playwright && npx playwright install chromium
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.PAGE || path.join(__dirname, '..', 'page'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

// The page is held still: it only moves when a test calls Q (skip ahead without drawing) or DRAW (one frame).
exports.open = async ({ width = 960, height = 540, shadows = 512 } = {}) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, req.url === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width, height } }), errors = [];
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => { errors.push(e.message); console.log('ERROR', e.message); });
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.log('ERROR', m.text().slice(0, 600)); } });
  await page.addInitScript((size) => { window.__hold = true; window.__mapSize = size; HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('no mouse here')); }, shadows);
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.squirrel && !document.getElementById('enter').disabled, null, { timeout: 180000 });
  await page.evaluate(() => {
    const s = window.squirrel, draw = s.post.render;
    window.Q = (n, keys = {}, dt = 1 / 30) => { s.post.render = () => { }; for (let i = 0; i < n; i++) { Object.assign(s.input, { x: 0, y: 0, run: false, up: false }, keys); s.tick(dt); } s.post.render = draw; };
    window.DRAW = () => s.tick(.001);
    window.BE = (who) => { if (s.who !== who) { s.become(who); for (let i = 0; i < 90 && s.who !== who; i++) Q(1); Q(20); } };
  });
  let failed = 0;
  const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', what, detail); };
  const close = async () => { check('no errors on the page', !errors.length); await browser.close(); server.close(); process.exitCode = failed ? 1 : 0; };
  return { page, check, close };
};
