// GYAAN — study slides in plain words, then an easy drag-and-drop check. Written for security personnel, not engineers.
import * as sfx from './sfx.js'

// small line illustrations (own drawings)
const svg=(b,vb='0 0 200 120')=>`<svg viewBox="${vb}" class="gy-art" aria-hidden="true">${b}</svg>`
const A={
 loop:svg(`<g class="gy-spin"><circle cx="100" cy="60" r="40" fill="none" stroke="#e4d9c7" stroke-width="10"/><path d="M100 20 a40 40 0 0 1 38 28" fill="none" stroke="#a63521" stroke-width="10" stroke-linecap="round"/></g><g font-family="Man,sans-serif" font-weight="800" font-size="13" text-anchor="middle"><text x="100" y="14" fill="#a63521">SENSE</text><text x="168" y="98" fill="#a63521">THINK</text><text x="32" y="98" fill="#a63521">ACT</text></g><rect x="84" y="48" width="32" height="24" rx="6" fill="#242e2c"/><circle cx="93" cy="60" r="4" fill="#f2a33a"/><circle cx="107" cy="60" r="4" fill="#f2a33a"/>`),
 kinds:svg(`<g transform="translate(6,58) scale(.42)"><rect x="50" y="60" width="62" height="22" rx="4" fill="#a63521"/><rect x="42" y="82" width="80" height="20" rx="10" fill="#242e2c"/><path d="M92 62 L110 40 L138 30" stroke="#242e2c" stroke-width="6" fill="none"/></g><g transform="translate(52,6) scale(.42)" class="gy-hover"><path d="M60 52 L140 52" stroke="#242e2c" stroke-width="4"/><rect x="84" y="46" width="32" height="18" rx="6" fill="#a63521"/><ellipse cx="60" cy="49" rx="17" ry="3.5" fill="#7fc3c8"/><ellipse cx="140" cy="49" rx="17" ry="3.5" fill="#7fc3c8"/></g><g transform="translate(104,52) scale(.42)" class="gy-bob"><rect x="86" y="46" width="28" height="18" rx="3" fill="#242e2c"/><path d="M52 64 H150 L140 82 H62 Z" fill="#a63521"/><path d="M40 92 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0" fill="none" stroke="#3a8f96" stroke-width="4"/></g><g transform="translate(120,74) scale(.38)"><ellipse cx="102" cy="60" rx="52" ry="13" fill="#a63521"/><path d="M50 60 l-16 -12 v24 Z" fill="#242e2c"/></g><text x="30" y="116" font-size="10" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">LAND</text><text x="78" y="16" font-size="10" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">AIR</text><text x="150" y="44" font-size="10" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">SEA</text><text x="140" y="116" font-size="10" font-weight="800" fill="#3a8f96" font-family="Man,sans-serif">UNDERWATER</text>`),
 eyeheat:svg(`<rect x="8" y="10" width="86" height="88" rx="8" fill="#dcd6c6"/><circle cx="51" cy="44" r="10" fill="#8b6a52"/><rect x="38" y="56" width="26" height="36" rx="6" fill="#6b4c3b"/><text x="51" y="113" text-anchor="middle" font-size="9" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">CAMERA · DAY</text><rect x="106" y="10" width="86" height="88" rx="8" fill="#1a0b2e"/><circle cx="149" cy="44" r="11" fill="#fcd04a" class="gy-glow"/><rect x="136" y="56" width="26" height="36" rx="6" fill="#f2861f" class="gy-glow"/><text x="149" y="113" text-anchor="middle" font-size="9" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">THERMAL · NIGHT</text>`),
 lidar:svg(`<rect x="10" y="70" width="34" height="22" rx="5" fill="#a63521"/><rect x="22" y="58" width="10" height="12" fill="#242e2c"/><g class="gy-beam"><path d="M32 62 L170 40" stroke="#ff4a22" stroke-width="2" stroke-dasharray="4 4"/></g><rect x="160" y="28" width="30" height="64" rx="4" fill="#d27f3b"/>${[0,1,2,3,4,5].map(i=>`<circle cx="160" cy="${36+i*10}" r="3" fill="#ff4a22" class="gy-pt" style="animation-delay:${i*.12}s"/>`).join('')}<path d="M32 100 H160" stroke="#242e2c" stroke-width="1.5"/><text x="96" y="114" text-anchor="middle" font-size="11" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">2.0 m</text>`),
 aibox:svg(`<rect x="8" y="8" width="184" height="104" rx="8" fill="#2a3230"/><circle cx="64" cy="44" r="11" fill="#b99a80"/><rect x="51" y="56" width="26" height="44" rx="6" fill="#7a2e2e"/><rect x="42" y="28" width="44" height="76" fill="none" stroke="#ffcb52" stroke-width="2.5" class="gy-blink"/><rect x="42" y="16" width="62" height="13" fill="#ffcb52"/><text x="46" y="26" font-size="9" font-weight="800" fill="#1a120a" font-family="Man,sans-serif">person 92%</text><rect x="128" y="74" width="22" height="28" rx="3" fill="#111"/><rect x="122" y="68" width="34" height="38" fill="none" stroke="#ff7a4d" stroke-width="2" stroke-dasharray="4 3"/><rect x="122" y="56" width="52" height="13" fill="#ff7a4d"/><text x="126" y="66" font-size="9" font-weight="800" fill="#1a120a" font-family="Man,sans-serif">bag 30% ?</text>`),
 officer:svg(`<rect x="10" y="20" width="70" height="56" rx="6" fill="#2a3230"/><rect x="16" y="26" width="58" height="38" rx="3" fill="#3d4a46"/><circle cx="45" cy="45" r="7" fill="#ffcb52" class="gy-glow"/><text x="45" y="90" text-anchor="middle" font-size="9" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">ROBOT SEES</text><path d="M86 48 H112" stroke="#a63521" stroke-width="3" class="gy-flow"/><path d="M108 42 l8 6 -8 6" fill="none" stroke="#a63521" stroke-width="3"/><circle cx="152" cy="36" r="13" fill="#8d5f44"/><rect x="138" y="30" width="28" height="7" fill="#3b2a1e"/><rect x="136" y="50" width="32" height="44" rx="8" fill="#8a7550"/><text x="152" y="108" text-anchor="middle" font-size="9" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">OFFICER DECIDES</text>`),
 arm:svg(`<rect x="40" y="100" width="56" height="12" rx="3" fill="#6f7373"/><rect x="56" y="84" width="24" height="18" rx="4" fill="#23282c"/><g class="gy-armmove"><path d="M68 84 L78 46 L132 34" fill="none" stroke="#c9ced0" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="68" cy="84" r="8" fill="#b23322"/><circle cx="78" cy="46" r="8" fill="#b23322"/><circle cx="132" cy="34" r="7" fill="#b23322"/><path d="M138 30 l12 -6 M138 38 l12 6" stroke="#23282c" stroke-width="4" stroke-linecap="round"/></g>`,'0 0 200 120'),
 twin:svg(`<rect x="8" y="16" width="86" height="80" rx="8" fill="#dcd6c6"/><path d="M30 80 L44 52 L70 44" stroke="#b23322" stroke-width="9" fill="none" stroke-linecap="round"/><text x="51" y="110" text-anchor="middle" font-size="9" font-weight="800" fill="#242e2c" font-family="Man,sans-serif">REAL</text><rect x="106" y="16" width="86" height="80" rx="8" fill="#e9e3d1" stroke="#27465c" stroke-dasharray="3 3"/><path d="M128 80 L142 52 L168 44" stroke="#27465c" stroke-width="2" fill="none" stroke-dasharray="4 3"/><text x="149" y="110" text-anchor="middle" font-size="9" font-weight="800" fill="#27465c" font-family="Man,sans-serif">COMPUTER COPY</text>`),
 blackbox:svg(`<rect x="8" y="10" width="184" height="100" rx="8" fill="#171c1a"/><path d="M18 80 L60 78 L80 76 L92 40 L110 44 L130 38 L182 42" fill="none" stroke="#e0573a" stroke-width="3"/><path d="M18 90 L110 88 L130 80 L150 64 L182 56" fill="none" stroke="#f2b33d" stroke-width="3"/><line x1="92" y1="20" x2="92" y2="100" stroke="#fff" stroke-dasharray="3 3" class="gy-blink"/><text x="22" y="26" font-size="9" font-weight="800" fill="#e0573a" font-family="Man,sans-serif">VIBRATION</text><text x="100" y="26" font-size="9" font-weight="800" fill="#f2b33d" font-family="Man,sans-serif">HEAT (later)</text>`)
}

