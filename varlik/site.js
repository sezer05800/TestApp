'use strict';
{
  const $ = (i) => document.getElementById(i), pc = /Windows NT/.test(navigator.userAgent);
  // Windows dışındakilere önce tarayıcı düğmesi gösterilir
  if (!pc) { document.documentElement.classList.add('pcdegil'); if ($('uyum')) $('uyum').textContent = 'Bu cihazda tarayıcıda açılır, uygulama yalnızca Windows için. Kayıt şimdilik davet koduyla.'; }
  const pen = document.querySelector('#ornek .pen');
  for (const b of document.querySelectorAll('.temalar button')) b.onclick = () => { pen.dataset.theme = b.dataset.t; for (const x of document.querySelectorAll('.temalar button')) x.setAttribute('aria-pressed', String(x === b)); };
  const m = $('menu'); if (m) m.onclick = (e) => { if (e.target.closest('a')) m.open = false; };
  if ($('dl')) (async () => {
    try {
      const r = await fetch('/latest.json', { cache: 'no-store' }); if (!r.ok) throw 0;
      const i = JSON.parse((await r.json()).payload).installer; if (!i || !/^https:\/\//.test(i.url)) throw 0;
      $('dl').href = i.url; $('sha').textContent = i.sha256; const size = `${Math.round(i.size / 1e6)} MB, Windows 10 ve 11 (64 bit)`; $('meta').textContent = size;
      if (location.hash === '#basla') { history.replaceState(null, '', location.pathname); if (pc) { $('meta').textContent = `İndirme başladı, ${size}. Başlamadıysa düğmeye bas.`; location.assign(i.url); } }
    } catch { $('meta').textContent = 'Dosya bilgisi alınamadı, indirme yine de çalışabilir.'; }
  })();
}
