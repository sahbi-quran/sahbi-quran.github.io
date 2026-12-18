// عرض نصوص المناهج (Markdown مبسّط) بأمان: كل النص يُهرَّب، ولا يُسمح بأي HTML من المحتوى.
// يدعم: العناوين، الجداول، الاقتباس، القوائم، الخط العريض، الكود، الفاصل،
// وأسئلة الطالب: سطر يبدأ بـ "?? " سؤال، والسطر بعده يبدأ بـ "=> " إجابته (تُخفى حتى يضغط الطالب).
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
window.SahbiMD=function(md){
 const L=String(md||'').replace(/\r/g,'').split('\n');let o='',i=0;
 while(i<L.length){const l=L[i],t=l.trim();
  if(!t){i++;continue}
  let m;
  if(m=t.match(/^(#{1,4})\s+(.*)$/)){const n=Math.min(m[1].length+1,5);o+='<h'+n+'>'+inl(m[2])+'</h'+n+'>';i++;continue}
  if(/^(-{3,}|\*{3,})$/.test(t)){o+='<hr>';i++;continue}
  if(t.startsWith('|')){const rows=[];while(i<L.length&&L[i].trim().startsWith('|'))rows.push(L[i++].trim());
   const body=rows.filter(r=>!/^\|[\s:|-]+\|$/.test(r));const head=body.shift();
   o+='<div class="mdt"><table><thead><tr>'+cells(head).map(c=>'<th>'+inl(c)+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+cells(r).map(c=>'<td>'+inl(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';continue}
  if(t.startsWith('>')){const q=[];while(i<L.length&&L[i].trim().startsWith('>'))q.push(L[i++].trim().replace(/^>\s?/,''));o+='<blockquote>'+q.map(inl).join('<br>')+'</blockquote>';continue}
  if(t.startsWith('?? ')){const q=t.slice(3);i++;let a='';if(i<L.length&&L[i].trim().startsWith('=> ')){a=L[i].trim().slice(3);i++}
   o+='<div class="mdq"><p>'+inl(q)+'</p>'+(a?'<details><summary>اعرض الإجابة</summary><p>'+inl(a)+'</p></details>':'')+'</div>';continue}
  if(/^[-*]\s+/.test(t)||/^\d+[.)]\s+/.test(t)){const ol=/^\d/.test(t),it=[];
   while(i<L.length&&(ol?/^\s*\d+[.)]\s+/:/^\s*[-*]\s+/).test(L[i]))it.push(L[i++].trim().replace(ol?/^\d+[.)]\s+/:/^[-*]\s+/,''));
   o+=(ol?'<ol>':'<ul>')+it.map(x=>'<li>'+inl(x)+'</li>').join('')+(ol?'</ol>':'</ul>');continue}
  const p=[];while(i<L.length&&L[i].trim()&&!/^(#{1,4}\s|\||>|\?\? |[-*]\s|\d+[.)]\s|-{3,}$)/.test(L[i].trim()))p.push(L[i++].trim());
  if(!p.length){o+='<p>'+inl(t)+'</p>';i++;continue}
  o+='<p>'+p.map(inl).join('<br>')+'</p>'}
 return '<div class="md">'+o+'</div>'};
})();
