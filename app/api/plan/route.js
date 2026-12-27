import {get,put,list} from '@vercel/blob'
import {createHash} from 'node:crypto'

const options={access:'private'}
function pathFor(req){
  const key=req.headers.get('x-daynest-key')
  if(!/^[0-9a-f]{64}$/.test(key||''))return null
  return 'plans/'+createHash('sha256').update(key).digest('hex')+'.json'
}
export async function GET(req){
  const path=pathFor(req)
  if(!path)return new Response(null,{status:401})
  const headers={'Cache-Control':'private,no-store','Vary':'x-daynest-key'}
  try {
    const {blobs}=await list({prefix:path,limit:1})
    const entry=blobs.find(b=>b.pathname===path)
    if(!entry)return Response.json({data:null,revision:0},{headers})
    const file=await get(entry.url,{...options,useCache:false})
    if(!file?.stream || !file.blob.etag)throw Error('Missing plan')
    return Response.json({data:await new Response(file.stream).text(),revision:file.blob.etag},{headers})
  } catch(error) {
    console.error('Plan read failed',error.name,error.message?.match(/\b[45]\d\d\b/)?.[0])
    return new Response(null,{status:503,headers})
  }
}
export async function PUT(req){
  const path=pathFor(req)
  if(!path || req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
  const {revision,data}=await req.json().catch(()=>null)||{}
  if(!Array.isArray(data?.tasks)||!Array.isArray(data?.items)||typeof data.name!=='string'||JSON.stringify(data).length>900000||
    !(revision===0 || (typeof revision==='string'&&/^[a-zA-Z0-9"_-]{1,128}$/.test(revision))))return new Response(null,{status:400})
  try{
    const saved=await put(path,JSON.stringify(data),{...options,addRandomSuffix:false,contentType:'application/json',
      ...(revision?{allowOverwrite:true,ifMatch:revision}:{allowOverwrite:false})})
    return Response.json({revision:saved.etag})
  }catch(error){
    console.error('Plan write failed',error.name,error.message?.match(/\b[45]\d\d\b/)?.[0])
    return new Response(null,{status:/precondition|already exists/i.test(error.name+' '+error.message)?409:503})
  }
}
