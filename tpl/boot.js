(()=>{
const V='__VER__',SIZE=__SIZE__
let hi=false;try{hi=localStorage.getItem('drishti.hindi')==='true'}catch(e){}
const L=(a,b)=>hi?b:a,app=document.getElementById('app')
const items=[
 ['app',L('Lab app · 3D engine (Three.js) · UR5e robot model · sound effects','लैब ऐप · 3D इंजन (Three.js) · UR5e रोबोट मॉडल · ध्वनियाँ'),(SIZE/1048576).toFixed(1)+' MB'],
 ['fonts',L('Fonts · English and Hindi','फ़ॉन्ट · अंग्रेज़ी और हिन्दी'),'0.1 MB'],
 ['img',L('Sample photos for machine vision','मशीन विज़न के नमूना फ़ोटो'),'0.9 MB'],
 ['sw',L('Offline copy for weak Wi-Fi','कमज़ोर Wi-Fi के लिए ऑफ़लाइन कॉपी'),''],
 ['ai',L('Vision AI model · downloads only when you open experiment 02','विज़न AI मॉडल · सिर्फ़ प्रयोग 02 खोलने पर डाउनलोड'),'16 MB']
]
app.innerHTML='<div class="setup"><div class="su-card"><div class="su-head"><svg viewBox="0 0 54 44" width="46" height="38"><g fill="none" stroke="#a63521" stroke-width="3.5"><path d="M2 22Q27 -12 52 22Q27 56 2 22Z"/><circle cx="27" cy="22" r="12"/></g><circle fill="#a63521" cx="27" cy="22" r="6"/></svg><div><small>DRISHTI · '+L('Setting up this device','इस डिवाइस को तैयार कर रहे हैं')+'</small><h1>'+L('Preparing your lab','आपकी लैब तैयार हो रही है')+'</h1></div></div><ol class="su-list">'+items.map(([id,t,s])=>'<li id="su-'+id+'" class="wait"><i></i><div><b>'+t+'</b><span class="bar"><span></span></span></div><em>'+s+'</em></li>').join('')+'</ol><p class="su-note">'+L('Nothing is installed outside this browser. Files are kept in the browser cache so the next visit opens instantly.','इस ब्राउज़र के बाहर कुछ भी इंस्टॉल नहीं होता। फ़ाइलें ब्राउज़र कैश में रहती हैं ताकि अगली बार तुरंत खुले।')+'</p><div id="su-err"></div></div></div>'
const set=(id,state,p)=>{const li=document.getElementById('su-'+id);if(!li)return;li.className=state;if(p!=null)li.querySelector('.bar span').style.width=Math.round(p*100)+'%'}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function get(url,onp){
 let err;for(let k=0;k<4;k++){if(k)await wait(700*2**k)
  try{const r=await fetch(url);if(!r.ok)throw Error(r.status);if(!onp||!r.body){await r.arrayBuffer();return}
   const rd=r.body.getReader();let n=0;for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;onp(n)}return}catch(e){err=e}}
 throw err}
async function run(){
 set('ai','later',0)
 const appP=(async()=>{set('app','doing',0);await get('/app.js?v='+V,n=>set('app','doing',Math.min(1,n/SIZE)));set('app','done',1)})()
 const fontP=(async()=>{set('fonts','doing',.1);await Promise.all(['/sans.woff2','/serif.woff2','/hi.woff2'].map(u=>get(u)));set('fonts','done',1)})().catch(()=>set('fonts','skip',1))
 const imgP=(async()=>{set('img','doing',.1);await Promise.all(['/coffee.png','/astronaut.png'].map(u=>get(u)));set('img','done',1)})().catch(()=>set('img','skip',1))
 const swP=(async()=>{if(!('serviceWorker' in navigator)){set('sw','skip',1);return}set('sw','doing',.3);await navigator.serviceWorker.register('/sw.js');await Promise.race([navigator.serviceWorker.ready,wait(6000)]);set('sw','done',1)})().catch(()=>set('sw','skip',1))
 try{await appP}catch(e){document.getElementById('su-err').innerHTML='<p>'+L('Could not download the lab. Check the Wi-Fi and try again.','लैब डाउनलोड नहीं हुई। Wi-Fi जाँचकर फिर कोशिश करें।')+'</p><button onclick="location.reload()">'+L('Try again','फिर कोशिश करें')+'</button>';set('app','fail');return}
 await Promise.race([Promise.all([fontP,imgP,swP]),wait(2500)])
 await wait(350)
 const s=document.createElement('script');s.src='/app.js?v='+V;s.onerror=()=>{document.getElementById('su-err').innerHTML='<button onclick="location.reload()">'+L('Try again','फिर कोशिश करें')+'</button>'};document.body.appendChild(s)
}
run()
})()
