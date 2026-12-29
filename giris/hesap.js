// loungedup.com/giris. ?authorization_id=... uygulamadan gelen istek (config.js adresten kaldırır); #hesap hesap sayfası; ikisi de yoksa girişten sonra web sürümü açılır.
(function () {
  var RULES = '2026-12-29', MIN = 8, WAIT = 60;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, USERNAME = /^[a-z0-9_.]{3,24}$/, CODE = /^\d{6,10}$/;
  var TEXT = {
    email: 'Geçerli bir e-posta adresi yaz.', password: 'Şifreni yaz.', newPassword: 'En az 8 karakterli bir şifre seç.', weak: 'Bu şifre çok kolay tahmin edilir. Başka bir şifre seç.',
    invite: 'Davet kodunu yaz.', badInvite: 'Bu davet kodu geçmiyor. Yanlış yazılmış, kullanılmış ya da süresi dolmuş olabilir.',
    username: '3-24 karakter kullan: küçük harf, rakam, nokta ya da alt çizgi.', usernameTaken: 'Bu kullanıcı adı alınmış. Başka bir tane dene.', usernameBlocked: 'Bu kullanıcı adına izin verilmiyor. Başka bir ad dene.',
    terms: 'Hesap oluşturmak için kuralları kabul et.', signIn: 'E-posta ya da şifre yanlış.', signUp: 'Hesap oluşturulamadı. Bu e-posta zaten kullanılıyor olabilir.',
    code: 'E-postadaki kodu yaz, yalnızca rakamlardan oluşur.', badCode: 'Bu kod geçmiyor. Yanlış yazılmış ya da süresi dolmuş olabilir.', sentAgain: 'Yeni kod yola çıktı. Eski kod artık geçmez.',
    samePassword: 'Eski şifrenden farklı bir şifre seç.', tooMany: 'Çok fazla deneme yapıldı. Birkaç dakika bekleyip yeniden dene.', failed: 'Olmadı. Biraz sonra yeniden dene.', offline: 'İnternet bağlantını kontrol edip yeniden dene.',
  };
  var api = window.hesap, main = document.querySelector('main'), requestId = null, email = '', opened = false, timer = null, fresh = false;
  var $ = function (id) { return document.getElementById(id); };
  var each = function (s, f) { Array.prototype.forEach.call(main.querySelectorAll(s), f); };
  var put = function (s, t) { each(s, function (e) { e.textContent = t || ''; }); };
  var typed = function (id) { return $(id).value.trim().toLowerCase(); };
  var digits = function (id) { return $(id).value.replace(/\D/g, ''); };

  function clear() { each('.msg', function (e) { e.hidden = true; e.classList.remove('good'); }); each('[aria-invalid]', function (e) { e.removeAttribute('aria-invalid'); }); }
  function show(name) {
    clear(); $('for').hidden = !requestId || ['signin', 'signup', 'code'].indexOf(name) < 0;
    each('[data-view]', function (v) { v.hidden = v.dataset.view !== name; });
    if (name !== 'loading') { window.scrollTo(0, 0); main.querySelector('[data-view="' + name + '"] h1').focus({ preventScroll: true }); }
  }
  function say(key, field, good) {
    clear(); var m = main.querySelector('[data-view]:not([hidden]) .msg'); if (m) { m.textContent = TEXT[key]; m.classList.toggle('good', !!good); m.hidden = false; }
    if (field) { $(field).setAttribute('aria-invalid', 'true'); $(field).focus(); }
  }
  var isOffline = function (e) { return e.name === 'AuthRetryableFetchError' || e instanceof TypeError; };
  var general = function (e, other) { return isOffline(e) ? 'offline' : e.status === 429 ? 'tooMany' : other; };

  /** Kod sayfası; yeni kod düğmesi bir dakika bekletir. */
  function askCode(address) {
    email = address; put('[data-email]', address); $('co-code').value = ''; show('code'); wait();
  }
  function wait() {
    var b = main.querySelector('[data-act=again]'), left = WAIT; clearInterval(timer);
    var tick = function () { b.disabled = left > 0; b.textContent = left > 0 ? 'Yeni kod gönder (' + left + ' sn)' : 'Yeni kod gönder'; if (left-- <= 0) clearInterval(timer); };
    tick(); timer = setInterval(tick, 1000);
  }
  async function loadMe() {
    var me = await api.me(); if (!me) return null;
    var name = me.username || me.email; put('[data-name]', name); put('[data-email]', me.username ? me.email : ''); put('[data-initial]', name.charAt(0).toLocaleUpperCase('tr')); return me;
  }
  async function home() { requestId = null; if (!(await loadMe())) return show('signin'); show('home'); await listApps(); }
  async function listApps() {
    var list = $('apps'), apps = []; try { apps = await api.apps(); } catch (e) { say(general(e, 'failed')); }
    list.textContent = ''; $('no-apps').hidden = apps.length > 0;
    apps.forEach(function (a) {
      var li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
      s.textContent = a.client.name; b.type = 'button'; b.className = 'link'; b.textContent = 'Bağlantıyı kes';
      b.addEventListener('click', function () { run(b, async function () { await api.disconnect(a.client.id); await listApps(); }); }); li.append(s, b); list.appendChild(li);
    });
  }
  function openApp() { api.leave(window.HESAP.web); }
  /** Giriş yapıldı: isteyen uygulamaya, yoksa web sürümüne. */
  async function goOn() {
    if (!requestId && location.hash === '#hesap') return home(); if (!(await loadMe())) return show('signin'); if (!requestId) return openApp(); var r;
    try { r = await api.request(requestId); } catch (e) { if (isOffline(e)) throw e; return show('badrequest'); }
    if (!r.authorization_id) return api.leave(r.redirect_url); // daha önce izin vermiş
    // Şifresini ya da kodunu az önce bu istek için yazan kişiye ikinci kez sorulmaz. Yalnızca bizim uygulamalarımız kayıtlı olabilir.
    if (fresh) return answer(true);
    put('[data-client]', r.client.name); show('consent');
  }
  async function run(button, step) {
    if (button.disabled) return; button.disabled = true;
    try { await step(); } catch (e) { say(general(e, 'failed')); } finally { if (button.dataset.act !== 'again' || !timer) button.disabled = false; }
  }
  var forms = {
    signin: async function () {
      var a = typed('in-email'), p = $('in-password').value; if (!EMAIL.test(a)) return say('email', 'in-email'); if (!p) return say('password', 'in-password');
      try { await api.signIn(a, p); } catch (e) {
        if (e.code !== 'email_not_confirmed') return say(general(e, 'signIn'));
        $('in-password').value = ''; askCode(a); try { await api.again(a); } catch (x) { say(general(x, 'failed')); } return;
      }
      $('in-password').value = ''; fresh = true; await goOn();
    },
    signup: async function () {
      var code = $('up-invite').value.trim().toUpperCase(), name = typed('up-username').replace(/^@+/, ''), a = typed('up-email'), p = $('up-password').value, inside;
      if (code.length < 4) return say('invite', 'up-invite'); if (!USERNAME.test(name)) return say('username', 'up-username'); if (!EMAIL.test(a)) return say('email', 'up-email');
      if (p.length < MIN) return say('newPassword', 'up-password'); if (!$('up-terms').checked) return say('terms', 'up-terms');
      try { inside = await api.signUp(a, p, { invite_code: code, username: name, rules: RULES }); } catch (e) {
        var why = e.message || '';
        if (/username_taken/.test(why)) return say('usernameTaken', 'up-username'); if (/username_blocked/.test(why)) return say('usernameBlocked', 'up-username'); if (/username_invalid/.test(why)) return say('username', 'up-username');
        if (/invite_required/.test(why)) return say('badInvite', 'up-invite'); if (e.code === 'weak_password') return say('weak', 'up-password'); return say(general(e, 'signUp'));
      }
      $('up-password').value = ''; if (inside) { fresh = true; return goOn(); } askCode(a);
    },
    code: async function () {
      var c = digits('co-code'); if (!CODE.test(c)) return say('code', 'co-code');
      try { await api.confirm(email, c); } catch (e) { return say(general(e, 'badCode'), 'co-code'); }
      clearInterval(timer); timer = null; fresh = true; await goOn();
    },
    forgot: async function () {
      var a = typed('fo-email'); if (!EMAIL.test(a)) return say('email', 'fo-email'); await api.sendReset(a);
      email = a; opened = false; $('re-code-field').hidden = false; $('re-code').value = ''; put('[data-email]', a); show('reset');
    },
    reset: async function () {
      var c = digits('re-code'), p = $('re-password').value; if (!opened && !CODE.test(c)) return say('code', 're-code'); if (p.length < MIN) return say('newPassword', 're-password');
      // Kod tek kullanımlıktır: geçtikten sonra şifre beğenilmezse yeniden sorulmaz.
      if (!opened) { try { await api.openReset(email, c); } catch (e) { return say(general(e, 'badCode'), 're-code'); } opened = true; $('re-code-field').hidden = true; }
      try { await api.savePassword(p); } catch (e) { return say(e.code === 'same_password' ? 'samePassword' : e.code === 'weak_password' ? 'weak' : general(e, 'failed'), 're-password'); }
      $('re-password').value = ''; fresh = true; show('changed');
    },
  };
  async function answer(yes) { api.leave((await api.answer(requestId, yes)).redirect_url); }
  var actions = {
    allow: function () { return answer(true); }, deny: function () { return answer(false); }, on: goOn, home: home, open: openApp, retry: start,
    again: async function () { await api.again(email); say('sentAgain', null, true); wait(); },
    signout: async function () { await api.signOut(); fresh = false; show('signin'); },
  };
  async function start() {
    show('loading');
    try {
      requestId = (history.state && history.state.istek) || null; await goOn();
    } catch (e) { show('offline'); }
  }
  main.addEventListener('submit', function (e) { e.preventDefault(); run(e.target.querySelector('[type=submit]'), forms[e.target.dataset.form]); });
  main.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.eye) { var i = $(b.dataset.eye), open = i.type === 'password'; i.type = open ? 'text' : 'password'; b.setAttribute('aria-pressed', String(open)); b.textContent = open ? 'Gizle' : 'Göster'; }
    else if (b.dataset.go) show(b.dataset.go); else if (b.dataset.act) run(b, actions[b.dataset.act]);
  });
  start();
})();
