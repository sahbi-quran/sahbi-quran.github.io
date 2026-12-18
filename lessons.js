// "دروسي": الدروس التي اعتمدتها الإدارة لحلقة الطالب (نسخة الطالب فقط)
window.SahbiLessons=async function(sb,sid,box){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const {data,error}=await sb.rpc('my_lessons',{sid});
 if(error||!data||!data.length){box.hidden=true;box.innerHTML='';return}
 box.hidden=false;
 box.innerHTML='<div class="card lessons"><h3>دروسي</h3>'+data.map((l,i)=>'<details class="les"'+(i===0?' open':'')+'><summary>'+esc((l.num?l.num+'. ':'')+l.title)+'<span>'+esc([l.series,l.lesson_date].filter(Boolean).join(' · '))+'</span></summary>'+window.SahbiMD(l.student_md)+'</details>').join('')+'</div>';
};
