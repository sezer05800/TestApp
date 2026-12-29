'use strict';
{
  const $ = (i) => document.getElementById(i), pc = /Windows NT/.test(navigator.userAgent);
  // Windows dışındakilere önce tarayıcı düğmesi gösterilir
  if (!pc) { document.documentElement.classList.add('pcdegil'); if ($('uyum')) $('uyum').textContent = 'Bu cihazda tarayıcıda açılır, uygulama yalnızca Windows için.'; }
  const pen = document.querySelector('#ornek .pen');
  for (const b of document.querySelectorAll('.temalar button')) b.onclick = () => { pen.dataset.theme = b.dataset.t; for (const x of document.querySelectorAll('.temalar button')) x.setAttribute('aria-pressed', String(x === b)); };
  const m = $('menu'); if (m) m.onclick = (e) => { if (e.target.closest('a')) m.open = false; };
  const f = $('iste'); if (f) f.onsubmit = async (e) => {
    e.preventDefault(); const b = f.querySelector('button'), mail = $('i-mail'), say = (t) => { $('i-mesaj').textContent = t; }; if (b.disabled) return; say(''); mail.removeAttribute('aria-invalid');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) { mail.setAttribute('aria-invalid', 'true'); say('Geçerli bir e-posta adresi yaz.'); return mail.focus(); }
    b.disabled = true; b.textContent = 'Gönderiliyor…';
    try {
      const r = await fetch(f.dataset.to, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'omit', body: JSON.stringify({ mail: mail.value, note: $('i-not').value, site: $('i-site').value }), signal: AbortSignal.timeout(15000) });
      if (r.ok) { f.hidden = true; $('tamam').hidden = false; return $('tamam').querySelector('h2').focus(); }
      const why = (await r.json().catch(() => ({}))).error; if (r.status === 400) mail.setAttribute('aria-invalid', 'true'); say(why || 'İsteğin gönderilemedi. Biraz sonra yeniden dene.');
    } catch { say('İsteğin gönderilemedi. Bağlantını kontrol edip yeniden dene.'); }
    b.disabled = false; b.textContent = 'Davet kodu iste';
  };
  if (f) $('i-mail').oninput = () => { $('i-mail').removeAttribute('aria-invalid'); $('i-mesaj').textContent = ''; };
  if ($('dl')) (async () => {
    try {
      const r = await fetch('/latest.json', { cache: 'no-store' }); if (!r.ok) throw 0;
      const i = JSON.parse((await r.json()).payload).installer; if (!i || !/^https:\/\//.test(i.url)) throw 0;
      $('dl').href = i.url; $('sha').textContent = i.sha256; const size = `${Math.round(i.size / 1e6)} MB, Windows 10 ve 11 (64 bit)`; $('meta').textContent = size;
      if (location.hash === '#basla') { history.replaceState(null, '', location.pathname); if (pc) { $('meta').textContent = `İndirme başladı, ${size}. Başlamadıysa düğmeye bas.`; location.assign(i.url); } }
    } catch { $('meta').textContent = 'Dosya bilgisi alınamadı, indirme yine de çalışabilir.'; }
  })();
}
