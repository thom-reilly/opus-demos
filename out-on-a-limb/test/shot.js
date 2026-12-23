// Takes pictures. node test/shot.js OUT.jpg "code to run first" [width] [height]
// The code runs in the page. window.squirrel is the game, Q(30, { y: 1 }) skips a second ahead with "forward" held. Example, the wood as a person sees it:
//   node test/shot.js human.jpg "BE('human'); squirrel.enter(); Q(40, { y: 1 })"
const { open } = require('./page.js');
(async () => {
  const [, , out = 'shot.jpg', code = '', width = 1280, height = 720] = process.argv, { page, close } = await open({ width: +width, height: +height, shadows: 4096 });
  const said = await page.evaluate(async (c) => { Q(20); const r = await eval(`(async () => { ${c} })()`); DRAW(); return r; }, code);
  if (said !== undefined) console.log(JSON.stringify(said));
  await page.waitForTimeout(800); await page.evaluate(() => DRAW());
  await page.screenshot({ path: out, type: 'jpeg', quality: 92 }); console.log('saved', out); await close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
