import {raster} from './review.js'
import * as T from './three.js';const V=T.Vector3
import {faces,S,W,H,locate} from './art.js'
export const camera={yaw:.14,pitch:.065,zoom:1,x:0,y:0}
export let scale=1

const axes=[
 [[1,0,0],[0,1,0],[0,0,1]],
 [[0,0,-1],[0,1,0],[1,0,0]],
 [[-1,0,0],[0,1,0],[0,0,-1]],
 [[0,0,1],[0,1,0],[-1,0,0]],
 [[1,0,0],[0,0,1],[0,-1,0]],
 [[1,0,0],[0,0,-1],[0,1,0]]
].map(a=>a.map(v=>new V(...v)))
export function point(f,x,y){
 const [u,v,n]=axes[f.n]
 return n.clone().multiplyScalar(f.n>=4||(!f.part&&f.n%2)?64:32).addScaledVector(u,x-f.x-f.w/2).addScaledVector(v,y-f.y-f.h/2)
}
export function map(f,p){
 const [u,v,n]=axes[f.n]
 return [p.dot(u)+f.x+f.w/2,p.dot(v)+f.y+f.h/2,p.dot(n)-(f.n>=4||(!f.part&&f.n%2)?64:32)]
}
export function flat(c,w,h,tex,sel,large){
 const k=Math.min(w/W,h/H)*(large?.92:1)*(large?camera.zoom:1)
 let m=new DOMMatrix([k,0,0,k,(w-W*k)/2+(large?camera.x:0),(h-H*k)/2+(large?camera.y:0)])
 c.save();c.transform(m.a,0,0,m.d,m.e,m.f)
 if(large){for(let i=0;i<W;i+=12)for(let j=0;j<H;j+=12){c.fillStyle=(i+j)%24?'#242424':'#303030';c.fillRect(i,j,12,12)}}
 c.drawImage(tex,0,0,W,H)
 c.lineWidth=1/k;c.strokeStyle='#ffffff55'
 for(let f of faces)c.strokeRect(f.x,f.y,f.w,f.h)
 if(sel){c.strokeStyle='white';c.setLineDash([4,4]);c.strokeRect(...sel)}
 drawMask(c);c.restore();return m
}
export const rig={focus:'',walk:false,width:100,height:100,ghost:false,technical:false,finalView:false,elbow:0,knee:0,light:'Estudio',hideArms:false,hideHead:false,solo:false}
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,2400),ray=new T.Raycaster()
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const maps=[make(W*S,H*S),make(W*S,H*S),make(W*S,H*S),make(512,256)]
const materials=maps.map(m=>{
 const t=new T.CanvasTexture(m);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter
 return new T.MeshStandardMaterial({map:t,roughness:.88})
})
export const finishes3D=[null,null]
const surfaceMaps=materials.slice(0,3).map(mat=>{
 const m=make(W*S,H*S),t=new T.CanvasTexture(m)
 t.generateMipmaps=false;t.minFilter=T.LinearFilter
 // Shader chunks in MeshStandardMaterial read height R, roughness G and metalness B.
 mat.roughnessMap=mat.bumpMap=mat.metalnessMap=t
 mat.bumpScale=.36;mat.roughness=1;mat.metalness=1
 return m
})
const hips=[],parts=[],arms=[],elbows=[],knees=[]
const root=new T.Group();scene.add(root)
function pivot(parent,x,y,z=0){let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
// Each segment samples its own interval of the vertical UV strip.
function segment(name,parent,y,w,h,d,r,taper,part,start,end,index,z=0){
 let geom=new T.BoxGeometry(w,h,d,16,16,16),{position:P,normal:N,uv:U}=geom.attributes
 let half=new V(w/2-r,h/2-r,d/2-r),low=half.clone().negate()
 for(let i=0;i<P.count;i++){
  let p=new V().fromBufferAttribute(P,i),q=p.clone().clamp(low,half),v=p.clone().sub(q).normalize(),n=new V().fromBufferAttribute(N,i)
  let side=n.z>0?0:n.x>0?1:n.z<0?2:n.x<0?3:n.y>0?4:5
  p.copy(q).addScaledVector(v,r)
  let k=1+taper*p.y/h
  P.setXYZ(i,p.x*k,p.y,p.z*(1+taper*.55*p.y/h))
  N.setXYZ(i,v.x,v.y-taper*.35*(1-Math.abs(v.y)),v.z)
  let u=U.getX(i),b=1-U.getY(i)
  if(side>=4&&((side===4&&start>0)||(side===5&&end<128))){
   // The inner cap has no separate island. Sample the adjacent rim,
   // keeping all vertices on one island to prevent interpolation across UV gaps.
   side=0;b=n.y>0?0:1
  }
  let f=faces[part*6+side],x=f.x+.3+u*(f.w-.6),yy=f.y+(side<4?start+.3+b*(end-start-.6):.3+b*(f.h-.6))
  U.setXY(i,x/W,1-yy/H)
 }
 geom.computeBoundingSphere();let m=new T.Mesh(geom,materials[index]);m.name=name;m.position.set(0,y,z);parent.add(m);m.userData={index,part,start,end};parts.push(m);return m
}
segment('UpperTorso',root,49,111,90,58,5,.105,0,0,96,0)
segment('LowerTorso',root,-11,101,36,56,4,-.025,0,96,128,0)
for(let side of [-1,1]){
 const p=side<0?1:2,word=side<0?'Right':'Left'
 let shoulder=pivot(root,side*85,72);arms.push(shoulder)
 segment(word+'UpperArm',shoulder,-10,51,64,53,6,.08,p,0,52,1)
 let elbow=pivot(shoulder,0,-40);elbows.push(elbow)
 segment(word+'LowerArm',elbow,-24,47,52,48,5,.09,p,52,92,1)
 segment(word+'Hand',elbow,-65,43,34,45,8,-.05,p,92,128,1,2)
 let hip=pivot(root,side*26,-27);hips.push(hip)
 segment(word+'UpperLeg',hip,-30,50,63,55,5,.06,p,0,52,2)
 let knee=pivot(hip,0,-60);knees.push(knee)
 segment(word+'LowerLeg',knee,-27,47,57,51,5,.08,p,52,92,2)
 segment(word+'Foot',knee,-67,49,27,68,7,-.04,p,92,128,2,8)
}
const geo=new T.CylinderGeometry(39,39,71,64,32)
for(let i=0;i<geo.attributes.position.count;i++){
 let a=geo.attributes.position,y=a.getY(i),f=1-.22*Math.pow(Math.abs(y)/35.5,9)
 a.setXYZ(i,a.getX(i)*f,y,a.getZ(i)*f)
}
geo.computeVertexNormals()
let head=new T.Mesh(geo,materials[3]);head.rotation.y=Math.PI;head.position.y=131;root.add(head);head.name='Head';head.userData.index=3;parts.push(head)
const hemi=new T.HemisphereLight(0xfffaff,0xcbc4d4,1.4);scene.add(hemi)
function sun(x,y,z,s){let l=new T.DirectionalLight(0xfffafa,s);l.position.set(x,y,z);scene.add(l);return l}
const key=sun(-3,6,5,1.78),rim=sun(4,4,-5,2),fill=sun(3,1,4,.55)
let gl,rect,flatRect,active=0,cache='',stamp=0
let outline=null
export function showMask(path){outline=path;dirty()}
function drawMask(c){
 if(!outline)return
 c.save();c.setLineDash([3,3]);c.strokeStyle='#111a';c.lineWidth=1.55;c.stroke(outline);c.lineDashOffset=3;c.strokeStyle='#fff';c.lineWidth=1;c.stroke(outline);c.restore()
}
export function dirty(){stamp++}
function skinMaps(tex,skin,smile,sel){
 let hash=JSON.stringify([stamp,skin,smile,sel,active,rig.solo,rig.technical,rig.finalView,rig.clear,rig.light])
 if(cache===hash)return
 cache=hash
 if(rig.finalView)tex=tex.map(raster)
 maps.forEach((m,i)=>{
 let c=m.getContext('2d');c.fillStyle=skin;c.fillRect(0,0,m.width,m.height)
 if(i===3){
 if(smile){
 // Cylinder side UV seam lies at the back.
 c.fillStyle=c.strokeStyle='#16141a'
 for(let x of [229,283]){c.beginPath();c.ellipse(x,114,7,20,0,0,7);c.fill()}
 c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(232,157);c.bezierCurveTo(241,189,271,189,280,157);c.stroke()
 }
 }else{
 const surface=surfaceMaps[i],sc=surface.getContext('2d')
 sc.fillStyle='rgb(128,224,0)';sc.fillRect(0,0,surface.width,surface.height)
 if(!rig.finalView&&rig.light!=='Plano'){
 if(i!==1&&(!rig.solo||active)&&finishes3D[1])sc.drawImage(finishes3D[1],0,0)
 if(i!==2&&(!rig.solo||!active)&&finishes3D[0])sc.drawImage(finishes3D[0],0,0)
 }
 materials[i].bumpMap.needsUpdate=true
 if(i!==1&&(!rig.solo||active))c.drawImage(tex[1],0,0,m.width,m.height)
 if(i!==2&&(!rig.solo||!active))c.drawImage(tex[0],0,0,m.width,m.height)
 if(rig.technical&&!rig.clear){
 c.save();c.scale(S,S);c.lineWidth=.75
 for(let f of faces){
 c.strokeStyle='#f3bf61';c.strokeRect(f.x+.5,f.y+.5,f.w-1,f.h-1)
 if(f.n<4){
 c.setLineDash([3,2]);c.strokeStyle='#a9f4fa'
 for(let v of f.part?[52,92]:[96]){c.beginPath();c.moveTo(f.x,f.y+v);c.lineTo(f.x+f.w,f.y+v);c.stroke()}
 c.setLineDash([])
 }
 }
 c.restore()
 }
 if(!rig.clear&&!rig.finalView&&outline&&(!i||i===active+1)){c.save();c.scale(S,S);drawMask(c);c.restore()}
 if(!rig.finalView&&sel&&(!i||i===active+1)){c.save();c.scale(S,S);c.setLineDash([3,3]);c.strokeStyle='white';c.strokeRect(...sel);c.restore()}
 }
 materials[i].map.needsUpdate=true
 })
}
export function hit(x,y){
 if(flatRect&&x>=flatRect.left){
 let p=flatRect.m.inverse().transformPoint({x:x-flatRect.left,y}),f=locate(p.x,p.y)
 if(f)return {x:p.x,y:p.y,f,flat:true}
 return
 }
 if(!rect||x>=rect.w)return
 ray.setFromCamera({x:x/rect.w*2-1,y:1-y/rect.h*2},cam)
 const q=ray.intersectObjects(parts.filter(m=>m.visible&&!m.userData.ghost),false)[0]
 if(!q)return
 let i=q.object.userData.index
 if(i&&i!==active+1)return
 x=q.uv.x*W;y=(1-q.uv.y)*H
 let f=locate(x,y)
 if(f)return {x,y,f,body:q.object.name}
}
export function draw(cv,tex,pants,mode,skin,smile,sel,pose){
 let w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,devicePixelRatio||1)
 if(!w||!h)return
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=w*d;cv.height=h*d}
 const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
 flatRect=rect=null;active=+pants
 if(mode>0){
  let left=mode===1?0:w/2
  c.save();c.translate(left,0);c.fillStyle='#151519';c.fillRect(0,0,w-left,h)
  flatRect={left,m:flat(c,w-left,h,tex[active],sel,true)}
  c.restore();if(mode===1)return;w/=2
 }
 if(gl===undefined){
  try{gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{gl=null}
 }
 if(!gl){c.fillStyle='#eee';c.textAlign='center';c.font='14px Arial';c.fillText('Activa WebGL 2 o elige la vista 2D',w/2,h/2);return}
 rect={w,h}
 let width=pose>.45?475:350
 // En móvil las barras ya tienen su propio espacio fuera del lienzo.
 const mobile=document.body.classList.contains('mobile')
 const padding=mobile?Math.min(32,h*.11):116
 scale=Math.max(.12,Math.min((h-padding)/342,w/width)*camera.zoom)
 let k=scale
 let cx=w/2+camera.x,cy=h/2+(mobile?-5*scale:12)+camera.y
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip()
 if(!rig.clear){c.translate(cx,cy+162*k);c.scale(k,k)
 c.lineWidth=.65;c.strokeStyle='#ffffff0b';c.beginPath()
 for(let x=-14;x<=14;x++){c.moveTo(x*16,-70);c.lineTo(x*65,110)}
 for(let y=-70;y<120;y+=10+(y+70)*.18){c.moveTo(-800,y);c.lineTo(800,y)}c.stroke()
 c.scale(1,.25);let shadow=c.createRadialGradient(0,0,0,0,0,113);shadow.addColorStop(0,'#000c');shadow.addColorStop(1,'#0000');c.fillStyle=shadow;c.fillRect(-120,-120,240,240)}c.restore()
 Object.assign(cam,{left:-cx/k,right:(w-cx)/k,top:cy/k,bottom:(cy-h)/k})
 cam.position.z=900;cam.updateProjectionMatrix()
 root.rotation.set(camera.pitch,camera.yaw,0,'XYZ')
 const phase=performance.now()/185,step=rig.walk?Math.sin(phase):0
 root.scale.set(rig.width/100,rig.height/100,1)
 root.position.y=rig.walk?2*Math.cos(2*phase):0
 arms.forEach((m,i)=>{m.rotation.z=pose*(i?1:-1);m.rotation.x=step*(i?-.42:.42)})
 hips.forEach((m,i)=>m.rotation.x=step*(i?.5:-.5))
 elbows.forEach((m,i)=>m.rotation.x=-rig.elbow-(rig.walk?.3+step*(i?.15:-.15):0))
 knees.forEach((m,i)=>m.rotation.x=rig.knee+(rig.walk?Math.max(0,Math.cos(phase)*(i?1:-1))*.76:0))
 for(let m of parts){
 const d=m.userData
 const isolated=rig.focus&&rig.focus!==m.name&&rig.focus!==String(d.index)
 const fade=!!(isolated&&rig.ghost)
 m.visible=!(rig.hideHead&&m===head||rig.hideArms&&d.index===1||isolated&&!fade)
 if(!d.normal)d.normal=m.material
 if(fade&&!d.dim){d.dim=d.normal.clone();d.dim.transparent=true;d.dim.opacity=.17;d.dim.depthWrite=false}
 d.ghost=fade;m.material=fade?d.dim:d.normal
 }
 skinMaps(tex,skin,smile,sel)
 let soft=rig.finalView||rig.light==='Plano'
 hemi.intensity=soft?3.14:1.6;key.intensity=soft?0:1.9;rim.intensity=soft?0:2.25;fill.intensity=soft?0:.65
 hemi.color.set(soft?0xffffff:0xfffaff);hemi.groundColor.set(soft?0xffffff:0xcbc4d4)
 if(gl.domElement.width!==Math.round(w*d)||gl.domElement.height!==Math.round(h*d))gl.setSize(Math.round(w*d),Math.round(h*d),false)
 gl.render(scene,cam);c.drawImage(gl.domElement,0,0,w,h)
}
// Project a point on the UV island back through the deforming mesh.
export function screen(x,y){
 if(!rect&&flatRect){
 let p=flatRect.m.transformPoint({x,y})
 return {x:p.x+flatRect.left,y:p.y,k:flatRect.m.a}
 }
 let f=locate(x,y)
 if(!f||!rect)return
 let u=x/W,v=1-y/H
 for(let m of parts){
 let {index,part,start,end}=m.userData
 if(!m.visible||index===3||part!==f.part||index&&index!==active+1)continue
 if(f.n<4&&(y-f.y<start||y-f.y>end))continue
 const g=m.geometry,I=g.index.array,U=g.attributes.uv.array,P=g.attributes.position
 const side=[4,0,5,1,2,3][f.n],group=g.groups[side]
 for(let i=group.start;i<group.start+group.count;i+=3){
 let a=I[i],b=I[i+1],c=I[i+2],ax=U[a*2],ay=U[a*2+1],bx=U[b*2]-ax,by=U[b*2+1]-ay,cx=U[c*2]-ax,cy=U[c*2+1]-ay,den=bx*cy-by*cx
 if(Math.abs(den)<1e-12)continue
 let B=((u-ax)*cy-(v-ay)*cx)/den,C=((v-ay)*bx-(u-ax)*by)/den
 if(B<-.001||C<-.001||B+C>1.001)continue
 const pt=new V().fromBufferAttribute(P,a).multiplyScalar(1-B-C).addScaledVector(new V().fromBufferAttribute(P,b),B).addScaledVector(new V().fromBufferAttribute(P,c),C)
 pt.applyMatrix4(m.matrixWorld).project(cam)
 return {x:(pt.x+1)*rect.w/2,y:(1-pt.y)*rect.h/2,k:scale*.87}
 }
 }
}
