import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const V=T.Vector3,pi=Math.PI,{sin,cos}=Math,clamp=T.MathUtils.clamp
const dark=0x23282c,steel=0x969ea1,orange=0xb23322
let scene,cam,r,boxGeo,env,anim=()=>{},stopped=false,station,armBase,parts=[],body,load,view=0,yaw=.18,pitch=.16,zoom=1,active=0,depth,points,ground,lowBox,beam,scanner,lost=false
const put=(p,o,x=0,y=0,z=0)=>{p.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>put(p,new T.Group(),...a)
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.32,metalness:.34})
function cyl(p,c,x,y,z,w,h){return put(p,new T.Mesh(new T.CylinderGeometry(w,w,h,44),mat(c)),x,y,z)}
function box(p,c,x,y,z,w,h,d){let o=put(p,new T.Mesh(boxGeo,mat(c)),x,y,z);o.scale.set(w,h,d);return o}
function shadow(p,x,y,z,w,d){
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),a=g.createRadialGradient(64,64,1,64,64,64);a.addColorStop(0,'#201918cd');a.addColorStop(1,'#20191800');g.fillStyle=a;g.fillRect(0,0,128,128)
 let m=put(p,new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})),x,y,z);m.rotation.x=-pi/2;return m
}
import pack from './pack.json'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const urParts=new Map()
function fitted(parent,name,x,y,z,axes,c){
 const id=name+c
 if(!urParts.has(id)){
 let sections=[]
 for(let [key,[finish,n,encoded]] of Object.entries(pack)){
 if(key.split('_')[0]!==name)continue
 const raw=Uint8Array.from(atob(encoded),v=>v.charCodeAt(0)),pos=Float32Array.from(new Int16Array(raw.buffer,0,n*3),q=>q/50000)
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setIndex(new T.BufferAttribute(new Uint16Array(raw.buffer,6*n),1))
 g.computeVertexNormals()
 let tint=new T.Color(({black:0x19191b,linkgray:0xadb4b7,jointgray:0x868e91,urblue:c})[finish])
 let colors=new Float32Array(n*3);for(let j=0;j<n;j++)tint.toArray(colors,j*3)
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 sections.push(g)
 }
 let built=mergeGeometries(sections)
 built.applyMatrix4(new T.Matrix4().makeBasis(...axes.map(x=>new V(...x))))
 built.scale(3.06,3.06,3.06)
 urParts.set(id,built)
 }
 return put(parent,new T.Mesh(urParts.get(id),brushed.clone()),x,y,z)
}
const brushed=new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.32})
export function arm(i,c,p=station){
 let base=group(p,-1.06,.21,0)
 shadow(p,-1,.22,0,1.96,1.78)
 cyl(base,dark,0,.12,0,.375,.24);cyl(base,steel,0,.265,0,.37,.05)
 for(let j=0;j<10;j++)cyl(base,dark,.31*cos(j*pi/5),.3,.31*sin(j*pi/5),.023,.03)
 let root=group(base,0,.79),upper=group(root),fore=group(upper,1.3),flange=group(fore,1.2),wrist=group(flange,.306,0,-.41)
 let a=[[1,0,0],[0,0,-1],[0,1,0]],b=[[0,-1,0],[0,0,-1],[1,0,0]],d=[[0,0,1],[0,-1,0],[1,0,0]]
 fitted(base,'base',0,.29,0,a,c);fitted(root,'shoulder',0,0,0,a,c)
 fitted(upper,'upperarm',0,0,-.422,b,c);fitted(fore,'forearm',0,0,-.021,b,c)
 fitted(flange,'wrist1',0,0,-.021,b,c);fitted(flange,'wrist2',0,0,-.41,d,c)
 fitted(wrist,'wrist3',0,0,0,d,c)
 cyl(wrist,dark,0,-.306,0,.094,.035)
 function move(x,y,z){
 let radial=Math.hypot(x+1.06,z),a=Math.sqrt(radial*radial-.41*.41)-.306,b=y-1
 let q=-Math.acos(clamp((a*a+b*b-3.13)/3.12,-1,1)),f=Math.atan2(b,a)-Math.atan2(1.2*sin(q),1.3+1.2*cos(q))
 root.rotation.y=-Math.atan2(z,x+1.06)-Math.asin(.41/radial);upper.rotation.z=f;fore.rotation.z=q;flange.rotation.z=-q-f
 }
 const list=[root,upper,fore,flange,wrist];if(p===station)parts=list;return {move,wrist,parts:list}}
