import icons from './icons.json'
import {lessons,bank} from './lessons.js'
import {show} from './scene.js'
import {call,ApiError,onNet,store,transient} from './api.js'
import * as sfx from './sfx.js'
import QR from 'qrcode'
import {messageFor} from './messages.js'
import {drawStamp,csvDownload} from './stamp.js'
import {robotTypes} from './robottypes.js'
import * as G from './gyaan.js'
let visionMod=null
let vlClose=null,skipPop=false
async function vision(i){sfx.play('next');try{visionMod=visionMod||await import('./visionlab.js');vlClose=visionMod.openVisionLab({module:i,hi,icons,onClose:()=>{vlClose=null;if(history.state?.vl){skipPop=true;history.back()}}});history.pushState({...(history.state||{}),vl:1},'')}catch(e){console.error(e);toast(L('Vision Lab could not start on this device.','इस डिवाइस पर विज़न लैब नहीं चली।'),'warn')}}
const visionBtn=i=>'<button class="vlbtn" data-vision="'+i+'">'+I('eye')+'<span>'+L('See it like a device','डिवाइस की नज़र से देखें')+'</span><small>VISION LAB</small></button>'
document.addEventListener('click',e=>{const b=e.target.closest('[data-vision]');if(b)vision(+b.dataset.vision)})
// ---------- navigation: every view is a history entry, so the Back button and the phone's back key both work ----------
let popping=false
function push(v,a=null){if(popping||host)return;const s=history.state;if(s&&s.v===v&&s.a===a&&!s.vl)return;history.pushState({v,a,d:(s?.d||0)+1},'')}
function goBack(){sfx.play('tick');if((history.state?.d||0)>0)history.back();else{history.replaceState({v:'hub',a:null,d:0},'');hub()}}
const backBtn=(t)=>'<button class="back" id="back" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>'+(t||L('Back','पीछे'))+'</span></button>'
function renderView(s){if(!student)return;const v=s?.v||'hub',a=s?.a;({hub,practical:home,exp:()=>experiment(a),robots,gyaan:gyaanHome,part:()=>gyaanPart(a),stamp:()=>stamp()}[v]||hub)()}
addEventListener('popstate',e=>{if(skipPop){skipPop=false;return}if(vlClose){const c=vlClose;vlClose=null;c();return}if(host||!student)return;popping=true;try{renderView(e.state)}finally{popping=false}})

import css from './style.css'
{const st=document.createElement('style');st.textContent=css;document.head.append(st)}

const $=id=>document.getElementById(id),app=$('app'),I=n=>icons[n]||'',num=n=>String(n).padStart(2,'0')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const qsa=s=>[...document.querySelectorAll(s)]
let hi=store.get('drishti.hindi',false)?1:0
const host=location.pathname.replace(/\/+$/,'')==='/host'
let seat=store.get('drishti.seat'),student=null,live=-1,page=-1,cleanup=()=>{},token=0,instructor=store.get('drishti.host')
const L=(a,b)=>hi?b:a,lesson=i=>lessons[i][1+hi]
const seatArgs=()=>({room:seat.room,roll:seat.roll,key:seat.key})
const plan=()=>student?.plan||{g:[2,0,2,0,3,8],q:[[[0,[0,1,2]],[1,[0,1,2]],[2,[0,1,2]]],[[0,[0,1,2]]],[[0,[0,1,2]]],[[0,[0,1,2]]],[[0,[0,1,2]]],[[0,[0,1,2]]]]}
const goalOf=i=>plan().g[i]
// Looping hand gesture that shows a 3D view can be dragged. Fades once the person drags there.
const dragHint=t=>'<div class="drag-hint" aria-hidden="true"><div class="dh-anim"><svg class="dh-trail" viewBox="0 0 120 40"><path d="M14 26 Q60 4 106 26"/><path class="dh-arrow" d="M100 18 l7 8 -10 3"/><path class="dh-arrow" d="M20 18 l-7 8 10 3"/></svg><i class="dh-dot"></i><svg class="dh-hand" viewBox="0 0 60 80"><path d="M24 4c4 0 6 3 6 7v22l2-1c3-1 6 0 7 3l1-1c3-1 6 1 6 4l1-.5c3-1 6 1 6 5v14c0 10-7 19-18 19h-3C21 76 15 70 12 62L6 46c-1-4 1-7 4-8 3 0 5 1 6 4l2 5V11c0-4 2-7 6-7z"/></svg></div><span>'+t+'</span></div>'
document.addEventListener('pointerdown',e=>{if(e.target.tagName!=='CANVAS')return;const box=e.target.closest('.hero,.view,.vl-stage');const h=box?.querySelector('.drag-hint');if(h)h.classList.add('touched')},true)

