// ---------- shared quiz ----------
function quizHTML(i){
 return plan().q[i].map(([qid,perm],k)=>{const q=bank[i][qid]
  return `<fieldset class="q" id="q${k}"><legend>${plan().q[i].length>1?'<small>Q'+(k+1)+'</small>':''}${esc(q[hi])}</legend><div class="choices">${perm.map((orig,d)=>`<button type="button" data-q="${k}" data-d="${d}"><b>${String.fromCharCode(65+d)}</b>${esc(q[2+hi][orig])}</button>`).join('')}</div><p class="hint" id="h${k}" hidden></p></fieldset>`}).join('')
}
function bindQuiz(answers,onPick=()=>{}){
 answers.forEach((d,k)=>{if(d>=0)document.querySelector('[data-q="'+k+'"][data-d="'+d+'"]')?.classList.add('pick')})
 qsa('[data-q]').forEach(b=>b.onclick=()=>{const k=+b.dataset.q;answers[k]=+b.dataset.d;qsa('[data-q="'+k+'"]').forEach(x=>x.classList.toggle('pick',x===b));$('q'+k).classList.remove('wrong');$('h'+k).hidden=true;sfx.play('select');onPick()})
}
function markWrong(i,wrong){
 plan().q[i].forEach(([qid],k)=>{const w=wrong.includes(k),box=$('q'+k);if(!box)return;box.classList.toggle('wrong',w);box.classList.toggle('right',!w);const h=$('h'+k);h.hidden=!w;if(w){h.textContent=bank[i][qid][4+hi];box.classList.remove('shake');void box.offsetWidth;box.classList.add('shake')}})
}
async function submitWork(i,payload,fb,btn){
 if(btn.disabled)return null
 btn.disabled=true;btn.classList.add('busy');fb.className='feedback';fb.textContent=L('Checking…','जाँच हो रही है…')
 try{
  const r=await call('submit',{...seatArgs(),i,nonce:nonce(),...payload},{tries:5})
  student=r.p;return r
 }catch(e){
  if(e.code==='answer'){sfx.play('error');fb.className='feedback bad';fb.textContent=L('Not yet. Read the hint under the highlighted question and try again.','अभी नहीं। लाल प्रश्न के नीचे का संकेत पढ़कर दोबारा कोशिश करें।');markWrong(i,e.data.wrong||[]);return null}
  if(e.code==='action'){sfx.play('error');fb.className='feedback bad';return 'action'}
  sfx.play('error');handleSeatError(e,m=>{fb.className='feedback bad';fb.textContent=m});return null
 }finally{if(btn.isConnected){btn.disabled=false;btn.classList.remove('busy')}}
}
function passed(i,fb,btn){
 sfx.play(student.id?'stamp':'pass')
 if(student.id)return setTimeout(stamp,700)
 fb.className='feedback good';fb.innerHTML=I('check-circle')+L('Passed · ','सफल · ')+student.done.length+' / 6'
 const nxt=lessons.findIndex((_,j)=>!student.done.includes(j))
 btn.innerHTML='<span>'+L('Next experiment','अगला प्रयोग')+'</span>'+I('arrow-right');btn.onclick=()=>{sfx.play('next');nxt<0?home():experiment(nxt)}
}

