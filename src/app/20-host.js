// ---------- class ended / stamp ----------
function ended(){
 clearTimeout(pingTimer);page=-1;rerender=ended
 screen(`<main class="stack ended"><small>${L('Class ended','कक्षा समाप्त')}</small><h1>${esc(student.name)}</h1><p>${L('Your instructor closed this class. Your record is saved:','शिक्षक ने कक्षा बंद की। आपका रिकॉर्ड सुरक्षित है:')} <b>${student.done.length} / 6</b></p><div class="row wrap">${student.id?'<button id="st" class="gold">'+I('certificate')+L('View my stamp','मेरी मुहर')+'</button>':''}<button id="nw" class="primary"><span>${L('Join a new class','नई कक्षा में जुड़ें')}</span>${I('arrow-right')}</button></div></main>`)
 if($('st'))$('st').onclick=()=>stamp(true)
 $('nw').onclick=()=>{store.del('drishti.seat');seat=null;student=null;join()}
}
async function stamp(fromEnded){
 page=-1;rerender=()=>stamp(fromEnded);if(!fromEnded)push('stamp')
 screen('<main class="stack cert"><small>'+L('All six experiments passed','छह प्रयोग पूरे')+'</small><canvas width="1400" height="1100" id="stamp"></canvas><div class="row wrap center"><a download="'+esc(student.id)+'.png" id="save" hidden>'+I('download')+L('Save stamp · PNG','मुहर सेव करें')+'</a>'+'<button id="sback">'+L('Back','वापस')+'</button>'+'</div></main>')
 $('sback').onclick=()=>fromEnded?ended():goBack()
 const c=$('stamp')
 try{await Promise.all(['News','Hind','Man'].map(f=>document.fonts.load('50px '+f)))}catch{}
 if(!c.isConnected)return
 drawStamp(c,student)
 $('save').href=c.toDataURL();$('save').hidden=false
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(let j=0;j<52;j++){let a=document.createElement('i');a.className='confetti';a.style.cssText='left:'+Math.random()*99+'%;background:'+[red,green,gold][j%3]+';animation-delay:'+Math.random()*.6+'s';document.body.append(a);setTimeout(()=>a.remove(),2900)}
}