const nonce=()=>Math.random().toString(36).slice(2)+Date.now().toString(36)

// ---------- messages ----------
function message(e){return messageFor(e,L,seat)}

// ---------- toasts & network bar ----------
function toast(text,kind=''){
 let box=$('toasts');if(!box){box=document.createElement('div');box.id='toasts';box.setAttribute('aria-live','polite');document.body.append(box)}
 const t=document.createElement('div');t.className='toast '+kind;t.textContent=text;box.append(t)
 setTimeout(()=>t.classList.add('out'),4200);setTimeout(()=>t.remove(),4700)
}
let netState=true
onNet(ok=>{netState=ok;const b=$('netbar');if(b)b.hidden=ok;const d=$('netdot');if(d)d.className='dot '+(ok?'on':'off')})
let lastCrash=0
addEventListener('unhandledrejection',e=>{console.error(e.reason);if(Date.now()-lastCrash>8000){lastCrash=Date.now();toast(L('Something hiccuped. Your progress is safe on the server.','कुछ गड़बड़ हुई। आपकी प्रगति सर्वर पर सुरक्षित है।'),'warn')}})
addEventListener('error',e=>{console.error(e.error||e.message)})

const mark='<svg viewBox="0 0 54 44"><g fill="none" stroke="currentColor" stroke-width="3.5"><path d="M2 22Q27 -12 52 22Q27 56 2 22Z"/><circle cx="27" cy="22" r="12"/><path d="M27 1v6m0 30v6"/></g><circle fill="currentColor" cx="27" cy="22" r="6"/></svg>'
function screen(html,cls=''){
 cleanup();cleanup=()=>{};token++
 document.documentElement.lang=hi?'hi':'en'
 const who=host?L('Instructor','शिक्षक'):student?esc(student.name)+' · '+esc(student.no):L('Robotics lab','रोबोटिक्स लैब')
 app.innerHTML='<header><div class="brand">'+mark+'<span>DRISHTI</span></div><div class="row tools"><span class="note who"><i id="netdot" class="dot '+(netState?'on':'off')+'"></i>'+who+'</span><button id="mute" class="icon" aria-pressed="'+sfx.isMuted()+'" title="'+L('Sound effects','ध्वनि')+'">'+I(sfx.isMuted()?'speaker-slash':'speaker-high')+'</button><button id="lang">'+L('हिन्दी','English')+'</button>'+(host?'<a href="/">'+L('Student','विद्यार्थी')+'</a>':!student?'<a href="/host">'+L('Instructor','शिक्षक')+' ↗</a>':'<button id="home">'+I('cube')+'<span>'+L('My lab','मेरी लैब')+'</span></button>')+(host||student?'<button class="vlnav" data-vision="'+(page>=0?page:0)+'" title="Vision Lab"><span class="pt" aria-hidden="true">'+'<i></i>'.repeat(9)+'</span><span class="t">Vision Lab</span></button>':'')+'</div></header><div id="netbar" class="netbar" '+(netState?'hidden':'')+'>'+I('wifi-slash')+L('Connection weak — retrying automatically. Do not close this tab; your work is kept.','कनेक्शन कमज़ोर है — अपने आप दोबारा कोशिश हो रही है। टैब बंद न करें; काम सुरक्षित है।')+'</div><div class="page '+cls+'">'+html+'</div>'
 $('lang').onclick=()=>{hi=1-hi;store.set('drishti.hindi',!!hi);sfx.play('tick');rerender()}
 $('mute').onclick=()=>{sfx.setMuted(!sfx.isMuted());$('mute').innerHTML=I(sfx.isMuted()?'speaker-slash':'speaker-high');$('mute').setAttribute('aria-pressed',sfx.isMuted());sfx.play('toggle')}
 if($('home'))$('home').onclick=()=>{sfx.play('tick');hub()}
 if($('back'))$('back').onclick=goBack
 scrollTo(0,0)
}
let rerender=()=>{}

