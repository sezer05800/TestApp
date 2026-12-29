// Sayfa yalnızca loungedup.com'da çalışır; aynı dosyalar eski indirme adresinde de çıktığı için oradan buraya yollanır.
if (location.hostname === 'testapp.couchedup.com') location.replace('https://loungedup.com/giris' + location.search + location.hash);
// Uygulamadan gelen isteğin kimliği adres çubuğunda durmaz: sayfa çizilmeden bu sekmenin geçmiş kaydına taşınır, yenileyince de oradan okunur.
else if (/[?&]authorization_id=/.test(location.search)) history.replaceState({ istek: new URLSearchParams(location.search).get('authorization_id') }, '', location.pathname);
// Site yayınlanırken build/make-site.js package.json'daki giris değerleriyle doldurur. Anahtar herkese açık türdendir (publishable).
window.HESAP = { url: 'https://oeaspgluouipnkiiitxq.supabase.co', key: 'sb_publishable_ZvUSIzfsWaUkTu2tbkVbtQ_lWjUsEkA', web: 'https://loungedup.com/uygulama#giris' };
