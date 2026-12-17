(()=>{
'use strict'
const root=document.getElementById('forma'),$=s=>document.querySelector(s)
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const I=(n,size=20)=>'<svg class="ic i-'+n+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[n]||'')+'</svg>'
const btn=(cmd,content,cls='',label='',attr='')=>'<button type="button" class="'+cls+'" data-act="'+E(cmd)+'" '+(label?'aria-label="'+E(label)+'" title="'+E(label)+'"':'')+' '+attr+'>'+content+'</button>'
const ico=(cmd,n,label,extra='',size=20)=>btn(cmd,I(n,size),'square '+extra,label)
const primary=(cmd,s,n='',cls='')=>btn(cmd,(n?I(n,18):'')+E(s),'primary '+cls)
const art=g=>'<div class="thumb">'+muscleArt(g)+'</div>'
const storage='forma.v1'+location.pathname.replace(/index\.html$/,'')
const pad=x=>String(x).padStart(2,'0')
const ymd=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const now=()=>ymd(new Date()),asDate=d=>new Date(d+'T12:00:00')
const advance=(d,n)=>{let t=asDate(d);t.setDate(t.getDate()+n);return ymd(t)}
const dayOffset=d=>(asDate(d).getDay()+3)%7
const thursday=d=>advance(d,-dayOffset(d))
const slotAfter=slot=>WEEK[(WEEK.findIndex(([,k])=>k===slot)+1)%7][1]
const fmt=(d,extra={})=>asDate(d).toLocaleDateString('en-AU',{day:'numeric',month:'short',...extra})
const mmss=v=>Math.floor(v/60)+':'+pad(v%60)
const uuid=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)
const total=its=>its.reduce((a,b)=>a+b.sets,0)
const completed=e=>e.log.filter(Boolean).length
const count=its=>its.reduce((a,b)=>a+completed(b),0)
const resolved=e=>e.skip||e.pain||completed(e)===e.sets
const title=(s,d)=>'<div class="section"><h2>'+s+'</h2>'+(d||'')+'</div>'
const brand='<span class="brand"><svg width="34" height="30" viewBox="0 0 43 34" fill="currentColor" aria-hidden="true"><path d="M14 1h29l-4 8H10zM8 12h25l-4 8H4zM2 23h14l-4 9H0z"/></svg>FORMA</span>'
let records={},disk=true
try{records=JSON.parse(localStorage.getItem(storage)||'{}')}catch{disk=false}
const get=k=>records[k]?.value
const all=p=>Object.keys(records).filter(k=>k.startsWith(p)&&get(k)).map(get)
const sessions=()=>all('session:').sort((a,b)=>b.ended-a.ended)
const metrics=()=>all('metric:').sort((a,b)=>b.date.localeCompare(a.date))
const active=()=>get('draft')
const prefs=()=>get('profile')||{}
// Older saved profiles used Mondays. Keep all records and adjust the calendar only.
const start=()=>prefs().start && dayOffset(prefs().start)===0 ? prefs().start : WEEK_START
const todaySlot=()=>WEEK[now()<start()?0:dayOffset(now())][1]
const liveDraft=()=>active()?.block===start()?active():null
function curWeek(){return Math.max(1,Math.min(4,1+Math.floor(Math.round((asDate(now())-asDate(start()))/86400000)/7)))}
let week=liveDraft()?.week||curWeek(),day=liveDraft()?.day??todaySlot(),tab='train',view='home',pos=0,selected='',chartKey='kg',modal='',toastId=0,toastTimer,chartWindow=12,cloud=window.FORMA_CLOUD?'syncing':'local',chosenSets={},touched=false
let shownDate=now()
function followToday(){
 week=liveDraft()?.week||curWeek()
 day=liveDraft()?.day??todaySlot()
}
const at=d=>advance(start(),(week-1)*7+d)
const current=()=>active()?.items[pos]
function persist(){
 try{localStorage.setItem(storage,JSON.stringify(records));disk=true}
 catch{disk=false;toast('Storage full. Export a backup from Profile.')}
}
function save(obj){
 if(!prefs().start&&!obj.profile)obj.profile={...prefs(),start:start()}
 for(const [k,v] of Object.entries(obj))records[k]={value:v,ts:Math.max(Date.now(),(records[k]?.ts||0)+1)}
 persist();window.syncNow()
}
function updateDraft(fn){const d=structuredClone(active());if(!d)return;fn(d);save({draft:d})}
function merge(incoming){
 for(const [k,r] of Object.entries(incoming))if(r.ts>(records[k]?.ts||0))records[k]=r
 persist()
 if(!touched)followToday()
 if(view==='work'&&(!active()||!current())){view='home';modal=''}
 if(!modal&&!root.contains(document.activeElement?.closest('input,textarea,select')))render()
}
function hist(id,unit=null){
 return sessions().flatMap(s=>s.items.filter(e=>e.id===id&&(!unit||e.unit===unit)&&(completed(e)||e.pain)).map(e=>({date:s.date,sets:e.log,pain:e.pain,unit:e.unit,week:s.week,note:e.note})))
}
const variants=spec=>[spec[0],...spec.slice(5)]
function lift(id){return {...LIFTS[id],...get('ex:'+id)}}
function planned(d=day,w=week){
 return (PLAN[d]?.[3]||[]).map((spec,i)=>{
 const [base,n,min,max,rir]=spec,options=variants(spec)
 const id=options.includes(get('pick:'+d+':'+i))?get('pick:'+d+':'+i):base
 const extra=(base==='lp'&&w>=2&&prefs().knee)||(w>=3&&((d===1&&base==='lateral'&&prefs().side)||(d===4&&base==='reverse'&&prefs().rear)||(d===5&&base==='rope'&&prefs().arm)))
 const sets=n+Number(!!extra)
 return {...lift(id),sets,min,max,rir,options,log:Array(sets).fill(null),skip:false,pain:false}
 })
}
const currentPlan=()=>active()?.day===day&&active()?.week===week?active().items:planned()
function target(e,i){return recommend({exercise:e,index:i,today:e.log,history:hist(e.id,e.unit).slice(0,4),pain:e.pain})}
function prevText(s,e,units=false){return s?(e.strategy==='body'?s.reps+' reps':s.kg+(units?' '+e.unit:'')+' × '+s.reps):'—'}
const statusLabels={synced:'Synced',syncing:'Syncing',local:'On device',offline:'Offline',error:'Sync paused',signin:'Sign in'}
function cloudUI(){return I(({synced:'cloud-check',syncing:'cloud-sync',local:'smartphone',offline:'cloud-off',error:'cloud-alert',signin:'cloud-alert'})[cloud],21)+'<span>'+(!disk?'Storage issue':statusLabels[cloud])+'</span>'}
function nav(){
 return '<nav>'+[['train','dumbbell','Train'],['progress','chart-no-axes-combined','Progress'],['profile','user-round','Profile']].map(([a,b,c])=>btn('tab:'+a,I(b,21)+c,tab===a?'on':'',c,tab===a?'aria-current="page"':'')).join('')+'</nav>'
}
function header(){
 return '<header><div class="bar">'+btn('tab:train',brand,'brandbutton','Forma home')+nav()+'<div class="tools">'+btn('cloud',cloudUI(),'cloud','Sync status')+ico('settings','settings','Training settings','',21)+'</div></div></header>'
}
const sumWeek=()=>new Set(sessions().filter(s=>count(s.items)>0 && (
 s.block===start()?s.week===week:dayOffset(s.block)===4&&s.date>=at(0)&&s.date<=at(6)
)).map(s=>s.day))
function calendar(){
 const done=sumWeek()
 return '<aside><div class="weekbar"><div>'+btn('block','<strong>Week '+week+'</strong><span>of 4</span>'+I('chevron-down',16),'weekname','Choose training week')+'<small>'+fmt(at(0))+' – '+fmt(at(6))+'</small></div><div class="stepper">'+btn('week:-1',I('chevron-left'),'square','Previous week',week===1?'disabled':'')+btn('week:1',I('chevron-right'),'square','Next week',week===4?'disabled':'')+'</div></div><div class="days">'+WEEK.map(([d,i],offset)=>{
 let p=PLAN[i],is=day===i,doneDay=done.has(i),today=now()===at(offset)
 return btn('day:'+i,'<span class="date"><small>'+d.slice(0,3)+'</small><b>'+asDate(at(offset)).getDate()+'</b></span><span class="daytext"><b>'+(p?p[0]:'Rest day')+'</b><small>'+(p?(doneDay?'Completed':p[1]+' · '+p[3].length+' exercises'):'Recovery')+'</small></span><span class="daystate">'+(doneDay?I('circle-check',19):!p?I('moon',18):is?I('chevron-right',18):'')+'</span>','day'+(is?' selected':'')+(!p?' off':'')+(today?' today':'')+(doneDay?' done':''),d+' '+fmt(at(offset))+' '+(p?p[0]:'Rest day'),is?'aria-pressed="true"':'')
 }).join('')+'</div><div class="weekend"><div class="ticks">'+[1,2,3,4,5].map(n=>'<i class="'+(n<=done.size?'lit':'')+'"></i>').join('')+'</div><small>'+done.size+' of 5 workouts complete</small></div></aside>'
}
function list(items,working=false){
 return '<div class="list">'+items.map((e,i)=>btn((working?'goto:':'details:')+i,art(e.group)+'<span class="itemtext"><b>'+E(e.name)+'</b><small>'+(working?completed(e)+' / '+e.sets+' sets':e.sets+' set'+(e.sets===1?'':'s'))+'<em>·</em>'+e.min+'–'+e.max+' reps</small></span>'+(working&&resolved(e)?(e.pain||e.skip?'<small>Skipped</small>':I('circle-check')):'')+I('chevron-right',19),'row'+(working&&i===pos?' focus':''))).join('')+'</div>'
}
function home(){
 const p=PLAN[day],items=currentPlan(),done=sumWeek().has(day),busy=active(),own=busy?.day===day&&busy?.week===week
 const action=own?'Resume workout':done?'Train again':'Start workout'
 const resume=busy&&!own?btn('resume',I('play',17)+'Resume '+E(busy.title)+' · '+count(busy.items)+'/'+total(busy.items)+' sets','resume'):''
 return '<main class="home">'+calendar()+'<div class="right">'+resume+'<div class="hero"><div class="eyebrow"><i></i>'+DAYS[day]+(p?' &nbsp; / &nbsp; '+p[1]:'')+'</div><h1>'+(p?p[0]:'Rest day')+'</h1>'+(p?'<div class="meta"><span>'+I('dumbbell',17)+items.length+' exercises</span><span>'+I('layers',16)+total(items)+' sets</span><span>'+I('clock-3',16)+'~'+p[2]+' min</span></div>'+primary(own?'resume':'start',action,'play'):day===WEEK[6][1]&&week===4?'<p>End of week four</p>'+primary('tab:progress','Review progress','chart-line'):'<p>Next up · '+PLAN[slotAfter(day)][0]+'</p>'+primary('nextday','View next workout','calendar-days'))+'</div>'+(p?title('Exercises',ico('volume','sliders-horizontal','Adjust weekly sets'))+list(items):'')+'</div></main>'
}
function sessionStart(i=0){
 if(active()){
 if(active().day!==day||active().week!==week){show('busy');return}
 }else{
 const s={id:uuid(),week,day,date:now(),block:start(),title:PLAN[day][0],started:Date.now(),items:planned(),index:i}
 save({draft:s})
 }
 work(i)
}
function work(i){modal='';view='work';tab='train';pos=i;chosenSets={};day=active().day;week=active().week
 if(active().index!==i)updateDraft(d=>d.index=i)
 render(true)
}
function toast(t){let b=$('#notice');if(!b){b=document.createElement('div');b.id='notice';b.setAttribute('role','status');document.body.append(b)}b.textContent=t;b.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>b.hidden=true,3200)}
function render(up=false){
 root.innerHTML=header()+(view==='work'&&active()?workView():tab==='train'?home():tab==='progress'?progress():profile())+'<div id="overlay"></div>'
 if(up)window.scrollTo(0,0)
 if(modal)displayModal()
 tick()
}
function show(s){modal=s;displayModal()}
function close(){modal='';$('#overlay').innerHTML='';document.body.classList.remove('modalopen')}
function sheet(name,html){return '<div class="shade"><section class="sheet" tabindex="-1" role="dialog" aria-modal="true" aria-label="'+E(name)+'"><div class="sheethead"><h2>'+E(name)+'</h2>'+ico('close','x','Close')+'</div>'+html+'</section></div>'}