// ---------- join ----------
function join(note=''){
 page=-1;rerender=()=>join()
 const last=store.get('drishti.last',{}),urlCode=new URLSearchParams(location.search).get('room')
 screen(`<main class="join"><div class="hero"><div class="head"><small>DRISHTI　/　${L('Robotics practical lab','रोबोटिक्स प्रैक्टिकल लैब')}</small><h1>${L('Robotics in motion','रोबोट की दुनिया')}</h1></div><div class="scene" id="scene"></div>${dragHint(L('Drag to rotate · scroll to zoom','घुमाने के लिए खींचें · ज़ूम के लिए स्क्रॉल'))}<div class="foot spread"><small>FIG. 01　UR5e</small></div></div>
 <form id="join" novalidate><small>01 — ${host?L('Instructor console','शिक्षक कंसोल'):L('Student access','विद्यार्थी प्रवेश')}</small><h2>${host?L('Open the classroom','कक्षा खोलें'):L('Join your lab','लैब में जुड़ें')}</h2>
 ${host?`<p>${L('Enter the instructor PIN. The dashboard works from any browser; keep the PIN private.','शिक्षक पिन डालें। बोर्ड किसी भी ब्राउज़र से खुल सकता है; पिन गुप्त रखें।')}</p><label>${L('Instructor PIN','शिक्षक पिन')}<input required name="pin" type="password" inputmode="numeric" autocomplete="current-password"></label>`:
 `<p>${L('Six experiments. One personal stamp. Your progress is saved — if the tab closes, join again with the same name and roll.','छह प्रयोग, एक मुहर। प्रगति सुरक्षित रहती है — टैब बंद हो जाए तो वही नाम और रोल डालकर फिर जुड़ें।')}</p>
 <label>${L('Your name','आपका नाम')}<input name="name" autocomplete="off" autocapitalize="words" maxlength="36" placeholder="${L('As on your stamp','मुहर पर जैसा लिखा जाए')}" value="${esc(last.name||'')}"><em class="field" id="e-name"></em></label>
 <div class="fields"><label>${L('Roll number','रोल नंबर')}<input name="roll" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="${L('e.g. CS7','जैसे CS7')}" value="${esc(last.roll||'')}"><em class="field" id="e-roll"></em></label>
 <label>${L('Room code','कक्षा कोड')}<input name="code" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="${L('6 digits','6 अंक')}" value="${esc(urlCode||last.code||'')}"><em class="field" id="e-code"></em></label></div>
 <p class="note">${L('Roll number: at least 3 characters with 1+ digit and 2+ letters, e.g. CS7 or 21AB045. Your name, roll, readings and progress appear on the class board.','रोल नंबर: कम से कम 3 अक्षर — 1+ अंक और 2+ अक्षर, जैसे CS7 या 21AB045। नाम, रोल, रीडिंग और प्रगति कक्षा बोर्ड पर दिखेंगे।')}</p>`}
 <button class="primary" id="go"><span>${host?L('Open dashboard','बोर्ड खोलें'):L('Enter laboratory','प्रवेश करें')}</span>${I('arrow-right')}</button><p class="error" id="error" role="alert">${esc(note)}</p></form></main>`)
 const form=$('join'),btn=$('go')
 form.onsubmit=async e=>{
  e.preventDefault();if(btn.disabled)return
  sfx.preload();sfx.play('tick')
  const f=Object.fromEntries(new FormData(form));$('error').textContent='';qsa('.field').forEach(x=>x.textContent='');qsa('input').forEach(x=>x.removeAttribute('aria-invalid'))
  const bad=(k,t)=>{$('e-'+k).textContent=t;form.elements[k].setAttribute('aria-invalid','true');form.elements[k].focus();sfx.play('error')}
  if(host){
   if(!f.pin){$('error').textContent=L('Enter the PIN.','पिन डालें।');return}
  }else{
   f.name=f.name.replace(/\s+/g,' ').trim();f.roll=String(f.roll).replace(/[^a-z0-9]/gi,'').toUpperCase();f.code=String(f.code).replace(/\D/g,'')
   if(f.name.length<2||!/\p{L}/u.test(f.name))return bad('name',L('Write at least 2 letters.','कम से कम 2 अक्षर लिखें।'))
   if(!/^[A-Z0-9]{3,12}$/.test(f.roll)||!/\d/.test(f.roll)||(f.roll.match(/[A-Z]/g)||[]).length<2)return bad('roll',L('At least 3 characters with 1+ digit and 2+ letters, e.g. CS7.','कम से कम 3 अक्षर: 1+ अंक और 2+ अक्षर, जैसे CS7।'))
   if(f.code.length!==6)return bad('code',L('Room code has 6 digits.','कोड में 6 अंक हैं।'))
  }
  btn.disabled=true;btn.classList.add('busy');btn.querySelector('span').textContent=L('Connecting…','जुड़ रहे हैं…')
  try{
   if(host){const r=await call('host_login',{pin:f.pin},{tries:3});instructor={token:r.token};store.set('drishti.host',instructor);sfx.play('join');dashboard(r);return}
   seat={tryRoll:f.roll}
   store.set('drishti.last',{name:f.name,roll:f.roll,code:f.code})
   const r=await call('join',{name:f.name,roll:f.roll,code:f.code},{tries:5})
   seat={room:r.room,roll:r.p.no,key:r.key,code:r.code};store.set('drishti.seat',seat)
   student=r.p;live=r.live;history.replaceState(null,'','/');sfx.play('join')
   if(r.resumed)toast(L('Welcome back — your progress is restored.','स्वागत है — आपकी प्रगति वापस आ गई।'),'good')
   history.replaceState({v:'hub',a:null,d:0},'');hub();startPing()
  }catch(err){
   const m=message(err)
   if(err.code==='bad_code'||err.code==='room_ended')bad('code',m);else if(err.code==='seat_taken'||err.code==='bad_roll')bad('roll',m);else if(err.code==='bad_name')bad('name',m);else{$('error').textContent=m;sfx.play('error')}
   if(!host)seat=store.get('drishti.seat')
  }finally{if(btn.isConnected){btn.disabled=false;btn.classList.remove('busy');btn.querySelector('span').textContent=host?L('Open dashboard','बोर्ड खोलें'):L('Enter laboratory','प्रवेश करें')}}
 }
 show($('scene'),-1,()=>({}))
}

