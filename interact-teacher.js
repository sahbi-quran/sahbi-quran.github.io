// صاحبي القرآن · بوابة المعلم: المسابقة المباشرة، والواجبات، وبنك الأسئلة، وصندوق الأسئلة
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=(el,cls,t)=>{if(el)el.innerHTML=t?'<div class="msg '+cls+'">'+esc(t)+'</div>':''};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dm=s=>{const [,m,d]=String(s).slice(0,10).split('-');return +d+'/'+(+m)};
const TEAM={1:'الفريق الأخضر',2:'الفريق الذهبي'};
const ayah=t=>String(t).includes('﴿');
const KIND={quiz:'أسئلة',voice:'تسميع صوتي',text:'إجابة مكتوبة',task:'مهمة عملية'};
let X=null,BANK=[],SEL=[],OPEN=null,PL=[],AN=[],tick=null,clock=null,T0=0,LASTQ='',PAST=[],seq=0,EDIT=null,HWSEL=new Set(),shownHid=null;
const nm=id=>(X.students.find(s=>s.id===id)||{}).full_name||id;

window.SahbiTeach=function(ctx){
 const fresh=shownHid!==ctx.hid;X=ctx;shownHid=ctx.hid;
 if(fresh){SEL=[];OPEN=null;EDIT=null;HWSEL=new Set();LASTQ='';clearInterval(tick);clearInterval(clock);bankShell();hwShell()}
 const my=++seq;
 Promise.all([loadBank(my),loadQuiz(my),loadHw(my),loadAsk(my)]).catch(e=>console.error(e));
};

