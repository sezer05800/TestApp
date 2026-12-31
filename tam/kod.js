'use strict';
// Ekrandaki kısa kodu aynı bilgisayardaki başka bir adrese (127.0.0.2) çevirir; iz ve davet anahtarı aynı kalır.
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', num = (s) => [...s].reduce((n, c) => (n << 5n) | BigInt(ABC.indexOf(c)), 0n), str = (n, l) => { let s = ''; for (; l--; n >>= 5n) s = ABC[Number(n & 31n)] + s; return s; };
module.exports = (code, h = '127.0.0.2') => { const t = code.replace(/-/g, ''), inv = t.length >= 20, len = inv ? 13 : 15, bits = inv ? 33n : 43n, ip = h.split('.').reduce((n, x) => (n << 8n) | BigInt(x), 0n); return str((ip << bits) | (num(t.slice(0, len)) & ((1n << bits) - 1n)), len) + t.slice(len); };