// ---------- ping loop (never logs out on network trouble) ----------
let pingTimer=0,pinging=false
function startPing(){clearTimeout(pingTimer);pingTimer=setTimeout(ping,7000+Math.random()*3000)}
async function ping(){
 if(!seat?.key||host)return
 if(document.hidden||pinging)return startPing()
 pinging=true
 try{
  const r=await call('ping',seatArgs(),{tries:2,timeout:9000})
  const before=JSON.stringify(student?.done)
  student=r.p
  if(r.ended){return ended()}
  if(r.live!==live){live=r.live;focusBanner();if(live>=0)sfx.play('notice')}
  if(page===-1&&before!==JSON.stringify(student.done)&&$('journal'))home()
 }catch(e){if(!transient(e))return seatGone(e)}
 finally{pinging=false}
 startPing()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&seat?.key&&!host){clearTimeout(pingTimer);ping()}})
function seatGone(e){
 clearTimeout(pingTimer)
 if(e.code==='room_ended'){if(e.data?.p)student=e.data.p;return ended()}
 store.del('drishti.seat');seat=null;student=null;join(message(e))
}
function handleSeatError(e,show){if(!transient(e)&&['seat_cleared','room_ended'].includes(e.code)){seatGone(e);return true}show?.(message(e));return false}
let reportTimer=0
function report(i,reading){clearTimeout(reportTimer);reportTimer=setTimeout(()=>{if(seat?.key)call('activity',{...seatArgs(),i,reading:String(reading).slice(0,80)},{tries:1,timeout:7000}).then(r=>{if(r.live!==live){live=r.live;focusBanner()}}).catch(e=>{if(!transient(e))seatGone(e)})},700)}

function focusBanner(){const el=$('focus');if(el){el.hidden=live<0||page===live;el.innerHTML=live<0?'':I('broadcast')+'<span>'+L('Instructor suggests · ','शिक्षक का सुझाव · ')+lesson(live)+'</span>'+I('arrow-right');el.onclick=()=>{sfx.play('next');experiment(live)}}}