let state,light,paused=false
export const setPaused=v=>{paused=v}
function init(){
 r=new T.WebGLRenderer({antialias:true,alpha:true});cam=new T.PerspectiveCamera(39,1,.05,55);scene=new T.Scene()
 boxGeo=new RoundedBoxGeometry(1,1,1,2,.09)
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.outputColorSpace=T.SRGBColorSpace;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.setPixelRatio(Math.min(devicePixelRatio||1,1.75))
 let pm=new T.PMREMGenerator(r);env=pm.fromScene(new RoomEnvironment(),.04);scene.environment=env.texture;pm.dispose()
 scene.add(new T.HemisphereLight(0xfff8ed,0xc0cece,1.12));light=put(scene,new T.DirectionalLight(0xfff4da,2.4),-2.5,6,3.5);light.castShadow=true;light.shadow.mapSize.set(1536,1536);light.shadow.bias=-.0004;light.shadow.normalBias=.02;light.shadow.radius=5;Object.assign(light.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:20});put(scene,new T.DirectionalLight(0xaacfff,2),2,3,-4)
 station=group(scene);armBase=arm(0,orange);load=group(armBase.wrist,0,-.55,0)
 box(load,0xb57a43,0,0,0,.42,.31,.38);box(load,0xffdfb4,0,.157,0,.41,.008,.095)
 box(armBase.wrist,dark,0,-.35,0,.42,.075,.26)
 for(let j of [-1,1])box(armBase.wrist,steel,.225*j,-.46,0,.04,.226,.22)
 cyl(station,0x6f7373,0,.1,0,1.87,.202)
 cyl(station,0x202831,0,.04,0,1.88,.057)
 let pad=group(scene);ground=pad
 box(pad,0xd2d1c6,0,-.045,-1,11,.08,12)
 let grid=new T.GridHelper(10,20,0x878b83,0xb0b2a9);pad.add(grid)
 for(let j of [-1,1]){box(pad,0x94722a,j*1.16,.008,-1,.035,.01,10);for(let k=0;k<4;k++){box(pad,dark,j*2.35,.8,-3+k*2,.055,1.6,.055);box(pad,0x69726d,j*2.35,.6,-2+k*2,.85,.055,1.98);box(pad,0xb39061,j*2.35,.92,-2+k*2,.65,.56,1.4)}}
 body=group(scene);box(body,dark,0,.28,0,1,.32,.81);box(body,0xb93822,0,.46,0,1.04,.175,.84);box(body,0xe9e4d5,0,.59,0,.92,.1,.72)
 for(let j of [-1,1])for(let k of [-1,1]){cyl(body,dark,j*.32,.17,k*.4,.16,.1).rotation.x=pi/2;cyl(body,steel,j*.32,.17,k*.46,.084,.03).rotation.x=pi/2}
 cyl(body,steel,0,.7,0,.15,.14);scanner=cyl(body,dark,0,.81,0,.131,.1);box(body,0xffc165,0,.41,.41,.44,.046,.02)
 shadow(body,0,.014,0,1.75,1.54)
 let target=group(pad);box(target,0xd27f3b,0,.46,0,.93,.92,.87);box(target,0xfad7a3,0,.926,0,.16,.01,.87);box(target,0xf3ead5,0,.55,.44,.42,.21,.015);shadow(target,0,.01,0,1.76,1.58)
 pad.userData.target=target
 lowBox=group(pad,0,0,1.2);box(lowBox,0x3d6b5c,0,.15,0,.62,.3,.3);box(lowBox,0xf1e7cf,0,.301,0,.62,.006,.06);shadow(lowBox,0,.012,0,1.1,.7);lowBox.visible=false
 beam=put(scene,new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V(0,0,-1)]),new T.LineBasicMaterial({color:0xff3b1f,transparent:true,opacity:.9,depthTest:false})));beam.renderOrder=5;beam.frustumCulled=false
 depth=new T.ShaderMaterial({vertexShader:'varying float z; void main(){vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float z;void main(){float f=clamp((z-1.)/7.,0.,1.);gl_FragColor=vec4(mix(vec3(1.,.83,.26),vec3(.07,.19,.34),f),1.);}'})
 let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(360*3),3));points=put(scene,new T.Points(g,new T.PointsMaterial({size:.065,color:0xf43717,depthTest:false})));points.frustumCulled=false;points.renderOrder=4
 scene.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.material.type!=='MeshBasicMaterial'){o.castShadow=true;o.receiveShadow=true}})
 let drag
 let el=r.domElement
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true})
 el.addEventListener('webglcontextrestored',()=>{lost=false})
 el.onpointerdown=e=>{drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)}
 el.onpointermove=e=>{if(drag){yaw-=(e.clientX-drag[0])*.008;pitch=clamp(pitch+(e.clientY-drag[1])*.006,-.06,1.22);drag=[e.clientX,e.clientY]}}
 el.onlostpointercapture=()=>drag=null
 el.onwheel=e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.001,.72,1.6)}
 let last=0
 r.setAnimationLoop(ms=>{
 if(paused||lost||!el.isConnected||document.hidden||ms-last<32)return
 last=ms;const t=ms*.001
 let w=el.parentElement.clientWidth,h=el.parentElement.clientHeight;if(!w||!h)return
 if(w!==el.width||h!==el.height){r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
 let bot=active===0||active===2
 station.visible=!bot;pad.visible=body.visible=bot;load.visible=active===4||active===5
 let s=state(),u=active===5?s.time*.45:active===4?t*.35*s.rate:t*.65
 armBase.move(.62+.21*cos(u),1.58+.34*sin(u),.7*cos(u))
 let spread=active===3?s.spread/100:0
 for(let [j,p] of parts.entries())for(let m of p.children)if(m.isMesh)m.material.emissive.setHex(active===3&&s.mode===[0,0,1,2,2][j]?0x8f3808:0)
 load.scale.y=active===4?.65+s.mass*.06:1
 parts[1].position.y=spread*.34;parts[2].position.x=1.3+spread*.34;parts[3].position.x=1.2+spread*.25;parts[4].position.y=-spread*.34
 station.rotation.y=active<0?.3*sin(t*.41):0
 let dist=bot?s.dist:2
 body.position.z=active===2?dist-4:2;target.position.z=body.position.z-dist-.435
 points.visible=active===0&&s.mode===2;scene.overrideMaterial=active===0&&s.mode===1?depth:null
 lowBox.visible=active===0&&!!s.lowBox
 let sweep=active===0?(s.scan==null?1:s.scan):1
 beam.visible=points.visible&&sweep>0
 scanner.material.emissive.setHex(points.visible&&sweep<1?0x7a1808:0)
 if(points.visible){
 let attr=g.attributes.position,shown=Math.floor(sweep*360)
 for(let j=0;j<360;j++){
 let a=j*pi/180,x=sin(a),z=-cos(a),l=Math.min(1.93/Math.abs(x||.00001),z<0?6/-z:2.7/z)
 if(z<0&&Math.abs(x*dist/z)<.465)l=dist/-z
 if(j>=shown)l=0
 attr.setXYZ(j,x*l,.81,2+z*l)}
 attr.needsUpdate=true
 let ba=(sweep<1?shown:0)*pi/180,bx=sin(ba),bz=-cos(ba),bl=Math.min(1.93/Math.abs(bx||.00001),bz<0?6/-bz:2.7/bz)
 if(bz<0&&Math.abs(bx*dist/bz)<.465)bl=dist/-bz
 let bp=beam.geometry.attributes.position;bp.setXYZ(0,0,.81,2);bp.setXYZ(1,bx*bl,.81,2+bz*bl);bp.needsUpdate=true}
 let a=yaw+(bot?.71:0),b=pitch+(bot?.47:0),d=(active===2?9:bot?7:active===3?5.6:4.6)*zoom*Math.max(1,(bot?1.36:1.12)/cam.aspect)
 let y=bot?.35:active===3?1.53:1.24,z=active===2?-1.15:bot?.55:0,x=spread*.23
 cam.position.set(x+d*cos(b)*sin(a),y+d*sin(b),z+d*cos(a)*cos(b));cam.lookAt(x,y,z)
 r.render(scene,cam)
 })
}
export function show(el,i,read){if(!r){try{init()}catch(e){el.innerHTML='<p style="padding:20px">3D needs WebGL 2. Enable browser hardware acceleration or use another browser. • 3D के लिए WebGL 2 चालू करें।</p>';return}}active=i;state=read;yaw=i<0?-.48:.19;pitch=.19;zoom=i<0?1.12:1;el.append(r.domElement)}
