/* Lullock browser playtest: drives the installed headless Chromium over CDP,
   takes the four real-render screenshots and asserts the session works.
   Usage: node tools/browser.mjs [--shots-only] [--assert-only]
   Screenshots land in screenshots/ (1280x720 PNG). */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1187/chrome-linux/chrome';
const PORT = 8080;
const DEBUG_PORT = 9333;
const SHOTS = [
  { name: '1-start.png', query: '?shot=start&seed=7' },
  { name: '2-mid.png', query: '?shot=mid&seed=7' },
  { name: '3-dim.png', query: '?shot=dim&seed=7' },
  { name: '4-breathe.png', query: '?shot=breathe&seed=7' }
];

const failures = [];
const notes = [];
function check(name, ok, detail) {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  if (!ok) failures.push(name);
}

async function getJson(path, method = 'GET') {
  const res = await fetch('http://127.0.0.1:' + DEBUG_PORT + path, { method });
  return res.json();
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.ready = new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = rej;
    });
    this.ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id != null && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(JSON.stringify(msg.error)));
        else res(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    };
  }
  async send(method, params) {
    await this.ready;
    const id = ++this.id;
    const p = new Promise((res, rej) => this.pending.set(id, { res, rej }));
    this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    return p;
  }
  async eval(expr, awaitPromise = false) {
    const r = await this.send('Runtime.evaluate', {
      expression: expr, returnByValue: true, awaitPromise
    });
    if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
    return r.result.value;
  }
  async waitFor(fn, timeoutMs = 15000, label = 'condition') {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      try {
        if (await fn()) return true;
      } catch (e) { /* page not ready yet */ }
      await sleep(150);
    }
    throw new Error('timeout waiting for ' + label);
  }
}