// ---------- home ----------
function m1Key(){return 'drishti.m1.'+seat.room+'.'+seat.roll}
function home(){
 page=-1;rerender=home;push('practical')
 const done=student.done,m1=store.get(m1Key(),{stage:0}),passed=done.length
 screen(`<main class="stack" id="journal">${backBtn(L('Home','होम'))}<div class="spread top"><div><small>${L('Live virtual practical','लाइव वर्चुअल प्रैक्टिकल')}　/　${L('Experiment journal','प्रयोग डायरी')}　/　${L('Roll','रोल')} ${esc(student.no)}</small><h1>${esc(student.name)}</h1></div><button id="award" class="${student.id?'gold':''}">${I('certificate')}${student.id?L('My stamp','मेरी मुहर'):passed+' / 6 '+L('passed','पूरे')}</button></div>
 <div class="progress" style="--p:${passed/6}"><i></i></div><button id="focus" class="focus" hidden></button>
 <button class="vlhero" data-vision="0"><div><small>VISION LAB　·　${L('New','नया')}</small><h2>${L('How does a robot see the same world?','रोबोट वही दुनिया कैसे देखता है?')}</h2><p>${L('One real site guarded by CISF. Flip between your eye and the robot’s camera, depth, LiDAR and thermal — and watch how it decides.','CISF सुरक्षा वाली एक असली जगह। अपनी आँख और रोबोट के कैमरा, गहराई, LiDAR व थर्मल के बीच स्विच करें — और देखें वह कैसे निर्णय लेता है।')}</p></div><span class="vlhero-art" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${I('arrow-right')}</button>
 <div class="grid">${lessons.map(([icon],j)=>{const ok=done.includes(j),full=j===0
  return `<button class="card ${ok?'done':''} ${full?'feature':''}" data-id="${j}" style="--d:${j*60}ms"><div class="spread">${I(icon)}<small>${num(j+1)} / 06${full?'　·　'+L('Full practical','पूरा प्रैक्टिकल'):''}</small></div><h2>${lesson(j)}</h2><p>${lessons[j][3+hi]}</p>${full&&!ok?`<div class="mini-steps">${[0,1,2,3,4].map(k=>'<i class="'+(k<m1.stage?'on':'')+'"></i>').join('')}</div>`:''}<div class="spread foot">${ok?L('Passed','पूरा'):full&&m1.stage>0?L('Continue · stage ','जारी रखें · चरण ')+num(m1.stage+1):L('Open experiment','प्रयोग खोलें')}${I(ok?'check-circle':'arrow-right')}</div></button>`}).join('')}</div>
 <div class="spread"><p class="note">${L('Educational simulations. All readings except object detection are simulated.','शैक्षिक मॉडल। वस्तु पहचान के अलावा सभी रीडिंग सिम्युलेटेड हैं।')}</p><button id="leave" class="link">${L('Leave & erase my progress','बाहर जाएँ और रिकॉर्ड हटाएँ')}</button></div></main>`)
 focusBanner();qsa('[data-id]').forEach(b=>b.onclick=()=>{sfx.play('next');experiment(+b.dataset.id)})
 $('award').onclick=()=>{sfx.play('tick');student.id?stamp():experiment(Math.max(0,lessons.findIndex((_,i)=>!done.includes(i))))}
 $('leave').onclick=async()=>{if(!confirm(L('Erase this seat and all progress? This cannot be undone.','सीट और सारी प्रगति हटाएँ? यह वापस नहीं होगा।')))return
  try{await call('leave',seatArgs())}catch(e){if(transient(e))return toast(message(e),'warn')}
  store.del(m1Key());store.del('drishti.seat');seat=null;student=null;clearTimeout(pingTimer);join()}
}

// ---------- Part 1 · robot types ----------
function robots(){
 page=-1;rerender=robots;push('robots')
 screen('<main class="stack" style="margin-bottom:0">'+backBtn()+'</main><div id="rtwrap"></div>')
 robotTypes({L,hi,el:$('rtwrap'),onVision:vision})
}


