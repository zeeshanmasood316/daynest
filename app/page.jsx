'use client'
import {useState as state,useEffect,useRef} from 'react'
import {Droplet,Footprints,Sunrise,CalendarDays,Sun,CheckSquare,Target,HeartPulse,Wallet,Users,BookOpen,NotebookPen,GraduationCap,Mountain,Sprout,Plane,Dumbbell,Settings,Search,Moon,Plus,ChevronLeft,ChevronRight,Clock,Star,Check,Menu,X,Sparkles,ArrowUp,Undo2,GripVertical,Trash2,ListFilter,CalendarClock,Mic,PanelLeft,ArrowRight,CloudCheck,Timer,Flower2} from 'lucide-react'
import {iso,shift,gap,plan,parse} from './logic.mjs'
const nav={'My day':Sun,Calendar:CalendarDays,Tasks:CheckSquare,Goals:Target,Health:HeartPulse,Money:Wallet,Family:Users,Books:BookOpen,Journal:NotebookPen,Student:GraduationCap,Yoga:Flower2,Athlete:Dumbbell,Garden:Sprout,Travel:Plane}
const fields={Goals:['Goal','Progress (%)'],Health:['Activity','Minutes'],Money:['Transaction','Amount (PKR, negative for spending)'],Family:['Reminder','Assigned to'],Books:['Book title','Pages read'],Journal:['Title','Reflection'],Student:['Question','Answer'],Yoga:['Pose','Seconds'],Athlete:['Training session','Distance (km)'],Garden:['Plant','Care instructions'],Travel:['Destination','Booking or packing notes']}
const tags=['Work','Personal','Study','Health'],pad=x=>String(x).padStart(2,'0'),hh=m=>pad(Math.floor(m/60))+':'+pad(m%60),clock=m=>(Math.floor(m/60)%12||12)+':'+pad(m%60)+(m>=720?' PM':' AM'),dateOf=s=>new Date(s+'T12:00'),fmt=(s,o)=>dateOf(s).toLocaleDateString('en-US',o),id=()=>crypto.randomUUID()
function first(day){return {name:'there',items:[],tasks:[['Morning walk',480,30,3,true],['Design review',570,60,0,false,true],['Finish DSP assignment',null,45,2,false,true],['Lunch with friends',780,60,1],['Review project notes',null,30,0],['Pick up groceries',null,20,1]].map(([title,time,dur,i,done,star],n)=>({id:id(),title,time,dur,tag:tags[i],done,star,date:day,fixed:n===1||n===3,sample:true}))}}
export default function Home(){
 const [data,set]=state(null),[day,D]=state(''),[page,P]=state('My day'),[modal,M]=state(''),[edit,E]=state({}),[menu,B]=state(false),[dark,F]=state(false),[query,Q]=state(''),[line,L]=state(''),[filter,H]=state('All'),[msg,A]=state(''),[status,S]=state('Loading'),[answer,R]=state(''),[now,N]=state(new Date()),[seconds,T]=state(0)
 const sync=useRef(null),focus=useRef(null),rev=useRef(0),stack=useRef([]),queue=useRef(Promise.resolve()),timer=useRef()
 const version=useRef(0),cached=useRef(false)
 function remember(data,pending){
   try{localStorage.setItem('plan:'+sync.current,JSON.stringify({data,pending,revision:rev.current}));cached.current=true}
   catch{cached.current=false}
 }
 function localStatus(){S(cached.current?'Saved locally':'Unsaved')}
 function send(next){
   const v=++version.current
   remember(next,true)
   S('Saving…')
   queue.current=queue.current.then(async()=>{
     if(v!==version.current)return
     const r=await fetch('/api/plan',{method:'PUT',signal:AbortSignal.timeout(14000),headers:{'x-daynest-key':sync.current,'Content-Type':'application/json'},body:JSON.stringify({revision:rev.current,data:next})})
     if(!r.ok)throw Error()
     rev.current=(await r.json()).revision
     if(v===version.current){remember(next,false);S('Saved')}
     else try{const item=JSON.parse(localStorage.getItem('plan:'+sync.current));if(item?.pending)remember(item.data,true)}catch{}
   }).catch(()=>{if(v===version.current)localStatus()})
 }
 useEffect(()=>{
 let today=iso(new Date());D(today)
 let cache,active=true
 const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
 try{
   F(localStorage.theme==='dark')
   sync.current=localStorage.daynestKey ||= fresh()
   cache=JSON.parse(localStorage.getItem('plan:'+sync.current))
   if(cache?.data){rev.current=cache.revision;cached.current=true}
 }catch{sync.current ||= fresh()}
 const initial=cache?.data||first(today)
 set(initial);S('Syncing…')
 async function refresh(){
   if(!active||version.current)return
   try{
     const r=await fetch('/api/plan',{cache:'no-store',signal:AbortSignal.timeout(9000),headers:{'x-daynest-key':sync.current}})
     if(!r.ok)throw Error()
     const row=await r.json()
     if(!active||version.current)return
     if(cache?.pending){
       if(row.revision===cache.revision)send(initial)
       else if(row.data===JSON.stringify(initial)){rev.current=row.revision;remember(initial,false);S('Saved')}
       else S('Sync conflict')
       return
     }
     if(!row.data&&cache?.revision)throw Error()
     const plan=row.data?JSON.parse(row.data):initial
     rev.current=row.revision;set(plan);remember(plan,false);S('Saved')
   }catch{if(active&&!version.current){remember(initial,!!cache?.pending);localStatus()}}
 }
 refresh()
 let tick=setInterval(()=>N(new Date()),15000)
 function key(e){if(e.key==='Escape'){M('');B(false)}if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();Q('');M('Search')}}
 window.addEventListener('keydown',key);return()=>{active=false;clearInterval(tick);window.removeEventListener('keydown',key)}},[])
 useEffect(()=>{if(seconds>0){let a=setTimeout(()=>{let a=focus.current;if(!a)return T(seconds-1);let left=Math.max(0,Math.ceil((a.end-Date.now())/1000));T(left);if(!left){focus.current=null;let v=data[a.day]||{};save({[a.day]:{...v,focus:(v.focus||0)+a.n}},'Focus complete')}},1000);return()=>clearTimeout(a)}},[seconds,data])
 function notice(s){A(s);clearTimeout(timer.current);timer.current=setTimeout(()=>A(''),4800)}
 function save(diff,message='Updated',undo=false){
 if(!undo){stack.current.push(data);if(stack.current.length>40)stack.current.shift()}
 let next={...data,...diff};set(next);M('');notice(message);send(next)
 }
 if(!data)return <center style={{padding:'20vh'}}><Sunrise/><h2>Daynest</h2>{status} {status!=='Loading'&&<button onClick={()=>location.reload()}>Retry</button>}</center>
 const {tasks,items,name}=data,today=iso(now),daily=tasks.filter(t=>t.date===day),agenda=daily.filter(t=>t.time!=null).sort((a,b)=>a.time-b.time),done=daily.filter(t=>t.done).length,start=day===today?Math.max(480,Math.ceil((now.getHours()*60+now.getMinutes())/5)*5):480
 function go(p){P(p);B(false);M('');H('All');window.scrollTo(0,0)}
 function change(t,patch){save({tasks:tasks.map(x=>x.id===t.id?{...x,...patch}:x)})}
 function task(t={date:day,dur:30,tag:'Work'}){E(t);M(t.id?'Edit task':'New task')}
 function put(t){if(t.time!=null&&gap(tasks.filter(x=>x.id!==t.id),t.date,t.time,t.dur,1440)!==t.time)return notice('Time unavailable. Choose another time.')
 if(t.id)change(t,{...t,sample:false});else save({tasks:[...tasks,{...t,id:id()}]},'Task added');return true}
 function quick(s){let a=s.split(/[,;]/).map(x=>parse(x,day)).filter(t=>t.title);if(!a.length)return notice('Enter a task name')
 let all=[...tasks];for(let t of a){if(t.time!=null&&gap(all,t.date,t.time,t.dur,1440)!==t.time)return notice('Time unavailable for '+t.title);all.push({...t,id:id()})}
 save({tasks:all},a.length+' added');L('')}
 function auto(late=0){let {list,count,moved}=plan(tasks,day,start,late);if(!count)return notice(late?'No upcoming flexible blocks':'No open tasks to schedule');save({tasks:list},count+' planned'+(moved?' · '+moved+' moved to tomorrow':''))}
 function ask(s){let g=gap(tasks,day,start,30),next=daily.filter(t=>!t.done).sort((a,b)=>Number(!!b.star)-Number(!!a.star))[0]
 if(/free|gap/i.test(s))R(g==null?'No half-hour left before 8 PM.':'Your next free half-hour starts at '+clock(g)+'.')
 else if(/first|next/i.test(s))R(next?'Start with '+next.title+' ('+next.dur+' min).':'Nothing outstanding.')
 else if(/^move /i.test(s)){let [title,when]=s.slice(5).split(/ to /i),t=daily.find(x=>x.title.toLowerCase().includes(title.toLowerCase())),time=parse('at '+when,day).time;if(t&&time!=null)put({...t,time,fixed:true});else R('Try “Move lunch to 2pm”.')}
 else if(/plan/i.test(s))auto();else R('Ask about free time, what to do first, or moving a task.')}
 function drop(e,date,time=null){e.preventDefault();let t=tasks.find(x=>x.id===e.dataTransfer.getData('text'));if(!t)return
 let a=tasks.filter(x=>x.id!==t.id);if(time==null){let slot=t.time==null?null:gap(a,date,t.time,t.dur,1440);change(t,{date,time:slot,fixed:false});return}
 let displaced=a.filter(x=>x.date===date&&x.time!=null&&x.time<time+t.dur&&x.time+x.dur>time)
 if(time+t.dur>1440||displaced.some(x=>x.fixed||x.done))return notice('That block is locked')
 a=a.filter(x=>!displaced.includes(x));a.push({...t,date,time,fixed:false})
 for(let x of displaced){let at=gap(a,date,time+t.dur,x.dur);a.push({...x,time:at,date:at==null?shift(date,1):date})}save({tasks:a},'Schedule updated')}
 function row(t,show=false){return <div key={t.id} draggable onDragStart={e=>e.dataTransfer.setData('text',t.id)} className={'row '+(t.done?'done':'')}><button className="check" aria-label={'Complete '+t.title} onClick={()=>change(t,{done:!t.done})}>{t.done&&<Check/>}</button><button className="grow" onClick={()=>task(t)}><b>{t.title}</b><small><span className={t.tag}>{t.tag}</span><Clock/>{t.dur} min {show&&' · '+t.date}</small></button><button aria-label="Priority" className={t.star?'star':'dim'} onClick={()=>change(t,{star:!t.star})}><Star/></button></div>}
 const active=items.filter(i=>i.page===page).sort((a,b)=>b.date.localeCompare(a.date)),f=fields[page],base=dateOf(day),mo=new Date(base.getFullYear(),base.getMonth(),1),Icon=nav[page],home=page==='My day',filtered=(home?daily:tasks).filter(t=>filter==='All'||(filter==='Priority'?t.star:filter==='Open'?!t.done:t.done))
 function addItem(i={date:day}){E(i);M(i.id?'Edit entry':'New entry')}
 function speak(){let Voice=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Voice)return notice('Voice input unavailable in this browser');let v=new Voice();v.onresult=e=>L(e.results[0][0].transcript);v.onerror=()=>notice('Microphone unavailable');v.start();notice('Listening…')}
 const stats=data[day]||{},log=patch=>save({[day]:{...stats,...patch}},'Logged')
 const meters=<div className="meters">{[['Water',Droplet,'water',8,'glasses',1],['Steps',Footprints,'steps',8000,'steps',500],['Reading',BookOpen,'pages',20,'pages',5],['Focus',Timer,'focus',60,'min',25]].map(([title,I,k,target,u,n])=><div className={k} key={k}><div className="head"><I/>{title}<div className="spacer"/><button title={k==='focus'?'Start focus timer':'Log '+n+' '+u} onClick={()=>k==='focus'?M('Focus timer'):log({[k]:(stats[k]||0)+n})}>{k==='focus'?<Timer/>:n===1?<Plus/>:'+'+n}</button></div><b>{(stats[k]||0).toLocaleString()}</b> / {target.toLocaleString()} {u}<div className="bar"><div style={{width:Math.min(100,(stats[k]||0)*100/target)+'%'}}/></div></div>)}</div>
 const arrows=<div className="flex"><button aria-label="Previous day" onClick={()=>D(shift(day,-1))}><ChevronLeft/></button><button onClick={()=>D(today)}>Today</button><button aria-label="Next day" onClick={()=>D(shift(day,1))}><ChevronRight/></button></div>
 return <div className={dark?'dark':''}>
 {menu&&<div className="shade" onClick={()=>B(false)}/>}
 <aside className={menu?'shown':''}><strong><Sunrise/>Daynest</strong><nav>{Object.entries(nav).map(([p,I],i)=><div key={p}>{[0,3,9].includes(i)&&<label>{i===0?'Planner':i===3?'Life':'Spaces'}</label>}<button className={page===p?'selected':''} onClick={()=>go(p)}><I/>{p}{p==='Tasks'&&<small>{tasks.filter(t=>!t.done).length}</small>}</button></div>)}</nav><button onClick={()=>M('Settings')}><Settings/>Settings</button></aside>
 <main><header><button className="mobile" onClick={()=>B(true)} aria-label="Menu"><Menu/></button><Icon/><b>{page}</b><div className="spacer"/><button title={status} onClick={()=>M('Settings')}><CloudCheck/>{status!=='Saved'&&status}</button><button aria-label="Search" onClick={()=>{Q('');M('Search')}}><Search/></button><button aria-label="Theme" onClick={()=>{try{localStorage.theme=dark?'light':'dark'}catch{}F(!dark)}}>{dark?<Sun/>:<Moon/>}</button><button className="avatar" onClick={()=>M('Settings')}>{name[0].toUpperCase()}</button></header>
 <article><section className="hero"><div className="flex"><CalendarDays/>{fmt(day,{weekday:'long',month:'long',day:'numeric'})}</div><h1>{home?(day===today?'Good '+(now.getHours()<12?'morning':now.getHours()<17?'afternoon':'evening')+', '+name:'Your day'):page}</h1>
 {home&&<><div>{daily.length-done} tasks left · {agenda.reduce((n,t)=>n+t.dur,0)} min scheduled</div><div className="ring" style={{'--angle':360*done/(daily.length||1)+'deg'}}><center><small>Day progress</small><strong>{Math.round(done*100/(daily.length||1))}%</strong>{done} of {daily.length} done</center></div></>}
 {home?<button className="primary"  onClick={()=>auto()}><Sparkles/>Plan my day</button>:<button className="primary" onClick={()=>f?addItem():task()}><Plus/>{f?'New entry':'New task'}</button>}
 {home&&<form className="quick" onSubmit={e=>{e.preventDefault();quick(line)}}><Plus/><input aria-label="Quick add" value={line} onChange={e=>L(e.target.value)} placeholder="Add a task, like “Read at 5pm for 30 min”"/><button type="button" onClick={speak} title="Dictate"><Mic/></button><button className="primary" aria-label="Add"><ArrowUp/></button></form>}</section>
 {(home||page==='Health')&&meters}
 {(home||page==='Tasks')&&<div className={home?'grid':''}><section className="card"><div className="head"><h2>{home?'My tasks':'All tasks'}</h2><em>{home?done+' / '+daily.length:filtered.length}</em><div className="spacer"/><select aria-label="Filter" onChange={e=>H(e.target.value)} value={filter}>{['All','Open','Priority','Done'].map(k=><option key={k}>{k}</option>)}</select><button title="New task" onClick={()=>task()}><Plus/></button></div>
 {home&&<div className="bar"><div style={{width:(done/(daily.length||1)*100)+'%'}}/></div>}
 {filtered.map(t=>row(t,!home))}{!filtered.length&&<p>No tasks here.</p>}<button className="link" onClick={()=>task()}><Plus/>Add task</button></section>
 {home&&<section className="card"><div className="head"><h2>Schedule</h2><div className="spacer"/>{arrows}</div>
 <div className="week">{Array.from({length:7},(_,i)=>shift(day,i-(base.getDay()+6)%7)).map(d=><button key={d} className={d===day?'primary':''} onClick={()=>D(d)} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,d)}>{fmt(d,{weekday:'short'})}<b>{dateOf(d).getDate()}</b></button>)}</div>
 {agenda.map(t=><div className="event" key={t.id} draggable onDragStart={e=>e.dataTransfer.setData('text',t.id)} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,day,t.time)}><small>{clock(t.time)}</small><button onClick={()=>task(t)} className={t.tag}><b>{t.done?'✓ ':''}{t.title}</b><small>{clock(t.time)} – {clock(t.time+t.dur)} {t.fixed?' · Fixed':''}</small></button></div>)}
 <button className="slot" onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,day,gap(tasks,day,start,tasks.find(x=>x.id===e.dataTransfer.getData('text'))?.dur||30))} onClick={()=>task({date:day,time:gap(tasks,day,start,30),dur:30,tag:'Personal'})}><Plus/>Add or drop a task</button>
 <button className="link" onClick={()=>auto(15)}><Timer/>Running 15 min late</button></section>}</div>}
 {page==='Calendar'&&<section className="card"><div className="head"><h2>{fmt(day,{month:'long',year:'numeric'})}</h2><div className="spacer"/>{[-1,0,1].map(n=><button key={n} onClick={()=>D(n?iso(new Date(base.getFullYear(),base.getMonth()+n,1)):today)}>{n===0?'Today':n<0?'‹':'›'}</button>)}</div><div className="month">{'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(w=><small key={w}>{w}</small>)}{Array.from({length:42},(_,i)=>shift(iso(mo),i-(mo.getDay()+6)%7)).map(d=><button key={d} onDrop={e=>drop(e,d)} onDragOver={e=>e.preventDefault()} onClick={()=>{D(d);go('My day')}} className={d===today?'selected':d.slice(0,7)!==day.slice(0,7)?'dim':''}>{dateOf(d).getDate()}{tasks.filter(t=>t.date===d).map(t=><span key={t.id} draggable onDragStart={e=>e.dataTransfer.setData('text',t.id)} className={t.tag}>{t.title}</span>)}</button>)}</div></section>}
 {f&&<section className="card"><h2>{({Goals:'Your milestones',Health:'Activity log',Money:'Balance',Family:'Family reminders',Books:'Reading log',Journal:'Daily reflections',Student:'Flashcards',Yoga:'Guided flow',Athlete:'Training log',Garden:'Plant care',Travel:'Itinerary'})[page]}</h2>
 {['Health','Money','Athlete','Books'].includes(page)&&<h1>{active.reduce((s,t)=>s+Number(t.value),0).toLocaleString()} {({Health:'min',Money:'PKR',Athlete:'km',Books:'pages'})[page]}</h1>}
 {!active.length&&<p>Use New entry to add your first {f[0].toLowerCase()}.</p>}
 {active.map(i=><div className="row" key={i.id}><div className="grow"><small>{i.date}</small><h3>{i.title}</h3>{page==='Student'?<details><summary>Reveal answer</summary>{i.value}</details>:page==='Goals'?<><progress value={i.value} max="100"/> {i.value}%</>:<p>{i.value}</p>}{page==='Yoga'&&<button className="link" onClick={()=>{focus.current=null;T(+i.value)}}>Start pose</button>}</div><button onClick={()=>addItem(i)}>Edit</button></div>)}</section>}
 {home&&<section className="card"><h2>Daily habits</h2><div className="habits">{['Stretch','Meditate','Read','Walk','Journal','Sleep early'].map(h=><button key={h} className={stats[h]?'selected':''} onClick={()=>log({[h]:!stats[h]})}>{stats[h]?<Check/>:<Plus/>}{h}</button>)}</div></section>}
 {(home||page==='Journal')&&<section className="card"><h2>How are you feeling?</h2><div className="habits">{['Rough','Low','Okay','Good','Great'].map(h=><button key={h} className={stats.mood===h?'selected':''} onClick={()=>log({mood:h})}>{h}</button>)}</div></section>}
 </article></main>
 {seconds>0&&<button className="toast" onClick={()=>{focus.current=null;T(0)}}>{Math.floor(seconds/60)}:{pad(seconds%60)} · Stop</button>}
 <button className="assistant primary" onClick={()=>{R('');M('Planner assistant')}}><Sparkles/>Ask Daynest</button>
 {modal&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)M('')}}><section role="dialog" className="card dialog"><div className="head"><h2>{modal}</h2><div className="spacer"/><button onClick={()=>M('')}><X/></button></div>
 {modal==='Focus timer'?<><p>Choose a session. Keep Daynest open to log your minutes.</p>{[25,50].map(n=><button key={n} className="link" onClick={()=>{T(n*60);focus.current={day,n,end:Date.now()+n*60000};M('')}}>Start {n} minutes</button>)}</>:modal==='Settings'?<form onSubmit={e=>{e.preventDefault();save({name:e.target.display.value.trim()||name})}}><label>Display name<input name="display" maxLength="24" defaultValue={name}/></label><button className="primary">Save profile</button><p>{status}</p>{['Saved locally','Unsaved','Sync conflict'].includes(status)&&<><small>{status==='Sync conflict'?'The cloud plan changed. Download a backup before switching devices.':'Cloud sync is unavailable. Keep this browser’s data or download a backup.'}</small><button type="button" onClick={()=>location.reload()}>Retry sync</button></>}<a download="daynest.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(data))}>Download backup</a>{tasks.some(t=>t.sample)&&<button type="button" className="link" onClick={()=>save({tasks:tasks.filter(t=>!t.sample)},'Examples removed')}>Remove example tasks</button>}<details><summary>Sync across devices</summary><p>Save a change first. Anyone with this key can view and edit your plan. Keep a copy before clearing browser data.</p>
<button type="button" className="link" onClick={async()=>{try{await navigator.clipboard.writeText(sync.current);notice('Private key copied')}catch{notice('Allow clipboard access to copy')}}}>Copy private sync key</button>
<input type="password" name="syncKey" autoComplete="off" placeholder="Key from another device"/>
<button type="button" className="link" onClick={async e=>{const key=e.currentTarget.form.syncKey.value.trim();if(!/^[a-f0-9]{64}$/.test(key))return notice('Check your key');try{let r=await fetch('/api/plan',{headers:{'x-daynest-key':key}});if(!r.ok||!(await r.json()).data)return notice('No saved plan found');if(confirm('Switch plans? Save your current key first to return.')){localStorage.daynestKey=key;location.reload()}}catch{notice('Could not connect')}}}>Open saved plan</button></details>
<label>Import Daynest backup<input type="file" accept=".json" onChange={async e=>{try{let b=JSON.parse(await e.target.files[0].text());if(!b.name||typeof b.name!=='string'||!Array.isArray(b.tasks)||!Array.isArray(b.items)||![...b.tasks,...b.items].every(t=>typeof t.title==='string'&&typeof t.date==='string')||JSON.stringify(b).length>900000)throw Error();if(confirm('Replace this plan with your backup?'))save(Object.assign(Object.fromEntries(Object.keys(data).map(k=>[k,undefined])),b),'Backup imported')}catch{notice('Invalid Daynest backup')}}}/></label></form>
 :modal==='Search'?<><input placeholder="Search tasks and entries" autoFocus value={query} onChange={e=>Q(e.target.value)}/>{[...tasks,...items].filter(t=>t.title.toLowerCase().includes(query.toLowerCase())).map(t=><button className="row" key={t.id} onClick={()=>{D(t.date);go(t.page||'My day')}}>{t.title} · {t.date}</button>)}</>
 :modal==='Planner assistant'?<form onSubmit={e=>{e.preventDefault();ask(e.target.question.value)}}>{['When am I free?','What should I do first?','Plan my day'].map(q=><button key={q} type="button" className="link" onClick={()=>ask(q)}>{q}</button>)}<p>{answer}</p><input autoFocus name="question" placeholder="Move lunch to 2pm"/><button className="primary">Ask</button></form>
 :<form onSubmit={e=>{e.preventDefault();let v=Object.fromEntries(new FormData(e.target));v.title=v.title.trim();if(!v.title)return notice('Enter a title')
 if(f){let entry={...edit,...v,id:edit.id||id(),page};save({items:[entry,...items.filter(i=>i.id!==entry.id)]})}
 else {let time=v.time?Number(v.time.slice(0,2))*60+Number(v.time.slice(3)):null;put({...edit,...v,time,dur:+v.dur,fixed:time!=null&&!!v.fixed})}}}>
 <label>{f?f[0]:'Task name'}<input name="title" required autoFocus maxLength={160} defaultValue={edit.title}/></label><label>Date<input type="date" name="date" defaultValue={edit.date} required/></label>
 {f?<label>{f[1]}{['Health','Money','Goals','Athlete','Books','Yoga'].includes(page)?<input name="value" type="number" min={page==='Money'?undefined:page==='Yoga'?1:0} max={page==='Goals'?100:undefined} step={['Money','Athlete'].includes(page)?'.01':1} required defaultValue={edit.value}/>:<textarea name="value" required defaultValue={edit.value}/>}</label>
 :<><div className="flex"><label>Time (optional)<input name="time" type="time" defaultValue={edit.time!=null?hh(edit.time):''}/></label><label>Minutes<input name="dur" type="number" required min="1" max="720" defaultValue={edit.dur}/></label></div><label>Category<select name="tag" defaultValue={edit.tag}>{tags.map(k=><option key={k}>{k}</option>)}</select></label><label className="flex"><input type="checkbox" name="fixed" defaultChecked={edit.fixed}/>Keep time fixed</label></>}
 <div className="head">{edit.id&&<button type="button" onClick={()=>save(f?{items:items.filter(t=>t.id!==edit.id)}:{tasks:tasks.filter(t=>t.id!==edit.id)},'Deleted')}><Trash2/>Delete</button>}<div className="spacer"/><button className="primary">Save</button></div></form>}</section></div>}
 {msg&&<div role="status" className="toast">{msg}{!!stack.current.length&&!modal&&<button onClick={()=>save(stack.current.pop(),'Undone',true)}><Undo2/>Undo</button>}</div>}
 </div>}