// ===== بنك الأسئلة =====
const optRows=(o,c)=>[0,1,2,3].map(i=>'<div class="optrow"><input type="radio" name="qc" value="'+i+'"'+(c===i?' checked':'')+' aria-label="الإجابة الصحيحة هي الاختيار '+(i+1)+'"><input data-o="'+i+'" maxlength="200" value="'+esc((o||[])[i]||'')+'" aria-label="الاختيار '+(i+1)+'" placeholder="الاختيار '+(i+1)+(i>1?' (اختياري)':'')+'"></div>').join('');
function bankShell(){$('bankBody').innerHTML='<p class="last">'+(X.me.role==='admin'?'لا يصل أي سؤال إلى الطلاب قبل أن تعتمده. راجع السؤال وإجابته ومصدره، ثم اضغط «اعتمد».':'سؤالك يُحفظ مسودة، ويصبح متاحًا بعد اعتماد الإدارة.')+'</p><div id="qForm"></div><div id="qList"></div>';qForm()}
function qForm(q){EDIT=q||null;const f=$('qForm');
 f.innerHTML='<details class="pform"'+(q?' open':'')+'><summary><b>'+(q?'تعديل السؤال':'أضف سؤالًا من عندك')+'</b></summary><div class="stack"><div><label for="qT">السؤال</label><textarea id="qT" rows="2" maxlength="600">'+esc(q?q.q:'')+'</textarea></div>'+
  '<div><label>الاختيارات <span class="opt">(علّم على الإجابة الصحيحة)</span></label>'+optRows(q&&q.options,q?q.correct:-1)+'</div>'+
  '<div class="two"><div><label for="qE">التوضيح <span class="opt">(يظهر بعد كشف الإجابة)</span></label><input id="qE" maxlength="600" value="'+esc(q&&q.explain||'')+'"></div><div><label for="qS">المصدر</label><input id="qS" maxlength="200" value="'+esc(q&&q.source||'')+'" placeholder="مثال: صحيح البخاري 1969"></div></div>'+
  '<div><button type="button" class="btn" id="qSave">'+(q?'احفظ التعديل':'أضف إلى البنك')+'</button> '+(q?'<button type="button" class="btn ghost" id="qCancel">إلغاء</button>':'')+'<span id="qMsg" aria-live="polite"></span></div></div></details>';
 if(q)$('qCancel').onclick=()=>qForm();
 $('qSave').onclick=async()=>{const raw=[...f.querySelectorAll('[data-o]')].map(i=>i.value.trim()),c=f.querySelector('[name=qc]:checked'),opts=raw.filter(Boolean),t=$('qT').value.trim();
  if(t.length<3)return msg($('qMsg'),'err','اكتب السؤال.');
  if(opts.length<2)return msg($('qMsg'),'err','اكتب اختيارين على الأقل.');
  if(new Set(opts).size<opts.length)return msg($('qMsg'),'err','يوجد اختياران متطابقان.');
  if(!c||!raw[+c.value])return msg($('qMsg'),'err','علّم على الإجابة الصحيحة.');
  const row={q:t,options:opts,correct:raw.slice(0,+c.value).filter(Boolean).length,explain:$('qE').value.trim()||null,source:$('qS').value.trim()||null};
  $('qSave').disabled=true;
  const {error}=EDIT?await X.sb.from('questions').update(Object.assign(row,{approved:false})).eq('id',EDIT.id):await X.sb.from('questions').insert(Object.assign(row,{halaqa_id:X.hid}));
  $('qSave').disabled=false;
  if(error)return msg($('qMsg'),'err',/questions_once|duplicate/.test(error.message)?'هذا السؤال موجود في البنك.':'لم يُحفظ: '+error.message);
  qForm();$('qForm').querySelector('details').open=true;msg($('qMsg'),'ok','حُفظ السؤال مسودةً. اعتمده من القائمة.');loadBank()};
 if(q)f.scrollIntoView({behavior:'smooth',block:'nearest'});
}
async function loadBank(my){
 const {data,error}=await X.sb.from('questions').select('*').eq('halaqa_id',X.hid).order('created_at',{ascending:false}).limit(300);
 if(my&&my!==seq)return;
 if(error){$('bankSum').textContent='· تعذّر التحميل';$('qList').innerHTML='<p class="last">تعذّر التحميل: '+esc(error.message)+'</p>';return}
 BANK=data||[];const dr=BANK.filter(q=>!q.approved),ok=BANK.filter(q=>q.approved),adm=X.me.role==='admin';
 $('bankSum').innerHTML='· '+(dr.length?'<b class="newc">'+dr.length+' للمراجعة</b> · ':'')+ok.length+' معتمد';
 const row=q=>'<div class="ritem'+(q.approved?'':' new')+'" data-id="'+esc(q.id)+'"><b>'+esc(q.q)+'</b><ol class="opts">'+q.options.map((o,i)=>'<li class="'+(i===q.correct?'ok':'')+'">'+esc(o)+(i===q.correct?' ✓':'')+'</li>').join('')+'</ol>'+
  (q.explain?'<p class="tnote">'+esc(q.explain)+'</p>':'')+'<p class="last">'+(q.source?'المصدر: '+esc(q.source):'بلا مصدر')+'</p><div class="rbody">'+(adm?'<button type="button" class="btn small'+(q.approved?' ghost':'')+'" data-ap>'+(q.approved?'إلغاء الاعتماد':'اعتمد')+'</button>':'')+'<button type="button" class="btn ghost small" data-ed>عدّل</button><button type="button" class="btn ghost small" data-rm>احذف</button><span class="rmsg"></span></div></div>';
 $('qList').innerHTML=(dr.length?'<h4 class="sh">تحتاج مراجعة ('+dr.length+')</h4>'+dr.map(row).join(''):'')+(ok.length?'<details><summary class="sh">المعتمدة ('+ok.length+')</summary>'+ok.map(row).join('')+'</details>':'')+(BANK.length?'':'<p class="last">لا توجد أسئلة بعد.</p>');
 $('qList').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const it=b.closest('[data-id]'),q=BANK.find(x=>x.id===it.dataset.id);
  if('ed' in b.dataset)return qForm(q);
  if('rm' in b.dataset&&!confirm('حذف هذا السؤال من البنك؟'))return;
  b.disabled=true;const r='rm' in b.dataset?await X.sb.from('questions').delete().eq('id',q.id):await X.sb.from('questions').update({approved:!q.approved}).eq('id',q.id);
  if(r.error){b.disabled=false;it.querySelector('.rmsg').textContent='لم يُحفظ: '+r.error.message;return}loadBank()};
 drawBuilder();drawHwPick();
}