// ---------- experiments 2–6 ----------
function experiment(i){
 if(i===0)return sensorPractical()
 page=i;rerender=()=>experiment(i);push('exp',i)
 const q=lessons[i],goal=goalOf(i),answers=plan().q[i].map(()=>-1)
 let state={dist:i===2?6:1,mode:0,spread:0,rate:1,time:0},evidence=[],visited=0,last=-1,ran=false,tid,stream,done=student.done.includes(i)
 const controls=[
  '',
  `<div class="row wrap"><button id="sample">↻ ${L('Change sample','नमूना बदलें')}</button><button id="cam">${I('webcam')}${L('Camera','कैमरा')}</button></div><input type="file" id="upload" accept="image/*"><button id="detect">${I('scan')}${L('Run detector','पहचान चलाएँ')}</button>`+slider('filter',L('Confidence filter · %','स्कोर की सीमा · %'),0,100,1,0),
  slider('trigger',L('Brake trigger · m','ब्रेक दूरी · मीटर'),1,5,.05,1)+'<button id="trial">'+I('play')+L('Run trial','परीक्षण चलाएँ')+'</button>',
  slider('spread',L('Separate joints · %','जोड़ अलग करें · %'),0,100,1,0)+groupButtons([L('Shoulder','कंधा'),L('Elbow','कोहनी'),L('Wrist','कलाई')]),
  slider('mass',L('Load · kg','भार · किलो'),1,6,1,1)+slider('rate',L('Speed level','गति स्तर'),1,8,1,1),
  slider('time',L('Replay · seconds','समय · सेकंड'),0,20,1,0)+'<button id="trial">'+I('play')+L('Play log','रिकॉर्ड चलाएँ')+'</button>'
 ][i]
 screen(`<main class="stack">${backBtn(L('All experiments','सभी प्रयोग'))}<div class="spread"><div><small>${L('Experiment','प्रयोग')}　${num(i+1)} / 06</small><h2>${lesson(i)}</h2></div><div class="row wrap"><button id="focus" class="focus" hidden></button></div></div>
 <div class="layout"><div class="stack"><div class="view">${i===1?'<div class="camera"><canvas id="photo"></canvas><video muted playsinline id="feed" hidden></video></div>':'<div class="scene" id="scene"></div><small class="badge">3D　/　SIM</small>'+dragHint(L('Drag to rotate','खींचकर घुमाएँ'))+''}</div><div class="metrics"><small>LIVE</small><span id="read"></span></div><p class="note" id="reason"></p>${i>=4?'<canvas class="chart" id="graph" width="840" height="150"></canvas>':''}</div>
 <aside class="actions"><small>${L('Your assignment','आपका काम')}</small><h3>${q[5+hi].replace('@','<mark>'+goal+'</mark>')}</h3>${controls}<hr><small>${L('Explain the result','परिणाम समझाएँ')}</small>${quizHTML(i)}<div id="feedback" class="feedback" role="status">${done?L('Already passed — you can practise again.','पहले ही पूरा — दोबारा अभ्यास कर सकते हैं।'):''}</div><button class="primary" id="submit"><span>${L('Check my work','जाँच करें')}</span>${I('arrow-right')}</button></aside></div></main>`)
 focusBanner()
 const my=token,ok=()=>my===token
 let detected=[],source,chosen=0
 function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null}
 cleanup=()=>{stop();clearInterval(tid)}
 if(i!==1)show($('scene'),i,()=>state)
 const val=id=>+$(id).value
 function read(text,reason=''){$('read').textContent=text;$('reason').textContent=reason;report(i,text)}
 function chart(lines,max,cursor){
  let c=$('graph').getContext('2d');c.clearRect(0,0,840,150);c.lineWidth=3;c.lineJoin='round'
  for(let [k,line] of lines.entries()){c.strokeStyle=k?'#166354':'#b63e24';c.beginPath();line.forEach((v,j)=>c.lineTo(15+810*j/(line.length-1),135-v/max*118));c.stroke()}
  c.strokeStyle='#202a26';c.lineWidth=1.5;c.setLineDash([4,4]);c.beginPath();c.moveTo(15+810*cursor,6);c.lineTo(15+810*cursor,145);c.stroke();c.setLineDash([])
 }
 function update(){
  if(!ok())return
  qsa('input[type=range]').forEach(a=>{if($(a.id+'out'))$(a.id+'out').textContent=a.value})
  if(i===2){ran=false;state.dist=6;evidence=[];read(goal+' m/s  →  '+val('trigger')+' m',L('Sensor → decision → brake. Example deceleration 2 m/s².','सेंसर → निर्णय → ब्रेक। मंदी 2 m/s²।'))}
  if(i===3){state.spread=val('spread');evidence=[visited,state.spread,last];read(state.spread+'%   ·   '+visited.toString(2).replace(/0/g,'').length+'/3',last<0?L('Inspect the three joints.','तीनों जोड़ देखें।'):[L('The shoulder raises the upper link.','कंधा ऊपर की बाँह उठाता है।'),L('The elbow folds to change reach.','कोहनी मुड़कर पहुँच बदलती है।'),L('The wrist keeps the gripper aligned.','कलाई ग्रिपर को सीधा रखती है।')][last])}
  if(i===4){let m=state.mass=val('mass'),s=state.rate=val('rate'),power=18*m+20*s;evidence=[m,s,s];read(m+' kg   ·   '+power+' W   ·   '+(power<=180?'≤':'>')+' 180 W',L('Teaching model · 18 × kg + 20 × speed level.','मॉडल · 18 × किलो + 20 × गति स्तर।'));chart([[1,2,3,4,5,6,7,8].map(v=>18*m+20*v),[180,180,180,180,180,180,180,180]],280,(s-1)/7)}
  if(i===5){let t=state.time=val('time'),v=Array.from({length:21},(_,j)=>j<goal?2+(j%3)*.3:5+(j%2)*.4),heat=v.map((_,j)=>34+Math.max(0,j-goal-3)*2);evidence=[goal,t,+ran];read(t+' s   ·   '+v[t].toFixed(1)+' mm/s   ·   '+heat[t]+' °C',L('Rust = vibration · Green = temperature.','लाल = कंपन · हरा = तापमान।'));chart([v,heat.map(y=>(y-34)/4+1)],7,t/20)}
 }
 qsa('[data-step]').forEach(b=>b.onclick=()=>{last=+b.dataset.step;state.mode=last;visited|=1<<last;qsa('[data-step]').forEach(x=>x.classList.toggle('pick',x===b));sfx.play('toggle');update()})
 bindQuiz(answers)
 qsa('input[type=range]').forEach(a=>a.oninput=()=>{if(i===5)clearInterval(tid);if(i!==1)update()})
 if(i===2)$('trial').onclick=()=>{
  sfx.play('tick')
  let a=val('trigger'),v=goal,start=performance.now(),brake=(6-a)/v
  $('trigger').disabled=$('trial').disabled=true;ran=false;evidence=[]
  clearInterval(tid);tid=setInterval(()=>{
   let t=(performance.now()-start)/1000,u=Math.min(Math.max(0,t-brake),v/2),gap=6-v*Math.min(t,brake)-v*u+u*u
   state.dist=Math.max(.42,gap)
   let finished=gap<=.42||t>=brake+v/2
   read((finished?(gap<=.42?L('Too close','बहुत पास'):L('Stopped','रुका')):t<brake?L('Sensing','माप'):L('Braking','ब्रेक'))+' · '+Math.max(0,gap).toFixed(2)+' m',L('Simulated clearance at the sensor.','सेंसर से अनुमानित दूरी।'))
   if(finished){clearInterval(tid);$('trigger').disabled=$('trial').disabled=false;ran=true;evidence=[goal,a,Math.round(gap*100)/100];sfx.play(gap>=.45&&gap<=.85?'step':'error')}
  },60)}
 if(i===5)$('trial').onclick=()=>{sfx.play('tick');clearInterval(tid);$('time').value=0;ran=false;update();tid=setInterval(()=>{$('time').value=val('time')+1;if(val('time')>=goal)ran=true;if(val('time')===20)clearInterval(tid);update()},320)}
 if(i!==1)update()
 if(i===1){
  const canvas=$('photo'),ctx=canvas.getContext('2d'),feed=$('feed'),filter=$('filter')
  let generation=0
  function draw(){
   if(!source)return
   ctx.drawImage(source,0,0);$('filterout').textContent=filter.value
   const best=Math.max(0,...detected.map(d=>100*d.categories[0].score)),visible=detected.filter(d=>Math.round(100*d.categories[0].score)>+filter.value)
   for(let d of visible){let {originX:x,originY:y,width:w,height:h}=d.boundingBox,c=d.categories[0];ctx.lineWidth=4;ctx.strokeStyle='#ffcb52';ctx.strokeRect(x,y,w,h);ctx.font='bold 17px sans-serif';let label=c.categoryName+' '+Math.round(c.score*100)+'%';ctx.fillStyle='#ffcb52';ctx.fillRect(x,y,ctx.measureText(label).width+14,26);ctx.fillStyle='#142923';ctx.fillText(label,x+6,y+19)}
   evidence=[detected.length,Math.ceil(best),+(detected.length>0&&!visible.length)]
   read(detected.length?L('Visible ','दिख रहे ')+visible.length+' / '+detected.length+L('   ·   Top score ','   ·   उच्च स्कोर ')+Math.round(best)+'%':L('Ready for detection','पहचान के लिए तैयार'),L('Images stay on this device.','फ़ोटो इसी डिवाइस पर रहती है।'))
  }
  function capture(img){let w=img.videoWidth||img.width,h=img.videoHeight||img.height,k=Math.min(1,760/Math.max(w,h));if(!w||!h)throw Error('empty');source=document.createElement('canvas');canvas.width=source.width=w*k;canvas.height=source.height=h*k;source.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);stop();feed.hidden=true;canvas.hidden=false;filter.value=0;detected=[];draw()}
  async function load(src){let g=++generation;stop();evidence=[];source=null
   try{let img=new Image();img.src=src;await img.decode();if(ok()&&g===generation)capture(img)}catch{$('feedback').textContent=L('Try a JPEG or PNG.','JPEG या PNG चुनें।')}finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src)}}
  $('sample').onclick=()=>{sfx.play('tick');load((chosen=1-chosen)?'/astronaut.png':'/coffee.png')}
  $('upload').onchange=e=>{if(e.target.files[0])load(URL.createObjectURL(e.target.files[0]))}
  $('cam').onclick=async()=>{sfx.play('tick');let g=++generation;stop();evidence=[]
   try{let media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});if(!ok()||g!==generation){media.getTracks().forEach(t=>t.stop());return}
    stream=media;feed.srcObject=stream;feed.hidden=false;canvas.hidden=true;await feed.play();read(L('Run detector to capture one frame','एक फ्रेम के लिए पहचान चलाएँ'))}
   catch{if(ok())$('feedback').textContent=L('Camera unavailable or blocked. Use a sample or choose a photo.','कैमरा उपलब्ध नहीं। नमूना या फ़ोटो चुनें।')}}
  filter.oninput=()=>{if(!stream)draw()}
  $('detect').onclick=async()=>{let g=generation;$('detect').disabled=true;$('feedback').textContent='';sfx.play('scan')
   try{if(stream)capture(feed);if(!source)throw Error('no image');read(L('Analysing locally… first run downloads the model.','पहचान जारी है… पहली बार मॉडल डाउनलोड होगा।'))
    let {detect}=await import('/ai.js'),results=await detect(source);if(!ok()||generation!==g)return
    detected=results;filter.value=0;draw();sfx.play('step');if(!detected.length)$('feedback').textContent=L('No detections. Try another sample.','दूसरा नमूना चुनें।')}
   catch(err){console.error(err);if(ok())read(L('Could not run here. Try the sample in current Chrome.','यहाँ नहीं चला। Chrome में नमूने पर कोशिश करें।'))}
   finally{if(ok())$('detect').disabled=false}}
  load('/coffee.png')
 }
 // What is still missing, in plain words. Checked before sending so a correct experiment is never marked wrong by surprise.
 function hint(){
  if(i===1){
   if(!detected.length)return L('Press “Run detector” first.','पहले “पहचान चलाएँ” दबाएँ।')
   const top=Math.round(Math.max(...detected.map(d=>100*d.categories[0].score))),f=+$('filter').value
   if(f<top)return L(`A box is still showing. Move the filter to ${top} or higher (now ${f}).`,`अभी एक बॉक्स दिख रहा है। फ़िल्टर ${top} या उससे ऊपर करें (अभी ${f})।`)
  }
  if(i===2){
   if(!ran||evidence.length<3)return L('Press “Run trial” and wait until the robot stops.','“परीक्षण चलाएँ” दबाएँ और रोबोट रुकने तक रुकें।')
   const g=evidence[2]
   if(g<.45)return L(`The robot stopped only ${g.toFixed(2)} m from the box. Brake earlier: raise the brake trigger and run again.`,`रोबोट डिब्बे से सिर्फ़ ${g.toFixed(2)} मी पर रुका। पहले ब्रेक दें: ब्रेक दूरी बढ़ाकर फिर चलाएँ।`)
   if(g>.85)return L(`The robot stopped ${g.toFixed(2)} m from the box — too early. Lower the brake trigger and run again.`,`रोबोट ${g.toFixed(2)} मी पर रुका — बहुत पहले। ब्रेक दूरी घटाकर फिर चलाएँ।`)
  }
  if(i===3){
   if(val('spread')<70)return L('Move “Separate joints” to 70% or more.','“जोड़ अलग करें” को 70% या ज़्यादा करें।')
   const names=[L('Shoulder','कंधा'),L('Elbow','कोहनी'),L('Wrist','कलाई')],miss=names.filter((_,k)=>!(visited>>k&1))
   if(miss.length)return L('Also select: ','यह भी चुनें: ')+miss.join(', ')
   if(last!==2)return L('Finish by selecting the Wrist.','अंत में कलाई चुनें।')
  }
  if(i===4){
   const m=val('mass'),sp=val('rate'),best=Math.floor((180-18*goal)/20)
   if(m!==goal)return L(`Set the load to ${goal} kg (now ${m} kg).`,`भार ${goal} किलो रखें (अभी ${m})।`)
   if(18*m+20*sp>180)return L('Power is above 180 W. Lower the speed level.','पावर 180 W से ऊपर है। गति स्तर घटाएँ।')
   if(sp<best)return L('You can go faster and still stay at or below 180 W. Raise the speed one level at a time.','आप और तेज़ जा सकते हैं और फिर भी 180 W के अंदर रहेंगे। एक-एक स्तर बढ़ाएँ।')
  }
  if(i===5){
   if(!ran)return L('Press “Play log” first and watch both lines.','पहले “रिकॉर्ड चलाएँ” दबाएँ और दोनों रेखाएँ देखें।')
   if(val('time')!==goal)return L('Move the cursor to the first second where vibration goes above 4 mm/s.','कर्सर को उस पहले सेकंड पर रखें जहाँ कंपन 4 mm/s से ऊपर जाता है।')
  }
  return ''
 }
 $('submit').onclick=async()=>{
  const f=$('feedback'),btn=$('submit')
  const h=hint();if(h){f.className='feedback bad';f.textContent=h;sfx.play('error');return}
  if(answers.some(a=>a<0)){f.className='feedback bad';f.textContent=L('Choose an explanation first.','पहले एक उत्तर चुनें।');sfx.play('error');return}
  const r=await submitWork(i,{v:evidence,ans:answers,reading:$('read').textContent},f,btn)
  if(!ok())return
  if(r==='action'){f.textContent=L('The experiment is not finished yet. ','प्रयोग अभी पूरा नहीं हुआ। ')+q[5+hi].replace('@',goal);return}
  if(r){clearInterval(tid);markWrong(i,[]);passed(i,f,btn)}
 }
}
function slider(id,text,min,max,step,value){return `<label class="slider"><span class="spread">${text}<b id="${id}out">${value}</b></span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`}
function groupButtons(items){return '<div class="row wrap seg">'+items.map((x,i)=>'<button data-step="'+i+'">'+x+'</button>').join('')+'</div>'}