// ---------- instructor dashboard ----------
function dashboard(first){
 page=-1;rerender=()=>dashboard(room?{ok:true,room,seats,now:Date.now()}:null)
 let room=null,seats=[],spot=0,qrURL='',qrImg='',failures=0,timer=0,alive=true
 screen(`<main class="stack dash"><div class="spread top"><div><small id="connection">${L('Connecting…','जुड़ रहे हैं…')}</small><h2 id="numbers">—</h2><div class="row wrap"><select id="recommend"><option value="-1">${L('Independent practice','स्वतंत्र अभ्यास')}</option>${lessons.map((_,i)=>'<option value="'+i+'">'+L('Suggest','सुझाव')+' · '+lesson(i)+'</option>').join('')}</select><button id="lock"></button><button id="csv">${I('download')}CSV</button><button id="hist">${L('Past classes','पिछली कक्षाएँ')}</button><button id="end" class="danger">${L('End class','कक्षा समाप्त')}</button></div></div>
 <div class="row wrap codebox"><div><small>${L('Room code','कक्षा कोड')}</small><div id="code" class="code">······</div><div class="note">${esc(location.host)}</div></div><button id="enlarge" title="${L('Show QR on projector','प्रोजेक्टर पर QR')}"><img class="qr" id="qr" alt="QR"></button></div></div>
 <div class="seats" id="seats"></div><div class="spread"><p class="note">${L('Select a seat to see its last reading. Faded seats have not been seen for 25 s. Records stay saved after the class ends.','रीडिंग देखने के लिए सीट चुनें। हल्की सीट 25 सेकंड से नहीं दिखी। कक्षा समाप्त होने पर भी रिकॉर्ड सुरक्षित रहता है।')}</p><div class="row"><button id="pin" class="link">${L('Change PIN','पिन बदलें')}</button><button id="logout" class="link">${L('Sign out','बाहर')}</button></div></div><div class="spot" id="spot" hidden></div></main>`)
 const my=token,ok=()=>my===token&&alive
 const act=async(a,extra={})=>{try{const r=await call('host_action',{token:instructor.token,act:a,...extra},{tries:3});apply(r);return r}catch(e){fail(e)}}
 function fail(e){if(e.code==='host_expired'){store.del('drishti.host');instructor=null;alive=false;join(message(e))}else toast(message(e),'warn')}
 async function qr(){const url=location.origin+'/?room='+room.code;if(url===qrURL)return;qrURL=url;try{qrImg=await QR.toDataURL(url,{margin:2,width:520,color:{dark:'#1f2a27',light:'#fffdf7'}});if(ok()){$('qr').src=qrImg;if(spot===-1)project()}}catch(e){console.error(e)}}
 function apply(r){
  if(!ok()||!r?.room)return
  const newRoom=room?.code!==r.room.code;room=r.room;seats=r.seats
  if(newRoom){$('code').textContent=room.code;qr()}
  $('numbers').textContent=seats.length+' '+L('joined','जुड़े')+' · '+seats.filter(p=>p.id).length+' '+L('stamps','मुहरें')
  $('lock').innerHTML=room.locked?I('lock')+L('Unlock joins','प्रवेश खोलें'):I('lock-open')+L('Lock joins','प्रवेश रोकें');$('lock').classList.toggle('pick',room.locked)
  if(document.activeElement!==$('recommend'))$('recommend').value=room.live
  const grid=$('seats'),keep=new Set(seats.map(p=>'seat-'+p.no))
  ;[...grid.children].forEach(b=>{if(!keep.has(b.id))b.remove()})
  if(!seats.length&&!grid.querySelector('.waiting'))grid.innerHTML='<p class="waiting note">'+L('Waiting for students… Show the QR or the room code.','विद्यार्थियों का इंतज़ार… QR या कक्षा कोड दिखाएँ।')+'</p>'
  if(seats.length)grid.querySelector('.waiting')?.remove()
  seats.forEach((p,k)=>{
   let b=document.getElementById('seat-'+p.no)
   if(!b){b=document.createElement('button');b.id='seat-'+p.no;b.onclick=()=>{spot=p.no;project()}}
   if(grid.children[k]!==b)grid.insertBefore(b,grid.children[k]||null)
   const cls='seat'+(p.idle>25000?' idle':'')+(p.id?' passed':'')
   const html='<small>'+esc(p.no)+'　'+p.done.length+'/6</small><strong>'+esc(p.name)+'</strong><span>'+(p.id?'✓ '+L('Stamped','मुहर'):p.activity<0?L('Joined','जुड़े'):lesson(p.activity))+'</span><i class="bar" style="--p:'+p.done.length/6+'"></i>'
   if(b.className!==cls)b.className=cls;if(b.innerHTML!==html)b.innerHTML=html
  })
  project()
 }
 function project(){
  $('spot').hidden=!spot;if(!spot)return
  const p=seats.find(p=>p.no===spot)
  let body=spot<0?'<img src="'+qrImg+'" alt="QR"><h1 class="mono">'+room.code+'</h1><h2>'+esc(location.host)+'</h2>':p?'<small>'+L('Roll','रोल')+' '+esc(p.no)+'　/　'+p.done.length+' / 6　/　'+L('wrong tries ','गलत कोशिशें ')+p.tries+'</small><h1>'+esc(p.name)+'</h1><h2>'+(p.activity<0?L('Joined','जुड़े'):lesson(p.activity))+'</h2><p class="reading">'+esc(p.reading)+'</p><div class="row wrap">'+lessons.map((_,i)=>'<span class="chip '+(p.done.includes(i)?'passed':'')+'">'+(p.done.includes(i)?'✓ ':'')+lesson(i)+'</span>').join('')+'</div><button id="freeSeat" class="link">'+L('Clear this seat','यह सीट खाली करें')+'</button>':'<h2>—</h2>'
  if($('detail')&&$('detail').innerHTML===body)return
  $('spot').innerHTML='<button id="close">'+I('x')+' Esc</button><div class="stack" id="detail">'+body+'</div>'
  if($('freeSeat'))$('freeSeat').onclick=()=>{if(confirm(L('Erase this seat and its progress permanently?','इस सीट की प्रगति हमेशा के लिए हटाएँ?'))){act('release',{roll:spot});spot=0;project()}}
  $('close').onclick=()=>{spot=0;project()}
 }
 async function poll(){
  if(!ok())return
  if(!document.hidden){
   try{const r=await call('host_board',{token:instructor.token},{tries:1,timeout:8000});failures=0;apply(r);$('connection').innerHTML='<i class="dot on"></i>'+L('Live classroom','लाइव कक्षा')}
   catch(e){if(!transient(e))return fail(e);failures++;if(ok())$('connection').innerHTML='<i class="dot off"></i>'+L('Signal lost · retrying','संपर्क टूटा · दोबारा कोशिश')}
  }
  if(ok())timer=setTimeout(poll,Math.min(15000,2500*(1+failures)))
 }
 $('enlarge').onclick=()=>{if(qrImg){spot=-1;project()}}
 $('lock').onclick=()=>{sfx.play('toggle');act('lock')}
 $('recommend').onchange=e=>{sfx.play('tick');act('focus',{i:+e.target.value})}
 $('end').onclick=()=>{if(confirm(L('End this class? Students keep their saved records and a new room code is issued.','कक्षा समाप्त करें? विद्यार्थियों का रिकॉर्ड सुरक्षित रहेगा और नया कोड बनेगा।'))){spot=0;act('end')}}
 $('csv').onclick=()=>download(room?.code||'class',seats)
 $('hist').onclick=async()=>{try{const r=await call('host_history',{token:instructor.token},{tries:3});spot=0;$('spot').hidden=false;$('spot').innerHTML='<button id="close">'+I('x')+' Esc</button><div class="stack history"><h2>'+L('Recent classes','हाल की कक्षाएँ')+'</h2>'+r.rooms.map((x,k)=>'<div class="spread hrow"><span><b class="mono">'+x.code+'</b>　'+new Date(x.created).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})+'　·　'+x.seats.length+' '+L('students','विद्यार्थी')+'　·　'+(x.status==='open'?L('open','खुली'):L('ended','समाप्त'))+'</span><button data-h="'+k+'">'+I('download')+'CSV</button></div>').join('')+'</div>';$('close').onclick=()=>{$('spot').hidden=true};qsa('[data-h]').forEach(b=>b.onclick=()=>{const x=r.rooms[+b.dataset.h];download(x.code,x.seats)})}catch(e){fail(e)}}
 $('pin').onclick=()=>{const a=prompt(L('New instructor PIN (at least 6 characters):','नया शिक्षक पिन (कम से कम 6 अक्षर):'));if(!a)return;if(prompt(L('Type the new PIN again:','नया पिन दोबारा लिखें:'))!==a)return toast(L('PINs did not match.','पिन मेल नहीं खाए।'),'warn');act('pin',{new_pin:a}).then(r=>r&&toast(L('PIN changed.','पिन बदल गया।'),'good'))}
 $('logout').onclick=()=>{store.del('drishti.host');instructor=null;alive=false;join()}
 document.onkeydown=e=>{if(e.key==='Escape'){spot=0;project();$('spot').hidden=true}}
 cleanup=()=>{alive=false;clearTimeout(timer);document.onkeydown=null}
 if(first)apply(first)
 poll()
}
const download=(code,list)=>csvDownload(code,list,lessons)