export function parts(L){return [
 {t:L('What is a robot?','रोबोट क्या है?'),slides:[
   {art:A.loop,h:L('A robot senses, thinks and acts','रोबोट समझता है, सोचता है, काम करता है'),p:[L('Sense — cameras and sensors, like our eyes and ears.','समझो — कैमरे और सेंसर, हमारी आँख-कान जैसे।'),L('Think — a small computer decides what to do.','सोचो — छोटा कंप्यूटर तय करता है क्या करना है।'),L('Act — wheels, arm or propellers move.','करो — पहिये, बाँह या पंखे चलते हैं।')],ex:L('A patrol robot at a gate sees a person, decides to stop, and alerts the control room.','गेट पर गश्ती रोबोट व्यक्ति देखता है, रुकने का फ़ैसला करता है और नियंत्रण कक्ष को बताता है।')},
   {art:A.kinds,h:L('Robots for land, air, sea and underwater','ज़मीन, हवा, समुद्र और पानी के नीचे के रोबोट'),p:[L('UGV on land — bomb disposal, fence patrol.','UGV ज़मीन पर — बम निरोधक, बाड़ की गश्त।'),L('UAV in the air (drone) — watch a big area from above.','UAV हवा में (ड्रोन) — ऊपर से बड़ा क्षेत्र देखना।'),L('USV on water — harbour patrol. UUV underwater — check a ship’s bottom.','USV पानी पर — बंदरगाह गश्त। UUV पानी के नीचे — जहाज़ का तला जाँचना।')],more:'robots'}],
  check:{type:'match',chips:['UGV','UAV','UUV'],slots:[[L('Watch a big area from the sky','आसमान से बड़ा क्षेत्र देखना'),'UAV'],[L('Check a ship below the water','पानी के नीचे जहाज़ जाँचना'),'UUV'],[L('Pick up a suspicious bag on the ground','ज़मीन पर संदिग्ध बैग उठाना'),'UGV']]}},
 {t:L('The robot’s eyes','रोबोट की आँखें'),slides:[
   {art:A.eyeheat,h:L('Camera sees colour. Thermal sees heat.','कैमरा रंग देखता है। थर्मल गर्मी देखता है।'),p:[L('A camera works like our eye — it needs light.','कैमरा हमारी आँख जैसा है — उसे रोशनी चाहिए।'),L('A thermal camera sees body heat — a person glows even in full dark.','थर्मल कैमरा शरीर की गर्मी देखता है — पूरे अँधेरे में भी व्यक्ति चमकता है।')],ex:L('Night patrol on the perimeter: thermal shows the person hiding behind the crates.','रात में परिधि गश्त: थर्मल डिब्बों के पीछे छिपा व्यक्ति दिखाता है।')},
   {art:A.lidar,h:L('LiDAR measures distance with laser dots','LiDAR लेज़र बिंदुओं से दूरी नापता है'),p:[L('It shoots very fast laser dots and times how long they take to come back.','यह बहुत तेज़ लेज़र बिंदु भेजता है और लौटने का समय नापता है।'),L('So the robot knows: the barrier is 2.0 m away.','तो रोबोट जानता है: बैरियर 2.0 मीटर दूर है।'),L('A depth camera does a similar job and shows near things in warm colour.','डेप्थ कैमरा भी ऐसा ही करता है, पास की चीज़ें गर्म रंग में।')]}],
  check:{type:'match',chips:[L('Thermal','थर्मल'),'LiDAR',L('Camera','कैमरा')],slots:[[L('See a person in full darkness','पूरे अँधेरे में व्यक्ति देखना'),L('Thermal','थर्मल')],[L('Measure how far the gate is','गेट कितनी दूर है नापना'),'LiDAR'],[L('See the colour of a bag','बैग का रंग देखना'),L('Camera','कैमरा')]]}},
 {t:L('How AI recognises things','AI पहचान कैसे करता है'),slides:[
   {art:A.aibox,h:L('AI draws a box and a number','AI एक बॉक्स और एक नंबर बनाता है'),p:[L('“person 92%” means the computer is 92% sure it is a person.','“person 92%” मतलब कंप्यूटर 92% पक्का है कि यह व्यक्ति है।'),L('A low number like 30% means it is guessing.','30% जैसा कम नंबर मतलब वह अंदाज़ा लगा रहा है।')]},
   {art:A.officer,h:L('AI can be wrong — you check','AI ग़लत हो सकता है — आप जाँचें'),p:[L('Darkness, distance or a blocked view lowers the number.','अँधेरा, दूरी या रुकावट नंबर घटाते हैं।'),L('The machine only points. The officer looks and decides.','मशीन सिर्फ़ इशारा करती है। अधिकारी देखकर तय करते हैं।')],ex:L('A bag left alone for 10 minutes is flagged. A CISF officer walks over to check it.','10 मिनट से अकेला बैग चिह्नित होता है। CISF अधिकारी जाकर जाँचते हैं।')}],
  check:{type:'match',chips:[L('Very sure','बहुत पक्का'),L('Not sure — check yourself','पक्का नहीं — ख़ुद देखें'),L('Tell the control room','नियंत्रण कक्ष को बताएँ')],slots:[['person 95%',L('Very sure','बहुत पक्का')],['bag 30%',L('Not sure — check yourself','पक्का नहीं — ख़ुद देखें')],[L('Bag alone for 10 minutes','10 मिनट से अकेला बैग'),L('Tell the control room','नियंत्रण कक्ष को बताएँ')]]}},
 {t:L('The robot’s brain','रोबोट का दिमाग़'),slides:[
   {art:A.loop,h:L('Every decision has three steps','हर फ़ैसले के तीन क़दम'),p:[L('1. Sense — the camera sees a person in the lane.','1. समझो — कैमरा लेन में व्यक्ति देखता है।'),L('2. Think — the computer decides: too close, stop.','2. सोचो — कंप्यूटर तय करता है: बहुत पास, रुको।'),L('3. Act — the brakes are applied.','3. करो — ब्रेक लगते हैं।')]},
   {art:A.lidar,h:L('Faster means more distance to stop','तेज़ गति = रुकने के लिए ज़्यादा दूरी'),p:[L('Like a vehicle at a checkpoint: the faster it comes, the earlier it must brake.','चेकपॉइंट पर गाड़ी जैसा: जितनी तेज़, उतना पहले ब्रेक।'),L('A safe robot keeps a gap from people.','सुरक्षित रोबोट लोगों से दूरी रखता है।')]}],
  check:{type:'order',chips:[L('Brakes are applied','ब्रेक लगते हैं'),L('Camera sees a person','कैमरा व्यक्ति देखता है'),L('Computer decides: stop','कंप्यूटर तय करता है: रुको')],answer:[1,2,0]}},
 {t:L('The robot arm','रोबोट की बाँह'),slides:[
   {art:A.arm,h:L('Built like our own arm','हमारी बाँह जैसी बनी'),p:[L('Base turns. Shoulder lifts. Elbow bends.','आधार घूमता है। कंधा उठाता है। कोहनी मुड़ती है।'),L('Wrist turns the tool. Gripper holds things.','कलाई औज़ार घुमाती है। ग्रिपर चीज़ें पकड़ता है।')]},
   {art:A.arm,h:L('Why it matters on duty','ड्यूटी पर क्यों ज़रूरी'),p:[L('Bomb-disposal robots use an arm to pick up objects, so people stay far away.','बम निरोधक रोबोट बाँह से चीज़ उठाते हैं, ताकि लोग दूर रहें।'),L('In plants, arms load cargo all day without getting tired.','संयंत्रों में बाँहें दिन भर बिना थके माल लादती हैं।')]}],
  check:{type:'arm',chips:[L('Shoulder','कंधा'),L('Elbow','कोहनी'),L('Gripper','ग्रिपर')],answer:[L('Shoulder','कंधा'),L('Elbow','कोहनी'),L('Gripper','ग्रिपर')]}},
 {t:L('Digital twin and black box','डिजिटल ट्विन और ब्लैक बॉक्स'),slides:[
   {art:A.twin,h:L('A digital twin is a computer copy','डिजिटल ट्विन कंप्यूटर की कॉपी है'),p:[L('Try a heavier load or a new route on screen first.','भारी भार या नया रास्ता पहले स्क्रीन पर आज़माएँ।'),L('If it fails on screen, nothing real breaks.','स्क्रीन पर फ़ेल हो तो असली कुछ नहीं टूटता।')]},
   {art:A.blackbox,h:L('A black box records everything','ब्लैक बॉक्स सब कुछ रिकॉर्ड करता है'),p:[L('It saves readings every second — shaking, heat, speed.','यह हर सेकंड रीडिंग रखता है — कंपन, गर्मी, गति।'),L('After a fault you can see what changed first. That is a clue, not proof.','ख़राबी के बाद देख सकते हैं पहले क्या बदला। यह सुराग है, सबूत नहीं।')]}],
  check:{type:'match',chips:[L('Digital twin','डिजिटल ट्विन'),L('Black box','ब्लैक बॉक्स'),L('Thermal camera','थर्मल कैमरा')],slots:[[L('Try a heavier load safely on the computer','कंप्यूटर पर सुरक्षित रूप से भारी भार आज़माना'),L('Digital twin','डिजिटल ट्विन')],[L('Find out what happened before a breakdown','ख़राबी से पहले क्या हुआ, पता करना'),L('Black box','ब्लैक बॉक्स')],[L('See which motor is getting hot','कौन सी मोटर गर्म हो रही है, देखना'),L('Thermal camera','थर्मल कैमरा')]]}},
 {t:L('CISF and robots together','CISF और रोबोट साथ में'),slides:[
   {art:A.officer,h:L('Robots help. Officers decide.','रोबोट मदद करते हैं। अधिकारी तय करते हैं।'),p:[L('CISF protects airports, metro, seaports, power plants and other key sites.','CISF हवाई अड्डे, मेट्रो, बंदरगाह, बिजली संयंत्र और अन्य अहम जगहों की रक्षा करता है।'),L('Robots and sensors watch big areas day and night, and report.','रोबोट और सेंसर दिन-रात बड़े क्षेत्र पर नज़र रखते हैं और सूचना देते हैं।'),L('A robot never acts against a person. The officer always decides.','रोबोट कभी किसी व्यक्ति पर कार्रवाई नहीं करता। फ़ैसला हमेशा अधिकारी का।')]},
   {art:A.officer,h:L('The alert chain','अलर्ट की कड़ी'),p:[L('Robot sees something → alert goes to the control room.','रोबोट कुछ देखता है → अलर्ट नियंत्रण कक्ष जाता है।'),L('An officer checks the screen or goes to the spot → the officer decides.','अधिकारी स्क्रीन देखते हैं या मौके पर जाते हैं → अधिकारी तय करते हैं।')],more:'vision'}],
  check:{type:'order',chips:[L('Officer decides','अधिकारी तय करते हैं'),L('Robot sees something','रोबोट कुछ देखता है'),L('Officer checks','अधिकारी जाँचते हैं'),L('Alert to control room','नियंत्रण कक्ष को अलर्ट')],answer:[1,3,2,0]}}
]}