const copyBtn=(a,b,disabled=false)=>btn(a,E(b),'secondary','',disabled?'disabled':'')
function workView(){
 const d=active(),e=current(),h=hist(e.id,e.unit),today=e.log,done=count(d.items),next=e.log.findIndex(x=>!x)
 const nextEx=d.items.map((x,i)=>({i,x})).filter(a=>a.i!==pos&&!resolved(a.x)).sort((a,b)=>(a.i<pos)-(b.i<pos))[0]?.i
 const go=nextEx==null?'finish':'goto:'+nextEx
 const t=next<0?null:target(e,next)
 return '<main class="working"><div class="worktop">'+btn('minimise',I('chevron-left')+E(d.title),'textbtn')+'<span id="clock"></span>'+btn('finish','Finish','accentText')+'</div><div class="ticks">'+d.items.map((it,i)=>'<i class="'+(resolved(it)?'lit':i===pos?'here':'')+'"></i>').join('')+'</div><div class="workbody"><div class="station"><div class="section smallHeading">'+btn('all',I('list',18)+'Exercise '+(pos+1)+' of '+d.items.length,'textbtn')+'<div class="inlineTools">'+ico('history','chart-no-axes-combined','Previous sessions')+ico('machine:'+pos,'sliders-horizontal','Machine and increment settings')+'</div></div><div class="stationTitle">'+art(e.group)+'<div><h2>'+E(e.name)+'</h2><div class="meta">'+e.sets+' × '+e.min+'–'+e.max+'<em>·</em>'+e.rir+' RIR<em>·</em>'+mmss(e.rest)+' rest</div></div></div>'+
 (e.strategy==='knee'||e.note||e.id.includes('rdl')?'<div class="cue">'+E(e.note||e.cue)+'</div>':'')+
 '<div class="sets"><div class="setline labels"><span>Set</span><span>Previous</span><span>'+(e.strategy==='body'?'Load':E(e.unit))+'</span><span>Reps</span><span>RIR</span><span></span></div>'+
 today.map((s,i)=>{
 let a=s||target(e,i),v=chosenSets[i]||{},prior=h[0]?.sets[i],kg=v.kg??a.kg??'', reps=v.reps??a.reps,rir=v.rir??s?.rir??e.rir
 return '<div class="setline '+(s?'logged':i===next?'next':'')+'"><b>'+(i+1)+'</b><span class="previous">'+prevText(prior,e)+'</span>'+
 (e.strategy==='body'?'<span>BW</span>':'<input aria-label="Weight set '+(i+1)+'" type="text" inputmode="decimal" data-set="'+i+'" data-type="kg" id="kg'+i+'" placeholder="kg" value="'+E(kg)+'" '+(s||e.pain?'disabled':'')+'>')+
 '<input aria-label="Reps set '+(i+1)+'" inputmode="numeric" data-set="'+i+'" data-type="reps" id="reps'+i+'" value="'+E(reps)+'" '+(s||e.pain?'disabled':'')+'>'+
 btn('rir:'+i,String(rir),'rir','Reps in reserve for set '+(i+1),s||e.pain?'disabled':'')+
 btn((s?'undo:':'log:')+i,I('check',20),'tick',''+(s?'Undo':'Log')+' set '+(i+1),!s&&(e.pain||e.skip||i!==next)?'disabled':'')+'</div>'
 }).join('')+'</div>'+
 (e.pain?'<div class="warning">Pain flagged. Stop this exercise today.</div>':e.skip?'<p>Skipped for today.</p>':t?btn('why',I('info',17)+(t.kg===null?'Set a baseline':e.strategy==='body'?'Rep target':'Why this target?'),'hint'):'<p class="success">'+I('circle-check')+' Exercise complete</p>')+
 '<div class="rest" id="timer"></div><div class="actions">'+(e.pain||e.skip?copyBtn('unskip','Undo flag'):btn('pain',I('flag',16)+'Pain','textbtn')+(resolved(e)?'':btn('skip','Skip','textbtn')))+primary(go,nextEx==null?'Finish workout':'Next exercise')+'</div></div>'+
 '<aside class="outline">'+title('Workout', '<small>'+done+' / '+total(d.items)+' sets</small>')+list(d.items,true)+'</aside></div></main>'
}
function tick(){
 const d=active(),c=$('#clock'),box=$('#timer');if(!d||!c)return
 c.textContent=mmss(Math.max(0,Math.floor((Date.now()-d.started)/1000)))
 const rest=Math.ceil(((d.until||0)-Date.now())/1000)
 if(!box)return
 if(rest<=0){if(box.innerHTML){box.innerHTML='';if(d.until&&Date.now()-d.until<1500)toast('Rest complete')}return}
 if(!box.firstChild)box.innerHTML='<div>'+I('timer')+' Rest <b id="remain"></b></div><div>'+btn('rest:-15','−15s','textbtn')+btn('rest:15','+15s','textbtn')+btn('stoprest','Skip','accentText','Skip rest')+'</div>'
 $('#remain').textContent=mmss(rest)
}
function log(i){
 const e=current(),v=chosenSets[i]||{}
 if(e.pain||e.skip||e.log[i]||i!==e.log.findIndex(x=>!x))return
 const raw=e.strategy==='body'?'0':$('#kg'+i).value.trim().replace(',','.')
 const kg=+raw,reps=+$('#reps'+i).value,rir=v.rir??e.rir
 if(!/^\d+(\.\d{1,4})?$/.test(raw)||kg<0||kg>5000){toast('Enter the weight you lifted in kg.');$('#kg'+i)?.focus();return}
 if(!Number.isInteger(reps)||reps<1||reps>200){toast('Enter the reps you completed.');$('#reps'+i).focus();return}
 const goal=target(e,i)
 updateDraft(d=>{d.items[pos].log[i]={kg,reps,rir,target:goal};d.until=Date.now()+e.rest*1000})
 delete chosenSets[i]
 render()
}
function doneSession(){
 const d=active()
 if(!d||(!count(d.items)&&!d.items.some(e=>e.pain)))return
 const result={...d,ended:Date.now()};delete result.until
 save({['session:'+result.id]:result,draft:null})
 view='home';tab='train';selected='';chosenSets={};modal='';close();render(true);show('summary:'+result.id)
}
function historyList(id,unit=null){
 let list=hist(id,unit)
 return list.length?'<div class="history">'+list.map(x=>'<div><span>'+fmt(x.date,{year:'2-digit'})+'<small>Week '+x.week+'</small></span><span>'+x.sets.filter(Boolean).map(s=>prevText(s,{strategy:x.unit==='bodyweight'?'body':''})+' <small>· '+s.rir+' RIR</small>').join('<br>')+(x.pain?'<small>Pain flagged</small>':'')+'</span></div>').join('')+'</div>':'<p class="sub">Your first saved workout will appear here.</p>'
}
const field=(label,name,val,type='text',extra='')=>'<label class="field"><span>'+label+'</span><input id="'+name+'" type="'+type+'" value="'+E(val)+'" '+extra+'></label>'
const select=(label,id,arr,value)=>'<label class="field"><span>'+E(label)+'</span><select id="'+id+'">'+arr.map(([v,l])=>'<option value="'+E(v)+'" '+(v===value?'selected':'')+'>'+E(l)+'</option>').join('')+'</select></label>'
const cell=(k,n,title,meta='',trailing='')=>btn(k,I(n,21)+'<span>'+E(title)+(meta?'<small>'+E(meta)+'</small>':'')+'</span>'+trailing+I('chevron-right',17),'cell')
const dataTools=()=>'<div class="group">'+cell('csv','file-spreadsheet','Export training report','Excel-compatible CSV')+cell('backup','download','Save backup','All settings and history')+cell('restore','upload','Import backup','Merge newer records')+'</div>'
function profile(){
 const m=metrics()[0]||{}
 return '<main class="simple"><h1>Profile</h1><div class="group">'+cell('settings','settings-2','Programme settings','Four-week training block')+cell('volume','sliders-horizontal','Weekly sets','Leg press and week 3 options')+cell('cloud','cloud','Cloud sync',statusLabels[cloud])+cell('install','smartphone','Add to Home Screen')+'</div>'+
 title('Check-in',btn('metric','Log today','accentText'))+'<div class="group">'+cell('metrics','scale',m.date?fmt(m.date)+' · '+(m.kg?m.kg+' kg':'Check-in'):'No check-ins yet',m.date?[m.calf?m.calf+' cm calf':'',m.knee?'Knees '+m.knee.toLowerCase():'',m.sleep?m.sleep+' h sleep':''].filter(Boolean).join(' · '):'Weight, calves, knees and sleep')+'</div>'+title('Training data')+dataTools()+'</main>'
}
function progress(){
 const ss=sessions(),m=metrics().filter(v=>v.kg),used=[...new Set(ss.flatMap(s=>s.items.filter(e=>completed(e)).map(e=>e.id)))]
 if(!selected||(chartKey==='kg'&&selected==='abs'))selected=used.find(x=>x!=='abs'||chartKey==='reps')||'rdl'
 const e=lift(selected||'rdl'),h=hist(selected,e.unit)
 const data=chartKey==='body'?m.map(x=>({date:x.date,n:x.kg})):h.filter(x=>x.sets.some(Boolean)).map(x=>({date:x.date,n:chartKey==='reps'?x.sets.reduce((sum,s)=>sum+(s?.reps||0),0):Math.max(...x.sets.filter(Boolean).map(s=>s.kg))}))
 const points=data.slice(0,chartWindow).reverse(),ns=points.map(p=>p.n),lo=Math.min(...ns),hi=Math.max(...ns),unit=chartKey==='reps'?'reps':chartKey==='body'?'kg':e.unit
 const xy=ns.map((n,i)=>[ns.length===1?195:10+i*370/(ns.length-1),hi===lo?60:107-(n-lo)*90/(hi-lo)])
 const graph='<svg class="graph" viewBox="0 0 390 125" role="img" aria-label="Performance over the last sessions"><defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--lime)" stop-opacity=".25"/><stop offset="1" stop-color="var(--lime)" stop-opacity=".01"/></linearGradient></defs>'+[15,60,107].map(y=>'<path d="M0 '+y+'h390" stroke="#36383c" stroke-dasharray="3 4"/>').join('')+(ns.length>1?'<path d="M10 120 L'+xy.join(' ')+' L380 120Z" fill="url(#wash)"/><polyline points="'+xy.join(' ')+'" fill="none" stroke="var(--lime)" stroke-width="2.5"/>':'')+xy.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="var(--lime)"><title>'+fmt(points[i].date)+' · '+ns[i]+'</title></circle>').join('')+'</svg>'
 return '<main class="simple"><div class="section"><h1>Progress</h1>'+ico('csv','download','Export training report')+'</div><div class="stats">'+[['Workouts',ss.length],['Sets',ss.reduce((a,s)=>a+count(s.items),0)],['Exercises',used.length]].map(([l,v])=>'<div><strong>'+v+'</strong><small>'+l+'</small></div>').join('')+'</div><div class="group panel">'+
 '<div class="tabs">'+[['kg','Top load'],['reps','Total reps'],['body','Bodyweight']].map(([k,n])=>btn('graph:'+k,n,k===chartKey?'on':'')).join('')+'</div>'+
 (chartKey!=='body'?select('Exercise','chartLift',Object.values(LIFTS).filter(x=>chartKey==='reps'||x.strategy!=='body').map(x=>[x.id,x.name]),selected):'')+
 (points.length?'<div class="stat">'+ns.at(-1)+' <small>'+E(unit)+'</small><small>Best '+hi+'</small></div>'+graph+'<div class="edges"><small>'+fmt(points[0].date)+'</small><small>'+fmt(points.at(-1).date)+'</small></div>':'<div class="empty">'+I('chart-line',32)+'<h3>'+(chartKey==='body'?'Log a weigh-in':'No sets recorded yet')+'</h3>'+btn(chartKey==='body'?'metric':'tab:train',chartKey==='body'?'Log today':'Go to training','accentText')+'</div>')+
 (chartKey!=='body'&&h.length?btn('chartHistory','Exercise history','secondary'):'')+'</div>'+
 title('Workout history')+(ss.length?'<div class="group">'+ss.map(s=>cell('summary:'+s.id,'dumbbell',s.title,fmt(s.date,{year:'numeric'})+' · '+count(s.items)+' sets · '+Math.max(1,Math.round((s.ended-s.started)/60000))+' min')).join('')+'</div>':'<p>Completed sessions will appear here.</p>')+'</main>'
}


