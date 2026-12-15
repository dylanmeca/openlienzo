import {canvas} from './art.js'
import {slider,combo,toggle,extractText} from './advanced.js'
import {ornament} from './adornos.js'
import {routeImage} from './directo.js'
import {cloth} from './studio.js'
const $=id=>document.getElementById(id)
const keys=['color','thread','metal']
function params(l){return l.decoration||l.route||l.fabric||l.vector||l.text}
export function colors(docs){
 let all=new Set()
 for(let d of docs)for(let l of d.layers)for(let k of keys){
 const v=params(l)?.[k];if(typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v))all.add(v.toLowerCase())
 }
 return [...all]
}
function channels(s){return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16))}
export function variants(api){
 const {btn,dialog,modal,docs,change,vectorImage,L,say}=api,palette=colors(docs())
 dialog('Colores vinculados','<p>Cambia un tono en ambas prendas. Las telas, accesorios, textos y recorridos conservan sus parámetros. Las capas bloqueadas se respetan.</p><div id="swaps"></div>')
 const map=new Map()
 for(let hex of palette){
 const row=document.createElement('div');row.className='row swaps'
 const label=document.createElement('span');label.textContent=hex.toUpperCase()
 const old=document.createElement('i');old.style.background=hex
 const color=document.createElement('input');color.type='button';color.dataset.tone='';color.value=hex
 color.oninput=()=>map.set(hex,color.value)
 row.append(old,label,'→',color);$('swaps').append(row)
 }
 if(!palette.length)$('swaps').textContent='Crea una tela o accesorio para vincular colores.'
 else btn(modal,'Aplicar a las dos prendas',()=>{
 const edits=[]
 for(let d of docs())for(let l of d.layers){
 if(l.lock||!params(l))continue
 const p={...params(l)};let edited=false
 for(let k of keys){
 const v=map.get(p[k]?.toLowerCase());if(v){p[k]=v;edited=true}
 }
 if(!edited)continue
 const [key,img]=l.decoration?['decoration',ornament(p)]:l.route?['route',routeImage(p)]:l.fabric?['fabric',cloth(p)]:l.vector?['vector',vectorImage(p)]:['text',extractText(p.value,p.font,p.color)]
 edits.push([l,key,p,img])
 }
 modal.close();change(()=>{for(let [l,k,p,img] of edits){l[k]=p;l.img=img}})
 say(edits.length+' capas actualizadas')
 })
 btn(modal,'Ajustar tono y curvas de esta capa',()=>curves(api))
 btn(modal,'Guardar paleta',()=>{try{localStorage.setItem('ol.v2.palette',JSON.stringify(palette));say('Paleta guardada');modal.close()}catch{say('No se pudo guardar')}})
 btn(modal,'Recuperar paleta',()=>{
 try{let v=JSON.parse(localStorage.getItem('ol.v2.palette')||'[]');if(!v.length)return
 Array.from($('swaps').querySelectorAll('input')).forEach((el,i)=>{if(v[i]){el.value=v[i];el.oninput()}})
 }catch{}
 })
}
const cache=new WeakMap()
export function graded(img,o){
 if(!o)return img
 let old=cache.get(o);if(old?.src===img)return old.out
 const out=canvas(img.width,img.height),c=out.getContext('2d')
 c.drawImage(img,0,0)
 let v=c.getImageData(0,0,out.width,out.height),d=v.data,a=channels(o.dark),b=channels(o.light),target=channels(o.source)
 for(let i=0;i<d.length;i+=4){
 if(!d[i+3])continue
 let y=(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722)/255,k=o.amount/100
 if(o.selective)k*=Math.max(0,1-Math.hypot(d[i]-target[0],d[i+1]-target[1],d[i+2]-target[2])/o.tolerance)
 const z=y**(100/o.gamma)
 for(let j=0;j<3;j++)d[i+j]=d[i+j]*(1-k)+k*(a[j]*(1-z)+b[j]*z)
 }
 c.putImageData(v,0,0);cache.set(o,{src:img,out});return out
}
function curves(api){
 const {L,modal,btn,dialog,change}=api,l=L();if(l.lock)return
 const o={dark:$('color').value,light:$('second').value,amount:80,gamma:100,selective:false,source:$('color').value,tolerance:100,...l.grade}
 dialog('Mapa de degradado','<canvas class="sample2" id="gradePreview" width="360" height="200"></canvas><div id="gradeControls" class="pair"></div>')
 const el=$('gradeControls'),c=$('gradePreview').getContext('2d')
 function draw(){
 let k=Math.min(360/l.img.width,200/l.img.height)
 c.clearRect(0,0,360,200);c.drawImage(graded(l.img,{...o}),180-k*l.img.width/2,100-k*l.img.height/2,l.img.width*k,l.img.height*k)
 }
 for(let [key,label] of [['dark','Sombras'],['light','Luces'],['source','Tono de origen']]){
 let t=document.createElement('label'),inp=document.createElement('input');inp.type='button';inp.dataset.tone='';inp.value=o[key];t.append(label,inp);el.append(t);inp.onchange=()=>{o[key]=inp.value;draw()}
 }
 toggle(el,'Solo el tono elegido',o.selective,v=>{o.selective=v;draw()})
 for(let [key,text,min,max] of [['amount','Intensidad',0,100],['gamma','Medios tonos',30,250],['tolerance','Tolerancia',1,440]])slider(el,text,min,max,o[key],v=>{o[key]=v;draw()})
 draw()
 btn(modal,'Aplicar mapa',()=>{modal.close();change(()=>l.grade=o)})
 btn(modal,'Quitar mapa',()=>{modal.close();change(()=>delete l.grade)})
}

