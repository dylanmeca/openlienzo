import {canvas,faces,S} from './art.js'
import {slider,combo} from './advanced.js'
const $=id=>document.getElementById(id)
function neck(c,o){
 if(!o.depth||!o.neck)return
 c.beginPath();c.moveTo(64-o.neck,0)
 if(o.style===0)c.bezierCurveTo(64-o.neck,o.depth*1.33,64+o.neck,o.depth*1.33,64+o.neck,0)
 if(o.style===1){c.lineTo(64,o.depth);c.lineTo(64+o.neck,0)}
 if(o.style===2){c.lineTo(64-o.neck,o.depth);c.lineTo(64+o.neck,o.depth);c.lineTo(64+o.neck,0)}
 c.fill()
}
function panel(c,o,f){
 const limb=f.part>0,start=limb?o.top:o.waist,end=limb?(f.part===2&&o.pair===false?o.otherEnd:o.end):o.hem
 c.fillRect(0,start,f.w,end-start)
 if(!limb&&f.n===0&&!o.pants){c.globalCompositeOperation='destination-out';neck(c,o)}
}
const patterns=new WeakSet()
export const patternMask=m=>patterns.has(m)
export function mask(o){
 const m=canvas(),c=m.getContext('2d');c.scale(S,S)
 for(let f of faces){
 c.save();c.translate(f.x,f.y);c.beginPath();c.rect(0,0,f.w,f.h);c.clip()
 if(f.n<4)panel(c,o,f)
 else if(f.n===4?(f.part?o.top:o.waist)===0:(f.part?(f.part===2&&o.pair===false?o.otherEnd:o.end):o.hem)===128){
 c.fillRect(0,0,f.w,f.h)
 if(!f.part&&f.n===4&&!o.pants&&o.depth&&o.neck){
 c.globalCompositeOperation='destination-out';c.beginPath();c.ellipse(64,64,o.neck,42,0,0,Math.PI*2);c.fill()
 }
 }
 c.restore()
 }
 patterns.add(m)
 return m
}
export function cut(api){
 const {L,dialog,modal,change,btn,reset}=api,l=L(),pants=$('piece').selectedIndex===1
 const o={pants,waist:pants?96:0,hem:pants?128:110,top:0,end:pants?104:46,neck:22,depth:16,style:0,...l.pattern}
 dialog('Ajustar corte','<p>Arrastra los puntos sobre la tela. Al aplicar, el corte sustituye la máscara de esta capa. Puedes deshacerlo.</p><canvas id="cutView" width="720" height="416"></canvas><div class="pair" id="cutFields"></div>')
 const cv=$('cutView'),c=cv.getContext('2d'),grid=$('cutFields'),bars={}
 let drag,handles
 const limb=pants?'Piernas':'Mangas',sections=pants?[[0,116,12],[1,116,156],[2,180,156]]:[[0,116,36],[1,44,36],[2,252,36]]
 function draw(){
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,360,cv.height/2)
 for(let [part,x,y] of sections){
 const f=faces[6*part]
 c.save();c.translate(x,y);c.strokeStyle='#888';c.setLineDash([3,3]);c.strokeRect(0,0,f.w,128)
 c.save();c.beginPath();c.rect(0,part?o.top:o.waist,f.w,part?(part===2&&o.pair===false?o.otherEnd:o.end)-o.top:o.hem-o.waist);c.clip()
 c.drawImage(l.img,f.x*S,f.y*S,f.w*S,128*S,0,0,f.w,128);c.restore()
 if(!part&&!pants){c.globalCompositeOperation='destination-out';neck(c,o)}
 c.restore()
 }
 handles=pants?[['waist',180,12+o.waist,12],['top',116,156+o.top,156],['end',244,156+o.end,156]]:[['hem',180,36+o.hem,36],['top',76,36+o.top,36],['end',76,36+o.end,36],['neck',180+o.neck,36,180],['depth',180,36+o.depth,36]]
 c.setLineDash([]);for(let [key,x,y] of handles){c.beginPath();c.arc(x,y,5,0,7);c.fillStyle=key===drag?.[0]?'#c1a6db':'white';c.fill();c.strokeStyle='#111';c.stroke()}
 }
 function update(key,v){
 let bar=bars[key];o[key]=Math.round(Math.max(+bar.min,Math.min(+bar.max,v)))
 if(key==='end')o.end=Math.max(o.top+1,o.end)
 if(key==='top')o.top=Math.min(o.end-1,o.top)
 bar.value=o[key];bar.previousElementSibling.textContent=o[key]+' px';draw()
 }
 for(let [key,title,min,max] of [['top','Inicio · '+limb,0,127],['end','Largo · '+limb,1,128],...(pants?[['waist','Cintura',0,127]]:[['hem','Largo del torso',1,128],['depth','Escote',0,92],['neck','Ancho lateral',0,63]])]){
 bars[key]=slider(grid,title,min,max,o[key],v=>update(key,v),' px');bars[key].id='cut_'+key
 }
 if(!pants)combo(grid,'Cuello',['Redondo','En V','Cuadrado'],o.style,i=>{o.style=i;draw()})
 function pos(e){let r=cv.getBoundingClientRect();return [(e.clientX-r.left)*360/r.width,(e.clientY-r.top)*cv.height/2/r.height]}
 cv.onpointerdown=e=>{let [x,y]=pos(e),d=20;for(let a of handles){let t=Math.hypot(a[1]-x,a[2]-y);if(t<d){d=t;drag=a}}if(drag)cv.setPointerCapture(e.pointerId);draw()}
 cv.onpointermove=e=>{if(drag)update(drag[0],pos(e)[drag[0]==='neck'?0:1]-drag[3])}
 cv.onlostpointercapture=()=>{drag=null;draw()}
 cv.height=pants?592:400;draw()
 btn(modal,'Aplicar corte',()=>{modal.close();reset();change(()=>{l.pattern={...o};l.cut=mask(o)})})
}