function displayModal(){
 const [m,k]=modal.split(':'),i=+k,d=active(),ex=view==='work'?current():null
 const full=(c,t)=>primary(c,t,'','full')
 const set=(name,html)=>{$('#overlay').innerHTML=sheet(name,html);document.body.classList.add('modalopen');$('.sheet').focus({preventScroll:true})}
 const option=(id,s,desc)=>'<label class="option"><input type="checkbox" id="'+id+'" '+(prefs()[id]?'checked':'')+'><span>'+E(s)+'<small>'+E(desc)+'</small></span></label>'
 if(m==='details'){
  const e=currentPlan()[i],h=hist(e.id,e.unit)
  const recs=e.log.map((s,j)=>target(e,j))
  return set(e.name,'<div class="detailTop">'+art(e.group)+'<div><b>'+e.sets+' × '+e.min+'–'+e.max+'</b><small>'+e.rir+' RIR · '+mmss(e.rest)+' rest · '+E(e.unit)+'</small></div></div><p>'+E(e.cue)+'</p>'+
  (e.note?'<p>'+E(e.note)+'</p>':'')+'<div class="history"><div><small>SET</small><small>LAST TIME</small><small>TARGET</small></div>'+recs.map((t,j)=>'<div><b>'+(j+1)+'</b><span>'+prevText(h[0]?.sets[j],e)+'</span><b>'+(t.kg==null?'— × '+t.reps:prevText(t,e))+'</b></div>').join('')+'</div><p class="sub">'+E(recs[0].reason)+'</p>'+
  '<div class="group">'+cell('machine:'+i,'sliders-horizontal','Equipment & increments',e.strategy==='body'?'Bodyweight':'Step '+e.step+' '+e.unit)+cell('prior:'+i,'chart-line','History',h.length+' sessions')+'</div>'+full('begin:'+i,d?.day===day&&d?.week===week?'Go to exercise':'Start here'))
 }
 if(m==='machine'){
  const e=ex||currentPlan()[i],machine=lift(chosenMachine||e.id),locked=completed(e)>0
  return set('Equipment & settings',(e.options.length>1&&!locked?select('Station','station',e.options.map(id=>[id,LIFTS[id].name]),machine.id):'<p>'+E(machine.name)+'</p>')+
  (machine.strategy!=='body'?'<div class="pair">'+(locked||['rdl','dbrdl'].includes(machine.id)?'<div class="field"><span>Load</span><strong>'+E(machine.unit)+'</strong></div>':select('Load','unit',['kg','kg / side','kg total','kg / hand'].map(v=>[v,v]),machine.unit))+field('Smallest step','step',machine.step,'number','min="0.01" max="100" step="any" inputmode="decimal"')+'</div>':'')+
  field('Rest in seconds','secs',machine.rest,'number','inputmode="numeric" min="15" max="600"')+field('Setup notes','notes',machine.note||'','text','maxlength="240" placeholder="Seat, grip, range…"')+'<p class="sub">Keep the same load convention for comparisons. Each station has its own history.</p>'+full('machineSave:'+i,'Save settings'))
 }
 if(m==='block')return set('Training week','<div class="group">'+[1,2,3,4].map(n=>cell('setweek:'+n,'calendar-days','Week '+n,fmt(advance(start(),(n-1)*7))+' – '+fmt(advance(start(),n*7-1)),week===n?I('check'):'')).join('')+'</div>'+copyBtn('settings','Change block dates'))
 if(m==='settings')return set('Training settings',field('First Thursday of the block','start',start(),'date',d?'disabled':'')+'<p class="sub">Weeks run Thursday to Wednesday. Choose any date to use the Thursday that starts that week.'+(d?' Finish your active workout before changing the block.':'')+'</p><div class="group">'+cell('volume','sliders-horizontal','Weekly sets','Manage optional increases')+cell('install','smartphone','Install on iPhone')+'</div>'+full('settingsSave','Save'))
 if(m==='volume')return set('Weekly sets','<p>Only increase when performance is steady, soreness settles and joints feel good. Changes apply to new sessions.</p><h3>From week 2</h3>'+option('knee','Second leg press set','Saturday and Tuesday. Only if both sessions felt comfortable and stairs were no worse the next mornings. Hold load steady.')+'<h3>From week 3</h3>'+option('side','Lateral raise','Monday · 2 to 3 sets')+option('rear','Reverse pec deck','Friday · 2 to 3 sets')+option('arm','Rope pressdown','Thursday · 2 to 3 sets')+full('volumeSave','Save set targets'))
 if(m==='cloud')return set('Cloud sync','<div class="detailTop">'+cloudUI()+'</div><p>'+({local:'This copy saves on this device. Export a backup before switching devices or clearing site data.',syncing:'Saving your latest changes. You can keep training.',synced:'Your training log is up to date. Changes on this device also save locally.',offline:'You can keep logging. Your changes will sync when you reconnect.',error:'Saved on this device. Cloud sync will retry automatically.',signin:'Your log is on this device. Sign in to sync.'}[cloud])+'</p>'+(!disk?'<p>Local storage is unavailable. Export a backup before leaving.</p>':'')+(cloud==='signin'?full('cloud-in','Sign in'):cloud!=='local'?full('sync','Sync now'):'')+(window.formaSignOut&&cloud!=='local'&&cloud!=='signin'?copyBtn('cloud-out','Sign out'):'')+copyBtn('backup','Save backup'))
 if(m==='install')return set('Install on iPhone','<p>Open this page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App and tap Add.</p><p>Open Forma from the icon while online once before using it offline. Check your sync status before changing devices.</p>'+full('close','Got it'))
 if(m==='prior'||m==='chartHistory'||m==='history'){
 const e=m==='prior'?currentPlan()[i]:m==='history'?ex:lift(selected)
 return set(e.name,'<p class="sub">'+E(e.unit)+' · Most recent first</p>'+historyList(e.id,e.unit))
 }
 if(m==='why'){
 const j=ex.log.findIndex(x=>!x),t=target(ex,j)
 return set('Set '+(j+1)+' target','<h3>'+E(t.kg===null?'Choose a comfortable weight':prevText(t,ex,true))+'</h3><p>'+E(t.reason)+'</p><p>Leave '+ex.rir+' clean reps in reserve (RIR). Adjust the numbers to what you actually lift before ticking the set.</p><p class="sub">Targets use your last four comparable sessions and today’s completed sets. You can always override them.</p>'+full('close','Done'))
 }
 if(m==='rir')return set('Reps in reserve','<p>How many more clean reps could you have completed?</p><div class="choices">'+[0,1,2,3,4,5].map(n=>btn('effort:'+i+':'+n,n===5?'5+':String(n),n===(chosenSets[i]?.rir??ex.rir)?'on':'')).join('')+'</div><p class="sub">0 means failure. Your target is '+ex.rir+' RIR.</p>')
 if(m==='all')return set('Workout',list(d.items,true))
 if(m==='busy')return set('Workout in progress','<p>Resume '+E(d.title)+' or finish it before starting another workout.</p>'+full('resume','Resume workout')+copyBtn('finish','Review and finish'))
 if(m==='undo')return set('Reopen set '+(i+1)+'?','<p>Keep the numbers for editing. Later sets you’ve logged stay unchanged.</p>'+full('reopen:'+i,'Reopen set')+copyBtn('close','Cancel'))
 if(m==='pain')return set('Stop this exercise?','<p>Flag pain and pause weight suggestions for this exercise. Keep any completed sets. If pain persists, get it assessed before increasing load.</p>'+full('flag','Flag pain and stop')+copyBtn('close','Cancel'))
 if(m==='finish')return set('Finish workout?','<h3>'+E(d.title)+'</h3><p>'+count(d.items)+' of '+total(d.items)+' sets logged. '+(count(d.items)<total(d.items)?'Unticked targets won’t count as completed sets.':'')+'</p>'+((count(d.items)||d.items.some(e=>e.pain))?full('done','Save workout'):'')+copyBtn('resume','Keep training')+btn('discard','Discard workout','danger'))
 if(m==='discard')return set('Discard this workout?','<p>This removes the active workout and all its recorded sets.</p>'+full('resume','Keep training')+btn('clear','Discard workout','danger'))
 if(m==='summary'){
 const s=get('session:'+k)
 if(!s)return close()
 return set(s.title,'<p>'+fmt(s.date,{year:'numeric'})+' · '+count(s.items)+' sets · '+mmss(Math.round((s.ended-s.started)/1000))+'</p><div class="history">'+s.items.map(e=>'<div><div><b>'+E(e.name)+'</b><small>'+E(e.unit)+(e.pain?' · Pain flagged':'')+'</small></div><div>'+e.log.filter(Boolean).map(x=>prevText(x,e)).join('<br>')+(completed(e)?'':'—')+'</div></div>').join('')+'</div>'+full('close','Done')+btn('delete:'+s.id,'Delete workout','danger'))
 }
 if(m==='delete')return set('Delete this workout?','<p>Its sets will be removed from history and future targets.</p>'+full('close','Keep workout')+btn('remove:'+k,'Delete workout','danger'))
 if(m==='metrics')return set('Check-ins',(metrics().length?'<div class="group">'+metrics().map(x=>cell('metric:'+x.date,'scale',fmt(x.date,{year:'numeric'}),[x.kg?x.kg+' kg':'',x.calf?x.calf+' cm':'',x.knee].filter(Boolean).join(' · '))).join('')+'</div>':'')+full('metric','Log today'))
 if(m==='metric'){
 const date=k||now(),x=get('metric:'+date)||{}
 return set('Check-in · '+fmt(date),'<div class="pair">'+field('Weight (kg)','weight',x.kg||'','number','inputmode="decimal" step="any"')+field('Calf (cm)','calf',x.calf||'','number','inputmode="decimal" step="any"')+'</div>'+field('Sleep (hours)','sleep',x.sleep??'','number','inputmode="decimal" step="any"')+select('Knees on stairs','knee',['','Better','Same','Worse'].map(v=>[v,v||'Not recorded']),x.knee||'')+field('Notes','memo',x.note||'','text','maxlength="350"')+full('metricSave:'+date,'Save check-in')+(x.date?btn('unmetric:'+date,'Remove check-in','danger'):''))
 }
 if(m==='import')return set('Import backup?','<p>'+Object.keys(inbox).length+' newer records will merge with this log. Matching older records are ignored.</p>'+full('accept','Merge records')+copyBtn('close','Cancel'))
}


