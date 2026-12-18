// زرار "ادخل الحلقة" المشترك بين صفحة الطالب وبوابة ولي الأمر
// الرابط ما بيوصلش للمتصفح غير وقت الحصة، من دالة session_link اللي بتسجّل الدخول كمان.
window.SahbiLive = function (sb, sid, box) {
  const fmt = (iso, o) => new Intl.DateTimeFormat('ar-EG', Object.assign({ timeZone: 'Africa/Cairo' }, o)).format(new Date(iso));
  let timer = null, cur = null;
  async function draw() {
    const { data, error } = await sb.rpc('next_session', { sid });
    const n = (data || [])[0];
    if (error || !n) { box.hidden = true; return; }
    cur = n; box.hidden = false;
    const now = Date.now(), st = new Date(n.starts_at).getTime(), en = new Date(n.ends_at).getTime();
    const live = now >= st && now < en;
    const mins = Math.round((st - now) / 60000);
    const when = live ? 'الحصة جارية الآن' :
      mins <= 60 ? 'تبدأ بعد ' + mins + ' دقيقة' :
      fmt(n.starts_at, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + fmt(n.starts_at, { hour: 'numeric', minute: '2-digit' }) + ' بتوقيت مصر';
    box.innerHTML = '<div class="live' + (n.is_open ? ' open' : '') + '"><div><small>الحصة القادمة</small><b>' + when + '</b>' +
      '<p>' + (n.is_open ? (n.has_link ? 'الدخول متاح الآن.' : 'لم يضع المعلّم رابط الحصة بعد.') : 'يُفتح زر الدخول قبل الحصة بعشر دقائق.') + '</p></div>' +
      '<div class="lbtns"><button class="btn gold" type="button"' + (n.is_open && n.has_link ? '' : ' disabled') + '>ادخل الحلقة</button>' + (n.is_open ? '<a class="btn ghost" target="_blank" rel="noopener" href="board.html?s=' + encodeURIComponent(sid) + '">افتح السبورة</a>' : '') + '</div><div class="lmsg" aria-live="polite"></div></div>';
    box.querySelector('button').onclick = join;
  }
  async function join() {
    const b = box.querySelector('button'); b.disabled = true;
    const w = window.open('', '_blank');
    const { data, error } = await sb.rpc('session_link', { sid });
    if (error || !data) { if (w) w.close(); box.querySelector('.lmsg').textContent = 'تعذّر الدخول الآن. حاول مرة أخرى بعد قليل.'; b.disabled = false; return; }
    if (w) w.location = data; else location.href = data;
    b.disabled = false;
  }
  draw(); clearInterval(timer); timer = setInterval(draw, 30000);
  return { stop: () => clearInterval(timer) };
};
