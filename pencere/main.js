// Window capture check: does capturing another window take the renderer down?
const { app, BrowserWindow, desktopCapturer, session, ipcMain } = require('electron');
const flags = process.env.FLAGS || ''; if (flags) app.commandLine.appendSwitch('enable-features', flags);
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
let pick = null, w, gone = null; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
app.on('child-process-gone', (_e, d) => console.log('CHILD GONE', JSON.stringify(d)));
app.whenReady().then(async () => {
  session.defaultSession.setDisplayMediaRequestHandler((req, cb) => cb({ video: pick, ...(req.audioRequested ? { audio: 'loopback' } : {}) }));
  const open = async () => { w = new BrowserWindow({ width: 900, height: 600, x: 0, y: 0, webPreferences: { nodeIntegration: false, backgroundThrottling: false } }); w.webContents.on('render-process-gone', (_e, d) => { gone = d; }); w.webContents.on('console-message', (e) => console.log('   page:', e.message)); await w.loadFile('page.html'); };
  await open();
  const cases = []; for (const audio of [false, true]) for (const [W, H, frame] of [[800, 600, true], [801, 601, true], [1003, 707, true], [799, 555, false], [640, 480, false], [1, 1, 'min']]) cases.push({ audio, W, H, frame });
  for (const c of cases) {
    const t = new BrowserWindow({ width: Math.max(300, c.W), height: Math.max(300, c.H), x: 40, y: 40, frame: c.frame !== false, title: 'target', backgroundColor: '#224466' }); await t.loadURL('data:text/html,<title>target</title><body style="background:linear-gradient(red,blue)"><h1 id=x>0</h1><script>setInterval(()=>x.textContent=Date.now(),16)</script>'); await wait(700);
    if (c.frame === 'min') { t.minimize(); await wait(500); }
    const list = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 0, height: 0 } }), s = list.find((x) => x.id === t.getMediaSourceId()) || { id: t.getMediaSourceId(), name: 'target' }; pick = { id: s.id, name: s.name }; gone = null;
    const run = w.webContents.executeJavaScript(`go(${JSON.stringify(c)})`, true).catch((e) => 'ERR ' + e.message);
    let r = await Promise.race([run, (async () => { while (!gone) await wait(100); return 'RENDERER GONE ' + JSON.stringify(gone); })(), wait(25000).then(() => 'TIMEOUT')]);
    if (!gone && c.frame !== 'min') { t.setSize(c.W + 57, c.H + 33); await wait(1500); t.minimize(); await wait(1500); t.restore(); await wait(1500); if (gone) r += ' | gone after resize ' + JSON.stringify(gone); }
    if (!gone) { t.destroy(); await wait(1000); await w.webContents.executeJavaScript('end()').catch(() => {}); if (gone) r += ' | gone after close ' + JSON.stringify(gone); }
    console.log(JSON.stringify(c), '=>', r); if (gone) { if (!t.isDestroyed()) t.destroy(); w.destroy(); await open(); }
  }
  console.log('DONE'); app.exit(0);
});
app.on('window-all-closed', () => {});