function download(name,content,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}))
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
let chosenMachine='',inbox=null
function restore(){
 const f=document.createElement('input');f.type='file';f.accept='.json,application/json'
 f.onchange=async()=>{
 try{
 const file=f.files[0];if(!file)return
 if(file.size>12000000)throw Error()
 const {forma,data}=JSON.parse(await file.text())
 if(forma!==1||!data||typeof data!=='object'||Array.isArray(data))throw Error()
 const clean={}
 for(const [k,r] of Object.entries(data)){
 if(!/^(profile|draft|ex:[a-z0-9]+|pick:\d:\d|metric:\d{4}-\d\d-\d\d|session:[0-9a-f-]+)$/.test(k)||!Number.isSafeInteger(r.ts)||r.ts>Date.now()+86400000||!('value' in r)||JSON.stringify(r).length>60000)throw Error()
 const x=r.value
 if(x!=null){
 if(k.startsWith('session:')||k==='draft'){
 if(typeof x.id!=='string'||typeof x.title!=='string'||!/^\d{4}-\d\d-\d\d$/.test(x.date)||!/^[0-9a-f-]+$/.test(x.id)||!PLAN[x.day]||!Array.isArray(x.items)||x.items.length!==PLAN[x.day][3].length||!Number.isSafeInteger(x.started)||!Number.isInteger(x.week)||!Number.isInteger(x.day)||!Number.isInteger(x.index)||!x.items[x.index])throw Error()
 for(const e of x.items){
 if(typeof e.id!=='string'||!Object.hasOwn(LIFTS,e.id)||typeof e.unit!=='string'||typeof e.name!=='string'||!Number.isSafeInteger(e.sets)||e.sets<1||e.sets>10||!Array.isArray(e.options)||!e.options.every(v=>Object.hasOwn(LIFTS,v))||!Array.isArray(e.log)||e.log.length!==e.sets||![e.min,e.max,e.rir,e.rest,e.step,e.sets].every(Number.isFinite)||e.log.some(v=>v&&![v.kg,v.reps,v.rir].every(Number.isFinite)))throw Error()
 }
 }else if(k==='profile'&&!/^\d{4}-\d\d-\d\d$/.test(x.start))throw Error()
 else if(k.startsWith('metric:')&&(x.date!==k.slice(7)||[x.kg,x.calf,x.sleep].some(z=>z!=null&&!Number.isFinite(z))||typeof x.knee!=='string'))throw Error()
 else if(k.startsWith('ex:')&&(typeof x.unit!=='string'||!Number.isFinite(x.step)||!Number.isFinite(x.rest)||Object.keys(x).some(z=>!['step','unit','rest','note'].includes(z))))throw Error()
 }
 if(!records[k]||records[k].ts<r.ts)clean[k]=r
 }
 inbox=clean;if(!Object.keys(clean).length)return toast('No newer records to import.')
 show('import')
 }catch{toast('Please choose a valid Forma backup.')}
 }
 f.click()
}
function act(cmd){
 const [a,b,c]=cmd.split(':'),i=Number(b),d=active()
 const rerender=(up=false)=>{close();render(up)}
 touched=true
 switch(a){
 case 'tab': tab=b;view='home';rerender(true);return
 case 'minimise':view='home';rerender(true);return
 case 'day':day=i;rerender();return
 case 'nextday':if(day===WEEK[6][1]&&week<4)week++;day=slotAfter(day);rerender();return
 case 'week':week=Math.min(4,Math.max(1,week+i));rerender();return
 case 'setweek':week=i;rerender();return
 case 'start':sessionStart();return
 case 'begin':sessionStart(i);return
 case 'resume':if(d)work(d.index||0);return
 case 'goto':work(i);return
 case 'log':log(i);return
 case 'effort':(chosenSets[i]??={}).rir=Number(c);rerender();return
 case 'rest':updateDraft(x=>x.until+=i*1000);tick();return
 case 'stoprest':updateDraft(x=>x.until=0);tick();return
 case 'reopen':{
 const v=current().log[i];chosenSets[i]={kg:v.kg,reps:v.reps,rir:v.rir};updateDraft(x=>{x.items[pos].log[i]=null;x.items[pos].skip=false;x.until=0});rerender();return
 }
 case 'flag':case 'skip':case 'unskip':
 updateDraft(x=>{x.items[pos].pain=a==='flag';x.items[pos].skip=a==='skip';x.until=0});rerender();return
 case 'done':doneSession();return
 case 'clear':save({draft:null});view='home';chosenSets={};rerender(true);return
 case 'remove':save({['session:'+b]:null});rerender();return
 case 'close':close();return
 case 'cloud-in':close();window.formaSignIn();return
 case 'cloud-out':close();window.formaSignOut();return
 case 'sync':window.syncNow();close();toast('Checking for changes…');return
 case 'machine':chosenMachine='';show(cmd);return
 case 'machineSave':{
 const exercise=view==='work'?current():currentPlan()[i]
 const id=chosenMachine||exercise.id
 const step=$('#step')?Number($('#step').value):0,rest=Number($('#secs').value)
 if(($('#step')&&!(step>=0.01&&step<=100))||!Number.isInteger(rest)||rest<15||rest>600){toast('Check the weight step and rest time (15–600 seconds).');return}
 const cfg={step,rest,note:$('#notes').value.trim(),unit:$('#unit')?.value||lift(id).unit}
 const changed={['ex:'+id]:cfg,['pick:'+day+':'+i]:id}
 if(d&&d.day===day&&d.week===week){
 let edit=structuredClone(d)
 Object.assign(edit.items[i],LIFTS[id],cfg);changed.draft=edit
 }
 save(changed);chosenSets={};chosenMachine='';rerender();toast('Setup saved');return
 }
 case 'settingsSave':{
 const raw=$('#start').value;if(!raw)return toast('Choose a starting date.')
 const first=thursday(raw)
 save({profile:{...prefs(),start:first,...(first!==start()?{knee:false,side:false,rear:false,arm:false}:{})}});followToday();rerender();return
 }
 case 'volumeSave':save({profile:{start:start(),...prefs(),...Object.fromEntries(['knee','side','rear','arm'].map(k=>[k,$('#'+k).checked]))}});rerender();toast('Weekly targets saved');return
 case 'graph':chartKey=b;if(b==='kg'&&selected==='abs')selected='rdl';rerender();return
 case 'metricSave':{
 const val=q=>$(q).value===''?null:Number($(q).value)
 const x={date:b,kg:val('#weight'),calf:val('#calf'),sleep:val('#sleep'),knee:$('#knee').value,note:$('#memo').value.trim()}
 if((x.kg!=null&&!(x.kg>0&&x.kg<=700))||(x.calf!=null&&!(x.calf>0&&x.calf<200))||(x.sleep!=null&&!(x.sleep>=0&&x.sleep<=24))||!(x.kg||x.calf||x.sleep!=null||x.knee||x.note))return toast('Check your measurements.')
 save({['metric:'+b]:x});rerender();toast('Check-in saved');return
 }
 case 'unmetric':save({['metric:'+b]:null});rerender();return
 case 'backup':download('Forma-'+now()+'.json',JSON.stringify({forma:1,data:records}),'application/json');return
 case 'restore':restore();return
 case 'accept':close();merge(inbox);inbox=null;window.syncNow();followToday();render();toast('Backup imported');return
 case 'csv':download('Forma-'+now()+'.csv',reportCSV(sessions(),metrics()),'text/csv;charset=utf-8');return
 default:show(cmd)
 }
}
root.addEventListener('click',ev=>{const el=ev.target.closest('[data-act]');if(el&&!el.disabled)act(el.dataset.act);else if(ev.target.classList.contains('shade'))close()})
root.addEventListener('input',ev=>{const {set,type}=ev.target.dataset;if(set!=null)(chosenSets[set]??={})[type]=ev.target.value})
root.addEventListener('change',ev=>{if(ev.target.id==='chartLift'){selected=ev.target.value;render()}if(ev.target.id==='station'){chosenMachine=ev.target.value;displayModal()}})
root.addEventListener('focusin',ev=>{if(ev.target.dataset?.set!=null)ev.target.select()})
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&modal)close()})
window.addEventListener('storage',e=>{if(e.key===storage&&e.newValue)merge(JSON.parse(e.newValue))})
// An installed app may stay open between training days.
function refreshCalendar(){
 if(shownDate===now()||modal||active()||view==='work')return
 shownDate=now();followToday();render()
}
window.addEventListener('pageshow',refreshCalendar)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCalendar()})
render();setInterval(tick,500);setInterval(refreshCalendar,60000)
startSync({read:()=>records,merge,status:s=>{cloud=s;const cloudEl=$('.cloud');if(cloudEl)cloudEl.innerHTML=cloudUI();if(modal==='cloud')displayModal();const tag=$('[data-act=cloud].cell small');if(tag)tag.textContent=statusLabels[cloud]}})
if('serviceWorker' in navigator && location.protocol==='https:'&&!location.hostname.includes('localhost')&&!location.hostname.includes('preview'))navigator.serviceWorker.register('./sw.js').catch(()=>toast('Offline launch unavailable. Your log still saves here.'))
})()

