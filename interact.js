// صاحبي القرآن · صفحة الطالب وبوابة ولي الأمر: المسابقة المباشرة، والواجبات، وصندوق الأسئلة
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=(el,cls,t)=>{if(el)el.innerHTML=t?'<div class="msg '+cls+'">'+esc(t)+'</div>':''};
const dm=s=>{const [,m,d]=String(s).slice(0,10).split('-');return +d+'/'+(+m)};
const ayah=t=>String(t).includes('﴿');
const TEAM={1:'الفريق الأخضر',2:'الفريق الذهبي'};
const src=s=>s?'<p class="last">المصدر: '+esc(s)+'</p>':'';

// ===== المسابقة المباشرة =====
window.SahbiQuiz=function(sb,sid,box){
 let dead=false,timer=null,clk=null,sig='',end=0,busy=false,cur=null,gone=null;
 const again=ms=>{clearTimeout(timer);if(!dead)timer=setTimeout(poll,ms)};
 async function poll(){
  if(dead||!box.isConnected){stop();return}
  if(document.hidden)return again(8000);
  const {data:z,error}=await sb.rpc('quiz_now',{sid});
  if(dead)return;
  if(error||!z||z.id===gone){if(!error){box.hidden=true;sig=''}return again(error&&cur?3000:8000)}
  cur=z;draw(z);again(z.phase==='done'?8000:2000);
 }
 const teams=z=>z.team_scores?'<div class="qteams">'+z.team_scores.map(t=>'<div class="tm'+t.team+(t.team===z.team?' mine':'')+'"><b>'+TEAM[t.team]+'</b><span>'+t.pct+'%</span>'+(t.team===z.team?'<small>فريقك</small>':'')+'</div>').join('')+'</div>':'';
 function draw(z){
  if(z.phase==='ask')end=Date.now()+z.left*1000;
  const s=JSON.stringify([z.id,z.phase,z.qi,z.joined,z.choice,z.team_scores]);if(s===sig)return;sig=s;box.hidden=false;clearInterval(clk);
  let h='<div class="card qz" role="region" aria-label="المسابقة المباشرة"><div class="qhead"><b>'+esc(z.title)+'</b><span>'+(z.joined&&(z.phase==='ask'||z.phase==='reveal')?'السؤال '+(z.qi+1)+' من '+z.n:z.n+' أسئلة')+'</span></div>';
  if(!z.joined)h+='<p>بدأ المعلّم مسابقة مباشرة الآن.</p><button type="button" class="btn gold big" data-join>ادخل المسابقة</button>';
  else if(z.phase==='lobby')h+='<p class="qwait">أنت في المسابقة'+(z.team?' مع <b class="tn'+z.team+'">'+TEAM[z.team]+'</b>':'')+'. انتظر السؤال الأول.</p>';
  else if(z.phase==='done')h+='<p class="qwait">انتهت المسابقة. إجاباتك الصحيحة: <b>'+z.score+' من '+z.counted+'</b></p>'+teams(z)+'<button type="button" class="btn ghost small" data-x>إغلاق</button>';
  else{const rv=z.phase==='reveal';
   h+=(rv?'':'<p class="qmeta" data-c></p>')+'<div class="qq'+(ayah(z.q)?' ay':'')+'">'+esc(z.q)+'</div><div class="qopts">'+z.options.map((o,i)=>'<button type="button" class="qo'+(ayah(o)?' ay':'')+(rv&&i===z.correct?' right':rv&&i===z.choice?' wrong':'')+'" data-i="'+i+'" aria-pressed="'+(z.choice===i)+'"'+(rv?' disabled':'')+'>'+esc(o)+(rv&&i===z.correct?' <em>الإجابة الصحيحة</em>':rv&&i===z.choice?' <em>إجابتك</em>':'')+'</button>').join('')+'</div>';
   if(rv)h+='<p class="qres"><b>'+(z.choice===z.correct?'إجابة صحيحة، أحسنت.':z.choice==null?'لم تُجب عن هذا السؤال.':'ليست هي. انتبه إلى الإجابة الصحيحة.')+'</b></p>'+(z.explain?'<p>'+esc(z.explain)+'</p>':'')+src(z.source)+teams(z);
   else h+='<p class="last">'+(z.choice==null?'اختر إجابتك.':'سُجّلت إجابتك. يمكنك تغييرها قبل انتهاء الوقت.')+'</p>'}
  h+='<div data-m aria-live="polite"></div></div>';box.innerHTML=h;
  const j=box.querySelector('[data-join]');if(j)j.onclick=async()=>{j.disabled=true;const {error}=await sb.rpc('quiz_join',{sid,qz:z.id});if(error){j.disabled=false;return msg(box.querySelector('[data-m]'),'err',error.message)}poll()};
  const x=box.querySelector('[data-x]');if(x)x.onclick=()=>{gone=z.id;box.hidden=true};
  if(z.phase==='ask'){
   const f=()=>{const l=Math.max(0,Math.ceil((end-Date.now())/1000)),c=box.querySelector('[data-c]');if(c)c.innerHTML=l?'<b>'+l+'</b> ثانية':'انتهى الوقت. انتظر كشف الإجابة.';if(!l)for(const b of box.querySelectorAll('.qo'))b.disabled=true};f();clk=setInterval(f,300);
   for(const b of box.querySelectorAll('.qo'))b.onclick=async()=>{if(busy)return;busy=true;for(const o of box.querySelectorAll('.qo'))o.setAttribute('aria-pressed',o===b);
    const {error}=await sb.rpc('quiz_answer',{sid,qz:z.id,n:z.qi,c:+b.dataset.i});busy=false;sig=error?'':sig;
    if(error){await poll();return msg(box.querySelector('[data-m]'),'err',error.message)}poll()}}
 }
 const vis=()=>{if(!document.hidden)poll()};document.addEventListener('visibilitychange',vis);
 function stop(){dead=true;clearTimeout(timer);clearInterval(clk);document.removeEventListener('visibilitychange',vis)}
 poll();return {stop};
};

