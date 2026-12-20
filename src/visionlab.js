// VISION LAB — one real-world 3D site (a CISF-guarded cargo gate + loading bay) where every module's example runs.
// Same world, seen by a human eye or by a device (camera, depth, LiDAR, thermal, AI), with a live decision monitor.
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {arm as buildArm,setPaused} from './scene.js'
import * as sfx from './sfx.js'

const V=T.Vector3,{sin,cos,PI:pi,min,max,abs,hypot}=Math,clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')

const SCEN=[
 {kind:'patrol',lens:'cam',target:[0,.6,-4],dist:15,yaw:.62,pitch:.5},
 {kind:'patrol',lens:'detect',target:[-2.5,.6,-2.5],dist:11,yaw:.35,pitch:.42},
 {kind:'patrol',lens:'fusion',target:[0,.6,-4],dist:13,yaw:-.5,pitch:.55},
 {kind:'arm',lens:'xray',target:[-11.6,1.05,7],dist:5.2,yaw:.5,pitch:.32},
 {kind:'arm',lens:'twin',compare:true,target:[-11.6,1.05,7],dist:5.6,yaw:.35,pitch:.3},
 {kind:'arm',lens:'thermal',target:[-11.6,1.05,7],dist:5.2,yaw:.75,pitch:.35}
]
// ironbow palette for thermal
const IRON=[[0,'#06040f'],[.18,'#250b52'],[.38,'#7d1a6c'],[.56,'#cf3b2e'],[.74,'#f2861f'],[.9,'#fcd04a'],[1,'#fff7d6']].map(([t,c])=>[t,new T.Color(c)])
function iron(t,out=new T.Color()){t=clamp(t,0,1);for(let i=1;i<IRON.length;i++)if(t<=IRON[i][0]){const [a,ca]=IRON[i-1],[b,cb]=IRON[i];return out.copy(ca).lerp(cb,(t-a)/(b-a))}return out.copy(IRON[IRON.length-1][1])}
const T0=12,T1=50,tn=c=>(c-T0)/(T1-T0)

