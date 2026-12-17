import {patternMask} from './corte.js'
import {realism,bake,finish} from './realismo.js'
import {extract} from './photo.js'
import {recipe,gothic,tailor,weave} from './loom.js'
import {defaults,materials,cloth} from './studio.js'
import {slider} from './advanced.js'
import {canvas,faces,S} from './art.js'
import {settings} from './paint.js'
const $=id=>document.getElementById(id)
const storage='openlienzo.tejidos.1'
function library(){
 try{let items=JSON.parse(localStorage.getItem(storage));if(Array.isArray(items))return items}catch{}
 return []
}
export function fabricWorkshop(api,edit){
 const {dialog,btn,modal,L,change,layer,area,add,setTip,say}=api,l=L()
 const o={...defaults,...recipe,...realism,bodyZone:api.docs().indexOf(api.doc()),color:$('color').value,name:settings.material==='Plano'?'Cuero':settings.material,...(edit?{volume3:0,...l.fabric}:{})}
 let saved=library()
 dialog('Taller de tejidos',`<section id="loom">
 <div class="sample"><canvas id="fabricView" width="1024" height="208"></canvas></div>
 <div id="samples"></div><input hidden type="file" id="photoFile" accept="image/*"><button id="fromPhoto">Extraer textura de una foto</button>
 <div class="pair"><label>Tejido<select id="weave"></select></label><label>Tinte<div class="row"><input type="button" data-tone id="dye"><input id="hexDye" maxlength="7" aria-label="Tinte hexadecimal"></div></label></div>
 <div class="pair"><label>Repetición<select id="fitPattern"></select></label><label>Muestreo del tejido<select id="quality"><option value="1">1× · Rápido</option><option value="2">2× · Normal</option><option value="4">4× · Fino</option><option value="8">8× · Máximo</option></select></label></div><div id="loomTabs"></div>
 <div id="loomBody"></div>
 <div id="fabricBtns"></div><small id="loomStatus" role="status"></small>
 </section>`)
 const status=t=>$('loomStatus').textContent=t
 function select(el,values,key){
 for(let s of values)el.add(new Option(s,s))
 el.value=o[key];el.onchange=()=>{o[key]=el.value;sample()}
 }
 select($('fitPattern'),['Ajustar al perímetro','Escala común','Libre'],'fit')
 $('quality').value=o.quality;$('quality').onchange=e=>o.quality=+e.target.value
 function names(){return o.photo?[...materials,'Fotografía']:materials}
 function rebuild(){ $('weave').replaceChildren();select($('weave'),names(),'name') }
 rebuild()
 $('fromPhoto').onclick=()=>$('photoFile').click()
 $('photoFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
 const photo=await extract(file)
 if(!e.target.isConnected)return
 load({...realism,photo,name:'Fotografía',mix:0,grain:50,relief:50,other:'Encaje'})
 status('Muestra central con luz compensada. Ajusta el tinte, la escala y la textura.')
 }catch{status('No se pudo leer la foto. Prueba con un PNG o JPEG.')}
 e.target.value=''
 }
 function tint(){ $('dye').value=$('hexDye').value=o.color }
 tint()
 $('dye').oninput=e=>{o.color=e.target.value;tint();sample()}
 $('hexDye').oninput=e=>{if(/^#?[a-f0-9]{6}$/i.test(e.target.value)){o.color='#'+e.target.value.replace('#','');tint();sample()}}
 $('hexDye').onblur=tint
 let frame
 function sample(){
 cancelAnimationFrame(frame)
 frame=requestAnimationFrame(()=>{
 const c=$('fabricView')?.getContext('2d');if(!c)return
 const tile=weave(o)
 if((o.volume3&&o.name!=='Plano')||o.zip||o.lapels||o.pockets||o.cuffs){
 const sheet=canvas(768,256),sc=sheet.getContext('2d'),pat=sc.createPattern(tile,'repeat')
 pat.setTransform(new DOMMatrix().rotate(o.angle).scale(o.scale/200))
 sc.fillStyle=pat;sc.fillRect(0,0,768,256);bake(sc,o,0);finish(sc,o,0,false)
 c.clearRect(0,0,1024,208);if(o.zip||o.lapels||o.pockets||o.cuffs){
 const sleeve=canvas(512,256),ss=sleeve.getContext('2d');ss.fillStyle=pat;ss.fillRect(0,0,512,256)
 bake(ss,o,1);finish(ss,o,1,false)
 c.drawImage(sheet,0,0,256,256,408,0,208,208)
 c.drawImage(sleeve,0,0,128,256,298,0,104,208);c.drawImage(sleeve,0,0,128,256,622,0,104,208)
 }else c.drawImage(sheet,0,50,768,156,0,0,1024,208)
 return
 }
 const p=c.createPattern(tile,'repeat')
 p.setTransform(new DOMMatrix().rotate(o.angle).scale(o.scale/100))
 c.clearRect(0,0,1024,208);c.fillStyle=p;c.fillRect(0,0,1024,208)
 })
 }
 function load(params){
 Object.assign(o,{volume3:0},params,{bodyZone:api.docs().indexOf(api.doc())});$('quality').value=o.quality;$('fitPattern').value=o.fit;rebuild();tint();tab(4);sample()
 }
 for(let [label,name,color,shine,rough] of gothic){
 let preset={...defaults,...recipe,...realism,bodyZone:o.bodyZone,name,color,shine,rough}
 let b=btn($('samples'),label,()=>{load({...preset,lapels:o.lapels,zip:o.zip,pockets:o.pockets,cuffs:o.cuffs});status(label)})
 b.textContent='';let sw=canvas(92,56);sw.getContext('2d').drawImage(weave(preset),0,0,92,56);b.append(sw)
 }
 const tabs=['Fibras','Luz y uso','Combinar','Mis telas','Realismo']
 if(!o.bodyZone)tabs.push('Detalles')
 const controls=[
 [['grain','Textura',0,100],['density','Densidad',0,100],['scale','Escala',20,300,'%'],['angle','Dirección',-180,180,'°'],['relief','Relieve',0,100],['seed','Semilla',1,100]],
 [['shine','Reflejos',0,100],['rough','Rugosidad',0,100],['light','Luz',-180,180,'°'],['wear','Desgaste',0,100],['trans','Transparencia',0,100,'%'],['tint','Variación de color',0,100]],
 [['mix','Proporción',0,100,'%']],
 [],[['volume3','Volumen',0,100,'%'],['creases','Pliegues',0,100,'%'],['stress','Tensión',0,100,'%'],['patina','Pátina',0,100,'%']]
 ]
 function tab(index){
 const box=$('loomBody');box.replaceChildren()
 Array.from($('loomTabs').children).forEach((b,i)=>b.classList.toggle('active',i===index))
 if(index===3){
 box.innerHTML='<div class="row"><input id="fabricName" maxlength="36" placeholder="Nombre del tejido" aria-label="Nombre del tejido"><button id="saveFabric">Guardar</button></div><div id="swatchList"></div>'
 const persist=()=>{try{localStorage.setItem(storage,JSON.stringify(saved));tab(3);status('Biblioteca local actualizada')}catch{status('El navegador no permite guardar la biblioteca.')}}
 $('saveFabric').onclick=()=>{let name=$('fabricName').value.trim()
 if(!name)return status('Escribe un nombre para guardar esta tela.')
 saved.unshift({name,params:{...o}});persist()}
 for(let item of saved){
 let row=document.createElement('div');row.className='row';$('swatchList').append(row)
 let b=btn(row,item.name,()=>{
 if(typeof item.params.photo==='string')return status('Vuelve a extraer la textura de la foto para usar esta muestra antigua.')
 load(item.params);status(item.name)
 })
 let sw=canvas(60,32);sw.getContext('2d').drawImage(weave(item.params),0,0,60,32);b.prepend(sw)
 btn(row,'Eliminar',e=>{if(e.currentTarget.textContent==='Confirmar'){saved=saved.filter(x=>x!==item);persist()}else e.currentTarget.textContent='Confirmar'})
 }
 return
 }
 let grid=document.createElement('div');grid.className='pair';box.append(grid)
 if(index===5){
 const note=document.createElement('small')
 note.textContent='Activa cada pieza y ajusta sus medidas en píxeles. Se ajustará al contorno de la capa.'
 box.prepend(note)
 for(const [key,title,start,lo,hi] of [['lapels','Ancho del cuello',26,12,39],['zip','Posición del cierre',64,16,112],['pockets','Altura de bolsillos',42,26,94],['cuffs','Largo del puño',14,6,29]]){
 const row=document.createElement('div'),lab=document.createElement('label'),check=document.createElement('input')
 check.type='checkbox';check.id='piece_'+key;check.checked=!!o[key];lab.append(check,' '+title);row.append(lab);grid.append(row)
 const range=slider(row,'',lo,hi,o[key]||start,v=>{o[key]=v;sample()},' px')
 range.disabled=!o[key]
 check.onchange=()=>{range.disabled=!check.checked;o[key]=check.checked?+range.value:0;sample()}
 }
 return
 }
 if(index===4){
 const note=document.createElement('small')
 note.textContent='Los pliegues y las sombras se guardan en el PNG. Los reflejos que se mueven al girar el maniquí solo se ven en Materiales.'
 box.prepend(note)
 }
 if(index===2){
 grid.innerHTML='<label>Segunda tela<select id="other"></select></label><label>Segundo tinte<input type="button" data-tone id="thread"></label><label>Método<select id="method"></select></label>'
 select($('other'),names(),'other');select($('method'),['Mezcla','Superponer','Entrelazar'],'mode')
 $('thread').value=o.thread;$('thread').oninput=e=>{o.thread=e.target.value;sample()}
 }
 for(let [key,title,min,max,suffix] of controls[index])slider(grid,title,min,max,o[key],v=>{o[key]=v;sample()},suffix).id='tex_'+key
 }
 tabs.forEach((s,i)=>btn($('loomTabs'),s,()=>tab(i)))
 tab(4);sample()
 async function apply(paint){
 const data={...o},root=$('loom')
 if(root.inert)return
 root.inert=true;status('Preparando tejido…')
 let img,worker
 try{
 const result=await new Promise((ok,fail)=>{
 worker=new Worker(new URL('./tejido-worker.js',import.meta.url),{type:'module'})
 worker.onerror=fail;worker.onmessage=e=>ok(e.data);worker.postMessage(data)
 })
 img=canvas();img.getContext('2d').drawImage(result,0,0);result.close()
 }catch{img=cloth(data)}finally{worker?.terminate()}
 if(!modal.open||!root.isConnected)return
 modal.close()
 if(edit)change(()=>{l.quickMaterial=false;l.fabric=data;l.img=img;l.name=o.name;l.fabricBrush=paint||l.fabricBrush})
 else{let n=layer(o.name,img);n.fabric=data;n.fabricBrush=paint;n.cut=paint?canvas():area();add(n)}
 if(paint){setTip('Redondo');say('Pinta para extender la tela · Borrador para recortar')}
 }
 btn($('fabricBtns'),edit?'Aplicar cambios':'Crear capa de tejido',()=>apply(false))
 btn($('fabricBtns'),edit?'Seguir pintando':'Pintar con tela',()=>apply(true))
 status(edit?'Los cambios conservan el contorno.':'Crea una capa y elige Ajustar corte para definir el cuello, las mangas o las piernas.')
}
export function tailoring(api){
 const {L,modal,btn,dialog,layer,change,doc,say}=api,l=L()
 const o={contact:0,stiffness:50,tension:50,weight:50,volume:0,folds:0,shadow:0,hem:60,seam:68,width:4,pitch:4,stitch:'#cebda7',...l.tailoring}
 dialog('Confección','<p>Aplica acabados a los paneles laterales de la tela. Cada acabado se crea en una capa independiente.</p><canvas id="sewPreview" width="640" height="180"></canvas><div id="sewGrid" class="pair"></div><label>Hilo<input type="button" data-tone id="stitch"></label>')
 const pants=$('piece').selectedIndex===1
 let frame
 function preview(){
 cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
 let c=$('sewPreview')?.getContext('2d');if(!c)return
 let m=canvas(),a=m.getContext('2d');a.drawImage(l.img,0,0)
 if(l.cut){a.globalCompositeOperation='destination-in';a.drawImage(l.cut,0,0)}
 a.globalCompositeOperation='source-over';a.drawImage(tailor(l,o,pants),0,0)
 c.clearRect(0,0,640,180)
 // Give each painted panel room and zoom to its visible bounds.
 const pixels=a.getImageData(0,0,m.width,m.height).data,boxes=[]
 for(let f of faces.filter(f=>f.n<4)){
 let left=m.width,top=m.height,right=0,bottom=0
 for(let y=f.y*S;y<(f.y+f.h)*S;y++)for(let x=f.x*S;x<(f.x+f.w)*S;x++){
 if(pixels[(y*m.width+x)*4+3]<3)continue
 left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
 }
 if(right>=left)boxes.push({left,top,w:right-left+1,h:bottom-top+1})
 }
 const ratio=boxes.reduce((s,b)=>s+b.w/b.h,0),height=Math.min(164,(640-8*boxes.length)/ratio)
 let at=(640-height*ratio-8*(boxes.length-1))/2
 for(let b of boxes){
 const width=height*b.w/b.h
 c.drawImage(m,b.left,b.top,b.w,b.h,at,(180-height)/2,width,height);at+=width+8
 }
 if(!boxes.length){c.fillStyle='#eee';c.font='18px Arial';c.fillText('Primero pinta sobre el torso o las extremidades.',24,92)}
 $('sewApply').disabled=!boxes.length
 })
 }
 for(let [key,title,min,max] of [['volume','Volumen',0,100],['folds','Pliegues',0,100],['contact','Contacto',0,100],['stiffness','Rigidez',0,100],['weight','Peso',0,100],['tension','Tensión',0,100],['shadow','Sombra de axila',0,100],['hem','Dobladillo',0,100],['seam','Costura',0,100],['width','Ancho',2,12],['pitch','Puntada',2,12]]){
 if(pants&&key==='shadow')continue
 slider($('sewGrid'),title,min,max,o[key],v=>{o[key]=v;preview()})
 }
 $('stitch').value=o.stitch;$('stitch').oninput=e=>{o.stitch=e.target.value;preview()};preview()
 btn(modal,'Añadir acabados',()=>{
 const entries=[['Volumen y pliegues',o.contact||o.volume||o.folds||(!pants&&o.shadow),{hem:0,seam:0}],['Dobladillo',o.hem,{contact:0,volume:0,folds:0,shadow:0,seam:0}],['Costura',o.seam,{contact:0,volume:0,folds:0,shadow:0,hem:0}]]
 modal.close()
 change(()=>{l.tailoring={...o};let pos=doc().sel
 for(let [name,active,omit] of entries)if(active){
 const params={...o,...omit}
 const n=layer(name,tailor(l,params,pants))
 n.sewing={pants,fabric:l.fabric,params}
 if(l.cut&&patternMask(l.cut))n.sewing.pattern=l.pattern
 else if(l.cut)n.sewing.cut=l.cut
 n.group=l.group;doc().layers.splice(++pos,0,n)
 }
 doc().sel=pos})
 say('Acabados independientes · Ajusta la opacidad en Capas')
 }).id='sewApply'
}
