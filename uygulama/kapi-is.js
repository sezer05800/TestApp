'use strict';
// Ses algılama: mikrofon yalnızca konuşurken açılır. 1. giriş mikrofonun kendisi, 2. giriş aynı sesin gürültüsü silinmiş hâli (GTCRN).
// Karar temiz sesten verilir: klavye, fare, fan silinince geriye bir şey kalmaz, konuşma ise neredeyse aynı kalır. Uzaktaki sesler (televizyon, yan oda) kişinin kendi sesinden belirgin kısık olduğu için geçmez.
const LAG = 1528, HOLD = .6, dB = (e) => 10 * Math.log10(e + 1e-10);
class Gate {
  constructor(rate) { this.rate = rate; this.look = Math.round(rate * .02); this.ring = [0, 1].map(() => new Float32Array(8192)); this.at = 0; this.raw = this.clean = this.raw2 = this.clean2 = 0; this.level = -100; this.ref = -30; this.open = false; this.left = 0; this.gain = 0; this.mode = 'auto'; this.gate = 0; this.strong = false; }
  set(o) { Object.assign(this, o); }
  /** Bir ses parçası. clean yoksa (engelleme kapalı) yalnızca elle ayarlanan eşik çalışır. */
  run(raw, clean, out) {
    // Engelleme hiç yüklenemezse çıkışı tam sıfır kalır; kişi sessiz kalmasın diye ses doğrudan gider.
    if (clean && this.raw > 1e-8 && clean.every((x) => !x)) this.lost = (this.lost || 0) + out.length; else if (clean) this.lost = 0; if (this.lost > 3 * this.rate) clean = null;
    const n = out.length, [a, b] = this.ring, M = 8191, lag = clean ? LAG : 0, k = 1 - Math.exp(-1 / (this.rate * .008)), k2 = 1 - Math.exp(-n / (this.rate * .025)); let sr = 0, sc = 0, r = this.raw, c = this.clean, w = this.at;
    for (let i = 0; i < n; i++, w++) { const x = raw ? raw[i] : 0; a[w & M] = x; const y = clean ? clean[i] : x; b[w & M] = y; const z = a[(w - lag) & M]; r += k * (z * z - r); c += k * (y * y - c); sr += z * z; sc += y * y; }
    this.raw = r; this.clean = c; this.raw2 += k2 * (sr / n - this.raw2); this.clean2 += k2 * (sc / n - this.clean2); const cl = dB(c), strong = this.strong && !!clean, used = strong ? cl : dB(r); this.level = used; let hit;
    if (this.mode === 'off' || (this.mode === 'auto' && !clean)) hit = true;
    else if (this.mode === 'manual') hit = used >= this.gate;
    else {
      // Konuşma temizlenince neredeyse hiç kısılmaz (gürültülü odada bile çoğu an 4 dB'den az), klavye ve fandan kalan artık ise en az 6 dB kısıktır.
      // Mikrofonun otomatik kazancı sessizlikte gürültüyü çok yükselttiği için yalnız düzeye bakmak yetmez.
      const talk = cl > -56 && dB(this.clean2) > dB(this.raw2) - (this.open ? 10 : 4), top = this.ref - 15; // ref: konuşanın düzeyi. Üst sınırı düşük tutulur: bir kez bağıran kişinin sonraki alçak sözleri kesilmesin.
      if (talk && cl > this.ref) this.ref = Math.min(-27, this.ref + (cl - this.ref) * .02); else if (talk) this.ref = Math.max(-36, this.ref - .2 * n / this.rate);
      hit = talk && cl > (this.open ? top - 10 : top);
    }
    if (hit) this.left = (this.mode === 'manual' ? .32 : HOLD) * this.rate; else this.left -= n; this.open = this.left > 0;
    const src = strong ? b : a, back = this.look + (strong ? 0 : lag), to = this.open ? 1 : 0, s = 1 - Math.exp(-1 / (this.rate * (this.open ? .003 : .04))); let g = this.gain, p = this.at - back;
    for (let i = 0; i < n; i++, p++) { g += s * (to - g); out[i] = src[p & M] * g; } this.gain = g < 1e-4 && !to ? 0 : g; this.at = w & 0x3fffffff;
  }
}
if (typeof registerProcessor === 'function') registerProcessor('kapi', class extends AudioWorkletProcessor {
  constructor(o) { super(); this.g = new Gate(sampleRate); this.g.set(o.processorOptions); this.two = o.numberOfInputs > 1; this.n = 0; this.port.onmessage = ({ data }) => { if (data === 'kapat') this.end = true; else this.g.set(data); }; }
  process([raw, clean], [[out]]) { if (this.end) return false; this.g.run(raw[0], this.two ? clean[0] || out : null, out); if (++this.n % 12 === 0) this.port.postMessage([this.g.level, this.g.open, this.g.ref]); return true; }
}); else module.exports = { Gate, LAG };