// ===== أكمل الآية: النص من Quran.com (نفس مصدر مصحف السبورة)، وكل الاختيارات نصوص قرآنية من الصفحات نفسها =====
const QAPI='https://api.quran.com/api/v4/',PG={};let CH=null;
async function getPage(n){if(PG[n])return PG[n];const r=await fetch(QAPI+'verses/by_page/'+n+'?fields=text_uthmani&per_page=50');if(!r.ok)throw new Error('تعذّر تحميل الصفحة '+n);return PG[n]=(await r.json()).verses}
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const bare=s=>s.replace(/[^\u0621-\u064A\u0671]/g,'');
const wds=s=>s.trim().split(/\s+/);
const cut=n=>Math.min(6,Math.max(2,Math.floor(n*.4)));
window.SahbiAyah=async function(p1,p2,n){
 if(!CH){const r=await fetch(QAPI+'chapters?language=ar').then(r=>r.json());CH={};for(const c of r.chapters)CH[c.id]=c.name_arabic}
 const ps=[];for(let p=p1;p<=p2;p++)ps.push(p);
 const all=(await Promise.all(shuf(ps).slice(0,6).map(getPage))).flat();
 const V=all.map(v=>{const [s,a]=v.verse_key.split(':').map(Number);return {s,a,t:v.text_uthmani.trim(),w:wds(v.text_uthmani)}});
 const out=[];
 for(const v of shuf(V)){if(out.length>=n)break;
  let q,right,pool;
  if(v.w.length>=6){const k=cut(v.w.length);right=v.w.slice(-k).join(' ');let head=v.w.slice(0,-k);if(head.length>14)head=['…',...head.slice(-14)];
   q='أكمل الآية '+v.a+' من سورة '+CH[v.s]+':\n﴿'+head.join(' ')+' …﴾';
   pool=V.filter(x=>x!==v&&x.w.length>=4).map(x=>({t:x.w.slice(-Math.min(k,x.w.length-1)).join(' '),d:Math.abs(x.w.length-v.w.length)}))}
  else{const nx=V.find(x=>x.s===v.s&&x.a===v.a+1);if(!nx||nx.w.length>14)continue;right=nx.t;
   q='ما الآية التي تلي الآية '+v.a+' من سورة '+CH[v.s]+'؟\n﴿'+v.t+'﴾';
   pool=V.filter(x=>x!==v&&x!==nx&&x.w.length<=14).map(x=>({t:x.t,d:Math.abs(x.w.length-nx.w.length)}))}
  const seen=new Set([bare(right)]),wrong=[];
  for(const x of shuf(pool).sort((a,b)=>a.d-b.d)){const b=bare(x.t);if(seen.has(b)||!b)continue;seen.add(b);wrong.push(x.t);if(wrong.length===3)break}
  if(wrong.length<2)continue;
  const opts=shuf([right,...wrong]);
  out.push({q,options:opts.map(o=>'﴿'+o+'﴾'),correct:opts.indexOf(right),explain:null,source:'سورة '+CH[v.s]+'، الآية '+(v.w.length>=6?v.a:v.a+1)});
 }
 return out;
};

