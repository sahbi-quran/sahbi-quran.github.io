// صاحبي القرآن · خطة الحفظ، والتسميع الصوتي، والتنبيهات (لصفحة الطالب وبوابة ولي الأمر)
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=(el,cls,t)=>{el.innerHTML=t?'<div class="msg '+cls+'">'+esc(t)+'</div>':''};
const num=n=>{n=+n;return Number.isInteger(n)?String(n):String(+n.toFixed(2))};
const PER={0.25:'ربع صفحة',0.5:'نصف صفحة',1:'صفحة',1.5:'صفحة ونصف',2:'صفحتان',3:'ثلاث صفحات'};
const dmy=s=>{if(!s)return '';const [y,m,d]=String(s).slice(0,10).split('-');return +d+'/'+(+m)+'/'+y};
window.SahbiPlanText={PER,num,dmy};

// ===== خطة الحفظ (قراءة) =====
window.SahbiPlan=async function(sb,sid,box){
 const {data,error}=await sb.rpc('hifz_plan',{sid});
 if(error||!data){box.hidden=true;box.innerHTML='';return}
 const p=data,pct=Math.min(100,Math.round(100*p.done/p.total)),fin=+p.sessions_left<=0;
 box.hidden=false;
 box.innerHTML='<div class="card plan"><h3>خطة الحفظ</h3><p class="plan-t">الهدف: <b>'+esc(p.target)+'</b></p>'+
  '<div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div>'+
  '<p class="plan-n"><b>'+num(p.done)+'</b> من '+num(p.total)+' صفحة · '+pct+'%</p>'+
  '<ul class="plan-l">'+(p.reached?'<li>وصل الحفظ إلى: <b>'+esc(p.reached)+'</b></li>':'')+'<li>مقدار كل حصة: '+esc(PER[+p.per_session]||num(p.per_session)+' صفحة')+'</li>'+
  (fin?'<li class="ok">أُتمّ الهدف، ما شاء الله.</li>':'<li>المتبقي: نحو '+p.sessions_left+' حصة · الموعد المتوقع لإتمام الهدف: <b>'+dmy(p.finish)+'</b></li>')+'</ul></div>';
};

