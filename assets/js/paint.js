import {canvas,region,faces,S,W,H} from './art.js'
import {materials,tile,defaults} from './studio.js'
import {point,map} from './view.js'
const $=id=>document.getElementById(id)
export const settings={pressure:true,flow:100,scatter:0,twist:0,variation:0,weight:100,tip:'Redondo',material:'Plano',bend:28,gap:100,soft:0,smooth:0,wrap:false,single:false,scope:0,vector:false,custom:null}
export const tips=['Redondo','Aerógrafo','Lápiz','Costura','Doble','Cadena','Perlas','Puntilla','Tachas','Luz','Sombra','Acuarela','Carboncillo','Píxel','Bordado','Cordón','Desgaste','Difuminar','Clonar','Personalizado','Flores','Espinas','Cremallera','Óxido','Pátina','Fibras','Decolorar','Relieve','Hendidura','Acolchado','Rasgado','Pulir','Matizar']
export const finishes=materials
export function zones(pants){
 let z=$('zone'),old=z.selectedIndex
 z.replaceChildren()
 for(let x of ['Toda la prenda','Torso','Pecho','Cintura',...(pants?['Ambas piernas','Muslos','Pantorrillas','Pies','Pierna derecha','Pierna izquierda']:['Ambos brazos','Brazos superiores','Antebrazos','Manos','Brazo derecho','Brazo izquierdo']),'Frente','Espalda']){
 let o=document.createElement('option');o.textContent=x;z.append(o)
 }z.selectedIndex=Math.max(0,old)
}
export function selection(){
 let zone=$('zone').selectedIndex,lo=+$('low').value,hi=+$('high').value
 let mask=new Path2D()
 for(let f of faces){
 let t=f.part
 if(zone>=1&&zone<=3&&t||zone>=4&&zone<=9&&!t||zone===8&&t!==1||zone===9&&t!==2||zone===10&&f.n!==0||zone===11&&f.n!==2)continue
 let [a,b]=({2:[0,96],3:[96,128],5:[0,52],6:[52,92],7:[92,128]})[zone]||[0,128]
 let start=Math.max(a,lo*1.28),end=Math.min(b,hi*1.28)
 if(start>=end)continue
 if(f.n<4)mask.rect(f.x,f.y+start,f.w,end-start)
 else if(f.n===4&&start===0||f.n===5&&end>=128)mask.rect(f.x,f.y,f.w,f.h)
 }
 return mask
}
export function dab(c,p,r,soft){
 const pos=point(p.f,p.x,p.y)
 for(let f of faces){
 if(f.part!==p.f.part)continue
 let [x,y,d]=map(f,pos)
 if(Math.abs(d)>=r||x<f.x-r||y<f.y-r||x>f.x+f.w+r||y>f.y+f.h+r)continue
 region(c,f,()=>{
 let a=x-f.x,b=y-f.y,s=Math.sqrt(r*r-d*d)
 if(soft&&typeof c.fillStyle==='string'){
 let g=c.createRadialGradient(a,b,0,a,b,s),h=c.fillStyle
 g.addColorStop(0,h);g.addColorStop(1-soft,h);g.addColorStop(1,'transparent')
 c.fillStyle=g
 }
 c.beginPath();c.arc(a,b,s,0,Math.PI*2);c.fill()
 })
 }
}
export const trims=['Trazo simple','Costura','Doble','Cadena','Cremallera','Bordado','Puntilla','Perlas','Cordón','Flores','Espinas','Tachas']
export function trimPath(c,start,end,size,bend,style,spacing,col,next){
 const f=start.f,dx=end.x-start.x,dy=end.y-start.y,len=Math.hypot(dx,dy)
 if(len<.01)return
 const nx=-dy/len,ny=dx/len,r=size/2,gap=Math.max(.7,r*spacing/100*(style==='Cadena'?1.46:2))
 region(c,f,()=>{
 let lastX=0,lastY=0,travel=gap/2
 const steps=Math.ceil((len+2*Math.abs(bend))*2)
 for(let j=0;j<=steps;j++){
 let t=j/steps,bulge=2*t*(1-t)*bend
 let x=start.x-f.x+t*dx+nx*bulge,y=start.y-f.y+t*dy+ny*bulge
 if(j)travel+=Math.hypot(x-lastX,y-lastY)
 if(travel>=gap){mark(c,x,y,r,Math.atan2(dy+ny*2*(1-2*t)*bend,dx+nx*2*(1-2*t)*bend),style,col,next);travel-=gap}
 lastX=x;lastY=y
 }
 })
}
export function mark(c,x,y,r,a,tip,col,next){
 c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
 c.lineWidth=.14;c.lineCap='round';c.fillStyle=c.strokeStyle=col
 const line=d=>c.stroke(new Path2D(d))
 const ellipse=(x,y,w,h,fill=false)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,7);if(fill)c.fill();else c.stroke()}
 c.lineWidth*=settings.weight/100
 if(['Relieve','Hendidura','Acolchado'].includes(tip)){
 const g=tip==='Acolchado'?c.createRadialGradient(-.23,-.35,0,0,0,1):c.createLinearGradient(0,-1,0,1)
 g.addColorStop(0,'#ffffff00');g.addColorStop(.3,tip==='Hendidura'?'#08041472':'#fff5e35a')
 g.addColorStop(.73,tip==='Hendidura'?'#fff5e35a':'#08041472');g.addColorStop(1,'#00000000');c.fillStyle=g;ellipse(0,0,1,1,true)
 }else if(['Óxido','Pátina','Fibras','Decolorar','Rasgado'].includes(tip)){
 for(let i=0;i<45;i++){
 let a=Math.random()*6.28,v=Math.random(),x=v*Math.cos(a),y=v*Math.sin(a)
 c.globalAlpha=(1-v)*Math.random();c.fillStyle=tip==='Óxido'?'#ac582c':tip==='Pátina'?'#438577':tip==='Decolorar'?'#fff3dc':i%2?col:next
 c.fillRect(x,y,tip==='Fibras'?.42:.13,tip==='Fibras'?.045:.11)
 }
 if(tip==='Rasgado'){c.beginPath();c.ellipse(0,0,.84,.25,0,0,7);c.fill()}
 }else if(tip==='Flores'){
 for(let j=0;j<6;j++){ellipse(0,-.5,.27,.48,true);c.rotate(Math.PI/3)}
 c.fillStyle=next;ellipse(0,0,.3,.3,true)
 }else if(tip==='Espinas'){
 line('M-1 0H1');c.fill(new Path2D('M-.6 0L.4 -1L.2 0L.75 .92L-.25 0Z'))
 }else if(tip==='Cremallera'){
 c.fillRect(-1,-.48,2,.96);c.fillStyle=next
 for(let i=-1;i<1;i+=.5){c.fillRect(i,-.4,.2,.52);c.fillRect(i+.25,-.12,.2,.52)}
 }else if(tip==='Cordón'){
 c.lineWidth=.55;c.strokeStyle=col;line('M-1 0H1');c.lineWidth=.1;c.strokeStyle=next
 for(let i=-1;i<1;i+=.33)line('M'+i+' -.23l.24 .46')
 }else if(tip==='Bordado'){
 for(let i=-.8;i<1;i+=.25){c.strokeStyle=i<0?col:next;line('M'+i+' -.55l.24 1.1')}
 }else if(['Desgaste','Carboncillo'].includes(tip)){
 for(let i=0;i<64;i++){let t=Math.random()*6.28,k=Math.random(),s=tip==='Desgaste'?.19:.08;c.globalAlpha=Math.random();c.fillRect(Math.cos(t)*k,Math.sin(t)*k,s,s)}
 }else if(tip==='Personalizado'&&settings.custom)c.drawImage(settings.custom,-1,-1,2,2)
 else if(tip==='Costura')line('M-.65 0H.65')
 else if(tip==='Doble')line('M-.65 -.38H.65M-.65 .38H.65')
 else if(tip==='Puntilla'){
 line('M-1 -.7H1M-1 -.7Q0 2 1 -.7M-1 -.7Q0 .73 1 -.7')
 ellipse(0,.76,.16,.16,true)
 }else if(tip==='Cadena'){
 c.strokeStyle='#1118';c.lineWidth=.35;ellipse(0,.08,1,.51)
 c.strokeStyle=col;c.lineWidth=.24;ellipse(0,0,1,.51)
 c.strokeStyle=next;c.lineWidth=.08;line('M-.84 -.22Q0 -.76 .84 -.22')
 }else{
 let g=c.createRadialGradient(-.28,-.32,0,0,0,1)
 g.addColorStop(0,next);g.addColorStop(.55,col);g.addColorStop(1,'#16121c')
 c.fillStyle=g
 if(tip==='Tachas'){c.rotate(Math.PI/4);c.fillRect(-.65,-.65,1.3,1.3)}
 else ellipse(0,0,.95,.95,true)
 }
 c.restore()
}
export function preview(c,tip,col,next){
 c.clearRect(0,0,168,60)
 if(tips.indexOf(tip)<3||['Pulir','Matizar','Luz','Sombra','Clonar','Difuminar','Píxel','Acuarela'].includes(tip)){
 c.fillStyle=['Pulir','Luz'].includes(tip)?'#eee':['Matizar','Sombra'].includes(tip)?'#777':col
 if(tip==='Aerógrafo')c.filter='blur(5px)'
 for(let i=12;i<156;i++){c.beginPath();c.arc(i,30-10*Math.sin(i/23),tip==='Lápiz'?2:3+7*Math.sin((i-12)*Math.PI/144),0,7);c.fill()}
 c.filter='none'
 }else for(let x=14;x<160;x+=tip==='Cadena'?16:22)mark(c,x,30-8*Math.sin(x/22),11,-.35*Math.cos(x/22),tip,col,next)
}
function ring(f){let sides=faces.slice(f.part*6,f.part*6+4);return [sides.slice(0,f.n).reduce((a,b)=>a+b.w,0),f.part?256:384]}
function stamp(c,p,r,angle,tip){
 let f=p.f
 if(f.n>=4){region(c,f,()=>mark(c,p.x-f.x,p.y-f.y,r,angle,tip,$('color').value,$('second').value));return}
 let [o,w]=ring(f)
 for(let h of faces.slice(f.part*6,f.part*6+4)){
 let x=o+p.x-f.x-ring(h)[0]
 if(x<-r)x+=w;if(x>h.w+r)x-=w
 if(x>=-r*1.5&&x<=h.w+r*1.5)region(c,h,()=>mark(c,x,p.y-f.y,r,angle,tip,$('color').value,$('second').value))
 }
}
export function pathBrush(c,g,p,size,mirror,sym){
 let tip=g.kind==='eraser'?'Redondo':settings.tip,r=tip==='Lápiz'?.65:size/2
 const finish=tip==='Pulir'||tip==='Matizar'
 if(finish)c.fillStyle='white'
 let decorative=!finish&&tips.indexOf(tip)>=3&&!['Luz','Sombra','Acuarela','Píxel'].includes(tip)
 if(tip==='Luz'||tip==='Sombra')c.fillStyle=tip==='Luz'?'white':'black'
 let soft=finish?1:tip==='Aerógrafo'?1:tip==='Acuarela'?.84:settings.soft/100
 let gap=['Desgaste','Carboncillo'].includes(tip)?Math.max(.5,r*.3):decorative?Math.max(.8,r*settings.gap/100*(tip==='Cadena'?1.46:tip==='Costura'||tip==='Doble'?1.92:2)):Math.max(.35,r*.32)
 function dot(q,a){
 c.save()
 c.globalAlpha*=settings.flow/100*(tip==='Acuarela'?.21:1)
 if(settings.variation)c.globalAlpha*=1-Math.random()*settings.variation/100
 if(settings.scatter)q={...q,x:q.x+(Math.random()-.5)*r*settings.scatter/50,y:q.y+(Math.random()-.5)*r*settings.scatter/50}
 if(tip==='Píxel')c.fillRect(Math.floor(q.x),Math.floor(q.y),1,1)
 else if(decorative)stamp(c,q,r,a+settings.twist*Math.PI/180,tip)
 else dab(c,q,r,soft)
 c.restore()
 }
 function both(q,a){dot(q,a);if(mirror)dot(sym(q),Math.PI-a)}
 let prev=g.last
 if(settings.single&&g.start.f!==p.f)return prev||g.start
 if(prev&&!settings.single&&prev.f.part===p.f.part&&(prev.f.n>=4)!==(p.f.n>=4)){
 let side=prev.f.n<4?prev:p,cap=side===prev?p:prev
 let v=point(cap.f,cap.x,cap.y),u=map(side.f,v),d1=cap.f.n===4?side.y-side.f.y:side.f.y+side.f.h-side.y,d2=Math.abs(u[2])
 let x=(side.x*d2+u[0]*d1)/(d1+d2||1)
 let y=side.f.y+(cap.f.n===4?0:side.f.h)
 let e={x:Math.min(side.f.x+side.f.w-.01,Math.max(side.f.x+.01,x)),y,f:side.f}
 let [a,b]=map(cap.f,point(e.f,e.x,e.y)),m={x:a,y:b,f:cap.f}
 let old=settings.smooth;settings.smooth=0
 pathBrush(c,g,side===prev?e:m,size,mirror,sym)
 g.last=side===prev?m:e
 let res=pathBrush(c,g,p,size,mirror,sym)
 settings.smooth=old;return res
 }
 if(!prev||prev.f.part!==p.f.part||prev.f!==p.f&&(prev.f.n>=4||p.f.n>=4)){both(p,0);g.rem=gap;return p}
 let dx=p.x-prev.x,dy=p.y-prev.y
 let loop=prev.f!==p.f
 if(loop){
 let [o,w]=ring(prev.f)
 dx=p.x-p.f.x+ring(p.f)[0]-(prev.x-prev.f.x+o)
 if(dx>w/2)dx-=w;if(dx<-w/2)dx+=w
 }else if(settings.smooth){
 let k=1-settings.smooth/110;dx*=k;dy*=k;p={...p,x:prev.x+dx,y:prev.y+dy}
 }
 let dist=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
 if(dist===0)return p
 let s=g.rem??gap
 for(;s<=dist;s+=gap){
 let x=prev.x+dx*s/dist,y=prev.y+dy*s/dist,f=prev.f
 if(loop){
 let [o,w]=ring(f),u=(x-f.x+o+w)%w
 for(let face of faces.slice(f.part*6,f.part*6+4)){if(u<face.w){x=face.x+u;f=face;break}u-=face.w}
 }
 both({x,y,f},a)
 }
 g.rem=s-dist;return p
}
export function shape(c,kind,start,p,size,wrap){
 let f=start.f,dx=p.x-start.x,dy=p.y-start.y
 if(p.f!==f)return
 if(kind==='blend'){
 let grad=c.createLinearGradient(start.x,start.y,p.x,p.y)
 grad.addColorStop(0,$('color').value);grad.addColorStop(1,$('second').value);c.fillStyle=grad
 c.fillRect(f.x,f.y,f.w,f.h);return
 }
 c.lineWidth=size;c.strokeStyle=c.fillStyle;c.lineCap='round';c.lineJoin='round'
 for(let h of faces){
 if(h!==f&&!(wrap&&kind==='slash'&&f.n<4&&h.part===f.part&&h.n<4))continue
 region(c,h,()=>{
 let x=start.x-f.x,y=start.y-f.y
 c.beginPath()
 if(kind==='slash'){if(wrap){c.moveTo(0,y);c.lineTo(h.w,y)}else{c.moveTo(x,y);c.lineTo(x+dx,y+dy)}}
 if(kind==='spline'){
 let len=Math.max(.01,Math.hypot(dx,dy))
 c.moveTo(x,y);c.quadraticCurveTo(x+dx/2-dy/len*settings.bend,y+dy/2+dx/len*settings.bend,x+dx,y+dy)
 }
 if(kind==='square')c.rect(x,y,dx,dy)
 if(kind==='circle')c.ellipse(x+dx/2,y+dy/2,Math.abs(dx/2),Math.abs(dy/2),0,0,7)
 c.stroke()
 })
 }
}
export function material(){return tile({...defaults,name:settings.material,color:$('color').value})}