// ===== المسابقة المباشرة =====
async function loadQuiz(my){
 const {data,error}=await X.sb.from('quiz_sessions').select('*').eq('halaqa_id',X.hid).order('created_at',{ascending:false}).limit(8);
 if(my&&my!==seq)return;
 if(error){$('quizSum').textContent='· تعذّر التحميل';$('quizBody').innerHTML='<p class="last">تعذّر التحميل: '+esc(error.message)+'</p>';return}
 OPEN=(data||[]).find(z=>z.phase!=='done')||null;PAST=(data||[]).filter(z=>z.phase==='done'&&z.asked_at);
 clearInterval(tick);clearInterval(clock);
 if(OPEN){$('quizT').open=true;$('quizSum').innerHTML='· <b class="newc">جارية الآن</b>';$('quizBody').innerHTML='<div id="qRun"></div>';LASTQ='';await poll();tick=setInterval(poll,2000)}
 else{$('quizSum').textContent=PAST.length?'· آخر مسابقة '+dm(PAST[0].created_at):'';$('quizBody').innerHTML='<div id="qBuild"></div><div id="qPast"></div>';buildShell();drawPast()}
}
function buildShell(){const j=X.juz;
 $('qBuild').innerHTML='<p class="last">اختر الأسئلة، ثم افتح المسابقة. تظهر في صفحة كل طالب فيدخلها بضغطة، وأنت تتحكم في كل سؤال.</p><div class="two"><div><label for="zT">اسم المسابقة</label><input id="zT" maxlength="80" value="مسابقة الحلقة"></div><div><label for="zS">وقت كل سؤال</label><select id="zS">'+[15,20,30,45,60,90].map(s=>'<option value="'+s+'"'+(s===30?' selected':'')+'>'+s+' ثانية</option>').join('')+'</select></div></div>'+
  '<label class="chk"><input type="checkbox" id="zTm"><span>تحدي فريقين <span class="opt">(يُقسَّم الحاضرون تلقائيًا، والنقاط للفريق)</span></span></label>'+
  '<h4 class="sh">أكمل الآية</h4><div class="ayrow"><div><label for="aF">من صفحة</label><input id="aF" type="number" min="1" max="604" value="'+j[1]+'"></div><div><label for="aT">إلى صفحة</label><input id="aT" type="number" min="1" max="604" value="'+j[2]+'"></div><div><label for="aN">العدد</label><select id="aN"><option>3</option><option selected>5</option><option>8</option><option>10</option></select></div><button type="button" class="btn ghost" id="aGo">أضف أسئلة آيات</button></div><div id="aMsg" aria-live="polite"></div>'+
  '<h4 class="sh">من بنك الأسئلة</h4><div id="zBank"></div><h4 class="sh">أسئلة المسابقة <span id="zN"></span></h4><div id="zSel"></div><button type="button" class="btn gold" id="zGo">افتح المسابقة للطلاب</button><div id="zMsg" aria-live="polite"></div>';
 $('aGo').onclick=async()=>{const a=+$('aF').value,b=+$('aT').value;if(!(a>=1&&b<=604&&a<=b))return msg($('aMsg'),'err','اكتب صفحات صحيحة من 1 إلى 604.');
  $('aGo').disabled=true;msg($('aMsg'),'ok','جارٍ تجهيز الآيات…');
  try{const r=await window.SahbiAyah(a,b,+$('aN').value),had=new Set(SEL.map(s=>s.q)),add=r.filter(x=>!had.has(x.q)).slice(0,30-SEL.length);SEL.push(...add);msg($('aMsg'),add.length?'ok':'err',add.length?'أُضيف '+add.length+' من أسئلة الآيات. راجعها في القائمة.':'لم تُضف أسئلة جديدة. وسّع الصفحات ثم حاول.');drawBuilder()}
  catch(e){msg($('aMsg'),'err','تعذّر تحميل نص الآيات. تحقّق من الاتصال ثم حاول.')}
  $('aGo').disabled=false};
 $('zGo').onclick=start;drawBuilder();
}
const asItem=q=>({q:q.q,options:q.options,correct:q.correct,explain:q.explain||null,source:q.source||null,bid:q.id});
function drawBuilder(){if(!$('zSel'))return;
 const ok=BANK.filter(q=>q.approved);SEL=SEL.filter(s=>!s.bid||ok.some(q=>q.id===s.bid));
 $('zBank').innerHTML=ok.length?ok.map(q=>'<label class="chk"><input type="checkbox" value="'+esc(q.id)+'"'+(SEL.some(s=>s.bid===q.id)?' checked':'')+'> <span>'+esc(q.q)+'</span></label>').join(''):'<p class="last">لا توجد أسئلة معتمدة بعد. اعتمدها من «بنك الأسئلة».</p>';
 for(const c of $('zBank').querySelectorAll('input'))c.onchange=()=>{if(c.checked){if(SEL.length>=30){c.checked=false;return msg($('zMsg'),'err','الحد الأقصى 30 سؤالًا.')}SEL.push(asItem(ok.find(q=>q.id===c.value)))}else SEL=SEL.filter(s=>s.bid!==c.value);drawBuilder()};
 $('zN').textContent='('+SEL.length+')';
 $('zSel').innerHTML=SEL.length?'<ol class="zsel">'+SEL.map((s,i)=>'<li><span class="qtx">'+esc(s.q)+'</span><small class="ok">الإجابة: '+esc(s.options[s.correct])+'</small><button type="button" class="btn ghost small" data-i="'+i+'">أزل</button></li>').join('')+'</ol>':'<p class="last">لم تختر أسئلة بعد.</p>';
 for(const b of $('zSel').querySelectorAll('[data-i]'))b.onclick=()=>{SEL.splice(+b.dataset.i,1);drawBuilder()};
 $('zGo').disabled=!SEL.length;
}
async function start(){const t=$('zT').value.trim();if(t.length<2)return msg($('zMsg'),'err','اكتب اسم المسابقة.');
 $('zGo').disabled=true;const {error}=await X.sb.from('quiz_sessions').insert({halaqa_id:X.hid,title:t,teams:$('zTm').checked,secs:+$('zS').value,items:SEL.map(({bid,...s})=>s)});
 if(error){$('zGo').disabled=false;msg($('zMsg'),'err',/quiz_one_open|duplicate/.test(error.message)?'توجد مسابقة مفتوحة لهذه الحلقة. حدّث الصفحة.':'لم تُفتح: '+error.message);return}
 SEL=[];loadQuiz()}
async function poll(){if(!OPEN||document.hidden)return;const id=OPEN.id;
 const [z,p,a]=await Promise.all([X.sb.from('quiz_sessions').select('*').eq('id',id).maybeSingle(),X.sb.from('quiz_players').select('student_id,team').eq('quiz_id',id),X.sb.from('quiz_answers').select('qi,student_id,choice,ok').eq('quiz_id',id)]);
 if(!OPEN||OPEN.id!==id)return;
 if(z.error||p.error||a.error){const m=$('rMsg');if(m)msg(m,'err','انقطع الاتصال. نحاول مرة أخرى…');return}
 if(!z.data||z.data.phase==='done')return loadQuiz();
 OPEN=z.data;PL=p.data||[];AN=a.data||[];drawRun()}