// ===== الواجبات =====
const KIND={quiz:'أسئلة',voice:'تسميع صوتي',text:'إجابة مكتوبة',task:'مهمة عملية'};
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const due=h=>{const n=days(h.today,h.due);return n<0?'فات الموعد، ويمكن التسليم':n===0?'آخر موعد اليوم':n===1?'آخر موعد غدًا':'حتى '+dm(h.due)};
window.SahbiHomework=async function(sb,sid,box,opt){
 opt=opt||{};const can=!!opt.can;
 const [hq,zq]=await Promise.all([sb.rpc('my_homework',{sid}),sb.rpc('my_quizzes',{sid})]);
 if(hq.error){box.hidden=true;return}
 const H=hq.data||[],Z=zq.error?[]:zq.data||[],todo=H.filter(h=>!h.done),done=H.filter(h=>h.done);
 if(!H.length&&!Z.length){box.hidden=true;box.innerHTML='';return}
 box.hidden=false;
 const body=h=>{
  let o=h.details?'<p class="hdet">'+esc(h.details)+'</p>':'';
  if(h.kind==='quiz'&&(h.done||can))o+=h.items.map((q,i)=>'<fieldset class="hq"><legend class="'+(ayah(q.q)?'ay':'')+'">'+(i+1)+'. '+esc(q.q)+'</legend>'+q.options.map((t,j)=>{const mine=h.done&&h.answers[i]===j,ok=h.done&&q.correct===j;return '<label class="chk'+(ok?' right':mine?' wrong':'')+'"><input type="radio" name="'+esc(h.id)+'_'+i+'" value="'+j+'"'+(mine?' checked':'')+(h.done?' disabled':'')+'> <span>'+esc(t)+(ok?' ✓':'')+'</span></label>'}).join('')+(h.done&&q.explain?'<p class="tnote">'+esc(q.explain)+'</p>':'')+(h.done?src(q.source):'')+'</fieldset>').join('');
  if(h.kind==='text')o+=can&&!h.reviewed?'<textarea rows="4" maxlength="1500" aria-label="إجابتك" placeholder="اكتب إجابتك هنا">'+esc(h.body||'')+'</textarea>':h.body?'<p class="ansx">'+esc(h.body)+'</p>':'';
  if(h.kind==='task'&&can&&!h.done)o+='<input maxlength="300" aria-label="ملاحظة" placeholder="اكتب كيف أنجزتها (اختياري)">';
  if(h.kind==='task'&&h.done&&h.body)o+='<p class="ansx">'+esc(h.body)+'</p>';
  if(h.note||h.voice_note)o+='<p class="tnote">ملاحظة المعلّم: '+esc(h.note||h.voice_note)+'</p>';
  if(can){const b={quiz:h.done?'':'سلّم الإجابات',text:h.reviewed?'':h.done?'احفظ التعديل':'سلّم الإجابة',task:h.done?(h.reviewed?'':'تراجع'):'أنجزت المهمة',voice:h.done?'':'سجّل التسميع'}[h.kind];
   if(b)o+='<button type="button" class="btn'+(h.done?' ghost small':'')+'" data-go>'+b+'</button>'}
  return o+'<div data-m aria-live="polite"></div>'};
 const st=h=>!h.done?due(h):h.kind==='quiz'?h.score+' من '+h.total:(h.kind==='voice'&&h.rating?'★'.repeat(h.rating):h.reviewed?'راجعه المعلّم':h.kind==='task'?'أُنجزت':'سُلِّم')+(h.late?' · بعد الموعد':'');
 const row=(h,i)=>'<details class="hw'+(h.done?' dn':'')+'" data-id="'+esc(h.id)+'"'+(!h.done&&i===0?' open':'')+'><summary><b>'+esc(h.title)+'</b><span>'+KIND[h.kind]+' · '+st(h)+'</span></summary>'+body(h)+'</details>';
 box.innerHTML='<div class="card hws"><h3>'+(can?'واجباتي':'الواجبات')+'</h3>'+(H.length?(todo.length?todo.map(row).join(''):'<p class="empty">لا توجد واجبات مطلوبة الآن. بارك الله فيك.</p>')+(done.length?'<h4 class="sh">ما سُلِّم</h4>'+done.map(row).join(''):''):'')+
  (Z.length?'<h4 class="sh">'+(can?'نتائجي':'نتائجه')+' في المسابقات</h4><ul class="zr">'+Z.map(z=>'<li>'+esc(z.title)+' · '+dm(z.day)+' · <b>'+z.score+' من '+z.total+'</b></li>').join('')+'</ul>':'')+'</div>';
 if(!can)return;
 for(const d of box.querySelectorAll('.hw')){const h=H.find(x=>x.id===d.dataset.id),b=d.querySelector('[data-go]'),m=d.querySelector('[data-m]');if(!b)continue;
  b.onclick=async()=>{let p;
   if(h.kind==='voice'){const v=opt.voice;if(!v||!v.setHw)return msg(m,'err','هذا المتصفح لا يدعم التسجيل. جرّب متصفح Chrome أو Safari حديثًا.');v.setHw({id:h.id,label:(h.details||h.title).slice(0,80),title:h.title});v.scrollIntoView({behavior:'smooth',block:'start'});return}
   if(h.kind==='quiz'){const a=h.items.map((_,i)=>{const c=d.querySelectorAll('fieldset')[i].querySelector('input:checked');return c?+c.value:null}),n=a.indexOf(null);if(n>=0)return msg(m,'err','أجب عن السؤال '+(n+1)+' أولًا.');if(!confirm('تسليم الإجابات؟ لا يمكن تغييرها بعد التسليم.'))return;p={answers:a}}
   else if(h.kind==='text'){p={body:d.querySelector('textarea').value.trim()};if(p.body.length<2)return msg(m,'err','اكتب إجابتك أولًا.')}
   else p=h.done?{undo:true}:{body:d.querySelector('input').value.trim()};
   b.disabled=true;const {error}=await sb.rpc('submit_homework',{sid,hw:h.id,p});
   if(error){b.disabled=false;return msg(m,'err',error.message)}
   await window.SahbiHomework(sb,sid,box,opt);const n=box.querySelector('[data-id="'+h.id+'"]');if(n){n.open=true;if(!p.undo)msg(n.querySelector('[data-m]'),'ok',h.kind==='task'?'بارك الله فيك.':'وصل واجبك إلى المعلّم، بارك الله فيك.')}}}
};