// ---------- MODULE 1: complete sensor-vision practical ----------
const STAGES=[['Brief','परिचय'],['Explore','पहचान'],['Measure','माप'],['Observe','अवलोकन'],['Check','जाँच']]
function sensorPractical(){
 const i=0;page=0;rerender=sensorPractical;push('exp',0)
 const goal=+goalOf(0),key=m1Key()
 let m=Object.assign({stage:0,visited:0,mode:0,dist:1,measured:null,measuredAt:null,reading:'',lowScanned:false,low:'',answers:plan().q[0].map(()=>-1)},store.get(key,{}))
 if(student.done.includes(0)&&m.stage<4)m.stage=4
 const save=()=>store.set(key,m)
 const scene={dist:m.dist,mode:m.mode,scan:1,lowBox:m.stage===3}
 const modes=[['RGB','RGB','Colour camera — shows what things look like. A pixel has no distance in it.','रंगीन कैमरा — चीज़ें कैसी दिखती हैं। पिक्सेल में दूरी नहीं होती।'],['Depth','गहराई','Depth camera — colour means distance. Warm is near, blue is far.','डेप्थ कैमरा — रंग का मतलब दूरी। पीला पास, नीला दूर।'],['LiDAR','LiDAR','2D LiDAR — a spinning laser at 0.81 m height. Each red dot is a measured hit.','2D LiDAR — 0.81 मीटर ऊँचाई पर घूमता लेज़र। हर लाल बिंदु एक माप है।']]
 const my=token+1,ok=()=>my===token
 let anim=0
 function frame(){
  const st=m.stage
  const steps=STAGES.map(([e,h],k)=>`<li class="${k<st?'past':k===st?'now':''}"><button data-stage="${k}" ${k>st?'disabled':''}><b>${k<st?I('check'):num(k+1)}</b><span>${L(e,h)}${k===0&&st===0?'<em class="start-here">'+L('Start here · read first','यहाँ से शुरू · पहले पढ़ें')+'</em>':''}</span></button></li>`).join('')
  const record=`<div class="record"><small>${L('Lab record','प्रैक्टिकल रिकॉर्ड')}</small><table>
   <tr><th>${L('Views explored','देखे गए दृश्य')}</th><td>${[0,1,2].map(k=>'<i class="tick '+(m.visited>>k&1?'on':'')+'">'+modes[k][hi]+'</i>').join('')}</td></tr>
   <tr><th>${L('Crate distance set','डिब्बे की दूरी')}</th><td>${m.measuredAt!=null?m.measuredAt+' m':'—'}　<span class="note">${L('target','लक्ष्य')} ${goal} m</span></td></tr>
   <tr><th>${L('LiDAR centre reading','LiDAR बीच की रीडिंग')}</th><td>${m.reading?esc(m.reading)+' m':'—'}</td></tr>
   <tr><th>${L('Low box detected?','नीचा डिब्बा पकड़ा गया?')}</th><td>${m.low?(m.low==='yes'?L('Yes','हाँ'):L('No','नहीं')):'—'}</td></tr></table></div>`
  let body=''
  if(st===0)body=`<div class="brief">
   <div class="sensors">${[['cam',modes[0]],['depth',modes[1]],['lidar',modes[2]]].map(([c,md],k)=>`<article class="sensor ${c}" style="--d:${k*120}ms"><div class="art" aria-hidden="true">${c==='cam'?'<svg viewBox="0 0 120 90"><rect x="14" y="22" width="92" height="56" rx="10"/><circle class="lens" cx="60" cy="50" r="19"/><circle class="iris" cx="60" cy="50" r="8"/><rect x="26" y="14" width="22" height="10" rx="3"/></svg>':c==='depth'?'<div class="bands"><i></i><i></i><i></i><i></i><i></i></div>':'<svg viewBox="0 0 120 90"><circle cx="60" cy="45" r="38" class="ring"/><circle cx="60" cy="45" r="24" class="ring"/><g class="sweep"><path d="M60 45 L60 7 A38 38 0 0 1 93 26 Z"/></g><circle cx="60" cy="45" r="5" class="core"/><circle class="hit h1" cx="88" cy="30" r="2.6"/><circle class="hit h2" cx="34" cy="66" r="2.6"/><circle class="hit h3" cx="80" cy="72" r="2.6"/></svg>'}</div><small>${num(k+1)}</small><h3>${md[hi]}</h3><p>${md[2+hi]}</p></article>`).join('')}</div>
   <div class="aim"><div><small>${L('Aim','उद्देश्य')}</small><p>${L('Compare how three sensors see the same crate, measure its distance with LiDAR, and find out what a single-plane LiDAR can miss.','तीन सेंसर एक ही डिब्बे को कैसे देखते हैं, LiDAR से उसकी दूरी कैसे मापते हैं, और एक तल वाला LiDAR क्या चूक सकता है — यह समझना।')}</p></div>
   <div><small>${L('Apparatus (simulated)','उपकरण (सिम्युलेटेड)')}</small><p>${L('Mobile robot with RGB camera, depth camera and 2D LiDAR at 0.81 m · cardboard crate · low box 0.30 m tall.','मोबाइल रोबोट: RGB कैमरा, डेप्थ कैमरा और 0.81 मीटर पर 2D LiDAR · गत्ते का डिब्बा · 0.30 मीटर ऊँचा नीचा डिब्बा।')}</p></div>
   <div><small>${L('You will record','आप दर्ज करेंगे')}</small><p>${L('Views explored · distance reading at your target of ','देखे गए दृश्य · आपके लक्ष्य ')}<mark>${goal} m</mark>${L(' · whether LiDAR sees the low box.',' पर दूरी · क्या LiDAR नीचा डिब्बा देखता है।')}</p></div></div></div>`
  else body=`<div class="view"><div class="scene" id="scene"></div><small class="badge" id="modebadge">${modes[m.mode][hi]}　/　SIM</small><div class="scanfx" id="scanfx" hidden></div>${dragHint(L('Drag to rotate','खींचकर घुमाएँ'))}</div><div class="metrics"><small>LIVE</small><span id="read"></span></div>`
  const side={
   0:`<small>${L('Stage 01 · Brief','चरण 01 · परिचय')}</small><h3>${L('Read the aim, then start the practical. It takes about 8 minutes.','उद्देश्य पढ़ें, फिर प्रैक्टिकल शुरू करें। लगभग 8 मिनट लगेंगे।')}</h3><ol class="plan">${STAGES.slice(1).map(([e,h],k)=>'<li><b>'+num(k+2)+'</b>'+L(e,h)+'<span>'+[L('Switch through all three views','तीनों दृश्य बदलकर देखें'),L('Set the crate to your target and scan','डिब्बे को लक्ष्य पर रखकर स्कैन करें'),L('Place the low box and scan again','नीचा डिब्बा रखकर फिर स्कैन करें'),L('Answer three questions','तीन प्रश्नों के उत्तर दें')][k]+'</span></li>').join('')}</ol>`,
   1:`<small>${L('Stage 02 · Explore','चरण 02 · पहचान')}</small><h3>${L('Open all three views of the same crate. Move the crate and watch what changes.','एक ही डिब्बे के तीनों दृश्य खोलें। डिब्बा खिसकाकर देखें क्या बदलता है।')}</h3>${modeButtons()}<p class="explain" id="explain">${modes[m.mode][2+hi]}</p>${slider('dist',L('Crate distance · m','दूरी · मीटर'),1,5,.25,m.dist)}`,
   2:`<small>${L('Stage 03 · Measure','चरण 03 · माप')}</small><h3>${L('Set the crate to ','डिब्बे को ')}<mark>${goal} m</mark>${L(', fire a LiDAR scan and record the centre-beam reading.',' पर रखें, LiDAR स्कैन चलाएँ और बीच की किरण की रीडिंग लिखें।')}</h3>${slider('dist',L('Crate distance · m','दूरी · मीटर'),1,5,.25,m.dist)}<button id="fire" class="fire">${I('broadcast')}<span>${L('Fire LiDAR scan','LiDAR स्कैन चलाएँ')}</span></button><label>${L('Record reading (m)','रीडिंग लिखें (मीटर)')}<input id="reading" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(m.reading)}"></label>`,
   3:`<small>${L('Stage 04 · Observe','चरण 04 · अवलोकन')}</small><h3>${L('A low box (0.30 m) is now in front of the robot. Scan with LiDAR, then check the RGB view. Did the LiDAR detect it?','अब रोबोट के सामने 0.30 मीटर का नीचा डिब्बा है। LiDAR से स्कैन करें, फिर RGB दृश्य देखें। क्या LiDAR ने उसे पकड़ा?')}</h3>${modeButtons()}<button id="fire" class="fire">${I('broadcast')}<span>${L('Fire LiDAR scan','LiDAR स्कैन चलाएँ')}</span></button><div class="seg row obs" role="radiogroup"><span>${L('Low box detected by LiDAR?','LiDAR ने नीचा डिब्बा पकड़ा?')}</span><button data-low="yes" class="${m.low==='yes'?'pick':''}" ${m.lowScanned?'':'disabled'}>${L('Yes','हाँ')}</button><button data-low="no" class="${m.low==='no'?'pick':''}" ${m.lowScanned?'':'disabled'}>${L('No','नहीं')}</button></div>`,
   4:`<small>${L('Stage 05 · Check','चरण 05 · जाँच')}</small><h3>${L('Three questions picked for you. Explain what you saw.','आपके लिए चुने गए तीन प्रश्न। जो देखा, उसे समझाएँ।')}</h3>${quizHTML(0)}`
  }[st]
  const nextLabel=[L('Begin practical','प्रैक्टिकल शुरू करें'),L('Continue to measure','माप की ओर'),L('Continue to observe','अवलोकन की ओर'),L('Continue to questions','प्रश्नों की ओर'),student.done.includes(0)?L('Submit again','फिर जमा करें'):L('Submit practical','प्रैक्टिकल जमा करें')][st]
  screen(`<main class="stack m1">${backBtn(L('All experiments','सभी प्रयोग'))}<div class="spread"><div><small>${L('Experiment','प्रयोग')}　01 / 06　·　${L('Full practical','पूरा प्रैक्टिकल')}</small><h2>${lesson(0)}</h2></div><div class="row wrap"><button id="focus" class="focus" hidden></button></div></div>
   <ol class="stepper" style="--s:${st}">${steps}</ol>
   <div class="layout stage-in"><div class="stack">${body}${st?'<p class="note" id="reason"></p>':''}</div>
   <aside class="actions">${side}<div id="feedback" class="feedback" role="status"></div><button class="primary" id="next"><span>${nextLabel}</span>${I('arrow-right')}</button>${record}</aside></div></main>`)
  focusBanner()
  token=my
  cleanup=()=>cancelAnimationFrame(anim)
  qsa('[data-stage]').forEach(b=>b.onclick=()=>{const k=+b.dataset.stage;if(k<=m.stage&&k!==st){sfx.play('tick');m.stage=k;save();frame()}})
  if(st>0){scene.lowBox=st===3;scene.dist=m.dist;scene.mode=m.mode;scene.scan=st===2?(m.measured!=null?1:0):st===3?(m.lowScanned?1:0):1;show($('scene'),0,()=>scene);live_()}
  wire(st)
 }
 function modeButtons(){return '<div class="row wrap seg modes">'+[0,1,2].map(k=>`<button data-mode="${k}" class="${m.mode===k?'pick':''}">${(m.visited>>k&1)?'<i class="ok">'+I('check')+'</i>':''}${modes[k][hi]}</button>`).join('')+'</div>'}
 function live_(){
  if(!$('read'))return
  const st=m.stage,beam=m.mode===2
  let t=modes[m.mode][hi]+'  ·  '+m.dist+' m'
  if(st===1)t+='  ·  '+[0,1,2].filter(k=>m.visited>>k&1).length+'/3 '+L('views','दृश्य')
  if(st===2)t=m.measured!=null?L('Centre beam  ','बीच की किरण  ')+m.measured.toFixed(2)+' m':L('LiDAR idle · set ','LiDAR तैयार · ')+goal+' m'+L(' then scan',' पर रखकर स्कैन करें')
  if(st===3)t=modes[m.mode][hi]+'  ·  '+(m.lowScanned?L('Scan complete','स्कैन पूरा'):L('Not scanned yet','अभी स्कैन नहीं हुआ'))
  $('read').textContent=t
  $('reason').textContent=st===3?L('LiDAR height 0.81 m · low box height 0.30 m','LiDAR ऊँचाई 0.81 मी · नीचे डिब्बे की ऊँचाई 0.30 मी'):beam?L('Red dots = laser hits in one horizontal plane.','लाल बिंदु = एक क्षैतिज तल में लेज़र की टक्कर।'):m.mode===1?L('Warm = near · Blue = far','पीला = पास · नीला = दूर'):L('RGB shows appearance, not distance.','RGB रूप दिखाता है, दूरी नहीं।')
  report(0,L('Stage ','चरण ')+(st+1)+' · '+t)
 }
 function setMode(k,silent){m.mode=k;scene.mode=k;m.visited|=1<<k;save();if(!silent)sfx.play('toggle');qsa('[data-mode]').forEach(b=>{const n=+b.dataset.mode;b.classList.toggle('pick',n===k);if(m.visited>>n&1&&!b.querySelector('.ok'))b.insertAdjacentHTML('afterbegin','<i class="ok">'+I('check')+'</i>')});if($('explain'))$('explain').textContent=modes[k][2+hi];if($('modebadge'))$('modebadge').textContent=modes[k][hi]+'　/　SIM';updateRecord();live_()}
 function updateRecord(){const r=document.querySelector('.record');if(!r)return;const tmp=document.createElement('div');frameRecordInto(tmp);r.replaceWith(tmp.firstElementChild)}
 function frameRecordInto(el){el.innerHTML=`<div class="record"><small>${L('Lab record','प्रैक्टिकल रिकॉर्ड')}</small><table>
   <tr><th>${L('Views explored','देखे गए दृश्य')}</th><td>${[0,1,2].map(k=>'<i class="tick '+(m.visited>>k&1?'on':'')+'">'+modes[k][hi]+'</i>').join('')}</td></tr>
   <tr><th>${L('Crate distance set','डिब्बे की दूरी')}</th><td>${m.measuredAt!=null?m.measuredAt+' m':'—'}　<span class="note">${L('target','लक्ष्य')} ${goal} m</span></td></tr>
   <tr><th>${L('LiDAR centre reading','LiDAR बीच की रीडिंग')}</th><td>${m.reading?esc(m.reading)+' m':'—'}</td></tr>
   <tr><th>${L('Low box detected?','नीचा डिब्बा पकड़ा गया?')}</th><td>${m.low?(m.low==='yes'?L('Yes','हाँ'):L('No','नहीं')):'—'}</td></tr></table></div>`}
 function scan(after){
  const btn=$('fire');if(!btn||btn.disabled)return
  if(m.mode!==2)setMode(2,true)
  btn.disabled=true;sfx.play('scan');$('scanfx').hidden=false
  const t0=performance.now(),dur=matchMedia('(prefers-reduced-motion: reduce)').matches?200:1500
  const stepf=now=>{if(!ok())return;scene.scan=Math.min(1,(now-t0)/dur);if(scene.scan<1)anim=requestAnimationFrame(stepf);else{$('scanfx').hidden=true;btn.disabled=false;after()}}
  scene.scan=0;anim=requestAnimationFrame(stepf)
 }
 function fb(t,k='bad'){const f=$('feedback');f.className='feedback '+k;f.textContent=t}
 function wire(st){
  qsa('[data-mode]').forEach(b=>b.onclick=()=>setMode(+b.dataset.mode))
  const d=$('dist')
  if(d)d.oninput=()=>{m.dist=+d.value;scene.dist=m.dist;$('distout').textContent=d.value;if(st===2&&m.measured!=null){m.measured=null;scene.scan=0}save();live_()}
  if(st===2){
   $('fire').onclick=()=>scan(()=>{m.measured=Math.round((m.dist+(Math.random()*.03-.015))*100)/100;m.measuredAt=m.dist;save();updateRecord();live_();sfx.play('step')
    fb(m.dist===goal?L('Scan complete. Read the centre-beam value and write it in the box.','स्कैन पूरा। बीच की किरण का मान पढ़कर बॉक्स में लिखें।'):L(`Scan done at ${m.dist} m — your target is ${goal} m. Move the crate and scan again.`,`स्कैन ${m.dist} मी पर हुआ — लक्ष्य ${goal} मी है। डिब्बा खिसकाकर फिर स्कैन करें।`),m.dist===goal?'good':'bad')})
   $('reading').oninput=e=>{m.reading=e.target.value.replace(',','.').replace(/[^\d.]/g,'').slice(0,6);if(e.target.value!==m.reading)e.target.value=m.reading;save();updateRecord()}
  }
  if(st===3){
   $('fire').onclick=()=>scan(()=>{m.lowScanned=true;save();live_();sfx.play('step');qsa('[data-low]').forEach(b=>b.disabled=false);fb(L('Scan complete. Look at the low box — are there red dots on it? Now record your observation.','स्कैन पूरा। नीचे डिब्बे को देखें — क्या उस पर लाल बिंदु हैं? अब अवलोकन दर्ज करें।'),'good')})
   qsa('[data-low]').forEach(b=>b.onclick=()=>{m.low=b.dataset.low;save();sfx.play('select');qsa('[data-low]').forEach(x=>x.classList.toggle('pick',x===b));updateRecord()})
  }
  if(st===4)bindQuiz(m.answers,save)
  $('next').onclick=async()=>{
   if(st===0){sfx.play('next');m.stage=1;setMode(m.mode,true);save();return frame()}
   if(st===1){if(m.visited!==7)return sfx.play('error'),fb(L('Open all three views first — RGB, Depth and LiDAR.','पहले तीनों दृश्य खोलें — RGB, गहराई और LiDAR।'));sfx.play('next');m.stage=2;save();return frame()}
   if(st===2){
    if(m.measured==null||m.measuredAt!==goal)return sfx.play('error'),fb(L(`Set the crate to ${goal} m and fire a scan.`,`डिब्बे को ${goal} मी पर रखकर स्कैन चलाएँ।`))
    const v=parseFloat(m.reading)
    if(!isFinite(v))return sfx.play('error'),fb(L('Write the centre-beam reading in the box.','बीच की किरण की रीडिंग बॉक्स में लिखें।'))
    if(Math.abs(v-m.measured)>.06)return sfx.play('error'),fb(L('That does not match the LiDAR display. Read the LIVE bar again.','यह LiDAR की रीडिंग से मेल नहीं खाता। LIVE पट्टी फिर पढ़ें।'))
    sfx.play('next');m.stage=3;m.mode=2;save();return frame()}
   if(st===3){
    if(!m.lowScanned)return sfx.play('error'),fb(L('Fire a LiDAR scan with the low box in place.','नीचा डिब्बा रखकर LiDAR स्कैन चलाएँ।'))
    if(!m.low)return sfx.play('error'),fb(L('Record your observation: Yes or No.','अपना अवलोकन दर्ज करें: हाँ या नहीं।'))
    sfx.play('next');m.stage=4;save();return frame()}
   if(m.answers.some(a=>a<0))return sfx.play('error'),fb(L('Answer all three questions.','तीनों प्रश्नों के उत्तर दें।'))
   const ev=[m.visited,m.measuredAt,parseFloat(m.reading),m.low==='no'?1:0]
   const r=await submitWork(0,{v:ev,ans:m.answers,reading:L('Practical · ','प्रैक्टिकल · ')+m.reading+' m'},$('feedback'),$('next'))
   if(!ok())return
   if(r==='action'){fb(L('Your observation in stage 04 does not match the scan. Go back, scan again and look closely at the low box.','चरण 04 का अवलोकन स्कैन से मेल नहीं खाता। वापस जाकर फिर स्कैन करें और नीचे डिब्बे को ध्यान से देखें।'));const b=document.createElement('button');b.className='link';b.textContent=L('Back to stage 04','चरण 04 पर जाएँ');b.onclick=()=>{m.stage=3;m.lowScanned=false;m.low='';save();frame()};$('feedback').append(' ',b);return}
   if(r){markWrong(0,[]);celebrate()}
  }
 }
 function celebrate(){
  sfx.play(student.id?'stamp':'pass')
  const nxt=lessons.findIndex((_,j)=>!student.done.includes(j))
  const o=document.createElement('div');o.className='celebrate';o.innerHTML=`<div class="card-pass"><svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="52"/><path d="M38 62 L54 77 L84 45"/></svg><small>${L('Experiment 01 · passed','प्रयोग 01 · पूरा')}</small><h2>${L('Practical complete','प्रैक्टिकल पूरा')}</h2><p>${L('Reading ','रीडिंग ')}${esc(m.reading)} m · ${L('target ','लक्ष्य ')}${goal} m · ${student.done.length} / 6</p><button class="primary" id="cnext"><span>${student.id?L('See my stamp','मेरी मुहर देखें'):nxt<0?L('Back to my lab','मेरी लैब'):L('Next experiment','अगला प्रयोग')}</span>${I('arrow-right')}</button><button class="link" id="cstay">${L('Stay here','यहीं रहें')}</button></div>`
  document.body.append(o)
  const close=()=>o.remove()
  $('cnext').onclick=()=>{close();sfx.play('next');student.id?stamp():nxt<0?home():experiment(nxt)}
  $('cstay').onclick=close
  const prev=cleanup;cleanup=()=>{prev();close()}
 }
 frame()
}