const counted=z=>!z.asked_at?0:z.phase==='ask'?z.qi:z.qi+1;
function teamPct(z,pl,an){const c=counted(z);return [1,2].map(t=>{const m=pl.filter(p=>p.team===t).map(p=>p.student_id),g=an.filter(a=>a.ok&&a.qi<c&&m.includes(a.student_id)).length;return {t,size:m.length,pct:c&&m.length?Math.round(100*g/(c*m.length)):0}})}
const teamBox=T=>'<div class="qteams">'+T.map(x=>'<div class="tm'+x.t+'"><b>'+TEAM[x.t]+'</b><span>'+x.pct+'%</span><small>'+x.size+' طالب</small></div>').join('')+'</div>';
function drawRun(){const z=OPEN,el=$('qRun');if(!el)return;const it=z.items[z.qi],now=AN.filter(a=>a.qi===z.qi),n=z.items.length,last=z.qi+1>=n;
 const namesOpen=el.querySelector('details.names')&&el.querySelector('details.names').open;
 let h='<div class="qzt"><div class="qhead"><b>'+esc(z.title)+'</b><span>'+PL.length+' مشارك'+(z.phase!=='lobby'?' · السؤال '+(z.qi+1)+' من '+n:' · '+n+' أسئلة')+'</span></div>';
 if(z.phase==='lobby')h+='<p class="last">يظهر الآن لكل طالب زر «ادخل المسابقة» في صفحته. ابدأ عندما يدخل الحاضرون.</p>';
 else{h+='<div class="qq'+(ayah(it.q)?' ay':'')+'">'+esc(it.q)+'</div><div class="qopts">'+it.options.map((o,i)=>{const c=now.filter(a=>a.choice===i).length,rv=z.phase==='reveal';return '<div class="qo'+(ayah(o)?' ay':'')+(rv&&i===it.correct?' right':'')+'">'+esc(o)+(rv?'<em>'+c+'</em>':'')+'</div>'}).join('')+'</div>';
  h+=z.phase==='ask'?'<p class="qmeta"><b id="rClk"></b> أجاب '+now.length+' من '+PL.length+'</p>':'<p class="qmeta">أجاب بشكل صحيح '+now.filter(a=>a.ok).length+' من '+PL.length+'</p>'+(it.explain||it.source?'<p class="tnote">'+esc([it.explain,it.source?'المصدر: '+it.source:''].filter(Boolean).join(' · '))+'</p>':'')}
 if(z.teams)h+=teamBox(teamPct(z,PL,AN));
 h+='<div class="rec-act">'+(z.phase==='lobby'?'<button type="button" class="btn gold" data-a="next">ابدأ السؤال الأول</button>':z.phase==='ask'?'<button type="button" class="btn gold" data-a="reveal">اكشف الإجابة</button>':last?'':'<button type="button" class="btn gold" data-a="next">السؤال التالي</button>')+'<button type="button" class="btn'+(z.phase==='reveal'&&last?' gold':' ghost')+'" data-a="end">أنهِ المسابقة</button></div><div id="rMsg" aria-live="polite"></div>'+
  '<details class="names"'+(namesOpen?' open':'')+'><summary>أسماء المشاركين <small>(لك وحدك، فلا تفتحها وأنت تشارك الشاشة)</small></summary><ul>'+PL.map(p=>{const a=now.find(x=>x.student_id===p.student_id);return '<li>'+esc(nm(p.student_id))+(p.team?' · '+TEAM[p.team]:'')+(z.phase==='ask'?(a?' · أجاب':' · لم يجب بعد'):z.phase==='reveal'?(a?(a.ok?' · صحيحة':' · غير صحيحة'):' · لم يجب'):'')+'</li>'}).join('')+'</ul></details></div>';
 if(h===LASTQ)return;LASTQ=h;el.innerHTML=h;
 clearInterval(clock);if(z.phase==='ask'){if(T0.q!==z.id+z.qi)T0={q:z.id+z.qi,t:Date.parse(z.asked_at)};const f=()=>{const l=Math.max(0,Math.min(z.secs,Math.ceil(z.secs-(Date.now()-T0.t)/1000)));if($('rClk'))$('rClk').textContent=l?l+' ثانية ·':'انتهى الوقت ·'};f();clock=setInterval(f,500)}
 for(const b of el.querySelectorAll('[data-a]'))b.onclick=()=>step(b.dataset.a)}
