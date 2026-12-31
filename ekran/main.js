// Ekran yakalama kendiliğinden kapanıyor mu? Üç açılış ayarıyla: hareketli ve duran ekran, sesli ve sessiz.
const { app, BrowserWindow, desktopCapturer, session } = require('electron'); const flags = process.env.FLAGS || '', off = process.env.OFF || ''; if (flags) app.commandLine.appendSwitch('enable-features', flags); if (off) app.commandLine.appendSwitch('disable-features', off); app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
const durum = (n) => { const g = app.getGPUFeatureStatus(); console.log('KART', n, g.gpu_compositing, g.video_encode, g.rasterization, g.webgl); }; app.on('gpu-info-update', () => durum('gpu-info-update')); setTimeout(() => durum('hazir oncesi'), 0);
let pick = null; const wait = (ms) => new Promise((r) => setTimeout(r, ms)); app.on('child-process-gone', (_e, d) => console.log('COCUK GITTI', JSON.stringify(d)));
app.whenReady().then(async () => { durum('hazir'); for (const n of [1, 3, 10]) setTimeout(() => durum(n + ' sn'), n * 1000);
  console.log('chrome', process.versions.chrome, 'electron', process.versions.electron, 'flags', flags, 'off', off); session.defaultSession.setDisplayMediaRequestHandler((_r, cb) => cb({ video: pick }));
  const w = new BrowserWindow({ width: 500, height: 400, x: 0, y: 0, webPreferences: { backgroundThrottling: false } }); w.webContents.on('render-process-gone', (_e, d) => console.log('SAYFA GITTI', JSON.stringify(d))); await w.loadFile('page.html');
  const t = new BrowserWindow({ width: 400, height: 300, x: 560, y: 60 }); await t.loadURL('data:text/html,<title>hedef</title><body style="background:linear-gradient(red,blue)"><h1 id=x>0</h1>'); await wait(1500);
  for (const [kind, move] of [['screen', true], ['window', true]]) {
    await t.webContents.executeJavaScript(`clearInterval(window.i); ${move ? 'window.i=setInterval(()=>x.textContent=Date.now(),16)' : ''};0`); const l = await desktopCapturer.getSources({ types: [kind], thumbnailSize: { width: 0, height: 0 } }), s = kind === 'screen' ? l[0] : l.find((x) => x.id === t.getMediaSourceId()) || l[0]; pick = { id: s.id, name: s.name };
    const r = await Promise.race([w.webContents.executeJavaScript('go()', true).catch((e) => 'HATA ' + e.message), wait(20000).then(() => 'ZAMAN ASIMI')]); console.log('SONUC', kind, move ? 'hareketli' : 'duran', JSON.stringify(r)); await wait(500);
  }
  console.log('BITTI'); app.exit(0);
});