// ===== التسميع الصوتي =====
const pickMime=()=>{if(!window.MediaRecorder)return null;for(const m of ['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'])if(MediaRecorder.isTypeSupported(m))return m;return ''};
const extOf=m=>/mp4/.test(m)?'m4a':/ogg/.test(m)?'ogg':'webm';
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const MAX=300;
window.SahbiVoice=async function(sb,sid,box,opt){
 opt=opt||{};const canRec=!!opt.record;
 box.hidden=false;
 box.innerHTML='<div class="card voice"><h3>'+(canRec?'سمّع وردك بصوتك':'تسميعات الطالب الصوتية')+'</h3>'+
  (canRec?'<p class="last">سجّل تسميعك (حتى 5 دقائق) وأرسله إلى المعلّم ليسمعه ويقيّمه. يُحذف التسجيل تلقائيًا بعد 30 يومًا.</p><div class="rec" data-r></div>':'<p class="last">يسمعها المعلّم ويقيّمها، وتُحذف تلقائيًا بعد 30 يومًا.</p>')+
  '<div class="rlist" data-l><p class="empty">جارٍ التحميل…</p></div></div>';
 const R=box.querySelector('[data-r]'),L=box.querySelector('[data-l]');
 const {data:{user}}=await sb.auth.getUser();
 async function list(){
  const {data,error}=await sb.from('recitations').select('id,path,seconds,label,created_at,rating,teacher_note,heard_at,created_by').eq('student_id',sid).order('created_at',{ascending:false}).limit(10);
  if(error){L.innerHTML='<p class="empty">تعذّر التحميل: '+esc(error.message)+'</p>';return}
  if(!data.length){L.innerHTML='<p class="empty">'+(canRec?'لم ترسل تسميعًا بعد.':'لا توجد تسميعات صوتية.')+'</p>';return}
  L.innerHTML=data.map(r=>'<div class="ritem" data-id="'+r.id+'"><div class="rhead"><b>'+esc(r.label||'تسميع')+'</b><small>'+dmy(r.created_at)+(r.seconds?' · '+mmss(r.seconds):'')+'</small></div>'+
   '<div class="rbody"><button type="button" class="btn ghost small" data-play="'+esc(r.path)+'">استمع</button>'+
   (r.heard_at?'<span class="heard">سمعه المعلّم'+(r.rating?' · <span class="stars-t">'+'★'.repeat(r.rating)+'</span>':'')+'</span>':'<span class="wait">لم يسمعه المعلّم بعد</span>')+
   (!r.heard_at&&user&&r.created_by===user.id?'<button type="button" class="btn ghost small" data-del="'+r.id+'">احذف</button>':'')+'</div>'+
   (r.teacher_note?'<p class="tnote">ملاحظة المعلّم: '+esc(r.teacher_note)+'</p>':'')+'</div>').join('');
 }
 L.onclick=async e=>{
  const p=e.target.closest('[data-play]');
  if(p){const {data,error}=await sb.storage.from('recitations').createSignedUrl(p.dataset.play,600);
   if(error){alert('تعذّر تشغيل التسجيل.');return}
   const a=document.createElement('audio');a.controls=true;a.src=data.signedUrl;a.className='rplay';p.replaceWith(a);a.play().catch(()=>{});return}
  const d=e.target.closest('[data-del]');
  if(d){if(!confirm('حذف هذا التسجيل؟'))return;const it=d.closest('.ritem');const {data:r}=await sb.from('recitations').select('path').eq('id',d.dataset.del).maybeSingle();
   const {error}=await sb.from('recitations').delete().eq('id',d.dataset.del);if(error){alert('لم يُحذف: '+error.message);return}
   if(r)await sb.storage.from('recitations').remove([r.path]);it.remove();if(!L.children.length)list()}
 };
 list();
 if(!canRec)return;
 const mime=pickMime();
 if(mime===null||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){R.innerHTML='<p class="empty">هذا المتصفح لا يدعم التسجيل. جرّب متصفح Chrome أو Safari حديثًا.</p>';return}
 let hw=null,mr=null,chunks=[],t0=0,tick=null,blob=null,secs=0,stream=null;
 const idle=()=>{R.innerHTML='<button type="button" class="btn rec-go" data-go><span class="dot"></span> ابدأ التسجيل</button><div data-m></div>';R.querySelector('[data-go]').onclick=start};
 const stopAll=()=>{clearInterval(tick);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
 async function start(){
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}
  catch(_){msg(R.querySelector('[data-m]'),'err','لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح ثم حاول مرة أخرى.');return}
  chunks=[];mr=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000});
  mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  mr.onstop=()=>{stopAll();secs=Math.max(1,Math.round((Date.now()-t0)/1000));blob=new Blob(chunks,{type:(mr.mimeType||mime||'audio/webm').split(';')[0]});review()};
  mr.start(1000);t0=Date.now();
  R.innerHTML='<div class="rec-on"><span class="dot live"></span> جارٍ التسجيل <b data-t>0:00</b> <small>من '+mmss(MAX)+'</small> <button type="button" class="btn small" data-stop>أوقف</button></div>';
  R.querySelector('[data-stop]').onclick=()=>mr.state!=='inactive'&&mr.stop();
  tick=setInterval(()=>{const s=(Date.now()-t0)/1000;const el=R.querySelector('[data-t]');if(el)el.textContent=mmss(s);if(s>=MAX&&mr.state!=='inactive')mr.stop()},500);
 }
 function review(){
  const url=URL.createObjectURL(blob);
  R.innerHTML='<audio controls src="'+url+'" class="rplay"></audio><div><label>ماذا سمّعت؟</label><input data-lbl maxlength="80" value="'+esc(hw?hw.label:opt.task||'')+'" placeholder="مثال: سورة الملك 1–15"></div>'+
   '<div class="rec-act"><button type="button" class="btn" data-send>أرسل إلى المعلّم</button> <button type="button" class="btn ghost" data-again>أعد التسجيل</button></div><div data-m aria-live="polite"></div>';
  R.querySelector('[data-again]').onclick=()=>{URL.revokeObjectURL(url);blob=null;idle()};
  R.querySelector('[data-send]').onclick=async()=>{const b=R.querySelector('[data-send]');b.disabled=true;const m=R.querySelector('[data-m]');msg(m,'','');
   const type=blob.type||'audio/webm',path=sid+'/'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2))+'.'+extOf(type);
   const up=await sb.storage.from('recitations').upload(path,blob,{contentType:type,upsert:false});
   if(up.error){b.disabled=false;msg(m,'err','لم يُرسل التسجيل: '+up.error.message);return}
   const {data:rec,error}=await sb.from('recitations').insert({student_id:sid,path,seconds:Math.min(secs,330),label:R.querySelector('[data-lbl]').value.trim()||null}).select('id').single();
   if(error){await sb.storage.from('recitations').remove([path]);b.disabled=false;msg(m,'err',/الحد اليومي/.test(error.message)?'وصلت إلى الحد اليومي (5 تسجيلات). حاول غدًا.':'لم يُرسل التسجيل: '+error.message);return}
   URL.revokeObjectURL(url);let e2=null;if(hw){({error:e2}=await sb.rpc('submit_homework',{sid,hw:hw.id,p:{recitation_id:rec.id}}));if(!e2)box.setHw(null)}
   idle();msg(R.querySelector('[data-m]'),e2?'err':'ok',e2?'وصل التسجيل إلى المعلّم، لكن لم يُسجَّل في الواجب: '+e2.message:'أُرسل تسميعك إلى المعلّم، بارك الله فيك.');list();if(box.onHw)box.onHw()};
 }
 // تسجيل لواجب محدد: يُربط بالواجب عند الإرسال
 box.setHw=h=>{hw=h;let b=box.querySelector('.hwtag');if(b)b.remove();if(!h)return;b=document.createElement('div');b.className='hwtag';b.innerHTML='<span>هذا التسجيل لواجب: <b>'+esc(h.title)+'</b></span><button type="button" class="btn ghost small">إلغاء</button>';b.querySelector('button').onclick=()=>box.setHw(null);R.before(b);const l=R.querySelector('[data-lbl]');if(l)l.value=h.label};
 idle();
};