async function step(act){const z=OPEN;if(act==='end'&&z.phase!=='lobby'&&!(z.phase==='reveal'&&z.qi+1>=z.items.length)&&!confirm('إنهاء المسابقة قبل اكتمال الأسئلة؟'))return;
 for(const b of $('qRun').querySelectorAll('[data-a]'))b.disabled=true;
 const {error}=await X.sb.rpc('quiz_step',{qz:z.id,act});
 if(error){msg($('rMsg'),'err','لم يتم: '+error.message);for(const b of $('qRun').querySelectorAll('[data-a]'))b.disabled=false;return}
 if(act==='next')T0={q:z.id+(z.phase==='lobby'?0:z.qi+1),t:Date.now()};
 LASTQ='';if(act==='end')return loadQuiz();await poll()}
function drawPast(){$('qPast').innerHTML=PAST.length?'<h4 class="sh">آخر المسابقات</h4>'+PAST.map(z=>'<div class="ritem" data-id="'+esc(z.id)+'"><div class="rhead"><b>'+esc(z.title)+'</b><small>'+dm(z.created_at)+' · '+counted(z)+' أسئلة'+(z.teams?' · فريقان':'')+'</small></div><div class="rbody"><button type="button" class="btn ghost small" data-r>النتائج</button><button type="button" class="btn ghost small" data-d>احذف</button></div><div class="res"></div></div>').join(''):'';
 $('qPast').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const it=b.closest('[data-id]'),z=PAST.find(x=>x.id===it.dataset.id);
  if('d' in b.dataset){if(!confirm('حذف هذه المسابقة ونتائجها نهائيًا؟'))return;const {error}=await X.sb.from('quiz_sessions').delete().eq('id',z.id);if(error)return msg(it.querySelector('.res'),'err','لم تُحذف: '+error.message);return loadQuiz()}
  const box=it.querySelector('.res');if(box.innerHTML){box.innerHTML='';return}
  const [p,a]=await Promise.all([X.sb.from('quiz_players').select('student_id,team').eq('quiz_id',z.id),X.sb.from('quiz_answers').select('qi,student_id,ok').eq('quiz_id',z.id)]);
  if(p.error||a.error)return msg(box,'err','تعذّر التحميل.');
  const c=counted(z);box.innerHTML=(z.teams?teamBox(teamPct(z,p.data,a.data)):'')+'<table class="acc"><thead><tr><th>الطالب</th><th>إجاباته الصحيحة</th></tr></thead><tbody>'+p.data.map(x=>'<tr><td>'+esc(nm(x.student_id))+'</td><td>'+a.data.filter(y=>y.student_id===x.student_id&&y.ok&&y.qi<c).length+' من '+c+'</td></tr>').join('')+'</tbody></table>'}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&OPEN)poll()});

// ===== الواجبات =====
function hwShell(){const d=new Date();d.setDate(d.getDate()+6);
 $('hwBody').innerHTML='<details class="pform" id="hwNew"><summary><b>واجب جديد</b></summary><div class="stack"><div class="att" id="hK">'+Object.keys(KIND).map((k,i)=>'<label><input type="radio" name="hk" value="'+k+'"'+(i?'':' checked')+'> '+KIND[k]+'</label>').join('')+'</div><p class="last" id="hHint"></p>'+
  '<div class="two"><div><label for="hT">عنوان الواجب</label><input id="hT" maxlength="120"></div><div><label for="hD">آخر موعد للتسليم</label><input id="hD" type="date" value="'+iso(d)+'"></div></div><div><label for="hX" id="hXl">التفاصيل</label><textarea id="hX" rows="2" maxlength="800"></textarea></div><div id="hPick"></div>'+
  '<div><button type="button" class="btn" id="hGo">أرسل الواجب إلى الطلاب</button><div id="hMsg" aria-live="polite"></div></div></div></details><div id="hwList"></div>';
 for(const r of $('hK').querySelectorAll('input'))r.onchange=drawHwPick;drawHwPick();
 $('hGo').onclick=async()=>{const kind=hk(),t=$('hT').value.trim(),due=$('hD').value;
  if(t.length<2)return msg($('hMsg'),'err','اكتب عنوان الواجب.');if(!due||due<iso(new Date()))return msg($('hMsg'),'err','اختر موعد تسليم من اليوم فصاعدًا.');
  if(kind==='text'&&$('hX').value.trim().length<3)return msg($('hMsg'),'err','اكتب السؤال المطلوب.');
  const qs=BANK.filter(q=>q.approved&&HWSEL.has(q.id));if(kind==='quiz'&&!qs.length)return msg($('hMsg'),'err','اختر سؤالًا واحدًا على الأقل.');if(qs.length>30)return msg($('hMsg'),'err','الحد الأقصى 30 سؤالًا.');
  if(!confirm('سيظهر الواجب «'+t+'» لطلاب الحلقة وأولياء أمورهم الآن. هل ترسله؟'))return;
  $('hGo').disabled=true;const {error}=await X.sb.from('homework').insert({halaqa_id:X.hid,kind,title:t,details:$('hX').value.trim()||null,due_date:due,items:kind==='quiz'?qs.map(asItem).map(({bid,...s})=>s):null});$('hGo').disabled=false;
  if(error)return msg($('hMsg'),'err','لم يُرسل: '+error.message);
  $('hT').value=$('hX').value='';HWSEL.clear();drawHwPick();msg($('hMsg'),'ok','أُرسل الواجب إلى الطلاب.');loadHw()}}