export function openVisionLab({module=0,hi=0,icons={},onClose}){
 const L=(a,b)=>hi?b:a,I=n=>icons[n]||''
 let sc=module,lens=SCEN[sc].lens,devLens=lens,eye=false,compare=!!SCEN[sc].compare,night=false,pov=false,split=.5
 let sensorsOn={cam:true,depth:true,lidar:true,thermal:true,enc:true,torque:true,vib:true},lidar3d=true,threshold=.5,load=2,speedLvl=3
 const dock=document.createElement('div');dock.className='vl';dock.setAttribute('role','dialog');dock.setAttribute('aria-label','Vision Lab')
 const LENSES={eye:[L('Human eye','मानव आँख'),'eye'],cam:[L('RGB camera','RGB कैमरा'),'camera'],depth:[L('Depth','गहराई'),'depth'],lidar:['LiDAR','lidar'],thermal:[L('Thermal','थर्मल'),'thermal'],detect:[L('AI detect','AI पहचान'),'ai'],fusion:[L('Fusion','फ्यूज़न'),'fusion'],xray:[L('X-ray joints','एक्स-रे जोड़'),'xray'],twin:[L('Digital twin','डिजिटल ट्विन'),'twin']}
 const NAMES=[[ 'Sensor vision','सेंसर की नज़र'],['Machine vision','मशीन की पहचान'],['Robot brain','रोबोट का निर्णय'],['Inside the arm','बाँह के अंदर'],['Digital twin','डिजिटल ट्विन'],['Black box','घटना की जाँच']]
 dock.innerHTML=`<div class="vl-top"><div class="vl-brand"><b>VISION LAB</b><span>${L('Same world · human eye vs device','एक ही दुनिया · आँख बनाम डिवाइस')}</span></div>
 <nav class="vl-tabs">${NAMES.map((n,k)=>`<button data-sc="${k}"><small>0${k+1}</small>${n[hi]}</button>`).join('')}</nav>
 <div class="vl-act"><button id="vl-fs" title="${L('Full screen','फ़ुल स्क्रीन')}">${I('corners-out')}<span>${L('Full screen','फ़ुल स्क्रीन')}</span></button><button id="vl-x" title="Esc">${I('x')}</button></div></div>
 <div class="vl-main"><div class="vl-stage" id="vl-stage"><canvas class="vl-gl" id="vl-gl"></canvas><canvas class="vl-ov" id="vl-ov"></canvas>
  <div class="vl-tag l" id="vl-tagl"></div><div class="vl-tag r" id="vl-tagr"></div><div class="vl-split" id="vl-split" hidden><i></i></div>
  <div class="vl-shutter" id="vl-shutter"><i></i><i></i></div><div class="vl-tip" id="vl-tip"></div><div class="vl-temp" id="vl-temp" hidden></div><div class="drag-hint vl-hint" aria-hidden="true"><div class="dh-anim"><svg class="dh-trail" viewBox="0 0 120 40"><path d="M14 26 Q60 4 106 26"/><path class="dh-arrow" d="M100 18 l7 8 -10 3"/><path class="dh-arrow" d="M20 18 l-7 8 10 3"/></svg><i class="dh-dot"></i><svg class="dh-hand" viewBox="0 0 60 80"><path d="M24 4c4 0 6 3 6 7v22l2-1c3-1 6 0 7 3l1-1c3-1 6 1 6 4l1-.5c3-1 6 1 6 5v14c0 10-7 19-18 19h-3C21 76 15 70 12 62L6 46c-1-4 1-7 4-8 3 0 5 1 6 4l2 5V11c0-4 2-7 6-7z"/></svg></div><span>${L('Drag to look around · tap the ground to walk','खींचकर चारों ओर देखें · ज़मीन पर टैप करके चलाएँ')}</span></div>
  <div class="vl-dock"><div class="vl-lever-wrap"><button class="vl-lever" id="vl-lever" aria-pressed="true"><span class="a">${L('Human eye','आँख')}</span><span class="track"><i class="knob"></i></span><span class="b">${L('Device','डिवाइस')}</span><svg class="hand" viewBox="0 0 60 80" aria-hidden="true"><path d="M24 4c4 0 6 3 6 7v22l2-1c3-1 6 0 7 3l1-1c3-1 6 1 6 4l1-.5c3-1 6 1 6 5v14c0 10-7 19-18 19h-3C21 76 15 70 12 62L6 46c-1-4 1-7 4-8 3 0 5 1 6 4l2 5V11c0-4 2-7 6-7z"/></svg></button></div>
   <div class="vl-lenses" id="vl-lenses"></div><div class="vl-tools" id="vl-tools"></div></div></div>
 <aside class="vl-mon" id="vl-mon"></aside></div>`
 document.body.append(dock);document.documentElement.classList.add('vl-open')
 const $=id=>dock.querySelector('#'+id),qsa=s=>[...dock.querySelectorAll(s)]
 setPaused(true)

 // ---------- renderer & world ----------
 const canvas=$('vl-gl'),ov=$('vl-ov'),ctx=ov.getContext('2d')
 let r
 try{r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){$('vl-stage').innerHTML='<p style="padding:30px;color:#fff">WebGL 2 needed. / WebGL 2 चालू करें।</p>';const bye=()=>{dock.remove();setPaused(false);document.documentElement.classList.remove('vl-open')};$('vl-x').onclick=bye;return bye}
 const mobile=matchMedia('(max-width:780px)').matches
 r.setPixelRatio(min(devicePixelRatio||1,mobile?1.25:1.6));r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.05,140)
 const pm=new T.PMREMGenerator(r),envTex=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose();scene.environment=envTex
 const hemi=new T.HemisphereLight(0xfff6e6,0x8f8a7c,1.0),sun=new T.DirectionalLight(0xfff0d6,2.6)
 sun.position.set(-14,22,10);sun.castShadow=true;sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:70});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03
 scene.add(hemi,sun)
 const W=new T.Group();scene.add(W)
 const meshes=[],colliders=[]
 const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.72,metalness:.08,...o})
 function add(p,geo,mat,x=0,y=0,z=0,temp){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;if(temp!=null)m.userData.temp=temp;p.add(m);return m}
 const bx=(p,c,x,y,z,w,h,d,temp,o)=>add(p,new T.BoxGeometry(w,h,d),std(c,o),x,y,z,temp)
 const cy=(p,c,x,y,z,rad,h,temp,o)=>add(p,new T.CylinderGeometry(rad,rad,h,28),std(c,o),x,y,z,temp)
 const grp=(p,x=0,y=0,z=0,temp)=>{const g=new T.Group();g.position.set(x,y,z);if(temp!=null)g.userData.temp=temp;p.add(g);return g}
 function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}t.anisotropy=4;return t}
 const collide=(obj,tag)=>{colliders.push({obj,tag,box:new T.Box3().setFromObject(obj)})}

 // ground, lanes, road
 const groundTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#b8b2a3';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${60+Math.random()*60|0},${55+Math.random()*50|0},${45+Math.random()*40|0},${Math.random()*.12})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.strokeStyle='#a19a8a';g.lineWidth=2;g.strokeRect(0,0,w,h)},[20,20])
 const ground=add(W,new T.PlaneGeometry(80,80),std(0xffffff,{map:groundTex,roughness:.95}),0,0,0,24);ground.rotation.x=-pi/2;ground.castShadow=false;ground.userData.ground=true
 const road=add(W,new T.PlaneGeometry(6.4,26),std(0x55585a,{roughness:.9}),0,.006,-25,26);road.rotation.x=-pi/2;road.castShadow=false
 for(const z of [-3.1,-4.9]){const l=bx(W,0xc99a2e,0,.012,z,22,.01,.08,24);l.castShadow=false}
 for(let x=-10;x<=10;x+=2){const d=bx(W,0xe8e2d0,x,.012,-8,1,.01,.12,24);d.castShadow=false}
 // perimeter fence with gate
 const meshTex=canvasTex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(70,76,74,.85)';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke()},[1,1])
 for(const side of [-1,1]){
  const len=21,cx=side*(3.4+len/2),f=grp(W,cx,0,-12,20)
  const net=add(f,new T.PlaneGeometry(len,2.4),new T.MeshStandardMaterial({map:meshTex.clone(),transparent:true,alphaTest:.3,side:T.DoubleSide,roughness:.6,metalness:.4}),0,1.3,0);net.material.map.wrapS=net.material.map.wrapT=T.RepeatWrapping;net.material.map.repeat.set(len*3,7);net.material.map.needsUpdate=true;net.castShadow=false
  for(let x=-len/2;x<=len/2;x+=3)cy(f,0x5b605d,x,1.3,0,.05,2.6,20)
  bx(f,0x5b605d,0,2.55,0,len,.05,.05,20);collide(f,'fence')
 }
 // boom barrier
 const boomPost=bx(W,0x2d3330,3.3,.55,-12,.35,1.1,.35,22),boomTex=canvasTex(128,16,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#f2efe6':'#b8321f';g.fillRect(i*16,0,16,h)}})
 const boom=grp(W,3.3,1.05,-12);const boomBar=add(boom,new T.BoxGeometry(6.2,.12,.12),std(0xffffff,{map:boomTex}),-3.1,0,0,22)
 // CISF guard booth
 const booth=grp(W,6,0,-9.6,27)
 bx(booth,0xe6dfcd,0,1.25,0,2.4,2.5,2.2);bx(booth,0x2b3230,0,2.58,0,2.8,.16,2.6)
 add(booth,new T.BoxGeometry(1.6,.8,.04),std(0x1c2a2e,{metalness:.6,roughness:.15}),-.1,1.55,1.11,25)
 const signTex=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#7a2b1c';g.fillRect(0,0,w,h);g.fillStyle='#f6efd9';g.font='800 64px sans-serif';g.textAlign='center';g.fillText('CISF',w/2,70);g.font='600 26px sans-serif';g.fillText('SECURITY CHECK POST',w/2,108)})
 const sign=add(booth,new T.PlaneGeometry(2.2,.55),new T.MeshStandardMaterial({map:signTex,emissive:0x000000,emissiveMap:signTex}),0,2.25,1.12,27);sign.castShadow=false
 collide(booth,'booth')
 // lamps
 const lamps=[]
 for(const [x,z] of [[-8,-11.4],[9,-11.4],[-14,3],[12,5]]){const p=grp(W,x,0,z,20);cy(p,0x3a3f3d,0,2.6,0,.07,5.2,20);const head=bx(p,0x2d3330,0,5.15,.3,.5,.14,.7,20);const bulb=bx(p,0xfff3d0,0,5.06,.3,.36,.03,.5,20,{emissive:0x000000});const pl=new T.PointLight(0xffd9a0,0,18,1.6);pl.position.set(0,4.9,.3);p.add(pl);lamps.push({bulb,pl,head})}
 // cargo crates + pallets
 const crates=[]
 for(const [x,z,s,h] of [[-6.4,-.8,1.1,0],[-6.4,.4,1.1,0],[-5.2,-.8,1.1,0],[-6.4,-.8,1.1,1],[-7.8,1.6,1.3,0],[-4.6,2.6,1,0],[-4.6,2.6,1,1]]){const c=bx(W,h?0x8f6b3d:0xb98a52,x,.12+s/2+h*s,z,s,s,s,26);crates.push(c);collide(c,'crate')}
 for(const [x,z] of [[-5.8,-.2],[-7.8,1.6],[-4.6,2.6]])bx(W,0x9c7a4f,x,.06,z,1.4,.12,1.4,25)
 // truck (engine warm)
 const truck=grp(W,10,0,1.2,30);truck.rotation.y=-pi/2
 bx(truck,0xd9cdb3,0,1.85,-1.2,2.4,2.6,5);const cab=grp(truck,0,0,2.3,34);bx(cab,0xc8642a,0,1.55,0,2.4,2,1.8);add(cab,new T.BoxGeometry(2.1,.8,.05),std(0x1c2a2e,{metalness:.6,roughness:.15}),0,2,.91,30)
 const engine=bx(cab,0x2f2f2f,0,.75,.6,2.2,.5,.7,68)
 for(const [x,z] of [[-1.15,1.9],[1.15,1.9],[-1.15,-2.3],[1.15,-2.3],[-1.15,-.6],[1.15,-.6]]){const w=cy(truck,0x161616,x,.48,z,.48,.36,38);w.rotation.z=pi/2}
 collide(truck,'truck')
 // loading bay + conveyor + UR5e arm
 const bay=grp(W,-11.6,0,7,25);bx(bay,0xc7c1b2,0,.08,0,6.4,.16,5)
 const conv=grp(bay,2.2,0,0,28);bx(conv,0x2b302e,0,.5,0,4.2,.12,1.1);for(let i=-2;i<=2;i+=.35)cy(conv,0x8b9391,i,.58,0,.05,1.05,28).rotation.x=pi/2;for(const x of [-1.9,1.9])for(const z of [-.45,.45])bx(conv,0x3a3f3d,x,.25,z,.08,.5,.08)
 const station=grp(bay,0,.16,0,28);cy(station,0x6f7373,0,.1,0,.9,.2,26)
 const robotArm=buildArm(0,0xb23322,station)
 const payload=grp(robotArm.wrist,0,-.55,0,26);bx(payload,0xb57a43,0,0,0,.42,.31,.38,26)
 const armParts=robotArm.parts
 armParts.forEach((p,k)=>p.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.userData.motor=k}}))
 station.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 const armBox=grp(bay,0,0,0);armBox.userData.virtual=true
 colliders.push({obj:station,tag:'arm',box:new T.Box3(new V(-12.9,0,5.9),new V(-10.4,2.4,8.1))})
 // people
 function human(shirt,pants,skin=0x9a6a4c,cap){
  const g=grp(W,0,0,0,32),body=grp(g)
  const torso=bx(body,shirt,0,1.2,0,.44,.62,.25,31);const head=add(body,new T.SphereGeometry(.13,20,14),std(skin),0,1.66,0,36)
  if(cap)bx(body,cap,0,1.79,0,.27,.07,.29,30)
  const legs=[-.11,.11].map(x=>{const h=grp(body,x,.92,0,30);bx(h,pants,0,-.45,0,.15,.9,.17,30);return h})
  const arms=[-.29,.29].map(x=>{const h=grp(body,x,1.47,0,33);bx(h,shirt,0,-.3,0,.1,.6,.11,32);add(h,new T.SphereGeometry(.055,10,8),std(skin),0,-.63,0,34);return h})
  g.userData.legs=legs;g.userData.arms=arms;g.userData.phase=0;g.userData.target=null;g.userData.speed=1.3;return g
 }
 const person=human(0x7a2e2e,0x2d3440);person.position.set(-2.2,0,-1.2)
 const officer=human(0x8a7550,0x6f5e40,0x8d5f44,0x3b2a1e);officer.position.set(4.3,0,-8.4);officer.rotation.y=pi*.85;officer.userData.speed=1.1
 const ring=add(W,new T.RingGeometry(.5,.62,40),new T.MeshBasicMaterial({color:0xe2a12a,transparent:true,opacity:.9,side:T.DoubleSide}),0,.02,0);ring.rotation.x=-pi/2;ring.visible=false;ring.castShadow=false
 const bag=bx(W,0x26282a,-2.9,.3,-1.6,.42,.6,.24,25);bag.userData.label='bag'
 const lowBox=bx(W,0x3d6b5c,3,.15,-4,.62,.3,.42,23)
 // patrol robot
 const robot=grp(W,-8,0,-4,30)
 bx(robot,0x23282c,0,.28,0,1,.32,.8);bx(robot,0xb93822,0,.46,0,1.04,.17,.84,34);bx(robot,0xe9e4d5,0,.59,0,.92,.1,.72)
 for(const x of [-.32,.32])for(const z of [-.4,.4])cy(robot,0x111,x,.17,z,.16,.1,40).rotation.x=pi/2
 cy(robot,0x969ea1,0,.85,0,.05,.5,30);const puck=cy(robot,0x23282c,0,1.12,0,.13,.12,46);const camBox=bx(robot,0x23282c,.42,.75,0,.1,.12,.22,40);camBox.userData.motor=-1
 const beacon=cy(robot,0xffb020,0,1.24,0,.05,.06,30,{emissive:0x000000})
 const rob={x:-8,dir:1,v:0,yaw:0,turning:0,stopped:false,bumped:false}
 // points
 const NAZ=360,NCH=16,PTS=NAZ*NCH,pgeo=new T.BufferGeometry(),ppos=new Float32Array(PTS*3).fill(-999),pcol=new Float32Array(PTS*3)
 pgeo.setAttribute('position',new T.BufferAttribute(ppos,3));pgeo.setAttribute('color',new T.BufferAttribute(pcol,3))
 const points=new T.Points(pgeo,new T.PointsMaterial({size:mobile?.07:.055,vertexColors:true,sizeAttenuation:true,depthWrite:false}));points.frustumCulled=false;scene.add(points)
 const beamGeo=new T.BufferGeometry().setFromPoints([new V(),new V()]),beam=new T.Line(beamGeo,new T.LineBasicMaterial({color:0xff4a22,transparent:true,opacity:.85}));beam.frustumCulled=false;scene.add(beam)

 // ---------- materials per lens ----------
 meshes.length=0;scene.traverse(o=>{if(o.isMesh&&o!==ring){o.userData.base=o.material;meshes.push(o)}})
 const tempOf=o=>{let t=null;for(let x=o;x&&t==null;x=x.parent)t=x.userData.temp;return t==null?24:t}
 const depthMat=new T.ShaderMaterial({vertexShader:'varying float z;void main(){vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float z;void main(){float f=clamp((z-.5)/26.,0.,1.);vec3 n=vec3(1.,.86,.3),m=vec3(.55,.62,.36),fa=vec3(.06,.14,.28);vec3 c=f<.45?mix(n,m,f/.45):mix(m,fa,(f-.45)/.55);gl_FragColor=vec4(c,1.);}'})
 const darkMat=new T.MeshBasicMaterial({color:0x0b0f0e})
 const xrayGhost=new T.MeshBasicMaterial({color:0x4a5c56,transparent:true,opacity:.22,depthWrite:false})
 const xrayArm=new T.MeshBasicMaterial({color:0xf0e6cf,wireframe:true,transparent:true,opacity:.5})
 const twinMat=new T.MeshBasicMaterial({color:0x27465c,wireframe:true}),twinFlat=new T.MeshBasicMaterial({color:0xdcd5c2})
 const thermalMats=new Map()
 function thermalColor(o){
  let t=tempOf(o)
  if(o.userData.motor!=null&&o.userData.motor>=0)t=motorTemp[o.userData.motor]
  if(o===o.userData.base&&0){}
  if(lamps.some(l=>l.bulb===o||l.head===o))t=night?62:24
  if(o.userData.ground)t=night?16:26
  if(o.parent===engine.parent&&o===engine)t=engineOn?68:30
  return iron(tn(t))
 }
 function applyLens(L_){
  scene.overrideMaterial=null;points.visible=false;beam.visible=false
  scene.background=night?BG_N:BG_D;scene.fog=night?FOG_N:FOG_D
  if(L_==='depth'){scene.overrideMaterial=depthMat;scene.background=new T.Color(0x07111f);scene.fog=null}
  if(L_==='lidar'){scene.overrideMaterial=darkMat;scene.background=new T.Color(0x050807);scene.fog=null;points.visible=true;beam.visible=SCEN[sc].kind==='patrol'}
  if(L_==='fusion'){points.visible=true;beam.visible=true}
  const thermal=L_==='thermal'
  if(thermal){scene.background=iron(tn(night?8:14));scene.fog=null}
  if(L_==='twin'){scene.background=new T.Color(0xe9e3d1);scene.fog=null}
  if(L_==='xray'){scene.background=new T.Color(0x0e1513);scene.fog=null}
  for(const m of meshes){
   if(thermal){let tm=thermalMats.get(m);if(!tm){tm=new T.MeshBasicMaterial();thermalMats.set(m,tm)}tm.color.copy(thermalColor(m));m.material=tm}
   else if(L_==='xray')m.material=armParts.some(p=>isChild(m,p))||isChild(m,station)?xrayArm:xrayGhost
   else if(L_==='twin')m.material=isChild(m,station)?twinMat:twinFlat
   else m.material=m.userData.base
  }
  const exposure={eye:night?.2:1,cam:night?.62:1.05,detect:night?.62:1.05,fusion:night?.62:1.05}[L_]
  r.toneMappingExposure=exposure??1
  hemi.intensity=night?.08:1;sun.intensity=night?0:2.6
  for(const l of lamps){l.pl.intensity=night?(L_==='eye'?26:34):0;l.bulb.userData.base.emissive.setHex(night?0xffd9a0:0)}
 }
 const BG_D=new T.Color(0xdcdcd2),BG_N=new T.Color(0x0a0e14),FOG_D=new T.Fog(0xdcdcd2,30,90),FOG_N=new T.Fog(0x0a0e14,30,90)
 const isChild=(o,p)=>{for(let x=o;x;x=x.parent)if(x===p)return true;return false}

 // ---------- camera control ----------
 const cv={target:new V(),yaw:0,pitch:.4,dist:12},cvGoal={target:new V(),yaw:0,pitch:.4,dist:12}
 function aim(k){const s=SCEN[k];cvGoal.target.set(...s.target);cvGoal.yaw=s.yaw;cvGoal.pitch=s.pitch;cvGoal.dist=s.dist}
 let drag=null,moved=0
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];moved=0;canvas.setPointerCapture(e.pointerId)})
 canvas.addEventListener('pointermove',e=>{
  if(drag){const dx=e.clientX-drag[0],dy=e.clientY-drag[1];moved+=abs(dx)+abs(dy);if(!pov){cvGoal.yaw-=dx*.006;cvGoal.pitch=clamp(cvGoal.pitch+dy*.004,.05,1.35)}drag=[e.clientX,e.clientY]}
  hover(e)
 })
 canvas.addEventListener('pointerup',e=>{if(drag&&moved<6)click(e);drag=null})
 canvas.addEventListener('wheel',e=>{e.preventDefault();cvGoal.dist=clamp(cvGoal.dist*(1+e.deltaY*.0012),3,40)},{passive:false})
 const ray=new T.Raycaster(),ndc=new T.Vector2()
 function pick(e,objs){const b=canvas.getBoundingClientRect();ndc.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(ndc,cam);return ray.intersectObjects(objs,true)[0]}
 function click(e){
  if(SCEN[sc].kind!=='patrol')return
  const h=pick(e,[ground]);if(!h)return
  const p=h.point;p.x=clamp(p.x,-18,18);p.z=clamp(p.z,-11,10)
  person.userData.target=p.clone();person.visible=true;sfx.play('tick');tip(L('Person walking to the point you tapped.','आपने जहाँ टैप किया, व्यक्ति वहाँ जा रहा है।'))
 }
 let hoverT=0
 function hover(e){
  const now=performance.now();if(now-hoverT<90)return;hoverT=now
  const showTemp=(eye?'eye':devLens)==='thermal'||(compare&&devLens==='thermal')
  const el=$('vl-temp');if(!showTemp){el.hidden=true;return}
  const h=pick(e,meshes);if(!h){el.hidden=true;return}
  const o=h.object;let t=tempOf(o);if(o.userData.motor>=0&&o.userData.motor!=null)t=motorTemp[o.userData.motor];if(o.userData.ground)t=night?16:26;if(o===engine)t=engineOn?68:30
  const b=$('vl-stage').getBoundingClientRect();el.hidden=false;el.style.left=(e.clientX-b.left+14)+'px';el.style.top=(e.clientY-b.top-10)+'px';el.textContent=t.toFixed(1)+' °C'
 }

 // ---------- simulation state ----------
 let monT=0,engineOn=true,clock=0,last=performance.now(),raf=0,azCursor=0,bagState='held',bagTimer=0,officerTask=null,cross=false
 const motorTemp=[30,31,33,32,31],vibHist=[],tempHist=[];let vib=1.6,fault=false,faultAt=0,armT=0,power=0
 const scanFront={d:99,tag:null,tmp:99,tagTmp:null}
 const box3=new T.Box3(),tmpV=new V(),origin=new V(),dirV=new V(),rayT=new T.Ray()
 function updateColliders(){for(const c of colliders)if(c.tag==='person'||c.tag==='officer'||c.tag==='bag'||c.tag==='low')c.box.setFromObject(c.obj)}
 colliders.push({obj:person,tag:'person',box:new T.Box3()},{obj:officer,tag:'officer',box:new T.Box3()},{obj:bag,tag:'bag',box:new T.Box3()},{obj:lowBox,tag:'low',box:new T.Box3()})
 const robotFwd=()=>new V(cos(rob.yaw),0,-sin(rob.yaw))
 function lidarStep(n){
  // spinning multi-channel LiDAR on the robot mast: analytic ground + box hits
  puck.getWorldPosition(origin)
  const chans=lidar3d?NCH:1
  for(let s=0;s<n;s++){
   const az=azCursor;azCursor=(azCursor+1)%NAZ
   for(let ch=0;ch<NCH;ch++){
    const idx=(az*NCH+ch)*3
    if(ch>=chans){ppos[idx+1]=-999;continue}
    const el=chans===1?0:(-15+ch*(25/15))*pi/180,a=az*pi/180+rob.yaw
    dirV.set(cos(el)*cos(a),sin(el),-cos(el)*sin(a));rayT.set(origin,dirV)
    let best=dirV.y<-1e-4?-origin.y/dirV.y:30,tag='ground'
    if(best>30){best=30;tag=null}
    for(const c of colliders){if(!c.obj.visible)continue;const hit=rayT.intersectBox(c.box,tmpV);if(hit){const d=hit.distanceTo(origin);if(d<best){best=d;tag=c.tag}}}
    if(!tag){ppos[idx+1]=-999;continue}
    ppos[idx]=origin.x+dirV.x*best;ppos[idx+1]=origin.y+dirV.y*best;ppos[idx+2]=origin.z+dirV.z*best
    const col=iron(.95-clamp(best/22,0,.85),tmpCol);pcol[idx]=col.r;pcol[idx+1]=col.g;pcol[idx+2]=col.b
    const rel=((az+540)%360)-180
    if(tag!=='ground'&&abs(rel)<22&&best<scanFront.tmp){scanFront.tmp=best;scanFront.tagTmp=tag}
    if(az===0){scanFront.d=scanFront.tmp;scanFront.tag=scanFront.tagTmp;scanFront.tmp=99;scanFront.tagTmp=null}
    if(ch===(chans===1?0:9)&&az===((azCursor+NAZ-1)%NAZ)){const bp=beamGeo.attributes.position;bp.setXYZ(0,origin.x,origin.y,origin.z);bp.setXYZ(1,ppos[idx],ppos[idx+1],ppos[idx+2]);bp.needsUpdate=true}
   }
  }
  pgeo.attributes.position.needsUpdate=true;pgeo.attributes.color.needsUpdate=true
 }
 const tmpCol=new T.Color()
 function depthFront(){
  // forward depth camera at 0.75 m, 70° x 50° view, 0.3–8 m
  camBox.getWorldPosition(origin);let best=99,tag=null
  for(let i=-3;i<=3;i++)for(let j=-3;j<=1;j++){const a=rob.yaw+i*.18,el=j*.14;dirV.set(cos(el)*cos(a),sin(el),-cos(el)*sin(a));rayT.set(origin,dirV);for(const c of colliders){if(!c.obj.visible)continue;const hit=rayT.intersectBox(c.box,tmpV);if(hit){const d=hit.distanceTo(origin);if(d<best&&d<8){best=d;tag=c.tag}}}}
  return {d:best,tag}
 }
 function seen(obj,fov=.62,range=22){robot.getWorldPosition(origin);obj.getWorldPosition(tmpV);const dx=tmpV.x-origin.x,dz=tmpV.z-origin.z,d=hypot(dx,dz),ang=Math.atan2(-dz,dx)-rob.yaw,ra=((ang+3*pi)%(2*pi))-pi;return {in:abs(ra)<fov&&d<range,d}}

 // ---------- decision engine ----------
 let decision={lvl:'go'},lastKey='',log=[]
 function evaluate(){
  const s=SCEN[sc],R={inputs:[],fusion:null,dec:null,chain:0}
  if(s.kind==='patrol'){
   const light=night?.34:.94
   const pv=person.visible?seen(person):{in:false,d:99}
   const dep=sensorsOn.depth?depthFront():{d:99,tag:null}
   const lid=sensorsOn.lidar?{d:scanFront.d,tag:scanFront.tag}:{d:99,tag:null}
   const camConf=sensorsOn.cam&&pv.in?clamp(light*(1-pv.d/30),0,1):0
   const thConf=sensorsOn.thermal&&pv.in?clamp(.96*(1-pv.d/45),0,1):0
   const shape=sensorsOn.lidar&&lid.tag==='person'?.82:sensorsOn.lidar&&pv.in&&lidar3d&&pv.d<14?.7:0
   const fused=.45*camConf+.35*thConf+.2*shape
   const obst=min(dep.d,lid.d)
   R.inputs=[
    {id:'cam',n:L('RGB camera','RGB कैमरा'),v:pv.in?L('person ','व्यक्ति ')+Math.round(camConf*100)+'%':L('no person','कोई व्यक्ति नहीं'),c:camConf,note:night?L('low light — grainy','कम रोशनी — धुंधला'):L('clear daylight','साफ़ रोशनी')},
    {id:'thermal',n:L('Thermal','थर्मल'),v:pv.in?'36.4 °C · '+Math.round(thConf*100)+'%':L('no warm body','कोई गर्म शरीर नहीं'),c:thConf,note:L('works in the dark','अँधेरे में भी'),},
    {id:'lidar',n:lidar3d?'LiDAR 3D':'LiDAR 2D',v:lid.d<30?lid.d.toFixed(2)+' m · '+tagName(lid.tag):L('clear','साफ़'),c:lid.d<30?1-lid.d/30:0,note:lidar3d?L('16 layers','16 परतें'):L('one plane at 1.1 m','1.1 मी पर एक तल')},
    {id:'depth',n:L('Depth camera','डेप्थ कैमरा'),v:dep.d<8?dep.d.toFixed(2)+' m':L('> 8 m','8 मी से दूर'),c:dep.d<8?1-dep.d/8:0,note:L('range 0.3–8 m','सीमा 0.3–8 मी')}
   ]
   R.fusion={label:L('Person ahead?','सामने व्यक्ति?'),score:fused,formula:`0.45×${camConf.toFixed(2)} + 0.35×${thConf.toFixed(2)} + 0.20×${shape.toFixed(2)}`}
   if(sc===1){
    const near=person.visible&&person.position.distanceTo(bag.position)<2.5
    const bagConf=sensorsOn.cam?(night?.41:.88):0
    R.inputs.unshift({id:'ai',n:L('AI detector','AI डिटेक्टर'),v:'bag '+Math.round(bagConf*100)+'% · '+(near?L('owner near','मालिक पास'):L('no owner','मालिक नहीं')),c:bagConf,note:L('filter ','फ़िल्टर ')+Math.round(threshold*100)+'%'})
    R.fusion={label:L('Unattended object','लावारिस वस्तु'),score:bagConf>=threshold&&!near?clamp(bagTimer/10,0,1):0,formula:L('bag ≥ filter AND no person within 2.5 m for 10 s','बैग ≥ फ़िल्टर और 10 सेकंड तक 2.5 मी में कोई नहीं')}
    if(bagConf<threshold)R.dec={lvl:'go',t:L('Bag not reported','बैग रिपोर्ट नहीं हुआ'),why:L('Detector confidence is below your filter. Lower the filter or add light.','भरोसा आपके फ़िल्टर से कम है। फ़िल्टर घटाएँ या रोशनी बढ़ाएँ।')}
    else if(near)R.dec={lvl:'go',t:L('Bag with owner','बैग मालिक के पास'),why:L('A person is within 2.5 m of the bag.','बैग के 2.5 मी के अंदर व्यक्ति है।')}
    else if(bagTimer<10)R.dec={lvl:'slow',t:L('Watching bag · ','बैग पर नज़र · ')+bagTimer.toFixed(0)+' s',why:L('Alone, but not yet 10 s. Robot keeps watching.','अकेला है, पर 10 सेकंड नहीं हुए।')}
    else{R.dec={lvl:'alert',t:L('Unattended bag → CISF control room','लावारिस बैग → CISF नियंत्रण कक्ष'),why:L('Robot reports only. A CISF officer walks over to verify — the human decides.','रोबोट सिर्फ़ सूचना देता है। CISF अधिकारी जाकर जाँचते हैं — फ़ैसला इंसान का।')};R.chain=officerTask==='done'?4:3}
    if(R.chain<3&&R.dec.lvl==='slow')R.chain=2;else if(R.chain<2)R.chain=1
   }else{
    if(rob.bumped)R.dec={lvl:'stop',t:L('BUMP — collision','टक्कर हुई'),why:L('No sensor saw the low box. A 2D LiDAR at 1.1 m passes over a 0.3 m object. Turn on 3D LiDAR or the depth camera, then reset.','किसी सेंसर ने नीचा डिब्बा नहीं देखा। 1.1 मी का 2D LiDAR 0.3 मी वस्तु के ऊपर से निकलता है। 3D LiDAR या डेप्थ कैमरा चालू करें, फिर रीसेट करें।')}
    else if(obst<1.3)R.dec={lvl:'stop',t:L('STOP · obstacle ','रुको · बाधा ')+obst.toFixed(2)+' m',why:(dep.d<lid.d?L('Depth camera','डेप्थ कैमरा'):'LiDAR')+L(' measured an object inside the 1.3 m safety zone.',' ने 1.3 मी सुरक्षा क्षेत्र में वस्तु मापी।')}
    else if(fused>.55&&pv.d<6)R.dec={lvl:'alert',t:L('STOP · hold 2 m · notify CISF','रुको · 2 मी दूरी · CISF को सूचना'),why:L('Fusion is confident a person is in the lane. Robot never approaches people — the control room decides.','फ्यूज़न को भरोसा है कि लेन में व्यक्ति है। रोबोट लोगों के पास नहीं जाता — फ़ैसला नियंत्रण कक्ष का।')}
    else if(fused>.55)R.dec={lvl:'slow',t:L('SLOW · person at ','धीमे · व्यक्ति ')+pv.d.toFixed(1)+' m',why:L('Person detected ahead but outside the stop zone.','आगे व्यक्ति है पर रुकने के क्षेत्र से बाहर।')}
    else if(obst<3.5)R.dec={lvl:'slow',t:L('SLOW · object ahead','धीमे · आगे वस्तु'),why:L('Something within 3.5 m. Reduce speed until the path is clear.','3.5 मी में कुछ है। रास्ता साफ़ होने तक गति कम।')}
    else R.dec={lvl:'go',t:L('CONTINUE patrol','गश्त जारी'),why:night&&pv.in&&!sensorsOn.thermal?L('Camera alone is unsure in the dark. Turn thermal back on.','अँधेरे में अकेला कैमरा पक्का नहीं। थर्मल चालू करें।'):L('Path clear on every active sensor.','सभी चालू सेंसर पर रास्ता साफ़।')}
    R.chain=R.dec.lvl==='alert'?3:fused>.3||obst<3.5?2:1
   }
  }else{
   const angles=armParts.slice(1,4).map(p=>Math.round((p.rotation.z||p.rotation.y)*57.3))
   const torque=(4+load*2.1)*speedLvl/3
   R.inputs=[
    {id:'enc',n:L('Joint encoders','जोड़ एन्कोडर'),v:angles.map(a=>a+'°').join(' · '),c:1,note:L('shoulder · elbow · wrist','कंधा · कोहनी · कलाई')},
    {id:'torque',n:L('Motor current','मोटर करंट'),v:torque.toFixed(1)+' A · '+Math.round(power)+' W',c:clamp(power/240,0,1),note:L('18×kg + 20×speed','18×किलो + 20×गति')},
    {id:'thermal',n:L('Motor temp','मोटर तापमान'),v:max(...motorTemp).toFixed(1)+' °C',c:clamp((max(...motorTemp)-25)/55,0,1),note:L('hottest joint','सबसे गर्म जोड़')},
    {id:'vib',n:L('Vibration','कंपन'),v:vib.toFixed(1)+' mm/s',c:clamp(vib/8,0,1),note:L('limit 4 mm/s','सीमा 4 mm/s')}
   ]
   const mt=max(...motorTemp)
   R.fusion={label:L('Machine health','मशीन स्वास्थ्य'),score:clamp(1-max((mt-40)/40,(vib-2)/6,(power-150)/120,0),0,1),formula:L('worst of temperature, vibration, power','तापमान, कंपन, पावर में सबसे खराब')}
   if(sc===3)R.dec={lvl:'go',t:L('Pick & place running','उठाना-रखना जारी'),why:L('Encoders confirm each joint reached its target angle.','एन्कोडर बताते हैं हर जोड़ सही कोण पर पहुँचा।')}
   if(mt>70&&sensorsOn.thermal)R.dec={lvl:'stop',t:L('STOP arm · motor too hot','बाँह रोको · मोटर बहुत गर्म'),why:L('Hottest joint above 70 °C. Maintenance must inspect.','सबसे गर्म जोड़ 70 °C से ऊपर। मेंटेनेंस जाँचे।')}
   else if(vib>4&&sensorsOn.vib)R.dec={lvl:'slow',t:L('Schedule inspection · vibration high','जाँच तय करें · कंपन ज़्यादा'),why:fault?L('Vibration rose first; temperature follows later. Timing hints at wear, it does not prove the cause.','पहले कंपन बढ़ा, बाद में तापमान। समय संकेत देता है, कारण साबित नहीं करता।'):L('Above 4 mm/s.','4 mm/s से ऊपर।')}
   else if(power>180)R.dec={lvl:'slow',t:L('Reduce speed · over 180 W','गति घटाएँ · 180 W से ऊपर'),why:L('The digital twin predicts too much power for this load.','डिजिटल ट्विन इस भार पर ज़्यादा पावर बताता है।')}
   else if(!R.dec)R.dec={lvl:'go',t:L('Normal operation','सामान्य संचालन'),why:L('All machine readings inside limits.','सभी रीडिंग सीमा में।')}
   R.chain=R.dec.lvl==='go'?1:2
  }
  return R
 }
 const tagName=t=>({person:L('person','व्यक्ति'),officer:L('officer','अधिकारी'),crate:L('crate','डिब्बा'),truck:L('truck','ट्रक'),fence:L('fence','बाड़'),booth:L('booth','बूथ'),bag:L('bag','बैग'),low:L('low box','नीचा डिब्बा'),arm:L('arm','बाँह'),ground:L('ground','ज़मीन')})[t]||'—'

 // ---------- UI: lenses, tools, monitor ----------
 function lensList(){const k=SCEN[sc].kind;return k==='patrol'?['cam','depth','lidar','thermal','detect','fusion']:['cam','xray','twin','thermal']}
 function renderDock(){
  $('vl-lenses').innerHTML=lensList().map(l=>`<button data-lens="${l}" class="${!eye&&devLens===l?'pick':''}"><i class="lz ${l}"></i>${LENSES[l][0]}</button>`).join('')
  qsa('[data-lens]').forEach(b=>b.onclick=()=>{setLens(b.dataset.lens,false)})
  const k=SCEN[sc].kind,T_=[]
  T_.push(`<button data-t="compare" class="${compare?'pick':''}">${L('Compare split','तुलना')}</button>`)
  T_.push(`<button data-t="pov" class="${pov?'pick':''}">${k==='patrol'?L("Robot's eye","रोबोट की आँख"):L('Inspection cam','निरीक्षण कैमरा')}</button>`)
  if(k==='patrol')T_.push(`<button data-t="night" class="${night?'pick':''}">${night?L('Night','रात'):L('Day','दिन')}</button>`)
  if(sc===0)T_.push(`<button data-t="low" class="${lowBox.visible?'pick':''}">${L('Low box','नीचा डिब्बा')}</button><button data-t="l3d" class="${lidar3d?'pick':''}">LiDAR ${lidar3d?'3D':'2D'}</button><button data-t="reset">${L('Reset robot','रोबोट रीसेट')}</button>`)
  if(sc===1)T_.push(`<button data-t="leave">${bagState==='held'?L('Person leaves bag','व्यक्ति बैग छोड़े'):L('Owner returns','मालिक लौटे')}</button><label class="vl-sl">${L('Filter','फ़िल्टर')} <input type="range" min="0.2" max="0.95" step="0.05" value="${threshold}" data-t="thr"><b>${Math.round(threshold*100)}%</b></label>`)
  if(sc===2)T_.push(`<button data-t="cross">${L('Send person across','व्यक्ति को पार कराएँ')}</button><label class="vl-sl">${L('Speed','गति')} <input type="range" min="0.4" max="1.6" step="0.1" value="${rob.max||1}" data-t="rspeed"><b>${(rob.max||1).toFixed(1)} m/s</b></label>`)
  if(sc===4)T_.push(`<label class="vl-sl">${L('Load','भार')} <input type="range" min="1" max="6" step="1" value="${load}" data-t="load"><b>${load} kg</b></label><label class="vl-sl">${L('Speed','गति')} <input type="range" min="1" max="8" step="1" value="${speedLvl}" data-t="speed"><b>${speedLvl}</b></label>`)
  if(sc===5)T_.push(`<button data-t="fault" class="${fault?'pick':''}">${fault?L('Fault active','ख़राबी चालू'):L('Inject bearing wear','बेयरिंग ख़राबी डालें')}</button><button data-t="repair">${L('Repair','मरम्मत')}</button>`)
  $('vl-tools').innerHTML=T_.join('')
  qsa('[data-t]').forEach(b=>{const t=b.dataset.t;(b.tagName==='INPUT'?b:b).addEventListener(b.tagName==='INPUT'?'input':'click',()=>tool(t,b))})
 }
 function tool(t,b){
  if(b.tagName!=='INPUT')sfx.play('toggle')
  if(t==='compare'){compare=!compare;tip(compare?L('Left: what your eyes see. Right: what the device sees. Drag the divider.','बाएँ: आपकी आँख। दाएँ: डिवाइस। बीच की रेखा खींचें।'):'')}
  if(t==='pov'){pov=!pov}
  if(t==='night'){night=!night;tip(night?L('Night: your eye and the RGB camera struggle. Try thermal and LiDAR.','रात: आँख और RGB कैमरा कमज़ोर। थर्मल और LiDAR आज़माएँ।'):'')}
  if(t==='low'){lowBox.visible=!lowBox.visible}
  if(t==='l3d'){lidar3d=!lidar3d;ppos.fill(-999);tip(lidar3d?L('3D LiDAR: 16 layers from −15° to +10°.','3D LiDAR: 16 परतें।'):L('2D LiDAR: one flat plane at 1.1 m — watch the low box.','2D LiDAR: 1.1 मी पर एक तल — नीचे डिब्बे को देखें।'))}
  if(t==='reset'){rob.x=-8;rob.dir=1;rob.yaw=0;rob.v=0;rob.bumped=false;rob.turning=0}
  if(t==='leave'){if(bagState==='held'){bagState='left';person.userData.target=new V(-14,0,7.5);bagTimer=0;officerTask=null}else{bagState='held';person.visible=true;person.userData.target=new V(-2.3,0,-1.1);bagTimer=0;officerTask='return'}}
  if(t==='thr'){threshold=+b.value;b.nextElementSibling.textContent=Math.round(threshold*100)+'%';return}
  if(t==='cross'){person.visible=true;const px=clamp(rob.x+rob.dir*7,-9,9);person.position.set(px,0,-9.5);person.userData.target=new V(px,0,2);cross=true}
  if(t==='rspeed'){rob.max=+b.value;b.nextElementSibling.textContent=rob.max.toFixed(1)+' m/s';return}
  if(t==='load'){load=+b.value;b.nextElementSibling.textContent=load+' kg';return}
  if(t==='speed'){speedLvl=+b.value;b.nextElementSibling.textContent=speedLvl;return}
  if(t==='fault'){fault=true;faultAt=clock;vibHist.length=tempHist.length=0}
  if(t==='repair'){fault=false;vib=1.6;motorTemp.fill(31)}
  renderDock();applyLensState()
 }
 function setLens(l,silent){devLens=l;if(eye){flip(false);return}shutter(()=>{applyLensState();renderDock()});if(!silent)sfx.play('select')}
 function applyLensState(){
  lens=eye?'eye':devLens
  $('vl-split').hidden=!compare
  $('vl-tagl').textContent=compare?LENSES.eye[0]:'';$('vl-tagr').textContent=compare?(SCEN[sc].kind==='arm'&&devLens==='twin'?L('Digital twin (software model)','डिजिटल ट्विन (सॉफ़्टवेयर मॉडल)'):LENSES[devLens][0]):(eye?LENSES.eye[0]:LENSES[devLens][0])
  $('vl-tagl').hidden=!compare
  $('vl-lever').setAttribute('aria-pressed',String(!eye));$('vl-lever').classList.toggle('on',!eye)
 }
 function shutter(mid){const s=$('vl-shutter');s.classList.remove('go');void s.offsetWidth;s.classList.add('go');setTimeout(mid,170)}
 function flip(toEye){
  const lv=$('vl-lever');lv.classList.remove('press');void lv.offsetWidth;lv.classList.add('press')
  setTimeout(()=>{sfx.play('toggle');eye=toEye;if(eye)compare=false;shutter(()=>{applyLensState();renderDock()})},260)
 }
 $('vl-lever').onclick=()=>flip(!eye)
 function renderMonitor(R){
  const lv=R.dec.lvl,cls={go:'go',slow:'slow',stop:'stop',alert:'alert'}[lv]
  const kind=SCEN[sc].kind
  const chain=kind==='patrol'?[L('Robot senses','रोबोट महसूस करता है'),L('Fusion flags','फ्यूज़न संकेत देता है'),L('Alert → CISF control room','अलर्ट → CISF नियंत्रण कक्ष'),L('CISF officer verifies & decides','CISF अधिकारी जाँचकर फ़ैसला लेते हैं')]:[L('Sensors log','सेंसर दर्ज करते हैं'),L('Health check flags','स्वास्थ्य जाँच संकेत'),L('Maintenance team acts','मेंटेनेंस टीम काम करती है'),L('CISF only for intrusion / fire','CISF सिर्फ़ घुसपैठ / आग पर')]
  $('vl-mon').innerHTML=`<header><small>${L('Decision monitor','निर्णय मॉनिटर')}</small><span class="clk">T+${clock.toFixed(1)} s</span></header>
  <div class="vl-sens">${R.inputs.map(s=>`<div class="sen ${sensorsOn[s.id]===false?'off':''}"><button class="pw" data-sen="${s.id}" title="${L('Turn sensor on/off','सेंसर चालू/बंद')}" aria-pressed="${sensorsOn[s.id]!==false}"></button><div class="nm"><b>${esc(s.n)}</b><span>${esc(s.note||'')}</span></div><div class="val">${esc(sensorsOn[s.id]===false?L('OFF','बंद'):s.v)}</div><i class="bar"><i style="width:${Math.round((sensorsOn[s.id]===false?0:s.c)*100)}%"></i></i></div>`).join('')}</div>
  <div class="vl-flow" aria-hidden="true">${R.inputs.map(s=>`<i class="${sensorsOn[s.id]===false?'off':''}"></i>`).join('')}</div>
  <div class="vl-fuse"><small>${L('Fusion','फ्यूज़न')} · ${esc(R.fusion.label)}</small><div class="meter"><i style="width:${Math.round(R.fusion.score*100)}%"></i><b>${Math.round(R.fusion.score*100)}%</b></div><code>${esc(R.fusion.formula)}</code></div>
  <div class="vl-dec ${cls}"><small>${L('Decision','निर्णय')}</small><b>${esc(R.dec.t)}</b><p>${esc(R.dec.why)}</p></div>
  ${sc===5?'<canvas id="vl-spark" width="560" height="120"></canvas>':''}
  <ol class="vl-log">${log.slice(-5).reverse().map(x=>`<li><span>T+${x.t}s</span>${esc(x.m)}</li>`).join('')}</ol>
  <section class="vl-cisf"><small>${kind==='patrol'?L('Role of CISF','CISF की भूमिका'):L('Who acts?','कौन कार्रवाई करता है?')}</small>
  <p>${kind==='patrol'?L('CISF (Central Industrial Security Force) guards airports, metro networks, seaports, power plants and other critical sites. Robots and sensors help watch large areas day and night; they report. The CISF officer verifies and decides.','CISF (केंद्रीय औद्योगिक सुरक्षा बल) हवाई अड्डों, मेट्रो, बंदरगाहों, बिजली संयंत्रों और अन्य महत्वपूर्ण स्थानों की सुरक्षा करता है। रोबोट और सेंसर दिन-रात बड़े क्षेत्र पर नज़र रखते हैं और सूचना देते हैं। जाँच और फ़ैसला CISF अधिकारी का।'):L('In a CISF-guarded plant the arm’s faults go to maintenance engineers. Security alerts (intrusion, fire) go to CISF.','CISF सुरक्षा वाले संयंत्र में बाँह की ख़राबी मेंटेनेंस इंजीनियर को जाती है। सुरक्षा अलर्ट (घुसपैठ, आग) CISF को।')}</p>
  <ol class="chain">${chain.map((c,k)=>`<li class="${k<R.chain?'on':''} ${k===R.chain-1?'now':''}"><i>${k+1}</i>${esc(c)}</li>`).join('')}</ol></section>`
  if(sc===5)spark()
 }
 $('vl-mon').addEventListener('click',e=>{const b=e.target.closest('[data-sen]');if(!b)return;const id=b.dataset.sen;sensorsOn[id]=sensorsOn[id]===false;sfx.play('toggle');monT=0})
 function spark(){const c=$('vl-spark');if(!c)return;const g=c.getContext('2d');g.clearRect(0,0,560,120);g.strokeStyle='#3a3226';g.lineWidth=1;g.beginPath();g.moveTo(0,120-4/8*110);g.lineTo(560,120-4/8*110);g.setLineDash([4,4]);g.stroke();g.setLineDash([])
  for(const [arr,col,maxv] of [[vibHist,'#e0573a',8],[tempHist,'#f2b33d',90]]){g.strokeStyle=col;g.lineWidth=2.5;g.beginPath();arr.forEach((v,i)=>g.lineTo(i/(119)*560,118-v/maxv*110));g.stroke()}
  g.fillStyle='#e0573a';g.font='600 18px sans-serif';g.fillText(L('vibration','कंपन'),8,20);g.fillStyle='#f2b33d';g.fillText(L('temperature','तापमान'),120,20)}
 let tipT=0
 function tip(t){const el=$('vl-tip');el.textContent=t;el.classList.toggle('on',!!t);clearTimeout(tipT);if(t)tipT=setTimeout(()=>el.classList.remove('on'),5200)}

 // scenario switching
 function setScenario(k,first){
  sc=k;const s=SCEN[k];devLens=s.lens;night=false;eye=false;compare=!!s.compare;pov=false;aim(k);if(first){cv.target.copy(cvGoal.target);cv.yaw=cvGoal.yaw;cv.pitch=cvGoal.pitch;cv.dist=cvGoal.dist}
  lowBox.visible=k===0;bag.visible=k===1;person.visible=k!==0;cross=false;officerTask=null;bagState='held';bagTimer=0;rob.bumped=false;rob.max=rob.max||1
  person.position.set(-2.2,0,-1.2);person.userData.target=null;officer.position.set(4.3,0,-8.4);officer.userData.target=null
  if(k===2){person.position.set(-14,0,6)}
  if(k===5){fault=false;vib=1.6;motorTemp.fill(31)}
  ppos.fill(-999);log=[];lastKey=''
  qsa('[data-sc]').forEach(b=>b.classList.toggle('pick',+b.dataset.sc===k))
  renderDock();applyLensState()
  tip([L('Flip the switch: human eye ↔ device. Tap the ground to move the person.','स्विच पलटें: आँख ↔ डिवाइस। ज़मीन पर टैप करके व्यक्ति को चलाएँ।'),L('A bag near the crates. Make the owner leave and watch the timer.','डिब्बों के पास बैग। मालिक को हटाएँ और टाइमर देखें।'),L('Send a person across the patrol lane. Turn sensors off in the monitor and watch the decision change.','व्यक्ति को लेन पार कराएँ। मॉनिटर में सेंसर बंद करके निर्णय बदलते देखें।'),L('X-ray shows the joints inside the arm while it works.','एक्स-रे काम करती बाँह के जोड़ दिखाता है।'),L('Left: the real arm. Right: its digital twin. Add load and speed.','बाएँ: असली बाँह। दाएँ: डिजिटल ट्विन। भार और गति बढ़ाएँ।'),L('Inject bearing wear. Vibration rises first, heat follows — watch in thermal.','बेयरिंग ख़राबी डालें। पहले कंपन, फिर गर्मी — थर्मल में देखें।')][k])
 }
 qsa('[data-sc]').forEach(b=>b.onclick=()=>{sfx.play('next');shutter(()=>setScenario(+b.dataset.sc))})

 // ---------- split divider ----------
 const sp=$('vl-split')
 sp.addEventListener('pointerdown',e=>{sp.setPointerCapture(e.pointerId);const mv=ev=>{const b=$('vl-stage').getBoundingClientRect();split=clamp((ev.clientX-b.left)/b.width,.12,.88)};sp.addEventListener('pointermove',mv);sp.addEventListener('pointerup',()=>sp.removeEventListener('pointermove',mv),{once:true})})

 // ---------- fullscreen / close ----------
 $('vl-fs').onclick=()=>{sfx.play('tick');if(document.fullscreenElement)document.exitFullscreen?.();else(dock.requestFullscreen||dock.webkitRequestFullscreen)?.call(dock)?.catch?.(()=>{})}
 const onFs=()=>{$('vl-fs').classList.toggle('pick',!!document.fullscreenElement)};document.addEventListener('fullscreenchange',onFs)
 $('vl-x').onclick=()=>close()
 const onKey=e=>{if(e.key==='Escape'&&!document.fullscreenElement)close()};document.addEventListener('keydown',onKey)
 let closed=false
 function close(){if(closed)return;closed=true;cancelAnimationFrame(raf);document.removeEventListener('keydown',onKey);document.removeEventListener('fullscreenchange',onFs);if(document.fullscreenElement)document.exitFullscreen?.();r.dispose();envTex.dispose();dock.remove();document.documentElement.classList.remove('vl-open');setPaused(false);sfx.play('tick');try{onClose?.()}catch{}}

 // ---------- grain + overlays ----------
 const grain=document.createElement('canvas');grain.width=grain.height=160;{const g=grain.getContext('2d'),d=g.createImageData(160,160);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)}
 const proj=(o,w,h,x0)=>{box3.setFromObject(o);const pts=[];for(const x of [box3.min.x,box3.max.x])for(const y of [box3.min.y,box3.max.y])for(const z of [box3.min.z,box3.max.z]){tmpV.set(x,y,z).project(cam);if(tmpV.z>1)return null;pts.push(tmpV.clone())}const xs=pts.map(p=>(p.x+1)/2*w+x0),ys=pts.map(p=>(1-p.y)/2*h);return [min(...xs),min(...ys),max(...xs),max(...ys)]}
 function overlay(L_,x0,w,h){
  ctx.save();ctx.beginPath();ctx.rect(x0,0,w,h);ctx.clip()
  const dpr=ov.width/ov.clientWidth
  if(L_==='cam'||L_==='detect'||L_==='fusion'){
   ctx.globalAlpha=night?.1:.035;ctx.globalCompositeOperation='overlay';const ox=Math.random()*160,oy=Math.random()*160;ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.translate(-ox,-oy);ctx.fillRect(x0+ox,oy,w,h);ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
   ctx.fillStyle='rgba(255,255,255,.85)';ctx.font=`600 ${12*dpr}px ui-monospace,monospace`;ctx.fillText((pov?'ROBOT CAM 01':'CAM 02 · GATE')+'  ●REC  '+(night?'ISO 6400':'ISO 200'),x0+14*dpr,22*dpr)
   ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=dpr;const cx=x0+w/2,cy_=h/2;ctx.beginPath();ctx.moveTo(cx-14*dpr,cy_);ctx.lineTo(cx+14*dpr,cy_);ctx.moveTo(cx,cy_-14*dpr);ctx.lineTo(cx,cy_+14*dpr);ctx.stroke()
  }
  if(L_==='detect'||L_==='fusion'){
   const items=[[person,'person',night?.38:.91],[officer,'person',night?.33:.89],[bag,'backpack',night?.41:.88],[truck,'truck',night?.52:.95],[robot,'robot',night?.3:.62]].concat(crates.slice(0,3).map(c=>[c,'box',night?.22:.57]))
   for(const [o,lab,conf] of items){if(!o.visible||(L_==='fusion'&&o===robot&&pov)||!sensorsOn.cam)continue;if(sc===1&&lab==='backpack'&&conf<threshold)continue;if(conf<(sc===1?threshold:.25))continue;const b=proj(o,w,h,x0);if(!b)continue;const [a,b_,c,d]=b;if(c<x0||a>x0+w)continue
    ctx.strokeStyle=lab==='person'?'#ffcb52':lab==='backpack'?'#ff7a4d':'#9fe0c4';ctx.lineWidth=2*dpr;ctx.strokeRect(a,b_,c-a,d-b_);const t=lab+' '+Math.round(conf*100)+'%';ctx.font=`700 ${12*dpr}px sans-serif`;const tw=ctx.measureText(t).width+10*dpr;ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(a,b_-18*dpr,tw,18*dpr);ctx.fillStyle='#14100c';ctx.fillText(t,a+5*dpr,b_-5*dpr)
    if(L_==='fusion'&&SCEN[sc].kind==='patrol'&&o!==robot){robot.getWorldPosition(origin);o.getWorldPosition(tmpV);const dd=hypot(tmpV.x-origin.x,tmpV.z-origin.z);ctx.fillStyle='rgba(20,16,12,.8)';ctx.fillRect(a,d+2*dpr,62*dpr,16*dpr);ctx.fillStyle='#ffe9c2';ctx.font=`600 ${11*dpr}px ui-monospace,monospace`;ctx.fillText(dd.toFixed(1)+' m',a+5*dpr,d+14*dpr)}}
  }
  if(L_==='thermal'||L_==='depth'||L_==='lidar'){
   const bw=12*dpr,bh=140*dpr,bx_=x0+w-bw-16*dpr,by=h-bh-110*dpr
   const gr=ctx.createLinearGradient(0,by+bh,0,by)
   if(L_==='thermal')IRON.forEach(([t,c])=>gr.addColorStop(t,'#'+c.getHexString()));else if(L_==='depth'){gr.addColorStop(0,'#ffdb4d');gr.addColorStop(.45,'#8c9e5c');gr.addColorStop(1,'#0f2447')}else{gr.addColorStop(0,'#fff7d6');gr.addColorStop(.5,'#cf3b2e');gr.addColorStop(1,'#250b52')}
   ctx.fillStyle=gr;ctx.fillRect(bx_,by,bw,bh);ctx.fillStyle='#fff';ctx.font=`600 ${11*dpr}px ui-monospace,monospace`;ctx.textAlign='right'
   const [hi_,lo]=L_==='thermal'?['50 °C','12 °C']:L_==='depth'?['26 m','0.5 m']:['22 m','0 m'];ctx.fillText(L_==='depth'?lo:hi_,bx_-6*dpr,by+10*dpr);ctx.fillText(L_==='depth'?hi_:lo,bx_-6*dpr,by+bh);ctx.textAlign='left'
  }
  if(L_==='xray'){
   const names=[L('Base','आधार'),L('Shoulder','कंधा'),L('Elbow','कोहनी'),L('Wrist','कलाई'),L('Tool','औज़ार')]
   armParts.forEach((p,k)=>{p.getWorldPosition(tmpV);if(k===0)tmpV.y-=.55;tmpV.project(cam);const x=(tmpV.x+1)/2*w+x0,y=(1-tmpV.y)/2*h,sd=k%2?1:-1;ctx.font=`700 ${12*dpr}px sans-serif`;const t=names[k]+' '+Math.round(((p.rotation.z||p.rotation.y)*57.3))+'°',tw=ctx.measureText(t).width+12*dpr,lx=x+sd*60*dpr,ly=y-30*dpr;ctx.fillStyle='#ffcb52';ctx.beginPath();ctx.arc(x,y,6*dpr,0,7);ctx.fill();ctx.strokeStyle='#ffcb52';ctx.lineWidth=1.5*dpr;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(lx,ly);ctx.stroke();const bx0=sd>0?lx:lx-tw;ctx.fillStyle='rgba(12,14,13,.9)';ctx.fillRect(bx0,ly-14*dpr,tw,20*dpr);ctx.fillStyle='#ffcb52';ctx.fillText(t,bx0+6*dpr,ly)})
  }
  if(L_==='twin'){ctx.fillStyle='#27465c';ctx.font=`700 ${13*dpr}px ui-monospace,monospace`;[L('MODEL · UR5e TWIN','मॉडल · UR5e ट्विन'),L('load ','भार ')+load+' kg · '+L('speed ','गति ')+speedLvl,L('predicted ','अनुमान ')+Math.round(power)+' W '+(power>180?'> 180 W':'≤ 180 W'),L('motor ','मोटर ')+max(...motorTemp).toFixed(1)+' °C'].forEach((t,k)=>ctx.fillText(t,x0+16*dpr,(70+k*20)*dpr))}
  if(L_==='eye'&&night){ctx.fillStyle='rgba(255,255,255,.75)';ctx.font=`600 ${12*dpr}px sans-serif`;ctx.fillText(L('Human eye at night: little colour, short range','रात में आँख: कम रंग, कम दूरी'),x0+14*dpr,52*dpr)}
  ctx.restore()
 }

 // ---------- main loop ----------
 function stepHuman(h,dt){
  const tg=h.userData.target,legs=h.userData.legs,arms=h.userData.arms
  if(tg){const dx=tg.x-h.position.x,dz=tg.z-h.position.z,d=hypot(dx,dz);if(d<.08){h.userData.target=null}else{const s=min(d,h.userData.speed*dt);h.position.x+=dx/d*s;h.position.z+=dz/d*s;const ya=Math.atan2(dx,dz);h.rotation.y+=((ya-h.rotation.y+3*pi)%(2*pi)-pi)*min(1,dt*8);h.userData.phase+=dt*7.5}}
  const sw=tg?sin(h.userData.phase)*.55:0;legs[0].rotation.x=sw;legs[1].rotation.x=-sw;arms[0].rotation.x=-sw*.8;arms[1].rotation.x=sw*.8
 }
 function frame(now){
  raf=requestAnimationFrame(frame)
  const dt=min(.05,(now-last)/1000);last=now
  if(document.hidden)return
  clock+=dt
  const s=SCEN[sc]
  // people
  stepHuman(person,dt);stepHuman(officer,dt)
  if(sc===1){
   const near=person.visible&&person.position.distanceTo(bag.position)<2.5
   if(bagState==='left'&&!near)bagTimer+=dt;if(near)bagTimer=0
   if(bagState==='left'&&person.position.x<-13.5)person.visible=false
   if(bagTimer>=10&&!officerTask&&decision.lvl==='alert'){officerTask='walk';officer.userData.target=new V(bag.position.x+1.2,0,bag.position.z-.6)}
   if(officerTask==='walk'&&!officer.userData.target){officerTask='done';log.push({t:clock.toFixed(1),m:L('CISF officer reached the bag and is verifying.','CISF अधिकारी बैग तक पहुँचे और जाँच रहे हैं।')})}
  }
  if(s.kind==='patrol'&&sc!==1){
   // robot drive: speed set by decision
   const want=rob.bumped?0:{go:rob.max||1,slow:(rob.max||1)*.4,stop:0,alert:0}[decision.lvl]??0
   rob.v+=clamp(want-rob.v,-2.2*dt,1.2*dt)
   if(rob.turning>0){rob.turning-=dt;rob.yaw+=pi*dt;if(rob.turning<=0){rob.yaw=rob.dir>0?0:pi}}
   else{rob.x+=rob.dir*rob.v*dt;if(rob.x>9.5&&rob.dir>0||rob.x<-9.5&&rob.dir<0){rob.dir*=-1;rob.turning=1}}
   robot.position.set(rob.x,0,-4);robot.rotation.y=rob.yaw
   // physical bump with the low box when nothing saw it
   if(sc===0&&lowBox.visible&&!rob.bumped&&abs(rob.x+rob.dir*.55-lowBox.position.x)<.36&&rob.turning<=0){rob.bumped=true;rob.v=0;sfx.play('error');log.push({t:clock.toFixed(1),m:L('Collision: the low box was not detected.','टक्कर: नीचा डिब्बा पकड़ में नहीं आया।')})}
   if(cross&&!person.userData.target)cross=false
  }else{robot.position.set(rob.x,0,-4);robot.rotation.y=rob.yaw}
  updateColliders()
  if(s.kind==='patrol')lidarStep(mobile?24:45)
  // arm
  if(s.kind==='arm'){
   const sp_=s.kind==='arm'?(sc===4?speedLvl/3:1):1;armT+=dt*.7*sp_
   const ph=(sin(armT)+1)/2,x=lerp(.25,1.05,ph),z=lerp(-.55,.45,(cos(armT*.5)+1)/2),y=1.25+.25*sin(armT*2)
   robotArm.move(x,y,z)
   power=sc===4?18*load+20*speedLvl:sc===5?90+(fault?30:0):60
   const target=sc===4?30+power*.22:sc===5?(fault&&clock-faultAt>6?34+min(48,(clock-faultAt-6)*3.2):34):32
   for(let k=0;k<5;k++)motorTemp[k]+=(target-(k===3&&sc===5?0:k*1.5)-motorTemp[k])*dt*(sc===5?.5:.25)
   vib+=((fault?5.4+sin(clock*9)*.5:1.6+sin(clock*3)*.2)-vib)*dt*1.8
   if(sc===5&&now-monT>150){vibHist.push(vib);tempHist.push(max(...motorTemp));if(vibHist.length>120){vibHist.shift();tempHist.shift()}}
  }
  // CISF officer highlight
  ring.visible=decision.lvl==='alert';if(ring.visible){officer.getWorldPosition(tmpV);ring.position.set(tmpV.x,.02,tmpV.z);ring.scale.setScalar(1+.15*sin(clock*6))}
  beacon.userData.base.emissive.setHex(decision.lvl==='alert'||decision.lvl==='stop'?(sin(clock*12)>0?0xff8a00:0x331a00):0)
  sign.userData.base.emissiveIntensity=night?.8:0;sign.userData.base.emissive.setHex(night?0xffffff:0)
  boom.rotation.z=0
  // camera
  cv.target.lerp(cvGoal.target,min(1,dt*4));cv.yaw+=(cvGoal.yaw-cv.yaw)*min(1,dt*5);cv.pitch+=(cvGoal.pitch-cv.pitch)*min(1,dt*5);cv.dist+=(cvGoal.dist-cv.dist)*min(1,dt*5)
  const st=$('vl-stage'),w=st.clientWidth,h=st.clientHeight;if(!w||!h)return
  const pr=r.getPixelRatio();if(canvas.width!==Math.floor(w*pr)||canvas.height!==Math.floor(h*pr))r.setSize(w,h,false)
  if(ov.width!==canvas.width||ov.height!==canvas.height){ov.width=canvas.width;ov.height=canvas.height}
  if(pov){
   if(s.kind==='patrol'){const f=robotFwd();camBox.getWorldPosition(tmpV);cam.position.set(tmpV.x+f.x*.1,1.02,tmpV.z+f.z*.1);cam.lookAt(tmpV.x+f.x*10,.55,tmpV.z+f.z*10)}
   else{cam.position.set(-9.3,2.7,9.6);cam.lookAt(-11.6,.9,7)}
   cam.fov=62
  }else{cam.fov=48;const t=cv.target;cam.position.set(t.x+cv.dist*cos(cv.pitch)*sin(cv.yaw),t.y+cv.dist*sin(cv.pitch),t.z+cv.dist*cos(cv.pitch)*cos(cv.yaw));cam.lookAt(t)}
  cam.aspect=w/h;cam.updateProjectionMatrix()
  ctx.clearRect(0,0,ov.width,ov.height)
  const W_=canvas.width,H_=canvas.height
  if(compare){
   const sx=Math.round(w*split)
   r.setScissorTest(true)
   applyLens('eye');r.setViewport(0,0,w,h);r.setScissor(0,0,sx,h);r.render(scene,cam)
   applyLens(devLens);r.setScissor(sx,0,w-sx,h);r.render(scene,cam)
   r.setScissorTest(false)
   overlay('eye',0,Math.round(W_*split),H_);overlay(devLens,Math.round(W_*split),W_-Math.round(W_*split),H_)
   sp.style.left=split*100+'%'
  }else{applyLens(lens);r.setViewport(0,0,w,h);r.render(scene,cam);overlay(lens,0,W_,H_)}
  // monitor @ ~5 Hz
  if(now-monT>200){monT=now;const R=evaluate();decision=R.dec;const key=R.dec.lvl+R.dec.t.replace(/[\d.]+/g,'');if(key!==lastKey){if(lastKey){log.push({t:clock.toFixed(1),m:R.dec.t});if(R.dec.lvl==='alert')sfx.play('notice');else if(R.dec.lvl==='stop')sfx.play('error')}lastKey=key}renderMonitor(R)}
 }
 setScenario(module,true)
 raf=requestAnimationFrame(frame)
 return close
}