// ---------- boot ----------
if(host){
 if(instructor?.token)call('host_board',{token:instructor.token},{tries:3}).then(dashboard).catch(e=>{if(!transient(e)){store.del('drishti.host');instructor=null;join(message(e))}else{join(message(e))}})
 else join()
}else if(seat?.key){
 // Resume after refresh / tab restore. Network trouble keeps the student signed in and retries.
 app.innerHTML='<div class="boot"><i class="spinner"></i><p>'+L('Restoring your lab…','आपकी लैब वापस ला रहे हैं…')+'</p></div>'
 const boot=async(k=0)=>{try{const r=await call('ping',seatArgs(),{tries:4});student=r.p;live=r.live;if(r.ended)return ended();if(!history.state?.v)history.replaceState({v:'hub',a:null,d:0},'');popping=true;try{renderView(history.state)}finally{popping=false}startPing()}
  catch(e){if(!transient(e))return seatGone(e);app.innerHTML='<div class="boot"><p>'+message(e)+'</p><button id="again" class="primary"><span>'+L('Try again','फिर कोशिश करें')+'</span></button></div>';$('again').onclick=()=>{app.innerHTML='<div class="boot"><i class="spinner"></i></div>';boot(k+1)};setTimeout(()=>{if($('again'))boot(k+1)},Math.min(20000,4000*(k+1)))}}
 boot()
}else join()
