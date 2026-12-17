import {canvas,S} from './art.js'
import {slider,combo,toggle} from './advanced.js'
import {mark,settings} from './paint.js'
export const types=['Cinturón','Hebilla','Corsé','Cordones','Ojales','Botón','Bolsillo','Lazo','Cadena','Cremallera','Encaje','Perlas','Remaches','Bordado','Flores','Costura','Cordón','Espinas']
const $=id=>document.getElementById(id)
export function ornament(o){
 const {w,h,n,color,metal,weight,drop,style,shade}=o
 const out=canvas((w+16)*S,(h+16)*S),c=out.getContext('2d')
 c.scale(S,S);c.translate(8,8);c.lineCap=c.lineJoin='round';c.lineWidth=weight
 c.strokeStyle=metal;c.fillStyle=color
 c.shadowColor='rgba(0,0,0,'+shade/100+')';c.shadowOffsetY=weight*S;c.shadowBlur=weight*S
 const line=(x,y,a,b)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
 const box=(x,y,a,b,r,fill=true)=>{c.beginPath();c.roundRect(x,y,a,b,r);if(fill)c.fill();c.stroke()}
 const oval=(x,y,r,fill=true)=>{c.beginPath();c.arc(x,y,r,0,7);if(fill)c.fill();c.stroke()}
 const buckle=(x,y,W,H)=>{box(x,y,W,H,Math.min(o.round,H/2),false);line(x+W*.55,y+H/2,x+W,y+H/2)}
 const gradient=c.createLinearGradient(0,0,0,h)
 for(let [p,col] of [[0,metal],[.38,'#fff5df'],[.65,metal],[1,'#563f32']])gradient.addColorStop(p,col)
 if(style==='Cinturón'){
 box(0,0,w,h,1);c.strokeStyle=gradient
 const k=Math.min(w*.35,h*1.45);buckle((w-k)/2,-1,k,h+2)
 c.lineWidth=weight*.45
 for(let i=0;i<n;i++){let x=w*(i+.5)/n;if(Math.abs(x-w/2)>k*.65)oval(x,h/2,Math.max(.65,h*.07))}
 }else if(style==='Hebilla'){c.strokeStyle=gradient;buckle(0,0,w,h)}
 else if(['Cordones','Corsé','Ojales'].includes(style)){
 if(style==='Corsé'){box(0,0,w,h,o.round);line(w*.18,1,w*.26,h);line(w*.82,1,w*.74,h)}
 let x=style==='Corsé'?w*.35:weight*2
 for(let i=0;i<=n;i++){
 const y=i*h/n,d=h/n
 if(style==='Ojales'){oval(w/2,y,Math.min(w*.38,d*.33));continue}
 const r=Math.min(d*.22,weight*1.4)
 oval(x,y,r);oval(w-x,y,r)
 if(i<n){c.save();c.lineWidth*=.68;line(x,y,w-x,y+d);line(w-x,y,x,y+d);c.restore()}
 }
 }else if(style==='Botón'){
 const r=Math.min(w,h)*.5;c.strokeStyle=gradient;oval(w/2,h/2,r);c.lineWidth*=.5;oval(w/2,h/2,r*.76,false)
 for(let i of [-1,1])for(let j of [-1,1])oval(w/2+i*r*.21,h/2+j*r*.21,r*.065)
 }else if(style==='Bolsillo'){
 box(0,0,w,h,o.round);c.beginPath();c.moveTo(0,h*.25);c.lineTo(w/2,h*.25+drop*h/190);c.lineTo(w,h*.25);c.stroke()
 oval(w/2,h*.2,weight*1.5)
 c.setLineDash([2,2]);c.lineWidth=.7;box(3,3,w-6,h-6,o.round,false)
 }else if(style==='Lazo'){
 for(let side of [1,-1]){
 c.save();if(side<0){c.translate(w,0);c.scale(-1,1)}
 c.beginPath();c.moveTo(w/2,h*.35);c.lineTo(w*.2,h);c.lineTo(w*.22,h*.76);c.lineTo(w*.06,h*.87);c.closePath();c.fill();c.stroke()
 c.beginPath();c.moveTo(w/2,h*.35);c.bezierCurveTo(-w*.12,-h*.34,-w*.12,h*.95,w/2,h*.35);c.fill();c.stroke();c.restore()
 }
 box(w*.42,h*.24,w*.16,h*.2,2)
 }else{
 const tip={'Encaje':'Puntilla','Remaches':'Tachas'}[style]||style
 const r=Math.max(.8,Math.min(h*.36,w/n*.56)*weight/1.5)
 for(let i=0;i<n;i++){
 const t=(i+.5)/n
 mark(c,w*t,h*(.25+1.9*t*(1-t)*drop/100),r,Math.atan2(h*1.9*(1-2*t)*drop/100,w),tip,metal,color)
 }
 }
 return out
}
const sizes=[[130,14,10],[23,16,6],[106,45,4],[21,44,5],[10,54,5],[14,14,4],[33,34,4],[40,32,4]]
export function accessory(api,l=null){
 const {dialog,modal,btn,object,change,front}=api
 const o={style:types[0],w:130,h:14,n:10,weight:1.5,drop:65,round:3,color:$('color').value,metal:$('second').value,shade:48,...l?.decoration}
 dialog('Accesorios','<canvas class="sample2" id="metalwork" width="620" height="200"></canvas><div id="decotype"></div><div class="pair" id="decoval"></div>')
 const c=$('metalwork').getContext('2d')
 function preview(){
 const pic=ornament(o),k=Math.min(604/pic.width,184/pic.height)
 c.clearRect(0,0,620,200);c.drawImage(pic,310-pic.width*k/2,100-pic.height*k/2,pic.width*k,pic.height*k)
 }
 function fields(){
 const b=$('decoval');b.innerHTML='<label>Base<input id="decorBase" type="button" data-tone></label><label>Detalle<input id="decorMetal" type="button" data-tone></label>'
 for(let [k,id] of [['color','decorBase'],['metal','decorMetal']]){let el=$(id);el.value=o[k];el.oninput=()=>{o[k]=el.value;preview()}}
 for(let [key,t,min,max] of [['w','Ancho',8,384],['h','Alto',6,128],['n','Repeticiones',1,64],['weight','Grosor',.5,4],['drop','Caída',0,100],['round','Redondez',0,24],['shade','Sombra',0,100]]){
 if(key==='n'&&['Bolsillo','Hebilla','Lazo','Botón'].includes(o.style)||key==='drop'&&types.indexOf(o.style)<8&&o.style!=='Bolsillo'||key==='round'&&!['Bolsillo','Cinturón','Hebilla','Corsé'].includes(o.style))continue
 const el=slider(b,t,min,max,o[key],v=>{o[key]=v;preview()})
 if(key==='weight'){el.step=.25;el.value=o[key]}
 }
 preview()
 }
 combo($('decotype'),'Elemento',types,types.indexOf(o.style),i=>{o.style=types[i];[o.w,o.h,o.n]=sizes[i]||[90,32,18];fields()})
 fields()
 btn(modal,l?'Actualizar accesorio':'Colocar en el avatar',()=>{
 o.threadWeight=settings.weight;const img=ornament(o);modal.close()
 if(l)change(()=>Object.assign(l,{decoration:o,name:o.style,img}))
 else object(o.style,img,front(o.style==='Cinturón'?108:62),{decoration:o})
 })
}