// ---------- hub: two doors after joining ----------
function gyKey(){return 'drishti.gyaan.'+seat.room+'.'+seat.roll}
function hub(){
 page=-1;rerender=hub;push('hub')
 const gd=store.get(gyKey(),[]),P=G.parts(L).length,done=student.done.length
 screen(`<main class="stack hub"><div class="spread top"><div><small>${L('Welcome','स्वागत है')}　/　${L('Roll','रोल')} ${esc(student.no)}</small><h1>${esc(student.name)}</h1><p>${L('Choose where to go. New to robots? Start with Gyaan, then do the practical.','कहाँ जाना है चुनें। रोबोट नए हैं? पहले ज्ञान, फिर प्रैक्टिकल।')}</p></div>${student.id?'<button id="award" class="gold">'+I('certificate')+L('My stamp','मेरी मुहर')+'</button>':''}</div>
 <button id="focus" class="focus" hidden></button>
 <div class="hub-grid">
  <button class="hub-card live" id="go-live"><div class="hub-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><small>01　·　${L('Live virtual practical','लाइव वर्चुअल प्रैक्टिकल')}</small><h2>${L('Do the experiments','प्रयोग करें')}</h2><p>${L('Six hands-on experiments on a 3D robot, plus Vision Lab — see the world like a device.','3D रोबोट पर छह प्रयोग, साथ में विज़न लैब — दुनिया को डिवाइस की तरह देखें।')}</p><div class="hub-meter"><i style="width:${done/6*100}%"></i></div><div class="spread"><b>${done} / 6 ${L('passed','पूरे')}</b><span>${L('Open lab','लैब खोलें')} →</span></div></button>
  <button class="hub-card gyaan" id="go-gyaan"><div class="hub-book" aria-hidden="true"><i></i><i></i><i></i></div><small>02　·　${L('Gyaan','ज्ञान')}</small><h2>${L('Learn in simple steps','आसान क़दमों में सीखें')}</h2><p>${L('Seven short parts. Each has easy slides and a quick drag-and-drop check. No technical background needed.','सात छोटे भाग। हर एक में आसान स्लाइड और एक छोटी खींचो-छोड़ो जाँच। तकनीकी ज्ञान ज़रूरी नहीं।')}</p><div class="hub-meter"><i style="width:${gd.length/P*100}%"></i></div><div class="spread"><b>${gd.length} / ${P} ${L('parts done','भाग पूरे')}</b><span>${L('Start learning','सीखना शुरू करें')} →</span></div></button>
 </div>
 <div class="spread"><p class="note">${L('Your practical results are saved on the class board. Gyaan progress is saved on this device.','प्रैक्टिकल के नतीजे कक्षा बोर्ड पर सुरक्षित हैं। ज्ञान की प्रगति इस डिवाइस पर।')}</p><button id="leave" class="link">${L('Leave & erase my progress','बाहर जाएँ और रिकॉर्ड हटाएँ')}</button></div></main>`)
 focusBanner()
 $('go-live').onclick=()=>{sfx.play('next');home()}
 $('go-gyaan').onclick=()=>{sfx.play('next');gyaanHome()}
 if($('award'))$('award').onclick=()=>{sfx.play('tick');stamp()}
 $('leave').onclick=async()=>{if(!confirm(L('Erase this seat and all progress? This cannot be undone.','सीट और सारी प्रगति हटाएँ? यह वापस नहीं होगा।')))return
  try{await call('leave',seatArgs())}catch(e){if(transient(e))return toast(message(e),'warn')}
  store.del(m1Key());store.del('drishti.seat');seat=null;student=null;clearTimeout(pingTimer);join()}
}
function gyaanHome(){
 page=-1;rerender=gyaanHome;push('gyaan')
 screen(`<main class="stack gy">${backBtn(L('Home','होम'))}<div><small>${L('Gyaan · learn first','ज्ञान · पहले सीखें')}</small><h1>${L('Robots, sensors and security — in simple words','रोबोट, सेंसर और सुरक्षा — आसान शब्दों में')}</h1><p>${L('Go in order. Each part takes about two minutes.','क्रम से चलें। हर भाग लगभग दो मिनट का है।')}</p></div><div id="gy"></div></main>`)
 G.renderHome({el:$('gy'),L,done:store.get(gyKey(),[]),open:k=>gyaanPart(k)})
}
function gyaanPart(k){
 page=-1;rerender=()=>gyaanPart(k);push('part',k)
 const P=G.parts(L)
 screen(`<main class="stack gy">${backBtn(L('All parts','सभी भाग'))}<div><small>${L('Gyaan · part','ज्ञान · भाग')} ${k+1} / ${P.length}</small><h2>${P[k].t}</h2></div><div id="gy"></div></main>`)
 G.renderPart({el:$('gy'),L,k,next:k+1<P.length?k+1:null,
  onDone:j=>{const d=store.get(gyKey(),[]);if(!d.includes(j)){d.push(j);store.set(gyKey(),d)}},
  onMore:m=>{if(m==='robots')robots();else if(m==='vision')vision(0);else if(m==='home')gyaanHome();else if(m.startsWith('part:'))gyaanPart(+m.slice(5))}})
}