// ===== صندوق الأسئلة =====
window.SahbiAsk=async function(sb,sid,box){
 const {data,error}=await sb.from('class_questions').select('id,body,answer,answered_at,created_at').eq('student_id',sid).order('created_at',{ascending:false}).limit(10);
 if(error){box.hidden=true;return}
 box.hidden=false;
 box.innerHTML='<div class="card"><h3>صندوق الأسئلة</h3><p class="last">عندك سؤال أو فائدة؟ أرسلها إلى المعلّم أثناء الحلقة أو بعدها. لا يرى اسمك أحد من زملائك.</p><textarea rows="2" maxlength="400" aria-label="سؤالك أو الفائدة" placeholder="اكتب سؤالك أو الفائدة"></textarea><button type="button" class="btn" data-s>أرسل إلى المعلّم</button><div data-m aria-live="polite"></div>'+
  data.map(q=>'<div class="ritem"><div class="ansx">'+esc(q.body)+'</div><p class="last">'+dm(q.created_at)+' · '+(q.answered_at?(q.answer?'ردّ المعلّم:':'أجاب عنه المعلّم في الحلقة'):'في انتظار المعلّم')+'</p>'+(q.answer?'<p class="tnote">'+esc(q.answer)+'</p>':'')+(q.answered_at?'':'<button type="button" class="btn ghost small" data-d="'+esc(q.id)+'">احذف</button>')+'</div>').join('')+'</div>';
 const t=box.querySelector('textarea'),m=()=>box.querySelector('[data-m]'),s=box.querySelector('[data-s]');
 s.onclick=async()=>{const body=t.value.trim();if(body.length<3)return msg(m(),'err','اكتب سؤالك أولًا.');s.disabled=true;const {error}=await sb.from('class_questions').insert({student_id:sid,body});s.disabled=false;
  if(error)return msg(m(),'err',/الحد اليومي/.test(error.message)?error.message:'لم يُرسل: '+error.message);await window.SahbiAsk(sb,sid,box);msg(m(),'ok','وصل سؤالك إلى المعلّم.')};
 for(const b of box.querySelectorAll('[data-d]'))b.onclick=async()=>{if(!confirm('حذف هذا السؤال؟'))return;const {error}=await sb.from('class_questions').delete().eq('id',b.dataset.d);if(error)return msg(m(),'err','لم يُحذف: '+error.message);window.SahbiAsk(sb,sid,box)};
};
})();
