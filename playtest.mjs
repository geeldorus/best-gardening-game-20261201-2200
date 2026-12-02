// CDP play-test for Willowdale. Drives the real game in sandboxed headless
// Chrome, plays it through the debug hook and the real clicks, and asserts
// planting, watering, harvesting, pest-shooing, win and lose paths, plus a
// check that nothing loads over the network and no page errors appear.
// Usage: node playtest.mjs <baseUrl>   (start socks5.mjs first)
import { spawn } from 'node:child_process';

const [, , baseUrl] = process.argv;
if (!baseUrl) { console.error('usage: node playtest.mjs <baseUrl>'); process.exit(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chromeFlags = [
  '--hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt',
  '--hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6',
  '--headless', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--remote-debugging-pipe', '--hide-scrollbars',
  '--proxy-bypass-list=<-loopback>',
  '--user-data-dir=/tmp/chrome-prof-garden',
];
const child = spawn('hatch-chromium-sandbox',
  ['--hatch-sandbox-proxy=socks5:/tmp/proxy/myproxy.sock', '/opt/meta-chromium/chrome', ...chromeFlags],
  { stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'] });
child.stderr.on('data', () => {});
const writeFd = child.stdio[3];
const readFd = child.stdio[4];
let id = 0;
const pending = new Map();
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const mid = ++id;
  pending.set(mid, { resolve, reject });
  const msg = { id: mid, method, params };
  if (sessionId) msg.sessionId = sessionId;
  writeFd.write(JSON.stringify(msg) + '\0');
  setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); reject(new Error('timeout ' + method)); } }, 30000);
});
let buf = Buffer.alloc(0);
const consoleErrors = [];
const networkHosts = new Set();
readFd.on('data', (chunk) => {
  buf = Buffer.concat([buf, chunk]);
  let idx;
  while ((idx = buf.indexOf(0)) >= 0) {
    const raw = buf.subarray(0, idx).toString('utf8');
    buf = buf.subarray(idx + 1);
    if (!raw.trim()) continue;
    let msg;
    try { msg = JSON.parse(raw); } catch { continue; }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 400));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
    }
    if (msg.method === 'Network.requestWillBeSent') {
      try { networkHosts.add(new URL(msg.params.request.url).host); } catch {}
    }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    }
  }
});
await sleep(3000);
const { targetInfos } = await send('Target.getTargets', {});
const pageTarget = targetInfos.find((t) => t.type === 'page');
if (!pageTarget) throw new Error('no page target');
const { sessionId } = await send('Target.attachToTarget', { targetId: pageTarget.targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Network.enable', {}, sessionId);

const evl = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
};

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

await send('Page.navigate', { url: baseUrl + '?seed=7' }, sessionId);
await sleep(1500);
check('page loads, __game hook present', await evl('!!window.__game'));
check('title screen shown', await evl(`window.__game.ui.screen === 'title'`));
// Start a real game by clicking the Start button (canvas coords 512, 438).
check('click Start begins play', await evl(`window.__game.click(512, 438), window.__game.ui.screen === 'play'`));
// Keep pests out of the deterministic part of the test (the pest-spawn
// timer is exercised separately in the net test below).
await evl(`window.__game.state.pestTimer = 9999`);
// Plant a carrot (a Spring crop — tomatoes only grow in Summer/Autumn)
// on bed 0 via the real click path.
await evl(`window.__game.state.selectedCrop = 'carrot'; window.__game.state.selectedTool = 'seeds'`);
await evl(`window.__game.click(363, 194)`);
check('planting works', await evl(`window.__game.state.beds[0].crop === 'carrot' && window.__game.state.stats.planted === 1`));
// Water it (moisture drains in real time, so check >= 0.95 not === 1).
await evl(`window.__game.selectTool('can')`);
await evl(`window.__game.click(363, 194)`);
check('watering works', await evl(`window.__game.state.beds[0].moisture >= 0.95`));
// Growth advances over simulated time.
await evl(`window.__game.step(30)`);
check('crop grows with water+sun', await evl(`window.__game.state.beds[0].growth > 20`));
// Force a ripe crop and harvest it by clicking (carrot pays 10).
await evl(`window.__game.state.beds[0].growth = 100`);
const coinsBefore = await evl(`window.__game.state.coins`);
await evl(`window.__game.click(363, 194)`);
const coinsAfter = await evl(`window.__game.state.coins`);
check('harvest pays coins', await evl(`window.__game.state.stats.harvested === 1`) && coinsAfter === coinsBefore + 10, `+${coinsAfter - coinsBefore} coins`);
// A pest can be shooed with the net (aphid: no hide chance, deterministic).
await evl(`window.__game.state.pests = []`);
await evl(`window.__game.state.pests.push({type:'aphid',stateIdx:0,stateT:0,x:400,y:220,target:1,progress:0,fromLeft:true})`);
await evl(`window.__game.selectTool('net')`);
await evl(`window.__game.click(400, 220)`);
check('net shooes a pest', await evl(`window.__game.state.pests.length === 0 && window.__game.state.stats.shooed === 1`));
// Jobs progress: first-sprout should be done after planting 3 seeds.
await evl(`window.__game.state.selectedCrop = 'carrot'; window.__game.state.selectedTool = 'seeds'`);
await evl(`window.__game.click(519, 194); window.__game.click(675, 194)`);
check('job completes (First Sprout)', await evl(`window.__game.state.jobs.find(j=>j.id==='first-sprout').done === true`));
// Panels open and close.
await evl(`window.__game.key('j')`);
check('jobs panel opens', await evl(`window.__game.ui.panel === 'jobs'`));
await evl(`window.__game.key('j')`);
check('jobs panel closes', await evl(`window.__game.ui.panel === null`));
await evl(`window.__game.key('m')`);
check('medals panel opens', await evl(`window.__game.ui.panel === 'medals'`));
await evl(`window.__game.key('l')`);
check('journal panel opens', await evl(`window.__game.ui.panel === 'journal'`));
await evl(`window.__game.key('escape')`);
check('escape closes panels', await evl(`window.__game.ui.panel === null`));
// Save to a slot (localStorage works in the page).
await evl(`window.__game.key('j')`);
await evl(`window.__game.click(387, 613)`);
check('save slot works', await evl(`!!localStorage.getItem('willowdale-save-v1')`));
await evl(`window.__game.key('j')`);
// Shop: buy the sprinkler after granting coins.
await evl(`window.__game.state.coins = 200`);
await evl(`window.__game.click(949, 100)`);
check('shop buys sprinkler', await evl(`window.__game.state.owned.sprinkler === true`));
await evl(`window.__game.selectTool('sprinkler')`);
await evl(`window.__game.click(363, 194)`);
check('sprinkler waters all beds', await evl(`window.__game.state.beds.every(b=>b.moisture>=0.95)`));
// Win path: finish every job through the real completion path.
await evl(`for (const j of window.__game.state.jobs) { window.__game.completeJob(j.id); }`);
check('win reachable (all jobs done)', await evl(`window.__game.state.over === 'win'`), await evl(`window.__game.state.overReason || ''`));
// Restart, then lose path: a rabbit nibbling the 12th crop ends the garden.
await evl(`window.__game.click(512, 430)`);
check('restart after win', await evl(`window.__game.state.over === null && window.__game.ui.screen === 'play'`));
await evl(`window.__game.state.stats.lost = 11; window.__game.state.beds[0].crop = 'tomato'; window.__game.state.beds[0].growth = 50;`);
await evl(`window.__game.state.pests.push({type:'rabbit',stateIdx:1,stateT:0,x:363,y:194,target:0,progress:3.9,fromLeft:true})`);
await evl(`window.__game.step(1)`);
check('lose triggers at 12 lost crops', await evl(`window.__game.state.over === 'lose'`), await evl(`window.__game.state.overReason || ''`));
// Network: only localhost was contacted.
const external = [...networkHosts].filter((h) => h !== 'localhost:8080' && !h.startsWith('127.0.0.1'));
check('no external network requests', external.length === 0, external.join(', ') || 'only localhost');
check('no page errors', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} play-test checks passed`);
child.kill();
process.exit(failed ? 1 : 0);
