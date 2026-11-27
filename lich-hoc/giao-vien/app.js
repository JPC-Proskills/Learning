'use strict';
const C=ScheduleCore,$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY=window.PSLichIsDemo?'proskills-planner-demo-nov-2026':'proskills-planner-v1',DAYS=['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ nhật'],TIMES=[['08:00','09:30'],['10:00','11:30'],['13:15','14:45'],['15:15','16:45'],['17:45','19:15'],['19:45','21:15']];
const PERIOD_START=['08:00','08:45','10:00','10:45','13:15','14:00','15:15','16:00','17:45','18:30','19:45','20:30'],PERIOD_END=['08:45','09:30','10:45','11:30','14:00','14:45','16:00','16:45','18:30','19:15','20:30','21:15'];
let db=C.clone(SEED),loadError='';try{const saved=localStorage.getItem(KEY);if(saved){const parsed=JSON.parse(saved);C.validate(parsed);db=parsed}}catch(e){loadError='Không đọc được dữ liệu đã lưu. Đang hiển thị dữ liệu mẫu; hãy khôi phục bản sao lưu nếu cần.'}
C.ensureRooms(db);
let weekId=accessibleWeeks()[0].id,tab='calendar',view='list',catalog='classes',programId='TTS',query='',teacherFilter='',classFilter='',allWeeks=false,showWeekend=false,sortBy='time';
const week=()=>accessibleWeeks().find(w=>w.id===weekId),cls=id=>db.classes.find(c=>c.id===id),teacher=id=>db.teachers.find(t=>t.id===id),program=id=>db.programs.find(p=>p.id===id),lesson=id=>db.programs.flatMap(p=>p.lessons).find(l=>l.id===id);
const shortDate=s=>new Date(s+'T12:00:00').toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'}),dateLabel=s=>new Date(s+'T12:00:00').toLocaleDateString('vi-VN'),norm=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[đĐ]/g,'d').toLowerCase();
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),5000)}
function save({touchSchedule=true}={}){
 if(!requireTeacher())return false;
 if(touchSchedule){
  db.updatedAt=new Date().toISOString();
  const savedWeek=db.weeks.find(w=>w.id===weekId);
  if(savedWeek)savedWeek.updatedAt=db.updatedAt;
 }
 try{
  localStorage.setItem(KEY,JSON.stringify(db));
  $('#save-state').textContent='Đã lưu';
  $('#schedule-updated').textContent=updatedText();
  $('#sidebar-updated').textContent=updatedText();
  return true;
 }catch(error){
  $('#save-state').textContent='Chưa lưu được';
  toast('Không lưu được trên trình duyệt. Hãy tải bản sao lưu JSON ngay.');
  return false;
 }
}
function modal(title,html){
 $('#dialog-title').textContent=title;
 $('#dialog-body').innerHTML=html;
 if(!$('#dialog').open){$('#dialog').showModal();rememberNavigation(true);}
}
function close(){ $('#dialog').close() }
$('#dialog-close').onclick=close;
const error=s=>{$('#form-error').textContent=s};
const options=(arr,value,blank)=>`${blank!==undefined?`<option value="">${esc(blank)}</option>`:''}`+arr.map(x=>`<option value="${esc(x.id)}" ${x.id===value?'selected':''}>${esc(x.name||x.title)}</option>`).join('');
function init(){
 applyModeUI();
 const admin=isTeacher();
 const names={
  calendar:[admin?'Lịch học trong tuần':'Lịch tuần',''],
  search:['Tra cứu lịch học',''],
  workload:['Công suất giáo viên','Theo dõi số tiết ban ngày và buổi tối theo khoảng ngày.'],
  catalog:['Chương trình đào tạo','Quản lý giáo viên, lớp học và lộ trình giảng dạy.'],
  greetings:['Lịch chào','']
 };
 document.querySelectorAll('[data-tab]').forEach(button=>{
  button.classList.toggle('active',button.dataset.tab===tab);
  if(button.dataset.tab===tab)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 });
 $('#page-title').textContent=names[tab][0];
 $('#page-desc').textContent=names[tab][1];
 const visible=week(),label=StudentCore.weekLabel(visible.start),weeks=accessibleWeeks();
 $('#weekbar').hidden=tab==='catalog'||!admin&&!StudentFeed.visibleWeek(acceptedFeed,todayVN());
 $('#week-label').textContent='Tuần '+(admin?label:label.replace('-',' - '));
 const timestamp=StudentCore.updateLabel(visible.updatedAt)||StudentCore.updateLabel(acceptedFeed?.publishedAt);
 $('#week-range').textContent=admin?
  '':
  (timestamp?'(Cập nhật gần nhất: '+timestamp+')':'');
 $('.week-select').hidden=!admin;
 $('#week-select').innerHTML=admin?options(weeks.map(w=>({id:w.id,name:StudentCore.weekLabel(w.start)})),weekId):'';
 renderWeekTabs(weeks);

 $('#schedule-updated').textContent=admin?updatedText():'';
 $('#sidebar-updated').textContent=admin?updatedText():publicUpdateText();
 updateViewControl();
 render();
}
function updateViewControl(){
 const control=$('#view-control'),admin=isTeacher();
 control.hidden=admin?tab!=='calendar':tab==='search'&&!studentApplied;
 if(!admin){
  const grid=view==='grid',label=grid?'Lịch tuần':'Danh sách';
  const next=grid?'Danh sách':'Lịch tuần';
  control.innerHTML=`<button type="button" class="student-view-toggle" data-view="${grid?'list':'grid'}"
   title="Chuyển sang ${next}">${icon(grid?'calendar_month':'view_agenda')}<span>${label}</span></button>`;
  return;
 }
 const modes=[['list','Danh sách','view_agenda'],['grid','Lịch tuần','calendar_month'],['table','Dữ liệu','table_chart']];
 const position=modes.findIndex(([key])=>key===view);
 const [,label,symbol]=modes[position<0?0:position];
 const [next,nextLabel]=modes[(position+1)%modes.length];
 control.innerHTML=`<button type="button" class="button small" data-view="${next}" title="Chuyển sang ${nextLabel}">
  ${icon(symbol)}<span>${label}</span></button>`;
}
function sortRows(r){return r.sort((a,b)=>(sortBy==='teacher'?(teacher(a.teacherId)?.name||'').localeCompare(teacher(b.teacherId)?.name||'','vi'):sortBy==='class'?(cls(a.classId)?.name||'').localeCompare(cls(b.classId)?.name||'','vi'):0)||a.date.localeCompare(b.date)||a.start-b.start)}
function sortControl(){return `<label class="sort-control">Sắp xếp<select id="sort-by" aria-label="Sắp xếp lịch">${[['time','Theo ngày, giờ'],['teacher','Theo tên giáo viên'],['class','Theo tên lớp']].map(([v,n])=>`<option value="${v}" ${sortBy===v?'selected':''}>${n}</option>`).join('')}</select></label>`}
function rows(){return sortRows((tab==='search'&&allWeeks?(isTeacher()?db.weeks:accessibleWeeks()):[week()]).flatMap(w=>w.entries.map(e=>({...e,weekId:w.id,date:C.addDays(w.start,e.day)}))).filter(e=>(isTeacher()||e.status!=='cancelled')&&(!teacherFilter||e.teacherId===teacherFilter)&&(!classFilter||e.classId===classFilter)&&(!query||norm([cls(e.classId)?.name,teacher(e.teacherId)?.name,e.title,e.room,e.campus].join(' ')).includes(norm(query)))))}

