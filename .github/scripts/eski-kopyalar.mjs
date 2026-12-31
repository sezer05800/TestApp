// Vercel'deki testapp projesinde en yeni 10 yayın kopyasını tutar, gerisini siler.
// Silinmeyenler: şu an yayında olan kopya, kendi alan adı bağlı kopyalar, süren yayınlar, son 24 saatin önizlemeleri.
const API = process.env.VERCEL_API || 'https://api.vercel.com';
const TOKEN = process.env.VERCEL_TOKEN;
const PROJECT = 'testapp';
const KEEP = 10;
const DOMAINS = ['loungedup.com', 'testapp.couchedup.com'];
const DRY = process.env.DRY_RUN === 'true';
const DAY = 24 * 60 * 60 * 1000;

if (!TOKEN) throw new Error('VERCEL_TOKEN gizli anahtarı eklenmemiş.');

async function call(method, path) {
  for (let i = 0; ; i++) {
    const r = await fetch(API + path, { method, headers: { Authorization: `Bearer ${TOKEN}` } });
    if (r.ok) return r.json();
    if ((r.status === 429 || r.status >= 500) && i < 4) {
      await new Promise(ok => setTimeout(ok, 5000 * 2 ** i));
      continue;
    }
    const body = await r.json().catch(() => ({}));
    const e = new Error(`${method} ${path.split('?')[0]}: ${r.status} ${body.error?.code || ''}`);
    e.status = r.status;
    throw e;
  }
}

// Yayındaki kopya kesin bilinmeden hiçbir şey silinmez.
const live = new Set();
let projectId;
for (const d of DOMAINS) {
  const dep = await call('GET', `/v13/deployments/${d}`);
  const id = dep.id || dep.uid;
  if (!id || dep.name !== PROJECT) throw new Error(`${d} beklenen projeyi göstermiyor, silme yapılmadı.`);
  live.add(id);
  projectId = dep.projectId || projectId;
}
if (!projectId) throw new Error('Proje kimliği okunamadı, silme yapılmadı.');

const all = [];
let until = '';
do {
  const page = await call('GET', `/v7/deployments?projectId=${projectId}&limit=100${until}`);
  all.push(...page.deployments);
  until = page.pagination?.next ? `&until=${page.pagination.next}` : '';
} while (until);

const time = d => Number(d.created ?? d.createdAt);
const state = d => d.state || d.readyState;
if (all.some(d => !d.uid || !time(d) || d.projectId !== projectId)) throw new Error('Beklenmeyen liste, silme yapılmadı.');
if (![...live].every(id => all.some(d => d.uid === id))) throw new Error('Yayındaki kopya listede yok, silme yapılmadı.');
all.sort((a, b) => time(b) - time(a));

const keep = new Set([...live, ...all.filter(d => d.target === 'production' && state(d) === 'READY').slice(0, KEEP).map(d => d.uid)]);
const old = all.filter(d => !keep.has(d.uid)
  && ['READY', 'ERROR', 'CANCELED'].includes(state(d))
  && (d.target === 'production' || Date.now() - time(d) > DAY));

let deleted = 0, failed = 0;
for (const d of old) {
  try {
    const { aliases } = await call('GET', `/v2/deployments/${d.uid}/aliases`);
    if (aliases.some(a => !a.alias.endsWith('.vercel.app'))) { console.log(`Alan adı bağlı, tutuldu: ${d.uid}`); continue; }
    if (!DRY) await call('DELETE', `/v13/deployments/${d.uid}`);
    deleted++;
    console.log(`${DRY ? 'Silinecek' : 'Silindi'}: ${d.uid} ${new Date(time(d)).toISOString()} ${d.target || 'önizleme'}`);
  } catch (e) {
    if (e.status === 404) continue; // zaten silinmiş
    if (e.status === 401 || e.status === 403) throw e;
    failed++;
    console.log(e.message);
  }
}
console.log(`Toplam ${all.length} kopya vardı, ${deleted} ${DRY ? 'silinecek' : 'silindi'}, ${all.length - deleted} kaldı.`);
if (failed) process.exitCode = 1;
