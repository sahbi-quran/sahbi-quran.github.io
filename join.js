// أكواد الانضمام: إنشاء حساب بكود، وربط حساب موجود بكود (صفحة الطالب وبوابة ولي الأمر)
window.SahbiJoin = {
 async claim(sb, code) {
  const { data, error } = await sb.rpc('claim_join_code', { c: code });
  if (error) return { ok: false, error: error.message };
  return data || { ok: false, error: 'تعذّر الربط.' };
 },
 // كود اتكتب وقت إنشاء الحساب ولسه ما اترتبطش (لما البريد بيحتاج تأكيد)
 async pending(sb, session) {
  const code = session && session.user && session.user.user_metadata && session.user.user_metadata.join_code;
  if (!code) return null;
  const r = await this.claim(sb, code);
  await sb.auth.updateUser({ data: { join_code: null } });
  return r;
 },
 wire(o) {
  const { sb, $, note, show, boot } = o;
  const back = location.origin + location.pathname;
  $('toSignup').onclick = () => { show('vSignup'); note($('suMsg'), '', '') };
  $('toLogin').onclick = () => show('vLogin');
  $('fSignup').onsubmit = async e => {
   e.preventDefault();
   const code = $('suCode').value.trim(), name = $('suName').value.trim().replace(/\s+/g, ' ');
   if (code.replace(/[^A-Za-z0-9]/g, '').length !== 8) { note($('suMsg'), 'err', 'الكود 8 حروف وأرقام، مثل: 7F3A-91C2'); return }
   $('bSignup').disabled = true; note($('suMsg'), '', '');
   const { data, error } = await sb.auth.signUp({ email: $('suEm').value.trim(), password: $('suPw').value,
    options: { data: { full_name: name, join_code: code }, emailRedirectTo: back } });
   $('bSignup').disabled = false;
   if (error) { note($('suMsg'), 'err', /registered|exists/i.test(error.message) ? 'هذا البريد له حساب بالفعل. ادخل به، ثم اكتب الكود.' : /password/i.test(error.message) ? 'كلمة المرور قصيرة: 8 حروف على الأقل.' : error.message); return }
   if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) { note($('suMsg'), 'err', 'هذا البريد له حساب بالفعل. ادخل به، ثم اكتب الكود.'); return }
   if (data.session) { boot(); return }
   note($('suMsg'), 'ok', 'أرسلنا رسالة تأكيد إلى بريدك. افتحها واضغط الرابط، ثم ادخل بالبريد وكلمة المرور، وسيُربط حسابك بالطالب تلقائيًا.');
  };
  $('fCode').onsubmit = async e => {
   e.preventDefault();
   $('bCode').disabled = true; note($('codeMsg'), '', '');
   const r = await this.claim(sb, $('jCode').value);
   $('bCode').disabled = false;
   if (!r.ok) { note($('codeMsg'), 'err', r.error); return }
   note($('codeMsg'), 'ok', 'تم ربط حسابك بـ ' + r.name + '.'); setTimeout(boot, 700);
  };
 }
};
