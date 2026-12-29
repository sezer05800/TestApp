// Sayfa yalnızca loungedup.com'da çalışır; aynı dosyalar eski indirme adresinde de çıktığı için oradan buraya yollanır.
if (location.hostname === 'testapp.couchedup.com') location.replace('https://loungedup.com/giris' + location.search + location.hash);
// Site yayınlanırken build/make-site.js package.json'daki giris değerleriyle doldurur. Anahtar herkese açık türdendir (publishable).
window.HESAP = { url: 'https://oeaspgluouipnkiiitxq.supabase.co', key: 'sb_publishable_ZvUSIzfsWaUkTu2tbkVbtQ_lWjUsEkA', web: 'https://loungedup.com/uygulama#giris' };