export function renderHome({el,L,done,open}){
 const P=parts(L)
 el.innerHTML=`<div class="gy-list">${P.map((p,k)=>`<button class="gy-item ${done.includes(k)?'ok':''}" data-p="${k}" style="--d:${k*50}ms"><b>${String(k+1).padStart(2,'0')}</b><div><strong>${p.t}</strong><span>${L(p.slides.length+' slides · 1 easy check',p.slides.length+' स्लाइड · 1 आसान जाँच')}</span></div><em>${done.includes(k)?'✓ '+L('Done','पूरा'):L('Start','शुरू')}</em></button>`).join('')}</div>`
 el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{sfx.play('next');open(+b.dataset.p)})
}

export function renderPart({el,L,k,onDone,onMore,next}){
 const P=parts(L),p=P[k],total=p.slides.length+1
 let i=0,sx=null
 el.innerHTML=`<div class="gy-deck"><div class="gy-dots">${Array.from({length:total},(_,j)=>`<i data-j="${j}"></i>`).join('')}</div><div class="gy-stage" id="gy-stage"></div><div class="gy-nav"><button id="gy-prev">← ${L('Previous','पिछला')}</button><span id="gy-count"></span><button class="primary" id="gy-next"></button></div></div>`
 const $=s=>el.querySelector(s)
 function show(dir=1){
  el.querySelectorAll('.gy-dots i').forEach((d,j)=>{d.className=j<i?'past':j===i?'now':''})
  $('#gy-count').textContent=(i+1)+' / '+total
  $('#gy-prev').disabled=i===0
  $('#gy-next').innerHTML=i<total-2?L('Next','अगला')+' →':i===total-2?L('Go to the check','जाँच पर चलें')+' →':L('Back to Gyaan','ज्ञान पर लौटें')
  $('#gy-next').hidden=i===total-1
  const st=$('#gy-stage');st.className='gy-stage '+(dir>0?'in-r':'in-l');void st.offsetWidth;st.classList.add('go')
  if(i<total-1){const s=p.slides[i];st.innerHTML=`<div class="gy-slide"><div class="gy-pic">${s.art}</div><div class="gy-text"><small>${L('Part','भाग')} ${k+1} · ${L('Slide','स्लाइड')} ${i+1}</small><h2>${s.h}</h2><ul>${s.p.map(x=>`<li>${x}</li>`).join('')}</ul>${s.ex?`<div class="gy-ex"><small>${L('On duty','ड्यूटी पर')}</small><p>${s.ex}</p></div>`:''}${s.more?`<button class="link gy-more" data-more="${s.more}">${s.more==='robots'?L('See all four robots in detail →','चारों रोबोट विस्तार से देखें →'):L('See it live in Vision Lab →','विज़न लैब में लाइव देखें →')}</button>`:''}</div></div>`;st.querySelector('[data-more]')?.addEventListener('click',e=>onMore(e.target.dataset.more))}
  else check(st)
 }
 function go(d){const n=i+d;if(n<0||n>=total)return;i=n;sfx.play(d>0?'next':'tick');show(d)}
 $('#gy-prev').onclick=()=>go(-1);$('#gy-next').onclick=()=>go(1)
 el.querySelectorAll('.gy-dots i').forEach(d=>d.onclick=()=>{const j=+d.dataset.j;if(j!==i){const dd=j>i?1:-1;i=j;show(dd)}})
 const stage=$('#gy-stage')
 stage.addEventListener('pointerdown',e=>{if(e.target.closest('.gy-chip,.gy-drop,button'))return;sx=e.clientX})
 stage.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>60)go(dx<0?1:-1)})
 const onKey=e=>{if(!el.isConnected){removeEventListener('keydown',onKey);return}if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)}
 addEventListener('keydown',onKey)

 function check(st){
  const c=p.check
  const chips=c.chips.map((t,j)=>({t,j})),placed={}
  const slotsHTML=c.type==='match'?c.slots.map(([q],s)=>`<div class="gy-row"><p>${q}</p><div class="gy-drop" data-s="${s}"><span>${L('Drop here','यहाँ छोड़ें')}</span></div></div>`).join('')
   :c.type==='order'?c.answer.map((_,s)=>`<div class="gy-row ord"><b>${s+1}</b><div class="gy-drop" data-s="${s}"><span>${L('Step ','क़दम ')+(s+1)}</span></div></div>`).join('')
   :`<div class="gy-armbox">${A.arm}${[[34,70],[39,38],[73,28]].map(([x,y],s)=>`<div class="gy-drop pin" data-s="${s}" style="left:${x}%;top:${y}%"><span>?</span></div>`).join('')}</div>`
  st.innerHTML=`<div class="gy-check"><small>${L('Easy check · Part ','आसान जाँच · भाग ')}${k+1}</small><h2>${c.type==='order'?L('Put the steps in the right order','क़दम सही क्रम में रखें'):c.type==='arm'?L('Drag each name to the right part of the arm','हर नाम को बाँह के सही हिस्से पर खींचें'):L('Drag each answer to the right box','हर जवाब को सही डिब्बे में खींचें')}</h2><p class="note">${L('Drag with your finger or mouse. You can also tap an answer, then tap a box.','उँगली या माउस से खींचें। या जवाब पर टैप करें, फिर डिब्बे पर टैप करें।')}</p>
   <div class="gy-pool" id="gy-pool">${chips.map(ch=>`<button class="gy-chip" data-c="${ch.j}">${ch.t}</button>`).join('')}</div><div class="gy-slots">${slotsHTML}</div>
   <div class="gy-result" id="gy-res" role="status"></div><div class="row wrap"><button class="primary" id="gy-check"><span>${L('Check my answers','जवाब जाँचें')}</span></button><button id="gy-reset">${L('Start again','फिर से')}</button></div></div>`
  const pool=st.querySelector('#gy-pool');let sel=null
  const chipEl=j=>st.querySelector(`.gy-chip[data-c="${j}"]`)
  function place(j,s){
   for(const [k2,v] of Object.entries(placed))if(v===j)delete placed[k2]
   const prev=placed[s];if(prev!=null)pool.append(chipEl(prev))
   placed[s]=j;const d=st.querySelector(`.gy-drop[data-s="${s}"]`);d.querySelectorAll('.gy-chip').forEach(x=>pool.append(x));d.append(chipEl(j));d.classList.add('filled');d.classList.remove('right','wrong')
   st.querySelectorAll('.gy-drop').forEach(x=>{if(!x.querySelector('.gy-chip'))x.classList.remove('filled')})
   sfx.play('select');st.querySelector('#gy-res').textContent=''
  }
  function toPool(j){for(const [k2,v] of Object.entries(placed))if(v===j)delete placed[k2];pool.append(chipEl(j));st.querySelectorAll('.gy-drop').forEach(x=>{if(!x.querySelector('.gy-chip'))x.classList.remove('filled')})}
  // pointer drag that works with touch, mouse and pen
  st.querySelectorAll('.gy-chip').forEach(ch=>{
   ch.addEventListener('pointerdown',e=>{
    e.preventDefault();const j=+ch.dataset.c,r=ch.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top
    let ghost=null,moved=false,over=null
    const mv=ev=>{
     if(!moved&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return
     if(!moved){moved=true;ghost=ch.cloneNode(true);ghost.className='gy-chip ghost';ghost.style.width=r.width+'px';document.body.append(ghost);ch.classList.add('lifted')}
     ghost.style.transform=`translate(${ev.clientX-ox}px,${ev.clientY-oy}px) rotate(-3deg)`
     ghost.style.display='none';const t=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.gy-drop');ghost.style.display=''
     if(over!==t){over?.classList.remove('hot');over=t;over?.classList.add('hot')}
    }
    const up=ev=>{
     removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)
     ch.classList.remove('lifted');ghost?.remove();over?.classList.remove('hot')
     if(!moved){ // tap: select, or put back from a box
      if(ch.parentElement.classList.contains('gy-drop')){toPool(j);sfx.play('tick');return}
      sel=sel===j?null:j;st.querySelectorAll('.gy-chip').forEach(x=>x.classList.toggle('sel',+x.dataset.c===sel));sfx.play('tick');return}
     if(over)place(j,+over.dataset.s);else if(ev.target.closest&&document.elementFromPoint(ev.clientX,ev.clientY)?.closest('#gy-pool'))toPool(j)
    }
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)
   })
  })
  st.querySelectorAll('.gy-drop').forEach(d=>d.addEventListener('click',e=>{if(sel!=null&&!e.target.closest('.gy-chip')){place(sel,+d.dataset.s);sel=null;st.querySelectorAll('.gy-chip').forEach(x=>x.classList.remove('sel'))}}))
  st.querySelector('#gy-reset').onclick=()=>{for(const ch of chips)toPool(ch.j);st.querySelectorAll('.gy-drop').forEach(x=>x.classList.remove('right','wrong'));st.querySelector('#gy-res').textContent='';sfx.play('tick')}
  st.querySelector('#gy-check').onclick=()=>{
   const n=c.type==='match'?c.slots.length:c.answer.length,res=st.querySelector('#gy-res')
   if(Object.keys(placed).length<n){res.className='gy-result bad';res.textContent=L('Fill every box first.','पहले हर डिब्बा भरें।');sfx.play('error');return}
   let right=0
   for(let s=0;s<n;s++){const j=placed[s],want=c.type==='match'?c.slots[s][1]:c.type==='order'?c.chips[c.answer[s]]:c.answer[s],ok=c.chips[j]===want;if(ok)right++;const d=st.querySelector(`.gy-drop[data-s="${s}"]`);d.classList.toggle('right',ok);d.classList.toggle('wrong',!ok);if(!ok){d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake')}}
   if(right===n){res.className='gy-result good';res.innerHTML=`<b>${L('All correct!','सब सही!')}</b> ${L('Part complete.','भाग पूरा।')}`;sfx.play('pass');onDone(k)
    const nx=document.createElement('button');nx.className='primary';nx.innerHTML=next!=null?L('Next part','अगला भाग')+' →':L('Back to Gyaan','ज्ञान पर लौटें');nx.onclick=()=>next!=null?onMore('part:'+next):onMore('home');res.append(nx)}
   else{res.className='gy-result bad';res.textContent=L(`${right} of ${n} right. Move the red ones and try again.`,`${n} में से ${right} सही। लाल वाले बदलकर फिर कोशिश करें।`);sfx.play('error')}
  }
 }
 show(1)
}