function filterSelect(id,label,arr,value,blank){const selected=arr.find(x=>x.id===value);return `<label class="filter-select ${value?'':'is-placeholder'}"><select id="${id}" aria-label="${label}">${options(arr,value,blank)}</select><span class="filter-select-value" aria-hidden="true">${esc(selected?.name||blank)}</span></label>`}
function filters(search=false){return `<div class="filters"><div class="search-field">${icon('search')}<input id="search" class="search-input" placeholder="Tìm lớp, giáo viên, chuyên đề…" aria-label="Tìm lớp, giáo viên, chuyên đề" value="${esc(query)}"></div>${filterSelect('teacher-filter','Lọc giáo viên',db.teachers,teacherFilter,'Tất cả giáo viên')}${filterSelect('class-filter','Lọc lớp',db.classes,classFilter,'Tất cả lớp')}</div>${search?`<label class="check-label"><input id="all-weeks" type="checkbox" ${allWeeks?'checked':''}> Tìm trong mọi tuần</label>`:''}`}

function stat(icon,n,label,color=''){return `<div class="stat"><span class="stat-icon ${color}">${window.icon(({'▦':'event','▣':'school','♙':'groups','◷':'schedule','☀':'light_mode','☾':'nights_stay','✓':'task_alt'})[icon]||icon)}</span><div><strong>${n}</strong><small>${label}</small></div></div>`}
function badge(e){return (e.demo?'<span class="tag">Minh họa</span>':'')+(e.suggested?'<span class="tag">Gợi ý tuần mới</span>':'')+(e.needsReview?'<span class="tag warn">Cần rà soát</span>':'')+(e.status==='done'?'<span class="tag">✓ Đã dạy</span>':'')+(e.status==='cancelled'?'<span class="tag">Đã hủy</span>':'')}
function card(e,conflictIds=new Set(),inList=false){const c=cls(e.classId),p=c?.programId;return `<button class="session ${p?'has-program-color':'other'} ${e.status==='cancelled'?'cancelled':''} ${conflictIds.has(e.id)?'conflict':''}" style="${p?'--program-color:'+programAccent(program(p)):''}" data-entry="${esc(e.id)}" data-inweek="${esc(e.weekId||weekId)}" title="${esc(inList?StudentCore.firstLine(e.title):e.title)}"><b>${esc(c?.name||'Lớp chưa xác định')}</b><div class="topic">${esc(inList?StudentCore.firstLine(e.title):e.title)}</div><span class="teacher">${teacherChip(e.teacherId)}</span><div class="location"><span>${icon('meeting_room')}${esc(locationLabel(e))}</span></div>${badge(e)}${conflictIds.has(e.id)?'<span class="tag warn">⚠ Trùng lịch</span>':''}</button>`}
function render(){if(!isTeacher()){renderStudent();return}const r=rows(),content=$('#content');let html='';if(loadError)html+=`<div class="notice">${esc(loadError)}</div>`;
 if(tab==='calendar'){
 for(const notice of week().notices||[])html+=`<div class="notice">${esc(DAYS[notice.day]+' · '+notice.text)}</div>`;
 const active=r.filter(e=>e.status!=='cancelled'),conf=C.conflicts(week().entries),confIds=new Set(conf.flatMap(x=>[x.a,x.b]));
 const events=C.distinctEvents(active);
 if(isTeacher())html+=`<div class="stats">${stat('▦',events.length,'Buổi học trong bộ lọc')}${stat('▣',new Set(active.map(e=>e.classId)).size,'Lớp được xếp lịch','purple')}${stat('♙',new Set(active.map(e=>e.teacherId)).size,'Giáo viên giảng dạy','blue')}${stat('◷',events.reduce((n,e)=>n+e.end-e.start+1,0),'Tiết giảng dạy','orange')}</div>`;
 if(isTeacher()&&conf.length)html+=`<div class="notice">⚠ Có ${conf.length} cặp buổi trùng lịch trong tuần. <button id="show-conflicts">Xem chi tiết</button></div>`;
 html+=`<section class="panel"><div class="toolbar">${filters()}</div><div class="subbar"><div class="legend">${db.programs.map(p=>`<span style="--legend-color:${programAccent(p)}">${esc(p.name.split(' ·')[0])}</span>`).join('')}<span style="--legend-color:var(--kraft)">Chưa gán chương trình</span></div><div><label class="check-label"><input id="weekend" type="checkbox" ${showWeekend?'checked':''}> Hiện Thứ 7, CN</label></div>${sortControl()}${isTeacher()?`<button id="add-session" class="button small">${icon('add')}Thêm buổi học</button>`:''}</div>`;
 if(view==='grid')html+=calendar(r,confIds);else if(view==='table')html+=table(r);else html+=list(r,confIds);html+='</section>';
 }else if(tab==='search'){html+=`<div class="notice green">Tìm theo chuyên đề để xem buổi học ở các lớp khác. Học viên cần xác nhận với giáo viên trước khi tham gia học bù.</div><section class="panel"><div class="toolbar">${filters(true)}</div><div class="subbar">Tìm thấy ${r.length} buổi học ${allWeeks?'trong các tuần đã lưu':'trong tuần đang chọn'}</div>${list(r)}</section>`}
 else if(tab==='workload')html+=workloadPage();
 else if(tab==='greetings')html+=greetingsPanel();
 else html+=catalogPage();
 content.innerHTML=html;wireContent();
}
function calendar(r,conf){const weekend=showWeekend||!isTeacher()&&r.some(e=>e.day>=5);const dates=Array.from({length:weekend?7:5},(_,i)=>C.addDays(week().start,i));let h='<div class="grid-scroll"><div class="calendar '+(weekend?'weekend':'')+'"><div class="cal-header">CA HỌC</div>'+dates.map((d,i)=>`<div class="cal-header ${d===new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())?'today':''}"><strong>${DAYS[i]}</strong><b>${shortDate(d)}</b></div>`).join('');for(let s=0;s<6;s++){h+=`<div class="cal-time ${s>=4?'night':''}"><b>Tiết ${s*2+1}–${s*2+2}</b><small>${TIMES[s][0]}<br>${TIMES[s][1]}</small></div>`;for(let d=0;d<dates.length;d++){const es=r.filter(e=>e.day===d&&Math.floor((e.start-1)/2)===s),cont=r.filter(e=>e.day===d&&e.start<s*2+1&&e.end>=s*2+1);h+=`<div class="cal-cell">${es.map(e=>card(e,conf)).join('')}${cont.map(e=>`<button class="button small" data-entry="${esc(e.id)}" data-inweek="${weekId}">Tiếp tiết ${e.start}–${e.end} · ${esc(cls(e.classId)?.name)}</button>`).join('')}${isTeacher()?`<button class="cell-add" data-add-day="${d}" data-add-start="${s*2+1}" aria-label="Thêm buổi ${DAYS[d]} tiết ${s*2+1}">${icon('add')}</button>`:''}</div>`}}
 return h+'</div></div>'+(r.some(e=>e.day>=5)&&!weekend?'<div class="notice">Có buổi học cuối tuần. Bật “Hiện Thứ 7, CN” để xem.</div>':'')}
