// Network layer: every call goes to one Supabase RPC. Built to survive a full class joining at once
// on weak school Wi-Fi: timeouts, retries with jitter, offline detection, and no logout on network errors.
const ENDPOINT='https://sfmuxtfdxavzfvevnppy.supabase.co/rest/v1/rpc/drishti_lab'
const KEY='sb_publishable_eQ-hH0r2JQ-y4D5if8kXJg_n3G1HY3_'

export class ApiError extends Error{constructor(code,data={}){super(code);this.code=code;this.data=data}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const listeners=new Set()
let online=true
export const onNet=f=>{listeners.add(f);f(online)}
export const isOnline=()=>online
function setNet(v){if(v!==online){online=v;for(const f of listeners)try{f(v)}catch{}}}
addEventListener('offline',()=>setNet(false))
addEventListener('online',()=>{setNet(true)})

// Storage that never throws (private mode, full quota, blocked cookies).
const memory={}
export const store={
 get(k,d=null){try{const v=localStorage.getItem(k);return v==null?(k in memory?memory[k]:d):JSON.parse(v)}catch{return k in memory?memory[k]:d}},
 set(k,v){memory[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch{}},
 del(k){delete memory[k];try{localStorage.removeItem(k)}catch{}}
}
export const device=(()=>{let d=store.get('drishti.device');if(!d||typeof d!=='string'){d=(crypto.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now().toString(36));store.set('drishti.device',d)}return d})()

// Errors the server decided on (wrong code, seat taken…) are thrown immediately.
// Only transport problems (timeouts, 5xx, 429, broken JSON, offline) are retried.
export async function call(op,a={},{tries=4,timeout=12000}={}){
 let last=new ApiError('network')
 for(let k=0;k<tries;k++){
  if(k)await sleep(Math.min(9000,700*2**(k-1))*(0.5+Math.random()))
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout)
  try{
   const res=await fetch(ENDPOINT,{method:'POST',cache:'no-store',signal:ctl.signal,
    headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({op,a:{device,...a}})})
   if(res.status>=500||res.status===429||res.status===408){last=new ApiError('server');continue}
   let data
   try{data=await res.json()}catch{last=new ApiError('server');continue}
   setNet(true)
   if(!res.ok)throw new ApiError('server_config',data)
   if(!data||typeof data!=='object')throw new ApiError('server')
   if(data.ok===false)throw new ApiError(data.error||'unknown',data)
   return data
  }catch(e){
   if(e instanceof ApiError&&e.code!=='server')throw e
   last=e instanceof ApiError?e:new ApiError(navigator.onLine===false?'offline':'network')
  }finally{clearTimeout(timer)}
 }
 setNet(false)
 throw last
}
export const transient=e=>!(e instanceof ApiError)||['network','offline','server','server_config'].includes(e.code)