const hk=()=>$('hK').querySelector('input:checked').value;
const HINT={quiz:'اختيار من متعدد، وتُصحَّح تلقائيًا. تظهر الإجابات للطالب بعد التسليم.',voice:'يسجّل الطالب تسميعه من صفحته، ويصلك في «التسميعات الصوتية» فتقيّمه بالنجوم.',text:'يكتب الطالب إجابته، فتقرؤها وترد عليه بملاحظة.',task:'ذكر أو خُلُق يعمله الطالب خلال الأسبوع، ثم يعلّم أنه أنجزه.'};
const HX={quiz:'التفاصيل <span class="opt">(اختياري)</span>',voice:'المطلوب تسميعه <span class="opt">(السورة أو الصفحات)</span>',text:'السؤال',task:'ما المطلوب؟'};
function drawHwPick(){if(!$('hPick'))return;const k=hk();$('hHint').textContent=HINT[k];$('hXl').innerHTML=HX[k];
 const ok=BANK.filter(q=>q.approved);$('hPick').innerHTML=k!=='quiz'?'':'<label>الأسئلة</label>'+(ok.length?ok.map(q=>'<label class="chk"><input type="checkbox" value="'+esc(q.id)+'"'+(HWSEL.has(q.id)?' checked':'')+'> <span>'+esc(q.q)+'</span></label>').join(''):'<p class="last">لا توجد أسئلة معتمدة بعد. اعتمدها من «بنك الأسئلة».</p>');
 for(const c of $('hPick').querySelectorAll('input'))c.onchange=()=>c.checked?HWSEL.add(c.value):HWSEL.delete(c.value)}
async function loadHw(my){
 const {data,error}=await X.sb.from('homework').select('*').eq('halaqa_id',X.hid).order('created_at',{ascending:false}).limit(20);
 if(error){if(my&&my!==seq)return;$('hwSum').textContent='· تعذّر التحميل';$('hwList').innerHTML='<p class="last">تعذّر التحميل: '+esc(error.message)+'</p>';return}
 const ids=data.map(h=>h.id),dq=ids.length?await X.sb.from('homework_done').select('*').in('homework_id',ids):{data:[]};
 if(my&&my!==seq)return;
 if(dq.error){$('hwSum').textContent='· تعذّر التحميل';$('hwList').innerHTML='<p class="last">تعذّر تحميل التسليمات: '+esc(dq.error.message)+'</p>';return}
 const D=dq.data,td=iso(new Date()),act=data.filter(h=>h.due_date>=td).length,wait=D.filter(d=>d.body&&!d.reviewed_at&&(data.find(h=>h.id===d.homework_id)||{}).kind==='text').length;
 $('hwSum').innerHTML=data.length?'· '+(wait?'<b class="newc">'+wait+' إجابة تنتظر قراءتك</b> · ':'')+act+' واجب جارٍ':'· لا توجد واجبات بعد';
 const openIds=new Set([...$('hwList').querySelectorAll('details[open]')].map(x=>x.dataset.id));
 const cell=(h,d)=>{if(!d)return '<span class="no">لم يُسلِّم</span>';const late=iso(new Date(d.submitted_at))>h.due_date?' <small>(بعد الموعد)</small>':'';
  if(h.kind==='quiz')return '<b>'+d.score+' من '+d.total+'</b>'+late;
  if(h.kind==='voice')return 'أُرسل التسجيل'+late+' <small>(قيّمه من «التسميعات الصوتية»)</small>';
  return (h.kind==='task'?'<b>أنجز ✓</b>':'')+late+(d.body?'<p class="ansx">'+esc(d.body)+'</p>':'')};
 $('hwList').innerHTML=data.map(h=>{const ds=D.filter(d=>d.homework_id===h.id),n=X.students.filter(s=>ds.some(d=>d.student_id===s.id)).length;
  return '<details class="ritem" data-id="'+esc(h.id)+'"'+(openIds.has(h.id)?' open':'')+'><summary><b>'+esc(h.title)+'</b> <small>'+KIND[h.kind]+' · حتى '+dm(h.due_date)+(h.due_date<td?' (انتهى)':'')+' · سلّم '+n+' من '+X.students.length+'</small></summary>'+(h.details?'<p class="last">'+esc(h.details)+'</p>':'')+
   '<div class="acc-wrap"><table class="acc"><thead><tr><th>الطالب</th><th>التسليم</th><th>ملاحظتك له</th></tr></thead><tbody>'+X.students.map(s=>{const d=ds.find(x=>x.student_id===s.id);return '<tr><td>'+esc(s.full_name)+'</td><td>'+cell(h,d)+'</td><td>'+(d&&h.kind!=='voice'?'<div class="hn" data-s="'+esc(s.id)+'"><input maxlength="300" aria-label="ملاحظة إلى '+esc(s.full_name)+'" value="'+esc(d.teacher_note||'')+'"><button type="button" class="btn small" data-sv>'+(d.reviewed_at?'حدّث':'تمت القراءة')+'</button><span class="rmsg"></span></div>':'')+'</td></tr>'}).join('')+'</tbody></table></div><button type="button" class="btn ghost small" data-del>احذف الواجب</button> <span class="dmsg"></span></details>'}).join('');
 $('hwList').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const it=b.closest('[data-id]'),id=it.dataset.id;
  if('del' in b.dataset){if(!confirm('حذف الواجب وكل تسليمات الطلاب له نهائيًا؟'))return;b.disabled=true;const {error}=await X.sb.from('homework').delete().eq('id',id);if(error){b.disabled=false;it.querySelector('.dmsg').textContent='لم يُحذف: '+error.message;return}return loadHw()}
  const r=b.closest('.hn');b.disabled=true;const {error}=await X.sb.from('homework_done').update({teacher_note:r.querySelector('input').value.trim()||null,reviewed_at:new Date().toISOString()}).eq('homework_id',id).eq('student_id',r.dataset.s);b.disabled=false;
  const m=r.querySelector('.rmsg');m.className='rmsg '+(error?'err':'ok');m.textContent=error?'لم يُحفظ: '+error.message:'حُفظ ✓'}
}