// ===== التنبيهات على هذا الجهاز =====
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
window.SahbiPush=async function(sb,sid,box,page){
 box.hidden=false;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const ok='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 const head='<div class="card push"><h3>التنبيهات على هذا الجهاز</h3>';
 if(!ok){box.innerHTML=head+'<p class="last">'+(ios&&!standalone?'على الآيفون: أضف المنصة إلى الشاشة الرئيسية أولًا (زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»)، ثم افتحها من هناك وفعّل التنبيهات. يلزم iOS 16.4 أو أحدث.':'هذا المتصفح لا يدعم التنبيهات. جرّب Chrome على أندرويد أو الكمبيوتر.')+'</p></div>';return}
 const reg=await Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(()=>r(null),5000))]);
 if(!reg){box.innerHTML=head+'<p class="last">تعذّر تجهيز التنبيهات في هذا المتصفح. أعد فتح الصفحة.</p></div>';return}
 let sub=await reg.pushManager.getSubscription(),row=null;
 if(sub){const {data}=await sb.from('push_subs').select('wants_class,wants_wird').eq('endpoint',sub.endpoint).eq('student_id',sid).maybeSingle();row=data}
 function draw(t){
  box.innerHTML=head+(row?'<p class="last on">التنبيهات مفعّلة على هذا الجهاز.</p>'+
   '<label class="chk"><input type="checkbox" data-k="wants_class"'+(row.wants_class?' checked':'')+'> قبل الحصة بساعة</label>'+
   '<label class="chk"><input type="checkbox" data-k="wants_wird"'+(row.wants_wird?' checked':'')+'> تذكير بالورد الساعة 8 مساءً إن لم يُسجَّل</label>'+
   '<button type="button" class="btn ghost small" data-off>أوقف التنبيهات</button>':
   '<p class="last">تذكير قبل الحصة بساعة، وتذكير بورد البيت الساعة 8 مساءً إن لم يُسجَّل.</p><button type="button" class="btn" data-on>فعّل التنبيهات</button>')+'<div data-m aria-live="polite"></div></div>';
  if(t)msg(box.querySelector('[data-m]'),t[0],t[1]);
  const on=box.querySelector('[data-on]'),off=box.querySelector('[data-off]');
  if(on)on.onclick=enable;
  if(off)off.onclick=disable;
  for(const c of box.querySelectorAll('[data-k]'))c.onchange=async()=>{const {error}=await sb.from('push_subs').update({[c.dataset.k]:c.checked}).eq('endpoint',sub.endpoint).eq('student_id',sid);
   if(error){c.checked=!c.checked;msg(box.querySelector('[data-m]'),'err','لم يُحفظ: '+error.message);return}row[c.dataset.k]=c.checked;msg(box.querySelector('[data-m]'),'ok','حُفظ.')};
 }
 async function enable(){
  const m=box.querySelector('[data-m]');
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){msg(m,'err','لم يُسمح بالتنبيهات. اسمح بها من إعدادات المتصفح ثم حاول مرة أخرى.');return}
  const {data:key,error:e1}=await sb.rpc('vapid_public');
  if(e1||!key){msg(m,'err','التنبيهات غير جاهزة بعد. حاول بعد ربع ساعة.');return}
  try{if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(key)})}
  catch(e){msg(m,'err','تعذّر تفعيل التنبيهات: '+e.message);return}
  const j=sub.toJSON();
  const {error}=await sb.from('push_subs').upsert({endpoint:sub.endpoint,student_id:sid,p256dh:j.keys.p256dh,auth:j.keys.auth,page:page||'student'},{onConflict:'endpoint,student_id'});
  if(error){msg(m,'err','لم يُحفظ: '+error.message);return}
  row={wants_class:true,wants_wird:true};draw(['ok','فُعّلت التنبيهات.']);
 }
 async function disable(){
  await sb.from('push_subs').delete().eq('endpoint',sub.endpoint).eq('student_id',sid);
  const {data}=await sb.from('push_subs').select('student_id').eq('endpoint',sub.endpoint);
  if(!data||!data.length){try{await sub.unsubscribe()}catch(_){}sub=null}
  row=null;draw(['ok','أُوقفت التنبيهات على هذا الجهاز.']);
 }
 draw();
};
// ===== مراتب مسار الفتيان (المرتبة اللي اتاخدت ما بتتشالش) =====
const RANKS=[
 {t:'مبتدئ',d:'حضر أول حصة وبدأ الطريق',need:[]},
 {t:'متعاهد',d:'4 حصص حضور متتالية، و10 أيام ورد في البيت',need:[['best_streak',4,'حصص حضور متتالية'],['wird',10,'أيام ورد في البيت']]},
 {t:'مراجع',d:'40 صفحة مراجعة بتقدير «تم»',need:[['review_done',40,'صفحات مراجعة بتقدير «تم»']]},
 {t:'متقن',d:'15 صفحة مراجعة بخمس نجوم من غير أخطاء، و10 حصص حضور',need:[['perfect',15,'صفحات بخمس نجوم من غير أخطاء'],['present',10,'حصص حضور']]},
 {t:'صاحب جزء',d:'أتمّ مراجعة جزء كامل، كل صفحاته بتقدير «تم»',need:[['full_juz',1,'أجزاء كاملة']]},
 {t:'قدوة الحلقة',d:'أتمّ مراجعة 3 أجزاء، و25 حصة حضور',need:[['full_juz',3,'أجزاء كاملة'],['present',25,'حصص حضور']]}];
