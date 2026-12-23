// Presses the real keys and buttons that begin the game again. node test/start-over.js
const { open } = require('./page.js');
const look = () => { const $ = (id) => document.getElementById(id), seen = (id) => getComputedStyle($(id)).visibility === 'visible', s = squirrel; return { who: s.who, light: document.documentElement.dataset.mode, title: seen('title'), card: seen('over'), playing: document.documentElement.classList.contains('playing'), count: $('count').textContent, score: Math.round(s.score.total), focus: document.activeElement.id, eye: s.camera.matrixWorld.toArray() }; };

(async () => {
  const { page, check, close } = await open(), Q = (n, keys) => page.evaluate(([n, k]) => window.Q(n, k), [n, keys]), now = () => page.evaluate(look);
  // the title and the card fade in, and take the keyboard once they can be seen
  const ready = (id) => page.waitForFunction((i) => document.activeElement.id === i && getComputedStyle(document.getElementById(i)).visibility === 'visible', id, { timeout: 8000 }).then(() => true, () => false);
  await Q(20); const first = await now();
  const fresh = async (how) => { await Q(60); await ready('enter'); await page.waitForTimeout(900); const v = await now(), near = Math.max(...v.eye.map((x, i) => Math.abs(x - first.eye[i]))); check(`${how} goes back to the title`, v.title && !v.card && !v.playing && v.who === 'squirrel' && v.light === 'day' && v.count === '0 of 11' && v.score === 0 && v.focus === 'enter' && near < .01, `${v.who}, ${v.light}, ${v.count}, camera off by ${near.toFixed(4)}`); };
  const drop = async () => { await page.evaluate(() => { squirrel.player.place([6, 3, .05], [1, 0, 0]); window.Q(3); squirrel.die(8); window.Q(60); }); return ready('retry'); };

  await page.click('#enter'); await Q(10); await page.keyboard.press('3'); await Q(40); await page.keyboard.press('6'); await Q(60);
  await page.evaluate(() => { const s = squirrel, a = s.spots[2]; s.player.place([a[0] - .4, a[1], 0], [1, 0, 0]); window.Q(130); });
  const human = await now(); check('human at night picks a mushroom', human.who === 'human' && human.light === 'night' && human.count !== '0 of 11', human.count);
  await page.keyboard.press('r'); await Q(6); check('one press of R only asks', (await now()).playing); await page.keyboard.press('r'); await Q(6); await page.keyboard.press('r'); await fresh('R twice');

  await page.keyboard.press('Enter'); await Q(30); check('a long fall shows the card', await drop());
  await page.keyboard.press('Enter'); await Q(30); await page.waitForTimeout(900); const again = await now(); check('Enter on the card plays on at once', again.playing && !again.title && !again.card);
  await drop(); await page.click('#fresh'); await fresh('Start over on the card');

  await page.click('#who-jay'); await Q(60); await page.click('#enter'); await Q(40, { y: 1 }); await page.evaluate(() => { document.getElementById('again').hidden = false; }); await page.click('#again'); await fresh('the button at the top left'); await close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