function list(r,conf){if(!r.length)return '<div class="empty">Chưa có buổi học phù hợp. Hãy đổi bộ lọc để tìm lịch phù hợp.</div>';let date='',h='';for(const e of r){const key=(sortBy==='teacher'?e.teacherId:sortBy==='class'?e.classId:'')+'|'+e.date;if(key!==date){date=key;h+=`<div class="list-day">${sortBy==='teacher'?esc(teacher(e.teacherId)?.name)+' · ':sortBy==='class'?esc(cls(e.classId)?.name)+' · ':''}${DAYS[e.day]} · ${dateLabel(e.date)}</div>`}h+=listRow(e,conf)}return h}
function listRow(e,conf,showDate=false){
 const periods=e.start===e.end?e.start:e.start+'–'+e.end;
 return `<div class="list-row"><div class="list-time">${showDate?`<small>${DAYS[e.day]} · ${shortDate(e.date)}</small>`:''}<b>Tiết ${periods}</b><span>${PERIOD_START[e.start-1]} – ${PERIOD_END[e.end-1]}</span></div>${card(e,conf,true)}</div>`;
}

function table(r){return `<div class="table-wrap"><table><thead><tr>${['Ngày','Tiết','Lớp','Giáo viên','Phòng','Cơ sở','Chuyên đề','Trạng thái'].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(e=>`<tr data-entry="${esc(e.id)}" data-inweek="${esc(e.weekId)}"><td>${shortDate(e.date)}<br>${DAYS[e.day]}</td><td>${e.start}–${e.end}</td><td>${esc(cls(e.classId)?.name)}</td><td>${esc(teacher(e.teacherId)?.name)}</td><td>${esc(e.locationText||e.room)}</td><td>${esc(e.campus)}</td><td class="topic-cell">${esc(e.title)}</td><td>${({planned:'Đã xếp',done:'Đã dạy',cancelled:'Đã hủy'})[e.status]}</td></tr>`).join('')||'<tr><td colspan="8" class="empty">Chưa có dữ liệu phù hợp.</td></tr>'}</tbody></table></div>`}
function catalogPage(){let h=`<div class="catalog-tabs">${[['classes','Lớp học'],['teachers','Giáo viên'],['rooms','Phòng học'],['programs','Chương trình học']].map(([v,n])=>`<button class="button ${v===catalog?'primary':''}" data-catalog="${v}">${n}</button>`).join('')}</div>`;
 if(catalog==='rooms')return h+roomsPage();
 if(catalog==='programs'){const p=program(programId)||db.programs[0];programId=p.id;return h+`<select id="program-select" class="program-select" aria-label="Chọn chương trình">${options(db.programs,p.id)}</select><section class="panel"><div class="program-header"><div><h3>${esc(p.name)}</h3><p>${p.lessons.length} chuyên đề · ${p.lessons.reduce((n,l)=>n+l.periods,0)} tiết · Nguồn: ${esc(p.sheet||'Tự tạo')}</p></div><div class="program-actions"><button class="button small" id="edit-lesson-order" ${p.lessons.length<2?'disabled':''}>${icon('reorder')}Đổi thứ tự chuyên đề</button><button class="button small" id="program-color">${icon('palette')}Màu chương trình</button><button class="button small" id="add-lesson">${icon('add')}Chuyên đề</button></div></div><div class="table-wrap"><table><thead><tr><th>Thứ tự</th><th>Chuyên đề</th><th>Số tiết</th><th></th></tr></thead><tbody>${p.lessons.map((l,i)=>`<tr><td>${i+1}</td><td class="topic-cell"><b>${esc(l.title)}</b><br><span class="source-ref">${esc(l.section||'')} ${l.sourceCell?'· Ô '+esc(l.sourceCell):''}</span></td><td>${l.periods ?? 'Chưa ghi'}</td><td><button class="button small" data-lesson="${esc(l.id)}" aria-label="Sửa">${icon('edit')}</button></td></tr>`).join('')}</tbody></table></div></section><p><button class="button small" id="add-program">${icon('add')}Thêm đối tượng / chương trình</button></p>`}
 const classes=catalog==='classes',items=classes?db.classes:db.teachers;h+=`<section class="panel"><div class="section-heading"><div><h2>${classes?'Danh sách lớp học':'Đội ngũ giáo viên'}</h2><p>${classes?'Lớp hoàn thành sẽ ẩn khỏi danh sách chọn khi thêm lịch.':'Đổi tên được cập nhật trên toàn bộ lịch đã lưu.'}</p></div><button class="button small" id="add-catalog">${icon('add')}Thêm ${classes?'lớp':'giáo viên'}</button></div><div class="table-wrap"><table><thead><tr><th>${classes?'Tên lớp':'Tên giáo viên'}</th>${classes?'<th>Chương trình</th><th>Tiến độ dự kiến đến tuần này</th>':'<th>Bộ môn</th>'}<th>Trạng thái</th><th></th></tr></thead><tbody>${items.map(x=>{const p=classes&&program(x.programId),done=p?C.progress(db,x,week().start):0,total=p?p.lessons.reduce((n,l)=>n+l.periods,0):0;return `<tr><td><b>${esc(x.name)}</b></td>${classes?`<td>${p?esc(p.name):'<span class="muted">Chưa thiết lập</span>'}</td><td>${p?`${Math.min(done,total)} / ${total} tiết`:'—'}</td>`:`<td>${esc(C.TEACHER_DEPARTMENTS.find(item=>item.id===C.teacherDepartment(x))?.name||'Chưa thiết lập')}</td>`}<td><span class="pill ${x.active?'':'gray'}">${x.active?(classes?'Đang học':'Đang dạy'):(classes?'Đã hoàn thành':'Ngừng xếp lịch')}</span></td><td><button class="button small" data-edit-catalog="${esc(x.id)}" aria-label="Sửa ${esc(x.name)}">${icon('edit')}</button></td></tr>`}).join('')}</tbody></table></div></section>`;return h}
