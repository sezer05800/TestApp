// Sayfanın hesap sunucusundan istediği her şey.
(function () {
  var client = window.supabase.createClient(window.HESAP.url, window.HESAP.key, {
    // Sekme kapanınca oturum biter: ortak bilgisayarda kimse açık kalmaz. E-postalarda bağlantı değil kod var, adresten oturum okunmaz.
    auth: { storage: window.sessionStorage, detectSessionInUrl: false },
  });
  var auth = client.auth;
  function got(r) { if (r.error) throw r.error; return r.data; }
  window.hesap = {
    me: async function () {
      var s = got(await auth.getSession()).session; if (!s) return null;
      var m = got(await client.from('members').select('username').eq('id', s.user.id).maybeSingle());
      return { email: s.user.email, username: m && m.username };
    },
    signIn: async function (email, password) { got(await auth.signInWithPassword({ email: email, password: password })); },
    /** E-posta onayı bekleniyorsa false. */
    signUp: async function (email, password, data) { return !!got(await auth.signUp({ email: email, password: password, options: { data: data } })).session; },
    confirm: async function (email, code) { got(await auth.verifyOtp({ email: email, token: code, type: 'signup' })); },
    again: async function (email) { got(await auth.resend({ type: 'signup', email: email })); },
    sendReset: async function (email) { got(await auth.resetPasswordForEmail(email)); },
    openReset: async function (email, code) { got(await auth.verifyOtp({ email: email, token: code, type: 'recovery' })); },
    savePassword: async function (password) { got(await auth.updateUser({ password: password })); },
    signOut: async function () { got(await auth.signOut({ scope: 'local' })); },
    request: async function (id) { return got(await auth.oauth.getAuthorizationDetails(id)); },
    answer: async function (id, yes) { var o = { skipBrowserRedirect: true }; return got(await (yes ? auth.oauth.approveAuthorization(id, o) : auth.oauth.denyAuthorization(id, o))); },
    apps: async function () { return got(await auth.oauth.listGrants()); },
    disconnect: async function (id) { got(await auth.oauth.revokeGrant({ clientId: id })); },
    leave: function (url) { location.assign(url); },
  };
})();
