import {get,put} from '@vercel/blob'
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
  const file=await get(path,{...options,useCache:false})
  const row=file ? {data:await new Response(file.stream).text(),revision:file.blob.etag} : {data:null,revision:0}
  return Response.json(row,{headers:{'Cache-Control':'private,no-store'}})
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
    return new Response(null,{status:/precondition|already exists/i.test(error.name+' '+error.message)?409:503})
  }
}
