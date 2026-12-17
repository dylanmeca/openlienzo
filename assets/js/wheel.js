import {setupPicker} from './cromatica.js'
const $=id=>document.getElementById(id)
export function toHex(rgb){return '#'+Array.from(rgb).slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}
export const rgb=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16))
let hue=0,sat=0,val=0,mode
const wheel=$('sv'),c=wheel.getContext('2d'),ring=document.createElement('canvas')
ring.width=ring.height=440
let t=ring.getContext('2d')
for(let i=0;i<720;i++){
 t.beginPath();t.arc(220,220,191,(i/360-.5)*Math.PI,((i+2)/360-.5)*Math.PI)
 t.strokeStyle='hsl('+i/2+' 58% 49%)';t.lineWidth=42;t.stroke()
}
const gothic='111722 663044 913B49 315A4D 315E6C 333F79 684A80 8B8993 DDD2C3'.split(' ').map(x=>'#'+x)
let saved=[],recent=[],imported=[]
try{[saved,recent,imported=[]]=JSON.parse(localStorage.getItem('lienzo_colors')||'[[],[]]')}catch{}
let localPalette=imported
function remember(){try{localStorage.setItem('lienzo_colors',JSON.stringify([saved,recent,localPalette]))}catch{}}
function hsv(h=hue,s=sat,v=val){
 return toHex([5,3,1].map(n=>{let k=(n+h/60)%6;return 255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))}))
}
function chips(id,list){
 let box=$(id);box.replaceChildren()
 for(let h of list){let b=document.createElement('button');b.title=h.toUpperCase();b.style.background=h;b.classList.toggle('active',h.toLowerCase()===$('color').value);b.onclick=()=>color(h);box.append(b)}
 if(!list.length)box.innerHTML='<small>Sin colores guardados</small>'
}
// Las bibliotecas del navegador son privadas. Solo viaja la paleta del proyecto.
let projectColors=[]
export function projectPalette(){
 return {primary:$('color').value,secondary:$('second').value,collection:$('collection').selectedIndex,
  imported:$('collection').selectedIndex===4?imported:projectColors}
}
export function restorePalette(p){
 projectColors=imported=p.imported
 $('second').value=p.secondary
 $('collection').selectedIndex=p.collection
 color(p.primary)
}
export function usePalette(a){localPalette=projectColors=imported=a;remember();$('collection').selectedIndex=4;swatches()}
for(let name of ['Desde imagen','Complementarios','Análogos','Tríada','Divididos','Sombras textiles']){
 const o=document.createElement('option');o.textContent=name;$('collection').append(o)
}
function swatches(){
 const n=$('collection').selectedIndex
 if(n>3){
 let list=imported
 if(n>4)list=Array.from({length:9},(_,i)=>{
 let angle=[[0,180,0],[330,0,30],[0,120,240],[0,150,210],[350,0,10]][n-5][Math.floor(i/3)]
 return hsv(hue+angle,Math.max(.15,sat*(n===9?1.1-.055*i:1)),n===9?.12+i*.1:.3+.26*(i%3))})
 chips('palette',list);return
 }
 chips('palette',[gothic,saved,recent,[0,30,60,120,150,180,210,240,330].map(n=>hsv(hue+n,Math.max(.25,sat),Math.max(.3,val)))][$('collection').selectedIndex])
 $('star').style.opacity=saved.includes($('color').value)?1:.55
}
export function used(){
 let x=$('color').value;recent=[x,...recent.filter(y=>y!==x)].slice(0,9);remember();swatches()
}
function paint(){
 c.clearRect(0,0,440,440);c.drawImage(ring,0,0)
 c.fillStyle='hsl('+hue+' 100% 50%)';c.fillRect(104,104,232,232)
 for(let i of [0,1]){
 let g=c.createLinearGradient(104,104,i?104:336,i?336:104);g.addColorStop(0,i?'#0000':'white');g.addColorStop(1,i?'black':'#fff0');c.fillStyle=g;c.fillRect(104,104,232,232)}
 let a=hue*Math.PI/180
 for(let [x,y] of [[104+232*sat,336-232*val],[220+191*Math.sin(a),220-191*Math.cos(a)]]){
 c.beginPath();c.arc(x,y,11,0,7);c.strokeStyle='#1119';c.lineWidth=8;c.stroke();c.strokeStyle='white';c.lineWidth=4;c.stroke()}
 chips('shades',Array.from({length:9},(_,i)=>toHex(rgb($('color').value).map(x=>i<4?x*(.25+.1875*i):x+(255-x)*(i-4)*.2))))
 swatches()
}
export function color(hex,compute=true){
 if(!/^#[a-f0-9]{6}$/i.test(hex))return
 $('color').value=hex;$('hex').value=hex.toUpperCase()
 if(compute){
 let [r,g,b]=rgb(hex).map(x=>x/255),m=Math.max(r,g,b),d=m-Math.min(r,g,b)
 val=m;sat=m?d/m:0;if(d)hue=60*((m===r?(g-b)/d+6:m===g?(b-r)/d+2:(r-g)/d+4)%6)
 }paint()
}
$('color').oninput=e=>color(e.target.value)
$('hex').onchange=e=>{let s=e.target.value.trim().replace('#','');if(s.length===3)s=[...s].map(x=>x+x).join('');color(/^[a-f0-9]{6}$/i.test(s)?'#'+s:$('color').value)}
$('collection').onchange=swatches
$('star').onclick=()=>{let x=$('color').value;saved=saved.includes(x)?saved.filter(y=>y!==x):[x,...saved].slice(0,9);remember();$('collection').selectedIndex=1;swatches()}
$('swap').onclick=()=>{let x=$('second').value;$('second').value=$('color').value;color(x)}
function pick(e){
 let r=wheel.getBoundingClientRect(),x=(e.clientX-r.left)*440/r.width,y=(e.clientY-r.top)*440/r.height
 if(e.type==='pointerdown')mode=Math.hypot(x-220,y-220)>168
 if(mode)hue=(360+Math.atan2(x-220,220-y)*180/Math.PI)%360
 else {sat=Math.max(0,Math.min(1,(x-104)/232));val=Math.max(0,Math.min(1,(336-y)/232))}
 color(hsv(),false)
}
wheel.onpointerdown=e=>{wheel.setPointerCapture(e.pointerId);pick(e)}
wheel.onpointermove=e=>{if(e.buttons)pick(e)}
export function mixer(dialog){
 dialog('Mezclador','<div id="channels"></div>')
 let box=$('channels')
 let rows=[...'RGBHSL'].map((k,i)=>{
 let label=document.createElement('label'),o=document.createElement('output'),r=document.createElement('input')
 label.textContent=['Rojo','Verde','Azul','Tono','Saturación','Luminosidad'][i];r.type='range';r.max=i<3?255:i===3?360:100;label.append(o,r);box.append(label)
 r.oninput=()=>{
 let v=rows.map(q=>+q.r.value)
 if(i<3)color(toHex(v))
 else{hue=v[3];let l=v[5]/100;val=l+v[4]/100*Math.min(l,1-l);sat=val?2*(1-l/val):0;color(hsv(),false)}
 update(i<3?0:1)
 };return {r,o}
 })
 function update(skip){
 let l=val*(1-sat/2),values=[...rgb($('color').value),hue,100*(l===0||l===1?0:(val-l)/Math.min(l,1-l)),l*100]
 rows.forEach(({r,o},i)=>{if(Math.floor(i/3)!==skip)r.value=Math.round(values[i]);o.value=r.value})
 box.style.borderTop='16px solid '+$('color').value;box.style.paddingTop='16px'
 }update()
}
color('#663044')

setupPicker(gothic)
