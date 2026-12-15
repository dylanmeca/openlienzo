const valid=/^#[0-9a-f]{6}$/i
const names={color:'Color activo',second:'Segundo color',letterColor:'Texto',dye:'Tinte de la tela',thread:'Segundo tinte',skin:'Piel del maniquí',stitch:'Hilo',decorBase:'Base del adorno',decorMetal:'Detalle del adorno',shapeColor:'Forma'}
function label(el){
 return names[el.id]||el.closest('label')?.firstChild?.textContent.trim()||'Color del diseño'
}
function sync(el){
 const v=valid.test(el.value)?el.value:'#000000'
 el.style.backgroundColor=v
 el.setAttribute('aria-label',label(el)+' · '+v.toUpperCase())
 el.setAttribute('aria-haspopup','dialog')
}
function hex(h,s,l){
 const a=s*Math.min(l,1-l)
 return '#'+[0,8,4].map(n=>{
 const k=(n+h/30)%12
 return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')
 }).join('')
}
export function setupPicker(palette){
 const selector='input[data-tone]'
 document.querySelectorAll(selector).forEach(sync)
 // Los botones reflejan el valor en el atributo, incluso al intercambiar colores.
 new MutationObserver(changes=>{
 for(const change of changes){
 if(change.target.matches?.(selector))sync(change.target)
 for(const n of change.addedNodes)if(n.nodeType===1){
 if(n.matches(selector))sync(n)
 n.querySelectorAll(selector).forEach(sync)
 }
 }
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['value']})
 const d=document.createElement('dialog')
 d.id='croma'
 d.setAttribute('aria-labelledby','chromTitle')
 d.innerHTML=`<div class="row"><div><small id="chromName"></small><h2 id="chromTitle">Círculo cromático</h2></div><button id="chromClose" aria-label="Cerrar">×</button></div>
 <div class="disc" tabindex="0" role="group" aria-label="Tono y saturación. Usa las flechas para mover el selector."><canvas width="360" height="360"></canvas><i></i></div>
 <label>Luminosidad <output></output><input type="range" min="0" max="100" step="0.1"></label>
 <div class="tones"></div>
 <div class="row readout"><button id="previousTone" title="Restaurar el color original" aria-label="Restaurar el color original"></button><span id="nextTone"></span><label for="toneHex">HEX</label><input id="toneHex" maxlength="7" spellcheck="false" autocomplete="off"></div>
 <div class="row"><button id="chromUndo">Cancelar</button><button id="chromApply">Aplicar color</button></div>`
 document.body.append(d)
 const q=s=>d.querySelector(s),disc=q('.disc'),pin=q('i'),ctx=q('canvas').getContext('2d'),slider=q('input'),code=q('#toneHex'),apply=q('#chromApply')
 let target,h=0,s=0,l=.5,value,last
 function draw(){
 const light=Math.max(.22,Math.min(.78,l))
 if(last===light)return
 last=light
 const image=ctx.createImageData(360,360),data=image.data
 for(let y=0;y<360;y++)for(let x=0;x<360;x++){
 const u=(x-179.5)/180,v=(y-179.5)/180,r=Math.min(1,Math.hypot(u,v)),angle=(Math.atan2(u,-v)*6/Math.PI+12)%12
 const i=4*(360*y+x),a=r*Math.min(light,1-light)
 for(let j=0;j<3;j++){
 const k=(angle+12-j*4)%12
 data[i+j]=255*(light-a*Math.max(-1,Math.min(k-3,9-k,1)))
 }
 data[i+3]=255
 }
 ctx.putImageData(image,0,0)
 }
 function show(typing=false){
 value=hex(h,s,l)
 if(!typing)code.value=value.toUpperCase()
 code.removeAttribute('aria-invalid');apply.disabled=false
 q('#nextTone').style.background=value
 slider.value=l*100
 slider.style.background='linear-gradient(to right,#000,'+hex(h,s,.5)+',#fff)'
 q('output').value=Math.round(l*1000)/10+' %'
 const t=h*Math.PI/180
 pin.style.left=(50+50*s*Math.sin(t))+'%'
 pin.style.top=(50-50*s*Math.cos(t))+'%'
 pin.style.background=value
 draw()
 }
 function load(v,typing=false){
 const [r,g,b]=v.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
 const max=Math.max(r,g,b),min=Math.min(r,g,b),diff=max-min
 l=(max+min)/2;s=diff?diff/(1-Math.abs(2*l-1)):0
 if(diff)h=60*((max===r?(g-b)/diff+6:max===g?(b-r)/diff+2:(r-g)/diff+4)%6)
 show(typing)
 }
 function move(x,y){
 s=Math.min(1,Math.hypot(x,y))
 if(s)h=(360+Math.atan2(x,-y)*180/Math.PI)%360
 show()
 }
 function point(e){
 const b=disc.getBoundingClientRect()
 move(2*(e.clientX-b.left)/b.width-1,2*(e.clientY-b.top)/b.height-1)
 }
 disc.onpointerdown=e=>{disc.setPointerCapture(e.pointerId);point(e)}
 disc.onpointermove=e=>{if(disc.hasPointerCapture(e.pointerId))point(e)}
 disc.onkeydown=e=>{
 const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
 if(!dir)return
 e.preventDefault()
 const k=e.shiftKey ? .1 : .01,t=h*Math.PI/180
 move(s*Math.sin(t)+k*dir[0],-s*Math.cos(t)+k*dir[1])
 }
 slider.oninput=()=>{l=slider.value/100;show()}
 code.oninput=()=>{
 let v=code.value.trim().replace(/^#/,'')
 if(v.length===3)v=[...v].map(x=>x+x).join('')
 if(valid.test('#'+v))load('#'+v,true)
 else{code.setAttribute('aria-invalid','true');apply.disabled=true}
 }
 code.onkeydown=e=>{if(e.key==='Enter')apply.click()}
 for(const c of palette){
 const b=document.createElement('button');b.title=c;b.style.background=c;b.onclick=()=>load(c);q('.tones').append(b)
 }
 q('#chromClose').onclick=q('#chromUndo').onclick=()=>d.close()
 q('#previousTone').onclick=()=>load(target.value)
 apply.onclick=()=>{
 d.close()
 if(value===target.value.toLowerCase())return
 target.value=value
 for(const name of ['input','change'])target.dispatchEvent(new Event(name,{bubbles:true}))
 }
 d.onkeydown=e=>e.stopPropagation()
 document.addEventListener('click',e=>{
 if(!e.target.matches(selector))return
 target=e.target
 if(!valid.test(target.value))target.value='#000000'
 q('#chromName').textContent=label(target)
 q('#previousTone').style.background=target.value
 load(target.value);d.showModal();disc.focus({preventScroll:true})
 })
}