async function main() {
  const onlyShots = process.argv.includes('--shots-only');
  const onlyAssert = process.argv.includes('--assert-only');

  const server = spawn('node', ['serve.ts', '--port', String(PORT)], {
    cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore'
  });
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    '--window-size=1280,720', '--hide-scrollbars',
    '--remote-debugging-port=' + DEBUG_PORT,
    '--user-data-dir=/tmp/lullock-chrome-profile',
    'about:blank'
  ], { stdio: 'ignore' });

  const cleanup = () => { try { chrome.kill('SIGKILL'); } catch (e) {} try { server.kill('SIGKILL'); } catch (e) {} };
  process.on('exit', cleanup);

  try {
    // Wait for Chrome's debug port instead of assuming a fixed startup time.
    let version = null;
    for (let i = 0; i < 30 && !version; i++) {
      await sleep(500);
      try { version = await getJson('/json/version'); } catch (e) { /* not up yet */ }
    }
    if (!version) throw new Error('Chrome debug port never came up');
    const { webSocketDebuggerUrl } = version;
    const browser = new CDP(webSocketDebuggerUrl);
    await browser.ready;
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const { webSocketDebuggerUrl: wsUrl } = await getJson('/json/list').then(
      (list) => list.find((t) => t.id === targetId));
    const page = new CDP(wsUrl);
    await page.ready;
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Log.enable');
    await page.send('Network.enable');
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 720, deviceScaleFactor: 1, mobile: false
    });

    const consoleErrors = [];
    const failedRequests = [];
    const origPush = page.events.push.bind(page.events);
    // Poll events after each step instead of streaming; helper below reads them.
    const drainEvents = () => {
      for (const ev of page.events) {
        if (ev.method === 'Runtime.exceptionThrown') {
          consoleErrors.push(JSON.stringify(ev.params.exceptionDetails).slice(0, 300));
        }
        if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') {
          consoleErrors.push(ev.params.entry.text.slice(0, 300));
        }
        if (ev.method === 'Network.loadingFailed') {
          failedRequests.push(ev.params.errorText);
        }
      }
      page.events.length = 0;
    };

    async function goto(query) {
      await page.send('Page.navigate', { url: 'http://localhost:' + PORT + '/' + query });
      await page.waitFor(async () => await page.eval('window.__shotReady === true'), 15000, '__shotReady for ' + query);
      await sleep(250);
      drainEvents();
    }

    async function shot(name, query) {
      await goto(query);
      const img = await page.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(new URL('../screenshots/' + name, import.meta.url).pathname, Buffer.from(img.data, 'base64'));
      console.log('shot ' + name + ' saved');
    }

    if (!onlyAssert) {
      for (const s of SHOTS) await shot(s.name, s.query);
    }

    if (!onlyShots) {
      // --- Interactive assertions on a fresh night ---
      await goto('?seed=7');
      let st = await page.eval('window.__lullock.state()');
      check('start: 0 locked, phase playing', st.locked === 0 && st.phase === 'playing', JSON.stringify(st));

      // Real drag on the dial: press at angle 0, sweep 24 degrees clockwise.
      const cx = 640, cy = 372, r = 208;
      const pt = (deg) => {
        const a = deg * Math.PI / 180;
        return { x: Math.round(cx + Math.cos(a) * r), y: Math.round(cy + Math.sin(a) * r) };
      };
      const p0 = pt(0);
      await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p0.x, y: p0.y, button: 'left', clickCount: 1 });
      for (let d = 2; d <= 24; d += 2) {
        const p = pt(d);
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y, button: 'left' });
        await sleep(30);
      }
      const p1 = pt(24);
      await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p1.x, y: p1.y, button: 'left', clickCount: 1 });
      await sleep(400);
      st = await page.eval('window.__lullock.state()');
      check('drag turns the dial', st.ringAngle > 5, 'ringAngle=' + st.ringAngle);

      // Play the whole session through the same turn path a drag uses.
      const played = await page.eval(`(() => {
        let guard = 0;
        while (window.__lullock.state().locked < 12 && guard < 800) {
          window.__lullock.turn(0.5);
          guard++;
        }
        return { state: window.__lullock.state(), guard };
      })()`);
      check('all 12 petals settle by turning', played.state.locked === 12, 'locked=' + played.state.locked + ' guard=' + played.guard);
      // Dimming is smoothed on purpose (no sudden jump in light): give it
      // a few real seconds to catch up with the locks, then check it.
      await sleep(3500);
      const dimmed = await page.eval('window.__lullock.state()');
      check('dim rises as petals settle', dimmed.dim > 0.9, 'dim=' + dimmed.dim);
      check('breathing cue begins after last petal', played.state.phase === 'breathing', 'phase=' + played.state.phase);

      // Let the breathing cue run: a full breath is 10 s; the circle must move.
      const br1 = await page.eval('LL.breath.state()');
      await sleep(2500);
      const br2 = await page.eval('LL.breath.state()');
      check('breathing cue progresses', br1.phase !== br2.phase || Math.abs(br1.t - br2.t) > 0.2,
        'breath ' + br1.phase + ' ' + br1.t.toFixed(2) + ' -> ' + br2.phase + ' ' + br2.t.toFixed(2));

      // Good night after three breaths (30 s total): fast-forward via the cue clock.
      await page.eval('LL.breath.elapsed = 29.5');
      await sleep(1200);
      const end = await page.eval('window.__lullock.state()');
      check('good night after three breaths', end.phase === 'goodnight', 'phase=' + end.phase);

      // Restart from the end screen.
      await page.eval('LL.game.restart()');
      await sleep(300);
      const re = await page.eval('window.__lullock.state()');
      check('restart begins a new night', re.phase === 'playing' && re.locked === 0, JSON.stringify(re));

      drainEvents();
      check('no console errors', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));
      check('no failed requests', failedRequests.length === 0, failedRequests.join(' | ').slice(0, 200));
    }

    console.log(failures.length === 0 ? 'ALL CHECKS PASSED' : 'FAILURES: ' + failures.join(', '));
    process.exitCode = failures.length === 0 ? 0 : 1;
  } finally {
    cleanup();
  }
}

main().catch((e) => {
  console.error('playtest crashed:', e.message);
  process.exitCode = 2;
});
