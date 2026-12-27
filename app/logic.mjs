export const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export function shift(day,n){let d=new Date(day+'T12:00');d.setDate(d.getDate()+n);return iso(d)}
export function gap(tasks,date,min,dur,end=1200){
 let start=min
 for(const t of tasks.filter(t=>t.date===date&&t.time!=null).sort((a,b)=>a.time-b.time)){
 if(start+dur<=t.time)break
 start=Math.max(start,t.time+t.dur)
 }
 return start+dur<=end?start:null
}
export function plan(tasks,day,start,late=0){
 let list=structuredClone(tasks), moved=0
 const queue=list.filter(t=>t.date===day&&!t.done&&(late?t.time!=null&&t.time>=start&&!t.fixed:t.time==null)).sort((a,b)=>late?a.time-b.time:Number(!!b.star)-Number(!!a.star))
 const times=queue.map(t=>t.time)
 queue.forEach(t=>t.time=null)
 let cursor=start
 queue.forEach((t,i)=>{
 t.time=gap(list,day,late?Math.max(cursor,times[i]+late):start,t.dur)
 if(t.time==null){t.date=shift(day,1);moved++;t.time=gap(list,t.date,480,t.dur)}
 else cursor=t.time+t.dur
 })
 return {list,moved,count:queue.length}
}
export function parse(s,day){
 let dur=30,time=null,date=day
 let title=s.replace(/\btomorrow\b/i,()=>{date=shift(day,1);return ''}).replace(/\b(?:for )?(\d+)\s*(minutes?|mins?|m|hours?|hrs?|h)\b/i,(_,n,u)=>{dur=Math.min(720,Math.max(1,n*(u[0].toLowerCase()==='h'?60:1)));return ''}).replace(/\b(?:at\s+)?([01]?\d|2[0-3])(?::([0-5]\d))?\s*(am|pm)?\b/i,(m,h,mn,a)=>{if(!a&&!mn&&!/^at/i.test(m))return m;time=(a?h%12+(/pm/i.test(a)?12:0):!mn&&+h<8?+h+12:+h)*60+Number(mn||0);return ''}).trim()
 return {title,dur,date,time,fixed:time!=null,tag:'Personal'}
}