// ===== صندوق الأسئلة =====
async function loadAsk(my){
 const ids=X.students.map(s=>s.id);if(!ids.length){$('askBody').innerHTML='';$('askSum').textContent='';return}
 const {data,error}=await X.sb.from('class_questions').select('*').in('student_id',ids).order('created_at',{ascending:false}).limit(60);
 if(my&&my!==seq)return;
 if(error){$('askSum').textContent='· تعذّر التحميل';$('askBody').innerHTML='<p class="last">تعذّر التحميل: '+esc(error.message)+'</p>';return}
 const nw=data.filter(q=>!q.answered_at).length;$('askSum').innerHTML=data.length?'· '+(nw?'<b class="newc">'+nw+' جديد</b> · ':'')+data.length+' سؤال وفائدة':'· لا توجد أسئلة';
 $('askBody').innerHTML='<div class="docbar"><p class="last" style="margin:0">لا يرى اسم السائل أحد غيرك. إن أجبت في الحلقة فاضغط «أجبت عنه» من غير كتابة.</p><button type="button" class="btn ghost small" id="askR">حدّث</button></div>'+data.map(q=>'<div class="ritem'+(q.answered_at?'':' new')+'" data-id="'+esc(q.id)+'"><div class="ansx">'+esc(q.body)+'</div><details class="names"><summary>اسم السائل</summary>'+esc(nm(q.student_id))+'</details><div class="rbody"><input class="rnote" maxlength="800" aria-label="الإجابة" placeholder="إجابتك (اختياري، يراها السائل)" value="'+esc(q.answer||'')+'"><button type="button" class="btn small" data-ok>'+(q.answered_at?'حدّث':'أجبت عنه')+'</button><span class="rmsg"></span></div></div>').join('');
 $('askR').onclick=()=>loadAsk();
 for(const b of $('askBody').querySelectorAll('[data-ok]'))b.onclick=async()=>{const it=b.closest('.ritem');b.disabled=true;const {error}=await X.sb.from('class_questions').update({answer:it.querySelector('.rnote').value.trim()||null,answered_at:new Date().toISOString()}).eq('id',it.dataset.id);b.disabled=false;const m=it.querySelector('.rmsg');m.className='rmsg '+(error?'err':'ok');m.textContent=error?'لم يُحفظ: '+error.message:'حُفظ ✓';if(!error){it.classList.remove('new');const n=$('askBody').querySelectorAll('.ritem.new').length;$('askSum').innerHTML='· '+(n?'<b class="newc">'+n+' جديد</b> · ':'')+data.length+' سؤال وفائدة'}};
}
})();