function wireContent(){$('#edit-lesson-order')?.addEventListener('click',editLessonOrder);$('#program-color')?.addEventListener('click',editProgramColor);wireGreetings();wireSort();$('#add-room')?.addEventListener('click',()=>editRoom());const search=$('#search');if(search)search.oninput=()=>{query=search.value;const pos=search.selectionStart;render();$('#search').focus();$('#search').setSelectionRange(pos,pos)};$('#teacher-filter')?.addEventListener('change',e=>{teacherFilter=e.target.value;render()});$('#class-filter')?.addEventListener('change',e=>{classFilter=e.target.value;render()});$('#all-weeks')?.addEventListener('change',e=>{allWeeks=e.target.checked;render()});$('#weekend')?.addEventListener('change',e=>{showWeekend=e.target.checked;render()});$('#add-session')?.addEventListener('click',()=>editSession());$('#show-conflicts')?.addEventListener('click',showConflicts);$('#add-catalog')?.addEventListener('click',()=>editCatalog());$('#program-select')?.addEventListener('change',e=>{programId=e.target.value;render()});$('#add-lesson')?.addEventListener('click',()=>editLesson());$('#add-program')?.addEventListener('click',addProgram);wireWorkload()}
document.addEventListener('click',event=>{
 const button=event.target.closest('button,tr[data-entry]');
 if(!button)return;
 const d=button.dataset;
 if(d.tab&&d.tab!==tab){
  rememberNavigation();
  tab=d.tab;
  query='';teacherFilter='';classFilter='';
  if(!isTeacher())view='list';
  init();
 }
 if(d.week&&isTeacher()&&d.week!==weekId&&accessibleWeeks().some(w=>w.id===d.week)){
  rememberNavigation();weekId=d.week;init();
 }
 if(d.view&&d.view!==view){
  rememberNavigation();view=d.view;
  if(!isTeacher()&&tab==='calendar'&&view==='grid')studentGroup='time';
  updateViewControl();render();
  $('#view-control button')?.focus({preventScroll:true});
 }
 if(d.studentGroup&&(d.studentGroup!==studentGroup||view!=='list')){
  rememberNavigation();studentGroup=d.studentGroup;view='list';
  updateViewControl();render();
  $(`[data-student-group="${d.studentGroup}"]`)?.focus();
 }
 if(d.entry)editSession(d.entry,d.inweek);
 if(d.addDay!==undefined)editSession(null,weekId,+d.addDay,+d.addStart);
 if(d.catalog&&isTeacher()&&catalog!==d.catalog){rememberNavigation();catalog=d.catalog;render();}
 if(d.editCatalog)editCatalog(d.editCatalog);
 if(d.lesson)editLesson(d.lesson);
 if(d.room)editRoom(d.room);
 if(button.id==='tab-add')newWeek();
});
$('#week-select').onchange=event=>{rememberNavigation();weekId=event.target.value;init();};
$('#publish-week').onclick=setStudentWeek;
function editSession(id,inweek=weekId,day=0,start=1){if(!isTeacher()){if(id)showStudentSession(id,inweek);return}const w=db.weeks.find(w=>w.id===inweek),old=w.entries.find(e=>e.id===id),e=old||{day,start,end:start+1,classId:db.classes.find(c=>c.active&&c.programId)?.id||'',teacherId:db.teachers.find(t=>t.active)?.id||'',room:'',campus:'Âu Cơ',lessonId:'',title:'',status:'planned'};
 const campuses=['AB1','AB2','Âu Cơ'];if(old?.locationText&&!campuses.includes(old.campus))campuses.push(old.campus);
 modal(old?'Điều chỉnh buổi học':'Thêm buổi học',`<form id="session-form"><div class="form-grid"><label class="full">Lớp học<select id="f-class" required>${options(db.classes.filter(c=>c.active||c.id===e.classId),e.classId)}</select></label><label>Ngày học<select id="f-day">${DAYS.map((d,i)=>`<option value="${i}" ${i===e.day?'selected':''}>${d} · ${shortDate(C.addDays(w.start,i))}</option>`).join('')}</select></label><label>Giáo viên<select id="f-teacher" required>${options(db.teachers.filter(t=>t.active||t.id===e.teacherId),e.teacherId)}</select></label><label>Từ tiết<input id="f-start" type="number" min="1" max="12" value="${e.start}" required></label><label>Đến tiết<input id="f-end" type="number" min="1" max="12" value="${e.end}" required></label><label>Cơ sở<select id="f-campus"${old?.locationText&&!old.campus?'':' required'}>${campuses.map(c=>`<option value="${esc(c)}" ${c===e.campus?'selected':''}>${esc(c||'Theo lịch gốc')}</option>`).join('')}${!campuses.includes(e.campus)?`<option selected value="">Chọn cơ sở</option>`:''}</select></label><label>Phòng học<select id="f-room" required aria-describedby="room-help"></select></label><label class="full">Chuyên đề theo chương trình<select id="f-lesson"></select></label><label class="full">Nội dung buổi học<textarea id="f-title" required maxlength="5000">${esc(e.title)}</textarea></label><label>Đã học trong chuyên đề (tiết)<input type="number" id="f-offset" min="0" value="${e.lessonOffset||0}" required></label><label>Trạng thái<select id="f-status">${[['planned','Đã xếp lịch'],['done','Đã dạy'],['cancelled','Hủy / nghỉ buổi này']].map(([v,n])=>`<option value="${v}" ${e.status===v?'selected':''}>${n}</option>`).join('')}</select></label></div><p class="form-note" id="room-help">Phòng học được lọc theo cơ sở. Thêm hoặc ngừng sử dụng phòng tại Danh mục → Phòng học.</p><div id="lesson-hint" class="hint"></div>${old?.source?`<p class="form-note">Nguồn: ${esc(old.source.sheet)} · ô ${esc(old.source.cell)}${old.source.originalRoom?' · Phòng trong file: '+esc(old.source.originalRoom):''}. Việc ghép bài vào chương trình cần được rà soát.</p>`:''}<div id="form-error" class="error" role="alert"></div><div class="form-actions">${old?'<button type="button" class="button danger" id="delete-session">Xóa buổi này</button>':''}<button type="button" class="button" id="cancel-form">Hủy</button><button class="button primary" type="submit">Lưu buổi học</button></div></form>`);
 function updateRooms(selected){const campus=$('#f-campus').value;const rooms=db.rooms.filter(r=>r.campus===campus&&(r.active||r.id===e.roomId));if(old?.locationText&&!old.roomId&&campus===old.campus)rooms.unshift({id:'source-room',name:old.locationText});$('#f-room').innerHTML=options(rooms,selected,'Chọn phòng học');}
 updateRooms(e.roomId||(old?.locationText?'source-room':''));$('#f-campus').onchange=()=>updateRooms('');
 function updateLessons(current){const c=cls($('#f-class').value),p=program(c?.programId),pr=c?C.progress(db,c,w.start):0,ls=p?C.offsets(p):[];$('#f-lesson').innerHTML='<option value="">Nhập chuyên đề riêng</option>'+ls.map(l=>`<option value="${esc(l.id)}" ${current===l.id?'selected':''}>${l.offset>=pr?'Tiếp theo · ':''}${esc(l.title.split('\n')[0])} (${l.periods===null?'chưa ghi số tiết':l.periods+' tiết'})</option>`).join('');$('#lesson-hint').textContent=p?`Chương trình ${p.name}. Tiến độ dự kiến: ${pr} tiết. Chọn bài để lấy nội dung; vẫn có thể điều chỉnh theo thực tế.`:'Lớp chưa gán chương trình. Bạn có thể nhập nội dung riêng hoặc cấu hình trong Danh mục.';if(!old&&!current&&ls.length){const next=ls.find(l=>l.offset+l.periods>pr);if(next){$('#f-lesson').value=next.id;$('#f-title').value=next.title;$('#f-offset').value=Math.max(0,pr-next.offset)}}}
 updateLessons(e.lessonId);$('#f-class').onchange=()=>{$('#f-title').value='';$('#f-offset').value=0;updateLessons('')};$('#f-lesson').onchange=()=>{const l=lesson($('#f-lesson').value);$('#f-title').value=l?.title||'';$('#f-offset').value=0};$('#cancel-form').onclick=close;
 $('#delete-session')?.addEventListener('click',()=>{w.entries=w.entries.filter(x=>x.id!==id);save();close();init();toast('Đã xóa buổi học. Có thể khôi phục qua nút Hoàn tác.');undo.action=()=>{w.entries.push(old);save();init()};showUndo()});
 $('#session-form').onsubmit=ev=>{ev.preventDefault();const entry={...e,id:id||C.uid(),classId:$('#f-class').value,teacherId:$('#f-teacher').value,day:+$('#f-day').value,start:+$('#f-start').value,end:+$('#f-end').value,roomId:$('#f-room').value,room:db.rooms.find(r=>r.id===$('#f-room').value)?.name||'',campus:$('#f-campus').value,lessonId:$('#f-lesson').value,title:$('#f-title').value.trim(),lessonOffset:+$('#f-offset').value,status:$('#f-status').value,suggested:false,needsReview:false};const keepSourceRoom=entry.roomId==='source-room';if(keepSourceRoom){entry.room=old.room;delete entry.roomId;}else if(old&&(entry.roomId!==old.roomId||entry.campus!==old.campus))delete entry.locationText;if(entry.end<entry.start)return error('Tiết kết thúc phải lớn hơn hoặc bằng tiết bắt đầu.');if(!entry.title||(!keepSourceRoom&&(!entry.room||!entry.campus)))return error('Vui lòng điền đủ chuyên đề, phòng và cơ sở.');const l=lesson(entry.lessonId);if(l?.periods&&(entry.lessonOffset>=l.periods||entry.lessonOffset+entry.end-entry.start+1>l.periods))return error(`Chuyên đề có ${l.periods} tiết. Hãy điều chỉnh khoảng tiết hoặc tách thành nhiều buổi/chuyên đề.`);const others=w.entries.filter(x=>x.id!==id),conf=C.conflicts([...others,entry]).filter(x=>x.a===entry.id||x.b===entry.id);if(conf.length){error('Trùng '+[...new Set(conf.flatMap(x=>x.kinds))].join(', ')+'. Hãy đổi ngày, tiết, giáo viên hoặc phòng trước khi lưu.');return}if(old)Object.assign(old,entry);else w.entries.push(entry);save();close();init();toast('Đã lưu buổi học.')};
}
const undo={action:null};function showUndo(){const b=document.createElement('button');b.textContent='Hoàn tác';b.className='button small';b.style.marginLeft='10px';b.onclick=()=>{if(!requireTeacher())return;undo.action?.();undo.action=null;$('#toast').classList.remove('show')};$('#toast').append(b)}
function newWeek(){if(!requireTeacher())return;const w=week();const date=C.addDays(accessibleWeeks()[0].start,7);modal('Tạo lịch cho tuần mới',`<form id="week-form"><div class="form-grid"><label class="full">Sao chép từ tuần<select id="copy-from">${options(accessibleWeeks().map(w=>({id:w.id,name:StudentCore.weekLabel(w.start)})),w.id)}</select></label><label class="full">Ngày Thứ 2 bắt đầu tuần mới<input id="new-date" type="date" value="${date}" required></label></div><label class="choice"><input id="copy-schedule" type="checkbox" checked><span>Giữ khung lịch tuần cũ<small>Sao chép lớp, giáo viên, ngày, tiết, phòng và cơ sở. Bỏ qua lớp hoàn thành và buổi đã hủy.</small></span></label><label class="choice"><input id="advance" type="checkbox" checked><span>Tự gợi ý bài tiếp theo<small>Theo thứ tự và số tiết của chương trình từng lớp. Các bài chưa gán chương trình được giữ lại để rà soát.</small></span></label><label class="choice"><input id="rotate-greetings" type="checkbox" checked><span>Luân phiên giáo viên lịch chào<small>Khi sao chép khung tuần, chuyển sang người tiếp theo trong danh sách luân phiên của mỗi ca chào.</small></span></label><label class="form-label">Căn cứ chuyển bài<select id="advance-mode"><option value="planned">Theo lịch đã xếp</option><option value="done">Chỉ theo các buổi đã xác nhận dạy</option></select></label><div class="hint">Bài tự điền được đánh dấu “Gợi ý tuần mới”. Giáo viên rà soát và sửa theo thực tế. Hết chương trình sẽ không tự quay về bài đầu.</div><div id="form-error" class="error"></div><div class="form-actions"><button type="button" class="button" id="cancel-form">Hủy</button><button type="submit" class="button primary">Tạo tuần mới</button></div></form>`);$('#cancel-form').onclick=close;$('#week-form').onsubmit=e=>{e.preventDefault();try{const result=C.nextWeek(db,db.weeks.find(w=>w.id===$('#copy-from').value),$('#new-date').value,{copy:$('#copy-schedule').checked,advance:$('#advance').checked,mode:$('#advance-mode').value,rotateGreetings:$('#rotate-greetings').checked});db.weeks.push(result.week);weekId=result.week.id;save();close();init();toast(`Đã tạo tuần (${result.week.greetings?.length||0} ca chào): ${result.advanced} bài gợi ý, ${result.review} buổi cần rà soát, ${result.finished} khung bỏ qua vì hết chương trình.`)}catch(e){error(e.message)}}}
function editCatalog(id){
 if(!requireTeacher())return;
 const isClass=catalog==='classes',items=isClass?db.classes:db.teachers;
 const old=items.find(item=>item.id===id);
 const initial=old||{name:'',active:true,...(isClass?{programId:'TTS',baseline:0}:{})};
 const kind=isClass?'lớp học':'giáo viên';
 const fields=isClass?`<label class="full">Chương trình học<select id="c-program">${options(db.programs,initial.programId,'Chưa thiết lập')}</select></label>
  <label class="full">Số tiết đã học trước các tuần trong app<input id="c-baseline" type="number" min="0" value="${initial.baseline}" required></label>
  <p class="form-note full">Dùng mốc này khi bắt đầu sử dụng app giữa khóa. Tiến độ sau đó được lấy theo các bài đã xếp trong lịch.</p>`:
  `<label class="full">Bộ môn<select id="c-department" ${old?'':'required'}>${options(C.TEACHER_DEPARTMENTS,C.teacherDepartment(initial),'Chọn bộ môn')}</select></label>`;
 const active=isClass||old?`<label class="choice"><input id="c-active" type="checkbox" ${initial.active?'checked':''}>
  <span>${isClass?'Lớp còn đang học':'Giáo viên còn xếp lịch'}<small>${isClass?'Bỏ chọn khi lớp hoàn thành. Lịch cũ vẫn tra cứu được.':'Bỏ chọn để ẩn khỏi danh sách khi tạo buổi mới.'}</small></span></label>`:'';
 modal(`${old?'Sửa':'Thêm'} ${kind}`,`<form id="catalog-form"><div class="form-grid">
  <label class="full">${isClass?'Tên lớp':'Tên giáo viên'}<input id="c-name" value="${esc(initial.name)}" required maxlength="200"></label>
  ${fields}</div>${active}<div id="form-error" class="error" role="alert"></div>
  <div class="form-actions"><button type="button" class="button" id="cancel-form">Hủy</button>
  <button class="button primary">Lưu thay đổi</button></div></form>`);
 $('#cancel-form').onclick=close;
 $('#catalog-form').onsubmit=event=>{
  event.preventDefault();
  const name=$('#c-name').value.trim();
  if(!name)return error('Vui lòng nhập tên.');
  if(items.some(item=>item.id!==id&&norm(item.name)===norm(name)))return error('Tên này đã tồn tại.');
  const value={...initial,id:id||C.uid(),name,active:$('#c-active')?.checked??true};
  if(isClass){
   value.programId=$('#c-program').value;
   value.baseline=+$('#c-baseline').value;
   if(old&&old.programId!==value.programId&&db.weeks.some(w=>w.entries.some(e=>e.classId===id&&e.lessonId))){
    return error('Lớp đã có bài gắn chương trình. Hãy tạo lớp mới khi đổi chương trình để giữ đúng lịch cũ.');
   }
   const total=program(value.programId)?.lessons.reduce((n,l)=>n+l.periods,0)||0;
   if(value.programId&&value.baseline>total)return error('Mốc tiết đã học vượt tổng số tiết của chương trình.');
  }else{
   const department=$('#c-department').value;
   if(department)value.department=department;
   else if(!old||C.teacherDepartment(old))return error('Vui lòng chọn bộ môn.');
  }
  const index=old?items.indexOf(old):items.length;
  items[index]=value;
  if(!save()){
   if(old)items[index]=old;else items.pop();
   return;
  }
  close();
  init();
  toast('Đã cập nhật danh mục.');
 };
}
function editLesson(id){if(!requireTeacher())return;const p=program(programId),old=p.lessons.find(l=>l.id===id),l=old||{title:'',periods:2,section:''};modal(old?'Sửa chuyên đề':'Thêm chuyên đề',`<form id="lesson-form"><div class="form-grid"><label class="full">Tên / nội dung chuyên đề<textarea id="l-title" required>${esc(l.title)}</textarea></label><label>Số tiết<input id="l-periods" type="number" min="1" max="200" value="${l.periods ?? ''}" placeholder="Chưa ghi"></label><label>Học phần<input id="l-section" value="${esc(l.section)}"></label></div><p class="form-note">Chuyên đề mới được thêm cuối chương trình. Đổi tên không sửa nội dung của các buổi đã lưu.</p><div id="form-error" class="error"></div><div class="form-actions"><button type="button" class="button" id="cancel-form">Hủy</button><button class="button primary">Lưu chuyên đề</button></div></form>`);$('#cancel-form').onclick=close;$('#lesson-form').onsubmit=e=>{e.preventDefault();const periodField=$('#l-periods').value,periods=periodField?Number(periodField):null;if(old&&periods!==old.periods&&db.weeks.some(w=>w.entries.some(e=>e.lessonId===old.id)))return error('Chuyên đề đã có trong lịch. Hãy giữ số tiết để bảo toàn tiến độ; có thể thêm một chuyên đề bổ sung.');const value={...l,id:id||C.uid(),title:$('#l-title').value.trim(),periods,section:$('#l-section').value.trim()};if(!value.title)return error('Nhập tên chuyên đề.');if(old)Object.assign(old,value);else p.lessons.push(value);save();close();render();toast('Đã lưu chuyên đề.')};}
function addProgram(){if(!requireTeacher())return;modal('Thêm chương trình học',`<form id="program-form"><label class="form-label">Tên chương trình / đối tượng<input id="p-name" required placeholder="Ví dụ: Kỹ sư (KS)"></label><p class="form-note">Sau khi tạo, thêm các chuyên đề theo thứ tự và số tiết tương ứng.</p>${colorPicker('p-color')}<div id="form-error" class="error"></div><div class="form-actions"><button type="button" class="button" id="cancel-form">Hủy</button><button class="button primary">Tạo chương trình</button></div></form>`);$('#cancel-form').onclick=close;$('#program-form').onsubmit=e=>{e.preventDefault();const name=$('#p-name').value.trim();if(!name)return error('Nhập tên chương trình.');const p={id:C.uid(),name,color:document.querySelector('input[name="p-color"]:checked').value,lessons:[]};db.programs.push(p);programId=p.id;save();close();render();toast('Đã tạo chương trình. Hãy thêm chuyên đề.')};}
function showConflicts(){if(!requireTeacher())return;const pairs=C.conflicts(week().entries);modal('Các buổi cần điều chỉnh',pairs.map(x=>{const a=week().entries.find(e=>e.id===x.a),b=week().entries.find(e=>e.id===x.b);return `<div class="export-item"><b>Trùng ${esc(x.kinds.join(', '))} · ${DAYS[a.day]}</b><p>${esc(cls(a.classId)?.name)} · Tiết ${a.start}–${a.end}<br>${esc(cls(b.classId)?.name)} · Tiết ${b.start}–${b.end}</p><button class="button small" data-fix="${esc(a.id)}">Sửa buổi thứ nhất</button></div>`}).join(''));document.querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>{close();editSession(b.dataset.fix)})}
function download(name,text,type='application/json'){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
const csvCell=x=>'"'+String(x??'').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"';function csv(rows){return '\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')}
function resolvedWeek(w){return {id:w.id,startDate:w.start,endDate:C.addDays(w.start,6),updatedAt:w.updatedAt||db.updatedAt||null,greetings:(w.greetings||[]).map(g=>({...g,date:C.addDays(w.start,g.day),teacherName:teacher(g.teacherId)?.name})),sessions:w.entries.filter(e=>e.status!=='cancelled').map(e=>({id:e.id,date:C.addDays(w.start,e.day),dayOfWeek:e.day+1,periodStart:e.start,periodEnd:e.end,startTime:PERIOD_START[e.start-1],endTime:PERIOD_END[e.end-1],classId:e.classId,className:cls(e.classId)?.name,teacherId:e.teacherId,teacherName:teacher(e.teacherId)?.name,roomId:e.roomId,room:e.room,campus:e.campus,programId:cls(e.classId)?.programId,lessonId:e.lessonId,topic:e.title,status:e.status,isSuggestion:!!e.suggested,isDemo:!!e.demo}))}}
function exportOpen(){if(!requireTeacher())return;modal('Xuất lịch & bảo vệ dữ liệu',`<div class="export-actions"><div class="export-item"><b>Lịch tuần · JSON cho Proskills</b><p>Dữ liệu có ngày, tiết, lớp, giáo viên, phòng, cơ sở và chuyên đề tách riêng. Xuất tuần đang chọn để lưu hoặc đối chiếu.</p><button class="button primary small" id="export-json">Tải schedule.json</button> <button class="button small" id="export-csv">Tải CSV mở bằng Excel</button></div><div class="export-item"><b>Sao lưu toàn bộ app</b><p>Gồm mọi tuần, danh mục và chương trình. Bản nháp lưu riêng trên trình duyệt từng thiết bị; tải bản sao lưu để chuyển máy hoặc tránh mất dữ liệu.</p><button class="button small" id="backup">Tải bản sao lưu</button></div><div class="export-item"><b>Khôi phục bản sao lưu</b><p>Chỉ nhận bản sao lưu của app. Bạn sẽ được xem số tuần và xác nhận trước khi thay dữ liệu hiện tại.</p><input id="import-file" type="file" accept=".json,application/json" aria-label="Chọn bản sao lưu"></div><button class="button small" id="print">In / lưu PDF lịch đang xem</button></div>`);$('#export-json').onclick=()=>download('schedule.json',JSON.stringify({schemaVersion:1,timeZone:'Asia/Ho_Chi_Minh',exportedAt:new Date().toISOString(),week:resolvedWeek(week())},null,2));$('#backup').onclick=()=>download('proskills-backup-'+week().start+'.json',JSON.stringify(db,null,2));$('#export-csv').onclick=()=>{const s=resolvedWeek(week()).sessions;download('lich-'+week().start+'.csv',csv([['Ngày','Tiết bắt đầu','Tiết kết thúc','Lớp','Giáo viên','Phòng','Cơ sở','Chuyên đề','Trạng thái'],...s.map(e=>[e.date,e.periodStart,e.periodEnd,e.className,e.teacherName,e.room,e.campus,e.topic,e.status])]),'text/csv;charset=utf-8')};$('#print').onclick=()=>{close();window.print()};$('#import-file').onchange=async ev=>{try{const f=ev.target.files[0];if(!f)return;if(f.size>10*1024*1024)throw Error('Tệp quá lớn (tối đa 10 MB).');const imported=JSON.parse(await f.text());C.validate(imported);close();modal('Xác nhận khôi phục dữ liệu',`<p class="help-text">Tệp có <b>${imported.weeks.length} tuần, ${imported.classes.length} lớp, ${imported.teachers.length} giáo viên</b>. Khôi phục sẽ thay toàn bộ dữ liệu đang lưu trên trình duyệt này.</p><p class="form-note">Tải dữ liệu hiện tại trước khi thay để có thể quay lại.</p><div class="form-actions"><button class="button" id="cancel-restore">Hủy</button><button class="button" id="before-restore">Sao lưu hiện tại</button><button class="button primary" id="confirm-restore">Thay dữ liệu & khôi phục</button></div>`);$('#cancel-restore').onclick=close;$('#before-restore').onclick=()=>download('proskills-before-restore.json',JSON.stringify(db,null,2));$('#confirm-restore').onclick=()=>{if(!requireTeacher())return;db=imported;C.ensureRooms(db);weekId=db.weeks.at(-1)?.id;if(!weekId){const w={id:C.uid(),start:'2026-11-23',entries:[]};db.weeks.push(w);weekId=w.id}loadError='';save();close();init();toast('Đã khôi phục bản sao lưu.')};}catch(e){toast(e.message)}}}
$('#export-open').onclick=exportOpen;$('#help').onclick=()=>modal('Cách dùng bản demo',`<div class="help-text"><p><b>1. Lập lịch:</b> chọn tuần, bấm vào buổi học để sửa hoặc “＋ Thêm buổi học”. Chế độ Dữ liệu tách từng thông tin thành một cột.</p><p><b>2. Tạo tuần mới:</b> giữ khung lịch và tự gợi ý bài tiếp theo theo lịch đã xếp. Các gợi ý cần được giáo viên rà soát. Hủy một buổi trước khi tạo tuần mới sẽ không tăng tiến độ cho buổi đó.</p><p><b>3. Quản lý:</b> đổi tên giáo viên/lớp trong Danh mục. Đánh dấu lớp hoàn thành để ẩn khỏi danh sách chọn, lịch cũ vẫn giữ.</p><p><b>Phòng học:</b> thêm, sửa và ngừng sử dụng phòng tại Danh mục → Phòng học. Khi xếp lịch, chọn cơ sở trước rồi chọn phòng. Phòng ngừng sử dụng vẫn được giữ trong lịch cũ.</p><p><b>4. Tra cứu:</b> tìm tên chuyên đề và bật “mọi tuần” để xem lịch học bù. Trên điện thoại, dùng chế độ Danh sách.</p><p><b>5. Lưu dữ liệu:</b> app demo lưu trên trình duyệt hiện tại, chưa có tài khoản hay đồng bộ nhiều người. Dùng “Xuất & sao lưu” sau khi làm lịch.</p><p><b>Nguồn:</b> ${esc(db.notes?.import||'Dữ liệu khôi phục từ bản sao lưu.')} Chuyên đề TTS: sheet 2025_JPC (25 bài/50 tiết), NH: sheet NH4 (18 bài/36 tiết). NH4 là lịch minh họa.</p><p><b>Chuyển bài:</b> lấy mốc xa nhất đã xếp trong chương trình. Lịch học bù ở bài trước không làm lùi tiến độ. Bài lẻ chưa khớp chương trình được giữ lại và đánh dấu cần chọn bài.</p><p><b>Proskills Hub:</b> xuất schedule.json là dữ liệu chuẩn bị cho tích hợp; Hub hiện tại chưa đọc tự động tệp này.</p></div>`);
function roomsPage(){const rooms=[...db.rooms].sort((a,b)=>a.campus.localeCompare(b.campus)||a.name.localeCompare(b.name,'vi',{numeric:true}));return `<section class="panel"><div class="section-heading"><div><h2>Danh sách phòng học</h2><p>${rooms.filter(r=>r.active).length} phòng đang sử dụng · AB1, AB2 và Âu Cơ</p></div><button id="add-room" class="button primary small">${icon('add')}Thêm phòng học</button></div><div class="table-wrap"><table><thead><tr><th>Phòng học</th><th>Cơ sở</th><th>Trạng thái</th><th>Buổi đã xếp</th><th></th></tr></thead><tbody>${rooms.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td>${esc(r.campus)}</td><td><span class="pill ${r.active?'':'gray'}">${r.active?'Đang sử dụng':'Ngừng sử dụng'}</span></td><td>${db.weeks.reduce((n,w)=>n+w.entries.filter(e=>e.roomId===r.id).length,0)}</td><td><button class="button small" data-room="${esc(r.id)}" aria-label="Sửa ${esc(r.name)}">${icon('edit')}</button></td></tr>`).join('')||'<tr><td colspan="5" class="empty">Chưa có phòng học. Hãy thêm phòng đầu tiên.</td></tr>'}</tbody></table></div><p class="room-note">Phòng mẫu được lấy từ các buổi học đã nhập. Cùng tên phòng tại hai cơ sở được quản lý riêng. Ngừng sử dụng sẽ ẩn phòng khi thêm buổi học mới, giữ nguyên lịch cũ.</p></section>`}
function editRoom(id){if(!requireTeacher())return;const old=db.rooms.find(r=>r.id===id),r=old||{name:'',campus:'Âu Cơ',active:true};modal(old?'Sửa phòng học':'Thêm phòng học',`<form id="room-form"><div class="form-grid"><label>Tên / số phòng<input id="r-name" value="${esc(r.name)}" required maxlength="100" placeholder="Ví dụ: 301, Hội trường"></label><label>Cơ sở<select id="r-campus">${['AB1','AB2','Âu Cơ'].map(c=>`<option ${r.campus===c?'selected':''}>${c}</option>`).join('')}</select></label></div><label class="choice"><input id="r-active" type="checkbox" ${r.active?'checked':''}><span>Phòng đang sử dụng<small>Bỏ chọn để ẩn khỏi danh sách khi thêm buổi mới. Lịch cũ vẫn tra cứu được.</small></span></label><p class="form-note">Đổi tên phòng được cập nhật trên các buổi đã lưu. Phòng đã dùng trong lịch không thể chuyển cơ sở; hãy thêm phòng mới tại cơ sở khác.</p><div id="form-error" class="error" role="alert"></div><div class="form-actions"><button type="button" class="button" id="cancel-form">Hủy</button><button class="button primary" type="submit">${icon('check')}Lưu phòng học</button></div></form>`);$('#cancel-form').onclick=close;$('#room-form').onsubmit=e=>{e.preventDefault();try{C.updateRoom(db,{id,name:$('#r-name').value,campus:$('#r-campus').value,active:$('#r-active').checked});save();close();init();toast('Đã lưu phòng học.')}catch(e){error(e.message)}}}
$('#planner-login').onclick=switchRole;
if (window.PSLichHubURL) document.querySelectorAll('.hub-return').forEach(link => { link.href = window.PSLichHubURL; });
$('#planner-sample').hidden=!window.PSLichIsDemo;
init();
enableScheduleNavigation();
wireWeekTabColors();