const rIcon=(n,on,cur)=>'<svg class="em" viewBox="0 0 64 64" aria-hidden="true">'+(cur||n>=3?'<path d="M32 3l7.5 7.6H50v10.5l7.5 7.4-7.5 7.4V46.4H39.5L32 54l-7.5-7.6H14V35.9l-7.5-7.4L14 21.1V10.6h10.5z" fill="#C9A227"/><text x="32" y="36" text-anchor="middle" font-size="18" font-weight="700" fill="#123b2e">'+n+'</text>':'<circle cx="32" cy="32" r="28" fill="#1F5F4A"/><text x="32" y="38" text-anchor="middle" font-size="18" font-weight="700" fill="#f3d77a">'+n+'</text>')+'</svg>';
window.SahbiRanks=async function(sb,sid,box){
 const {data:s,error}=await sb.rpc('my_rank',{sid});
 if(error||!s)return; // لو المراتب مش جاهزة تفضل الأوسمة القديمة
 const k=+s.rank||0,nx=RANKS[k];
 let top='<div class="rk-now">'+(k?rIcon(k,true,true):'')+'<div style="flex:1"><small>مرتبتك الآن</small><b>'+(k?esc(RANKS[k-1].t):'لم تبدأ بعد')+'</b>';
 if(nx){const parts=nx.need.length?nx.need:[['present',1,'حصص حضور']];const pct=Math.round(100*parts.reduce((a,[f,t])=>a+Math.min(1,(+s[f]||0)/t),0)/parts.length);
  top+='<div class="rk-bar"><i style="width:'+pct+'%"></i></div><small>للمرتبة التالية «'+esc(nx.t)+'»: '+parts.map(([f,t,l])=>esc(l)+' '+Math.min(+s[f]||0,t)+' من '+t).join('، ')+'</small>'}
 else top+='<small>بلغت أعلى المراتب، بارك الله فيك وثبّتك.</small>';
 top+='</div></div>';
 box.innerHTML='<h2 class="sec">مراتبك</h2>'+top+'<div class="rk-ladder">'+RANKS.map((r,i)=>{const n=i+1,got=n<k,cur=n===k;return '<div class="rk '+(cur?'cur':got?'got':'lock')+'">'+rIcon(n,got||cur,cur)+'<div><b>'+esc(r.t)+'</b><p>'+esc(r.d)+'</p></div><span class="tag">'+(cur?'مرتبتك':got?'نِلتَها':'لم تُفتح بعد')+'</span></div>'}).join('')+'</div>';
};})();
