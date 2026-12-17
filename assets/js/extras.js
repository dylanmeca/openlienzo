import {cut} from './corte.js'
import {fabricWorkshop,tailoring} from './textil.js'
import {canvas,faces,S,locate} from './art.js'
import {maskPath,alterMask,alphaMask,paletteFrom} from './studio.js'
import {combo,slider,toggle} from './advanced.js'
import {settings,tips,finishes,selection} from './paint.js'
import {color,usePalette} from './wheel.js'
const $=id=>document.getElementById(id)
export function extensions(api){
 const {dialog,btn,modal,say,L,doc,change,add,render,layer,refresh,selected,area,setArea,reset,save,setTip,brush,icons}=api
 const val=(name,v)=>{let el=$(name);el.value=v;return el}
 function promptName(title,old,fn){
 dialog(title,'<input id="tag" maxlength="32" aria-label="Nombre">')
 val('tag',old);btn(modal,'Guardar',()=>{let s=$('tag').value.trim();if(s){modal.close();fn(s)}})
 }
 function fabric(edit=false){fabricWorkshop(api,edit)}
 $('cloth').onclick=()=>fabric()
 $('extract').onclick=()=>$('sample').click()
 $('sample').onchange=async e=>{
 try{let a=paletteFrom(await createImageBitmap(e.target.files[0]));if(a.length){usePalette(a);color(a[0]);api.schedule();$('left').classList.add('show');$('collection').scrollIntoView({block:'nearest'});say('Paleta extraída · '+a.length+' colores')}}
 catch{say('No se pudo leer la imagen')}e.target.value=''
 }
 function fit(mode){
 $('work').blur()
 document.body.classList.toggle('focus',mode===2);document.body.classList.toggle('simple',mode===0);$('work').selectedIndex=mode
 }
 $('work').onchange=()=>fit($('work').selectedIndex)
 $('wide').onclick=()=>fit(document.body.classList.contains('focus')?1:2)
 function adjust(){
 let l=L(),a={bright:100,contrast:100,sat:100,hue:0,...l.adjust}
 dialog('Ajustar color','<canvas id="adjustView" width="320" height="170"></canvas>')
 let c=$('adjustView').getContext('2d')
 const preview=()=>{c.clearRect(0,0,320,170);c.filter='brightness('+a.bright+'%) contrast('+a.contrast+'%) saturate('+a.sat+'%) hue-rotate('+a.hue+'deg)';let r=Math.min(320/l.img.width,170/l.img.height);c.drawImage(l.img,(320-l.img.width*r)/2,0,l.img.width*r,l.img.height*r)}
 for(let [k,t] of [['bright','Brillo'],['contrast','Contraste'],['sat','Saturación'],['hue','Tono']])slider(modal,t,k==='hue'?-180:0,k==='hue'?180:200,a[k],v=>{a[k]=v;preview()})
 preview();btn(modal,'Aplicar',()=>{modal.close();change(()=>l.adjust=a)})
 btn(modal,'Restablecer color',()=>{modal.close();change(()=>delete l.adjust)})
 }
 function crop(){
 let l=L(),a=l.crop?[...l.crop]:[0,0,100,100]
 dialog('Recortar imagen','<canvas id="cropView" width="320" height="192"></canvas>')
 let c=$('cropView').getContext('2d')
 function show(){let w=l.img.width,h=l.img.height,r=Math.min(320/w,192/h)
 c.clearRect(0,0,320,192);c.drawImage(l.img,0,0,w*r,h*r);c.fillStyle='#000a';c.beginPath();c.rect(0,0,320,192);c.rect(a[0]*w*r/100,a[1]*h*r/100,(a[2]-a[0])*w*r/100,(a[3]-a[1])*h*r/100);c.fill('evenodd')}
 ;['Izquierda','Arriba','Derecha','Abajo'].forEach((t,i)=>slider(modal,t,0,100,a[i],v=>{a[i]=v;show()},'%'));show()
 btn(modal,'Aplicar recorte',()=>{if(a[2]<=a[0]||a[3]<=a[1])return;modal.close();change(()=>l.crop=a)})
 btn(modal,'Quitar recorte',()=>{modal.close();change(()=>delete l.crop)})
 }
 function groups(){
 let list=doc().layers.filter(l=>l.marked);if(!list.length)list=[L()]
 promptName('Agrupar '+list.length+' capas','Grupo',name=>change(()=>list.forEach(l=>{l.group=name;l.marked=false})))
 }
 function groupMenu(group){
 let members=doc().layers.filter(l=>l.group===group||l.group?.startsWith(group+'/'))
 dialog('Grupo','<p id="groupTitle"></p>')
 $('groupTitle').textContent=group+' · '+members.length+' capas'
 const act=(s,fn)=>btn(modal,s,()=>{modal.close();change(fn)})
 let show=!members.some(l=>l.visible)
 act(show?'Mostrar grupo':'Ocultar grupo',()=>members.forEach(l=>l.visible=show))
 act('Seleccionar grupo',()=>members.forEach(l=>l.marked=true))
 act(doc().folded?.includes(group)?'Desplegar':'Plegar',()=>{doc().folded=doc().folded?.includes(group)?doc().folded.filter(x=>x!==group):[...(doc().folded||[]),group]})
 act('Crear subgrupo con capas marcadas',()=>{})
 const child=modal.lastChild
 child.onclick=()=>promptName('Nombre del subgrupo','Detalles',name=>{
 const checked=members.filter(l=>l.marked)
 if(!checked.length)return say('Marca las capas del grupo antes de continuar')
 change(()=>checked.forEach(l=>{l.group=group+'/'+name;l.marked=false}))
 })
 act('Duplicar grupo',()=>{for(let l of members)doc().layers.push({...l,group:group+' copia'+l.group.slice(group.length),marked:false})})
 act('Desagrupar',()=>members.forEach(l=>delete l.group))
 }
 function operations(){
 let a=$('layerOps'),l=L(),g=$('folders');a.classList.toggle('editable',!!(l.atelier||l.fabric||l.vector||l.text||l.route||l.decoration));a.replaceChildren();g.replaceChildren()
 for(let name of new Set(doc().layers.flatMap(l=>l.group?l.group.split('/').map((_,i,a)=>a.slice(0,i+1).join('/')):[])))btn(g,'▸ '+name,()=>groupMenu(name))
 const button=(t,fn)=>{let b=btn(a,t,fn);b.disabled=l.lock;return b}
 if(l.atelier)button('Editar camisa 3D',()=>api.controls.begin())
 if(l.route)button('Editar recorrido',()=>api.controls.route(l))
 if(l.decoration)button('Editar accesorio',()=>api.ornament(l))
 if(l.fabric)button('Corte 3D',()=>api.controls.cut())
 if(l.vector)button('Editar forma',()=>api.editShape(l))
 if(l.fabric){button('Editar tejido',()=>fabric(true));button('Ajustar corte',()=>cut(api));button('Confección',()=>tailoring(api))}
 if(l.text)button('Editar texto',()=>api.editText(l))
 button('Ajustes de color',adjust)
 button(l.cut?'Máscara ✓':'Máscara',()=>{
 dialog('Máscara de capa','<p>La máscara muestra el contenido que quede dentro de tu selección.</p>')
 const act=(s,fn)=>btn(modal,s,()=>{modal.close();change(fn)})
 act('Usar selección actual',()=>l.cut=area())
 if(l.cut){act('Invertir máscara',()=>l.cut=alterMask(l.cut,'invert',0));act('Quitar máscara',()=>delete l.cut)}
 act(l.clip?'Soltar recorte':'Recortar con capa inferior',()=>l.clip=!l.clip)
 })
 button(l.alphaLock?'Alfa bloqueado':'Bloquear alfa',()=>change(()=>l.alphaLock=!l.alphaLock))
 button(l.fixed?'Posición fija':'Fijar posición',()=>change(()=>l.fixed=!l.fixed))
 btn(a,'Agrupar',groups)
 const chosen=doc().layers.filter(x=>x.marked&&x.obj&&!x.lock&&!x.fixed)
 if(chosen.length>1)btn(a,'Alinear objetos',()=>{
 dialog('Alinear objetos','<p>Marca capas de objetos de una misma cara para alinearlas o repartirlas.</p>')
 if(!locate(chosen[0].x,chosen[0].y)||chosen.some(l=>locate(l.x,l.y)!==locate(chosen[0].x,chosen[0].y)))return
 for(let [key,title] of [['x','horizontal'],['y','vertical']]){
 const sorted=chosen.slice().sort((a,b)=>a[key]-b[key]),first=sorted[0][key],last=sorted.at(-1)[key]
 btn(modal,'Centrar · '+title,()=>{modal.close();change(()=>sorted.forEach(l=>l[key]=(first+last)/2))})
 if(chosen.length>2)btn(modal,'Distribuir · '+title,()=>{modal.close();change(()=>sorted.forEach((l,i)=>l[key]=first+i*(last-first)/(sorted.length-1)))})
 }
 })
 
 btn(a,'Fusionar',()=>{
 let chosen=doc().layers.filter(x=>x.marked)
 if(chosen.length<2)chosen=doc().layers.slice(Math.max(0,doc().sel-1),doc().sel+1)
 if(chosen.length<2||chosen.some(x=>x.lock))return say('Selecciona al menos dos capas desbloqueadas')
 let start=doc().layers.indexOf(chosen[0])
 if(doc().layers.indexOf(chosen.at(-1))-start!==chosen.length-1)return say('Selecciona capas contiguas')
 change(()=>{let n=layer('Fusión',canvas());api.composite(n.img.getContext('2d'),chosen);doc().layers.splice(start,chosen.length,n);doc().sel=start})
 })
 }
 function selectionMenu(){
 dialog('Editar selección','<div id="selActions" class="pair"></div>')
 let amt=2;slider(modal,'Radio',1,8,amt,v=>amt=v,' px')
 const act=(name,fn)=>btn($('selActions'),name,()=>{modal.close();fn()})
 for(let [k,t] of [['invert','Invertir'],['expand','Expandir'],['shrink','Contraer']])act(t,()=>setArea(alterMask(area(),k,amt)))
 act('Guardar',()=>promptName('Guardar selección','Selección',n=>change(()=>{doc().areas=[...(doc().areas||[]),{name:n,img:area()}]})))
 act('Quitar',reset)
 act('Suavizar borde',()=>{let m=canvas(),c=m.getContext('2d');c.filter='blur('+amt*S+'px)';c.drawImage(area(),0,0);setArea(m)})
 for(let entry of doc().areas||[]){
 let row=document.createElement('div');row.className='row';modal.append(row)
 btn(row,entry.name,()=>{modal.close();setArea(entry.img)})
 btn(row,'Eliminar',()=>{modal.close();change(()=>doc().areas=doc().areas.filter(x=>x!==entry))})
 }
 }
 $('selectMore').onclick=selectionMenu
 let presets=[]
 try{presets=JSON.parse(localStorage.getItem('lienzoTips')||'[]')}catch{}
 function library(){
 dialog('Mis pinceles','<p>Guarda la punta y sus ajustes en este navegador.</p>')
 const persist=()=>{try{localStorage.setItem('lienzoTips',JSON.stringify(presets))}catch{say('El navegador no pudo guardar la biblioteca')}}
 btn(modal,'Guardar pincel actual',()=>promptName('Nombre del pincel',settings.tip,n=>{
 const tip=settings.tip==='Personalizado'&&settings.custom
 const custom=tip?Array.from(tip.getContext('2d').getImageData(0,0,128,128).data):null
 presets.push({name:n,params:{...settings,custom},...brush()});persist();modal.close()
 }))
 for(let item of presets){
 let r=document.createElement('div');r.className='row';modal.append(r)
 btn(r,item.name,async()=>{
 let custom=settings.custom
 const saved=item.params.custom
 if(saved){
 custom=canvas(128,128)
 const c=custom.getContext('2d')
 if(Array.isArray(saved)&&saved.length===128*128*4){
 const pixels=c.createImageData(128,128)
 pixels.data.set(saved);c.putImageData(pixels,0,0)
 }else if(typeof saved==='string'&&saved.startsWith('data:image/png;')){
 // Solo para las puntas antiguas de la biblioteca privada del navegador.
 const old=new Image()
 const ready=new Promise(resolve=>{old.onload=()=>resolve(true);old.onerror=()=>resolve(false)})
 old.src=saved
 if(!await ready)return say('No se pudo abrir la punta guardada')
 c.drawImage(old,0,0)
 }else return say('No se pudo abrir la punta guardada')
 }
 Object.assign(settings,item.params,{custom});api.loadBrush(item);modal.close();setTip(settings.tip)
 })
 btn(r,'Eliminar',()=>{presets=presets.filter(v=>v!==item);persist();library()})
 }
 }
 return {crop,operations,library,fit,selectionMenu}
}
