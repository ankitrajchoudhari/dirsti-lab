// Small sound layer. Pre-rendered files from the SoundWeaver library, played only after a user gesture.
// No background music, no ambient loops. Each sound marks one meaningful moment.
import {store} from './api.js'
import {SFX} from './sfxdata.js'
const VOL={tick:.28,select:.32,toggle:.36,scan:.32,step:.38,pass:.48,stamp:.5,error:.38,notice:.4,join:.45,next:.32}
const FILE={tick:'tap-ui-tick',select:'select-item',toggle:'toggle-switch-on',scan:'whoosh-short',step:'success-subtle-ping',pass:'success-warm-chime',stamp:'achievement',error:'error-soft-thud',notice:'notification-gentle-bell',join:'confirm-unlock',next:'nav-forward'}
const pool={}
let muted=store.get('drishti.muted',matchMedia?.('(prefers-reduced-motion: reduce)').matches||false)
export const isMuted=()=>muted
export function setMuted(v){muted=!!v;store.set('drishti.muted',muted)}
function load(id){
 if(!pool[id]){pool[id]=[];for(let i=0;i<2;i++){const a=new Audio(SFX[FILE[id]]);a.preload='auto';pool[id].push(a)}}
 return pool[id]
}
export function preload(){for(const id in FILE)load(id)}
export function play(id){
 if(muted||!FILE[id])return
 try{
  const list=load(id),a=list.find(x=>x.paused||x.ended)||list[0]
  a.currentTime=0;a.volume=VOL[id]
  a.play()?.catch(()=>{})
 }catch{}
}
