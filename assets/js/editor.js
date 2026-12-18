import {mobileEditor} from './movil.js'
import {fileManager} from './archivos.js'
import {atelier} from './sastreria.js'
import {newName,cleanName,garmentName,projectBlob,outputs} from './entrega.js'
import {writeOLTL,readOLTL} from './oltl.js'
import {asCanvas} from './oltl-recursos.js'
import {blank,activate,compact,beginStroke,recordPoint,finishStroke,vectorImage,symmetrical,fillFaces} from './oltl-dibujo.js'
import {accessory} from './adornos.js'
import {direct} from './directo.js'
import {variants,colors,graded} from './tintes.js'
import {mesh,warp} from './malla.js'
let controls,mobile
import {extensions} from './extras.js'
import {setupControls} from './handles.js'
import {defaults} from './studio.js'
import {recipe} from './loom.js'
import {alphaMask,selectColor,maskPath,cloth} from './studio.js'
import {effects,extractText,slider as range,toggle,combo,fold,sampled} from './advanced.js'
let handleUI,extras,rawMask=null,areaMode=0,areaShape=0,wandTolerance=18,wandGlobal=false,source=null,depth=75,reverse=false,wrinkle=false
import {canvas,faces,S,W,H,region,locate} from './art.js'
import {realism,response} from './realismo.js'
import {finishes3D,camera,draw,flat,hit,scale,rig,dirty,showMask,screen} from './view.js'
import {inspect,raster} from './review.js'
import {trims,trimPath} from './paint.js'
import {settings,tips,finishes,zones,selection,pathBrush,preview,shape,material} from './paint.js'
import {color,used,toHex,mixer,projectPalette,restorePalette} from './wheel.js'
let trim=0,spacing=100
let lasso=null,trace=[]

const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],ctx=c=>c.getContext('2d')
const icon=s=>'<i data-lucide="'+s+'"></i>',icons=()=>lucide.createIcons()
function btn(parent,label,fn,svg){
 const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);b.onclick=fn
 if(svg)b.innerHTML=icon(svg);else b.textContent=label
 parent.append(b);return b
}
let timer
function say(t){$('notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',2800)}
let docs,idx=0,tool='brush',mode=0,size=12,ink=1,scope=2,mirror=false,pose=.19,skin='#eee9e5',smile=true,history=[],future=[],uvMatrix,gesture,space=false,hue=0,sat=0,val=0
const view=$('view'),uv=$('uv'),textures=[canvas(),canvas()],temp=canvas(),modal=$('modal')
const doc=()=>docs[idx],layers=()=>doc().layers,L=()=>layers()[doc().sel]
function layer(name,img=blank,x=W/2,y=H/2){return {name,img,x,y,k:1,a:0,alpha:1,visible:true,lock:false,flip:false}}

function snapshot(){
 const {clear,...rigState}=rig
 const low=Math.max(0,Math.min(99,+$('low').value))
 const high=Math.max(low+1,Math.min(100,+$('high').value))
 return {idx,skin,pose,smile,rigState,selection:{zone:$('zone').selectedIndex,low,high,
  active:!!$('status').textContent,rawMask},docs:docs.map(d=>({...d,layers:d.layers.map(l=>({...l}))}))}
}
function remember(stack){
 stack.push(snapshot())
 // Los pasos antiguos pueden reconstruir las capas a partir de sus instrucciones.
 if(stack.length>8)compact(stack.at(-9))
}
function save(){schedule();remember(history);future=[];buttons()}
function applyState(state){
 activate(state)
 controls?.off()
 ;({docs,idx,skin,pose,smile}=state)
 Object.assign(rig,state.rigState)
 const sel=state.selection
 trace=[];pending=null;rawMask=asCanvas(sel.rawMask)||null
 lasso=rawMask?maskPath(rawMask):null
 $('zone').selectedIndex=sel.zone;$('low').value=sel.low;$('high').value=sel.high
 showMask(null);$('status').textContent=''
 render()
 if(sel.active||lasso)status()
}
function travel(a,b){
 if(!a.length)return
 schedule();remember(b);applyState(a.pop())
}
function buttons(){$('undo').disabled=!history.length;$('redo').disabled=!future.length}
$('undo').onclick=()=>travel(history,future);$('redo').onclick=()=>travel(future,history)
function add(l){controls?.off();save();layers().push(l);doc().sel=layers().length-1;render()}
$('add').onclick=()=>{add(layer('Capa '+(layers().length+1)));choose('brush')}
$('piece').onchange=e=>{idx=e.target.selectedIndex;clearArea();render();schedule();say(idx?'Editando pantalón · La camisa cubre la cintura':'Editando camisa')}
function paintLayer(c,l){
 const anchor=l.obj&&locate(l.x,l.y)
 if(anchor&&anchor.n<4&&l.projection!=='Estampado'){
 // Unroll the vertical faces into a ring so an image crosses side seams.
 const sides=faces.slice(anchor.part*6,anchor.part*6+4)
 const offset=f=>sides.slice(0,f.n).reduce((sum,x)=>sum+x.w,0)
 const width=sides.reduce((sum,x)=>sum+x.w,0)
 for(const f of sides){
 c.save();c.beginPath();c.rect(f.x*S,f.y*S,f.w*S,f.h*S);c.clip()
 const start=f.x+offset(anchor)-offset(f)+l.x-anchor.x
 for(let n=-1;n<=1;n++)drawLayer(c,{...l,x:start+n*width})
 c.restore()
 }
 }else if(anchor){c.save();c.beginPath();c.rect(anchor.x*S,anchor.y*S,anchor.w*S,anchor.h*S);c.clip();drawLayer(c,l);c.restore()}
 else drawLayer(c,l)
}
function drawLayer(c,l){
 if(l.grade&&gesture?.base&&l.img===L().img)l={...l,grade:{...l.grade}}
 if(l.grade||l.mesh)l={...l,img:warp(graded(l.img,l.grade),l.mesh)}
 c.save();c.globalAlpha=l.alpha;c.globalCompositeOperation=l.blend||'source-over';effects(l,c)
 c.translate(l.x*S,l.y*S);c.rotate(l.a);c.transform(1,0,l.shear||0,1,0,0);c.scale((l.flip?-1:1)*l.k*(l.stretch||1),l.k)
 let w=l.img.width,h=l.img.height
 if(l.crop){let [a,b,d,e]=l.crop;c.beginPath();c.rect((a/100-.5)*w,(b/100-.5)*h,(d-a)*w/100,(e-b)*h/100);c.clip()}
 if(l.projection==='Repetir'){
 let pat=c.createPattern(l.img,'repeat');pat.setTransform(new DOMMatrix().translate(-w/2,-h/2));c.fillStyle=pat;c.fillRect(-5000,-5000,10000,10000)
 }else c.drawImage(l.img,-w/2,-h/2)
 c.restore()
}
const scratch=canvas(),beneath=canvas(),tileCache=new WeakMap()
function masked(c,l,previous){
 if(l.img===blank)return
 if(!l.cut&&!l.clip)return paintLayer(c,l)
 const reusable=!l.clip&&l.cut&&l.fabric&&!l.grade&&!l.adjust&&l.x===W/2&&l.y===H/2&&l.k===1&&!l.flip&&!l.a&&!(gesture&&l===L())
 if(reusable){
 let hit=tileCache.get(l.cut)
 if(!hit||hit.img!==l.img){
 let img=canvas(),cc=ctx(img);cc.drawImage(l.img,0,0);cc.globalCompositeOperation='destination-in';cc.drawImage(l.cut,0,0)
 hit={img:l.img,pic:img};tileCache.set(l.cut,hit)
 }
 c.save();c.globalAlpha=l.alpha;c.globalCompositeOperation=l.blend||'source-over';c.drawImage(hit.pic,0,0);c.restore();return
 }
 let t=ctx(scratch);t.clearRect(0,0,scratch.width,scratch.height);paintLayer(t,{...l,alpha:1,blend:'source-over'})
 t.save();t.globalCompositeOperation='destination-in'
 if(l.cut)t.drawImage(l.cut,0,0)
 if(l.clip){
 let u=ctx(beneath);u.clearRect(0,0,beneath.width,beneath.height)
 if(previous?.visible){
 paintLayer(u,{...previous,blend:'source-over'})
 if(previous.cut){u.save();u.globalCompositeOperation='destination-in';u.drawImage(previous.cut,0,0);u.restore()}
 }
 t.drawImage(beneath,0,0)
 }
 t.restore();c.save();c.globalAlpha=l.alpha;c.globalCompositeOperation=l.blend||'source-over';c.drawImage(scratch,0,0);c.restore()
}
function composite(c,ls){ls.forEach((l,i)=>{if(l.visible)masked(c,l,ls[i-1])})}

const mask=new Path2D()
for(let f of faces)mask.rect(f.x*S,f.y*S,f.w*S,f.h*S)
let prefix=null
const coatBuffer=canvas()
function compositeFinish(i){
 const ls=docs[i].layers
 if(!ls.some(l=>l.visible&&(l.atelier||l.polish||l.fabric?.volume3&&l.fabric.name!=='Plano'))){finishes3D[i]=null;return}
 let result=finishes3D[i]??=canvas(),dest=ctx(result),cc=ctx(coatBuffer)
 dest.clearRect(0,0,result.width,result.height)
 ls.forEach((l,k)=>{
 if(!l.visible||l.img===blank)return
 cc.clearRect(0,0,result.width,result.height)
 const physical=l.atelier||l.fabric?.volume3&&l.fabric.name!=='Plano'
 masked(cc,{...l,alpha:l.polish?Math.min(1,l.alpha*8):l.alpha,img:physical?response(l.atelier?{img:l.img,fabric:{...l.atelier,rough:50,shine:38}}:l):l.img,blend:'source-over',grade:null,adjust:null,fabric:null},ls[k-1])
 if(!physical){cc.save();cc.globalCompositeOperation='source-in';cc.fillStyle=l.polish==='Pulir'?'rgb(128,62,0)':l.polish==='Matizar'?'rgb(128,253,0)':'rgb(128,224,0)';cc.fillRect(0,0,result.width,result.height);cc.restore()}
 dest.drawImage(coatBuffer,0,0)
 })
}
function compose(i){
 compositeFinish(i)
 dirty()
 let c=ctx(textures[i]);c.clearRect(0,0,W*S,H*S);c.save();c.clip(mask)
 if(i===idx&&gesture?.base&&doc().sel===layers().length-1){
 if(prefix?.g!==gesture){
 prefix={g:gesture,img:canvas()}
 composite(ctx(prefix.img),layers().slice(0,-1))
 }
 c.drawImage(prefix.img,0,0);masked(c,L(),layers().at(-2))
 }else{prefix=null;composite(c,docs[i].layers)}
 c.restore()
}
function bounds(l){
 if(!l.obj)return null
 let a=Math.abs(Math.cos(l.a)),b=Math.abs(Math.sin(l.a)),w=(a*l.img.width+b*l.img.height)*l.k/S,h=(b*l.img.width+a*l.img.height)*l.k/S
 return [l.x-w/2,l.y-h/2,w,h]
}
let animating=false
function tick(){
 if(!rig.walk){animating=false;return}
 if(!gesture&&!modal.open&&!$('fm-main').open&&!document.hidden)draw(view,textures,!!idx,mode,skin,smile,null,pose)
 requestAnimationFrame(tick)
}
function display(){
 if(!animating&&rig.walk){animating=true;requestAnimationFrame(tick)}
 let b=null
 draw(view,textures,!!idx,mode,skin,smile,b,pose)
 ctx(uv).clearRect(0,0,uv.width,uv.height);uvMatrix=flat(ctx(uv),uv.width,uv.height,textures[idx],b,false)
 $('reset').textContent=['F','D','B','I'][(Math.round(camera.yaw/(Math.PI/2))%4+4)%4]
 $('nav').hidden=mode===1
 handleUI?.(tool==='move'&&!L().fixed&&!controls?.active());controls?.redraw()
 for(let k of ['x','y']){
 let guide=$('snap'+k);guide.hidden=true
 if(gesture?.kind==='move'&&gesture[k+'snap']){
 let q=screen(L().x,L().y)
 if(q){guide.hidden=false;guide.style[k==='x'?'left':'top']=q[k]+'px'}
 }
 }
 $('zoom').textContent=Math.round(camera.zoom*100)+'%'

}
let frame=0
function refresh(){cancelAnimationFrame(frame);frame=0;compose(idx);display()}
function repaint(){if(!frame)frame=requestAnimationFrame(refresh)}
function render(){
 prefix=null
 $('finishMode').value=rig.finalView?'png':'studio'
 $('review').classList.toggle('active',!!rig.finalView)
 $('review').title=rig.finalView?'PNG en 3D · Revisar prenda':'Revisar prenda'
 $('review').lastChild.textContent=rig.finalView?'PNG · 3D':'Revisar'
 $('piece').selectedIndex=idx;zones(idx);compose(1-idx);refresh();panel();options();buttons();icons()
}
function change(fn){save();fn();render()}
const thumbnails=new WeakMap()
function panel(){
 let box=$('layers');box.replaceChildren()
 layers().forEach((l,i)=>{
 let row=document.createElement('div');box.prepend(row);if(l===L())row.className='active'
 row.draggable=true
 row.ondragstart=e=>e.dataTransfer.setData('layer-id',String(i))
 row.ondragover=e=>e.preventDefault()
 row.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('layer-id');if(!id||!layers()[+id]||layers()[+id].lock)return;change(()=>{let item=layers().splice(+id,1)[0];layers().splice(i,0,item);doc().sel=i})}
 let mark=document.createElement('input');mark.type='checkbox';mark.title='Seleccionar varias capas';mark.checked=!!l.marked;mark.onclick=e=>{e.stopPropagation();l.marked=mark.checked;row.classList.toggle('marked',l.marked);extras.operations();icons();schedule()};row.append(mark);row.classList.toggle('marked',!!l.marked)
 let eye=btn(row,l.visible?'Ocultar':'Mostrar',e=>{e.stopPropagation();change(()=>l.visible=!l.visible)},l.visible?'eye':'eye-off')
 let pic=canvas(80,80),p=ctx(pic);row.append(pic)
 let mini=thumbnails.get(l.img)
 if(!mini||mini.cut!==l.cut){
 const small=canvas(80,80),t=ctx(small)
 t.drawImage(l.img,0,0,80,80)
 if(l.cut&&!l.obj){t.globalCompositeOperation='destination-in';t.drawImage(l.cut,0,0,80,80)}
 mini={cut:l.cut,small};thumbnails.set(l.img,mini)
 }
 p.drawImage(mini.small,0,0)
 let s=document.createElement('span');s.textContent=l.name;row.append(s)
 if(l.group||l.cut||l.clip||l.alphaLock){let sub=document.createElement('em');sub.textContent=[l.group,l.cut?'Máscara':'',l.clip?'Recorte':'',l.alphaLock?'α':''].filter(Boolean).join(' · ');s.append(sub)}
 row.onclick=()=>{controls.off();doc().sel=i;if(l.obj)tool='move';render();schedule()}
 row.ondblclick=rename
 btn(row,l.lock?'Desbloquear':'Bloquear',e=>{e.stopPropagation();change(()=>l.lock=!l.lock)},l.lock?'lock':'lock-open')
 })
 filterLayers();extras?.operations();let a=$('actions');a.replaceChildren()
 btn(a,'Renombrar',rename,'pencil')
 btn(a,'Duplicar',duplicate,'copy')
 for(let dir of [1,-1])btn(a,dir>0?'Subir':'Bajar',()=>change(()=>{let i=doc().sel,l=L();layers().splice(i,1);layers().splice(i+dir,0,l);doc().sel+=dir}),dir>0?'arrow-up':'arrow-down').disabled=!layers()[doc().sel+dir]||L().lock
 btn(a,'Eliminar',remove,'trash-2').disabled=L().lock
}
function duplicate(){add({...L(),name:L().name+' copia',lock:false})}
function remove(){if(!L().lock)change(()=>{layers().splice(doc().sel,1);if(!layers().length)layers().push(layer('Capa 1'));doc().sel=Math.max(0,doc().sel-1)})}
function slider(label,min,max,v,suffix,fn,record=false){
 let el=document.createElement('label'),o=document.createElement('output'),r=document.createElement('input')
 el.textContent=label;o.textContent=v+suffix;r.type='range';r.min=min;r.max=max;r.value=v
 if(label==='Tamaño')r.dataset.control='size'
 if(label==='Opacidad')r.dataset.control='ink'
 let started=false;r.oninput=()=>{if(record&&!started){save();started=true}o.textContent=r.value+suffix;fn(+r.value)}
 r.onchange=()=>started=false;el.append(o,r);$('options').append(el)
}
function options(){
 all('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool))
 all('[data-mode]').forEach(b=>b.classList.toggle('active',+b.dataset.mode===mode))
 let p=$('options');p.replaceChildren();let l=L()
 view.style.cursor=tool==='move'?'move':'crosshair'
 $('blend').value=l.blend||'source-over';$('blend').disabled=l.lock
 const title=document.createElement('h2');title.textContent=document.querySelector('[data-tool="'+tool+'"]').ariaLabel;p.append(title)
 if(controls?.options(p))return
 function list(label,values,current,fn){
 let el=document.createElement('label');el.textContent=label;let s=document.createElement('select')
 for(const v of values){let o=document.createElement('option');o.textContent=v;s.append(o)}
 s.selectedIndex=current;s.onchange=()=>fn(s.selectedIndex);el.append(s);p.append(el)
 }
 
 if(tool==='move'){

 if(!l.lock&&!l.fixed){
 if(l.fabric||l.route||l.vector){
 if(l.fabric)btn(p,'Ajustar sobre el maniquí',()=>controls.cut())
 if(l.route)btn(p,'Mover nodos',()=>controls.route(l))
 if(l.vector)btn(p,'Modificar forma',()=>editShape(l))
 return
 }
 if(l.obj){
 btn(p,'Deformar',()=>mesh(api))
 btn(p,'Duplicar en espejo',()=>{const q=symmetrical({x:l.x,y:l.y,f:locate(l.x,l.y)});add({...l,x:q.x,y:q.y,flip:!l.flip,a:-l.a,name:l.name+' · espejo'})}).disabled=!locate(l.x,l.y)
 list('Proyección',['Envolvente','Estampado','Repetir'],Math.max(0,['Envolvente','Estampado','Repetir'].indexOf(l.projection)),i=>change(()=>l.projection=['Envolvente','Estampado','Repetir'][i]))
 btn(p,'Recortar imagen',extras.crop)
 slider('Ancho',10,500,Math.round((l.stretch||1)*100),'%',v=>{l.stretch=v/100;refresh()},true)
 slider('Inclinación',-150,150,Math.round((l.shear||0)*100),'%',v=>{l.shear=v/100;refresh()},true)
 }
 if(l.obj)btn(p,'Centrar en el frente',()=>change(()=>{l.x=idx?249:295;l.y=idx?411:138}))
 slider('Escala',2,500,Math.round(l.k*100),'%',v=>{l.k=v/100;refresh()},true)
 slider('Rotación',-180,180,Math.round(l.a*180/Math.PI),'°',v=>{l.a=v*Math.PI/180;refresh()},true)
 btn(p,'Voltear horizontalmente',()=>change(()=>l.flip=!l.flip))
 }}
 else if(['lasso','wand-sparkles','scan-line'].includes(tool)){
 if(tool!=='scan-line')list('Operación',['Reemplazar','Sumar','Restar','Intersecar'],areaMode,i=>areaMode=i)
 if(tool==='lasso')list('Contorno',['Libre','Rectángulo','Elipse','Polígono'],areaShape,i=>{areaShape=i;trace=[];options();icons()})
 if(tool==='lasso'&&areaShape===3){btn(p,'Cerrar polígono',()=>{if(trace.length>2){completeOutline();trace=[]}});p.insertAdjacentHTML('beforeend','<p>Marca los vértices sobre una cara y cierra el polígono.</p>')}
 if(tool==='wand-sparkles'){slider('Tolerancia',0,120,wandTolerance,'',v=>wandTolerance=v);toggle(p,'Todos los píxeles similares',wandGlobal,v=>wandGlobal=v)}
 if(tool==='scan-line')p.insertAdjacentHTML('beforeend','<p>Arrastra desde el principio hasta el final de la franja. Usa simetría para seleccionar ambas extremidades.</p>')
 else p.insertAdjacentHTML('beforeend','<p>Delimita el área y pinta en su interior. Esc quita la selección.</p>')
 btn(p,'Editar selección',extras.selectionMenu)
 btn(p,'Rellenar área',()=>$('fillZone').click())
 }
 else{
 if(tool==='brush'){
 list('Punta',tips,tips.indexOf(settings.tip),i=>setTip(tips[i]))
 list('Superficie',['Libre','Cara','Pieza anatómica','Envolvente','Proyección visible'],settings.scope||0,i=>{settings.scope=i;settings.single=i===1;options()})
 }
 if(tool==='paint-bucket')list('Alcance',['Zona conectada','Cara','Pieza completa','Prenda completa','Segmento R15'],scope,i=>scope=i)
 if(l.fabric&&(tool==='brush'&&settings.tip==='Redondo'||tool==='paint-bucket')){
 toggle(p,'Pintar '+l.fabric.name,!!l.fabricBrush,v=>change(()=>l.fabricBrush=v))
 }
 if(!(l.fabric&&l.fabricBrush)&&((tool==='brush'&&settings.tip==='Redondo')||tool==='paint-bucket'))list('Acabado',finishes,finishes.indexOf(settings.material),i=>settings.material=finishes[i])
 if(['brush','eraser','slash','spline','circle','square','fold-vertical'].includes(tool))slider('Tamaño',1,80,size,' px',v=>size=v)
 if(!['lasso','pipette'].includes(tool))slider('Opacidad',1,100,Math.round(ink*100),'%',v=>ink=v/100)
 if(tool==='brush'){
 if(['Pulir','Matizar'].includes(settings.tip))p.append('Acabado en capa independiente')
 else if(tips.indexOf(settings.tip)>=3)slider('Espaciado',40,250,settings.gap,'%',v=>settings.gap=v)
 else slider('Suavidad',0,100,settings.soft,'%',v=>settings.soft=v)
 slider('Estabilización',0,85,settings.smooth,'%',v=>settings.smooth=v)
 }
 if(tool==='fold-vertical'){
 slider('Profundidad',1,100,depth,'%',v=>depth=v)
 toggle(p,'Invertir relieve',reverse,v=>reverse=v)
 toggle(p,'Arrugas',wrinkle,v=>wrinkle=v)
 p.insertAdjacentHTML('beforeend','<p>Arrastra una curva sobre una cara. Usa una capa nueva para graduar el relieve.</p>')
 }
 if(tool==='spline'){
 list('Recorrido',trims,trim,i=>{trim=i;options();icons()})
 if(trim)slider('Separación',50,200,spacing,'%',v=>spacing=v)
 }
 if(!(tool==='spline'&&trim)&&['spline','circle','square','slash'].includes(tool))toggle(p,'Conservar forma editable',settings.vector,v=>settings.vector=v)
 if(tool==='spline'||tool==='fold-vertical')slider('Curvatura',-100,100,settings.bend,' px',v=>settings.bend=v)
 if(tool==='slash'){let w=btn(p,'Rodear la pieza',()=>{settings.wrap=!settings.wrap;options();icons()});w.classList.toggle('active',settings.wrap)}
 if(tool==='lasso')p.insertAdjacentHTML('beforeend','<p>Rodea una zona de una cara. Luego pinta o rellena la selección.</p>')
 if(tool==='blend')p.insertAdjacentHTML('beforeend','<p>Arrastra sobre una cara para unir los dos colores.</p>')
  }
 if(!['move','pipette','wand-sparkles'].includes(tool)){let b=btn(p,'Simetría',()=>{mirror=!mirror;options();icons()},'flip-horizontal-2');b.append('Simetría');b.classList.toggle('active',mirror)}
 
 if(tool==='brush'||tool==='eraser'){
 let d=document.createElement('details');d.innerHTML='<summary>Dinámica del pincel</summary>';p.append(d)
 for(let [k,n,min,max] of [['flow','Flujo',1,100],['scatter','Dispersión',0,100],['twist','Rotación',-180,180],['variation','Variación de opacidad',0,100],['weight','Grosor de hilo',30,250]])range(d,n,min,max,settings[k],v=>settings[k]=v,k==='twist'?'°':'%')
 toggle(d,'Presión del lápiz',settings.pressure,v=>settings.pressure=v)
 toggle(d,'Limitar a la cara inicial',settings.single,v=>{settings.single=v;settings.scope=v?1:0;options()})
 btn(d,'Mis pinceles',extras.library)
 if(settings.tip==='Clonar')p.insertAdjacentHTML('beforeend','<p>Alt + clic fija el origen. Luego pinta para copiar. En táctil, el primer toque fija el origen.</p>')
 }
 if(!l.lock)slider('Opacidad de capa',0,100,Math.round(l.alpha*100),'%',v=>{l.alpha=v/100;refresh()},true)
}
function choose(t){
 controls?.off()
 if(t!==tool)$('right').scrollTop=0
 mobile?.close();mobile?.paintMode()
 if(t!=='lasso'&&trace.length){trace=[];showMask(lasso)}
 

 if(t==='image-plus')return openFiles()
 if(t==='type')return textTool()
 tool=t;options();icons();display()
}
all('[data-tool]').forEach(b=>b.onclick=()=>choose(b.dataset.tool))
function reset(){Object.assign(camera,{yaw:0,pitch:0,x:0,y:0,zoom:1});display()}
all('[data-mode]').forEach(b=>b.onclick=()=>{mode=+b.dataset.mode;reset();options();icons()})
$('reset').onclick=()=>{rig.focus='';rig.walk=false;rig.technical=false;reset()}
function turn(x,y){camera.yaw+=x;camera.pitch=Math.max(-1.54,Math.min(1.54,camera.pitch+y));display()}
$('prev').onclick=()=>turn(-Math.PI/2,0);$('next').onclick=()=>turn(Math.PI/2,0);$('up').onclick=()=>turn(0,.4);$('down').onclick=()=>turn(0,-.4)
$('mix').onclick=()=>mixer(dialog)
$('blend').onchange=e=>change(()=>L().blend=e.target.value)
$('minus').onclick=()=>{camera.zoom=Math.max(.45,camera.zoom/1.18);display()}
$('plus').onclick=()=>{camera.zoom=Math.min(5,camera.zoom*1.18);display()}
$('zoom').onclick=reset
function clearArea(){rawMask=null;lasso=null;showMask(null);trace=[];$('zone').selectedIndex=0;$('low').value=0;$('high').value=100;$('status').textContent='';display()}
$('unlock').onclick=()=>{clearArea();schedule()}
function status(){
 showMask(lasso||selection());display()
 $('status').textContent=(lasso?'Selección · ':'')+$('zone').selectedOptions[0].textContent+' · '+$('low').value+'–'+$('high').value+' %'
}
for(let name of ['zone','low','high'])$(name).onchange=()=>{
 $('low').value=Math.max(0,Math.min(99,+$('low').value))
 $('high').value=Math.max(+$('low').value+1,Math.min(100,+$('high').value));status()
}

function where(e,cv=e.currentTarget){
 let r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
 if(cv===view)return hit(x,y)
 let p=uvMatrix.inverse().transformPoint({x:x*uv.width/r.width,y:y*uv.height/r.height}),f=locate(p.x,p.y)
 return f?{x:p.x,y:p.y,f,flat:true}:null
}
function selectAt(p){
 let c=ctx(temp)
 for(let i=layers().length-1;i>=0;i--){
 let l=layers()[i];if(!l.visible||l.lock)continue
 c.clearRect(0,0,temp.width,temp.height);masked(c,l,layers()[i-1])
 if(c.getImageData(p.x*S,p.y*S,1,1).data[3]||(l.obj&&Math.hypot(l.x-p.x,l.y-p.y)<6)){doc().sel=i;return}
 }
}
function bucket(c,p){
 const f=p.f
 if(scope)return fillFaces(c,p,scope)
 let w=f.w*S,h=f.h*S,d=ctx(textures[idx]).getImageData(f.x*S,f.y*S,w,h).data
 let start=Math.min(w-1,Math.floor((p.x-f.x)*S))+Math.min(h-1,Math.floor((p.y-f.y)*S))*w,stack=[start],seen=new Uint8Array(w*h)
 while(stack.length){
 let i=stack.pop();if(i<0||i>=w*h||seen[i])continue;seen[i]=1
 if([0,1,2,3].some(j=>Math.abs(d[4*i+j]-d[4*start+j])>20))continue
 c.fillRect(f.x+i%w/S,f.y+Math.floor(i/w)/S,1/S,1/S)
 if(i%w)stack.push(i-1);if(i%w!==w-1)stack.push(i+1);stack.push(i-w,i+w)
 }
}
function stroke(p){
 const g=gesture,c=ctx(temp),kind=g.kind,geo=['fold-vertical','slash','spline','circle','square','blend'].includes(kind)
 if(geo&&p.f!==g.start.f)return
 recordPoint(g,p,geo)
 if(geo)c.clearRect(0,0,temp.width,temp.height)
 c.save();c.scale(S,S);c.clip(g.mask)
 c.fillStyle=$('color').value
 if(g.fabric){let pat=c.createPattern(g.fabric,'repeat');pat.setTransform(new DOMMatrix().scale(.25));c.fillStyle=pat}
 if(kind==='fold-vertical'){fold(c,g.start,p,size,depth,reverse,settings.bend,wrinkle);if(mirror)fold(c,symmetrical(g.start),symmetrical(p),size,depth,reverse,-settings.bend,wrinkle)}
 else if(kind==='brush'&&['Difuminar','Clonar'].includes(settings.tip))sampled(c,g,p,size,settings.tip,source)
 else if(kind==='paint-bucket'){bucket(c,p);if(mirror)bucket(c,symmetrical(p))}
 else if(kind==='all'){for(let f of faces)c.fillRect(f.x,f.y,f.w,f.h)}
 else if(kind==='spline'&&trim){
 const path=(a,b,k)=>trimPath(c,a,b,size,k,trims[trim],spacing,$('color').value,$('second').value)
 path(g.start,p,settings.bend);if(mirror)path(symmetrical(g.start),symmetrical(p),-settings.bend)
 }
 else if(geo){shape(c,kind,g.start,p,size,settings.wrap);if(mirror)shape(c,kind,symmetrical(g.start),symmetrical(p),size,settings.wrap)}
 else {
 if(settings.single){let f=g.start.f;c.beginPath();c.rect(f.x,f.y,f.w,f.h);if(mirror){let m=symmetrical(g.start).f;c.rect(m.x,m.y,m.w,m.h)}c.clip()}
 if(kind==='brush'&&settings.scope===2){
 c.beginPath();for(let f of faces)if(f.part===g.start.f.part||(mirror&&f.part===symmetrical(g.start).f.part))c.rect(f.x,f.y,f.w,f.h);c.clip()
 }
 if(kind==='brush'&&settings.scope===4&&!p.flat){
 c.beginPath()
 for(let f of faces.filter(f=>f.part===p.f.part||mirror&&f.part===symmetrical(p).f.part)){
 const pos=screen(f.x+f.w/2,f.y+f.h/2)
 if(pos&&hit(pos.x,pos.y)?.f===f)c.rect(f.x,f.y,f.w,f.h)
 }
 c.clip()
 }
 if(kind==='brush'&&settings.scope===3&&p.f.n<4){
 for(let f of faces)if(f.n<4&&(f.part===p.f.part||mirror&&f.part===symmetrical(p).f.part)){
 c.save();c.beginPath();c.rect(f.x,f.y,f.w,f.h);c.clip()
 let y=p.y-p.f.y+f.y,prev=g.last?.f.part===p.f.part?g.last.y-g.last.f.y+f.y:y
 c.fillRect(f.x,Math.min(y,prev)-size/2,f.w,Math.abs(y-prev)+size);c.restore()
 }
 }else p=pathBrush(c,g,p,size*g.pressure,mirror,symmetrical)
 }
 c.restore();g.last=p
 if(g.vector)L().vector={kind,weight:settings.weight,trim:kind==='spline'?trim:0,spacing,thread:$('second').value,start:{x:g.start.x,y:g.start.y,f:g.start.f},end:{x:p.x,y:p.y,f:p.f},mirror,wrap:settings.wrap,bend:settings.bend,color:$('color').value,size}
 let out
 let tone=kind==='brush'&&['Luz','Sombra'].includes(settings.tip)
 let erase=kind==='eraser'||kind==='brush'&&['Desgaste','Rasgado'].includes(settings.tip)
 let texture=temp
 if(rawMask){
 let t=ctx(scratch);t.clearRect(0,0,temp.width,temp.height);t.drawImage(temp,0,0);t.save();t.globalCompositeOperation='destination-in';t.drawImage(rawMask,0,0);t.restore();texture=scratch
 }
 if(g.eraseMask||g.paintMask){
 let m=canvas(),mc=ctx(m)
 if(g.originalCut)mc.drawImage(g.originalCut,0,0)
 else mc.fillRect(0,0,m.width,m.height)
 mc.globalCompositeOperation=g.paintMask?'source-over':'destination-out';mc.globalAlpha=ink;mc.drawImage(texture,0,0);if(L().polish&&g.paintMask){mc.globalCompositeOperation='destination-in';mc.globalAlpha=1;mc.drawImage(textures[idx],0,0)}L().cut=m;repaint();return
 }
 out=ctx(L().img);out.clearRect(0,0,temp.width,temp.height);out.drawImage(g.base,0,0)
 out.save();out.globalAlpha=ink*(tone?.35:1);out.globalCompositeOperation=erase?'destination-out':(tone&&!g.shade&&!L().clip)||L().alphaLock?'source-atop':'source-over';out.drawImage(texture,0,0);out.restore();repaint()
}
function editShape(l){
 let v={spacing:100,thread:'#cccccc',...l.vector}
 dialog('Editar forma','<input type="button" data-tone id="shapeColor" aria-label="Color de forma">')
 $('shapeColor').value=v.color;$('shapeColor').oninput=e=>v.color=e.target.value
 combo(modal,'Figura',['Línea','Curva','Elipse','Rectángulo'],['slash','spline','circle','square'].indexOf(v.kind),i=>v.kind=['slash','spline','circle','square'][i])
 if(v.kind==='spline'){
 combo(modal,'Recorrido',trims,v.trim||0,i=>v.trim=i)
 range(modal,'Separación',50,200,v.spacing||100,n=>v.spacing=n,'%')
 const thread=document.createElement('input');thread.type='button';thread.dataset.tone='';thread.value=v.thread||'#cccccc';thread.oninput=()=>v.thread=thread.value;modal.append('Segundo color',thread)
 }
 range(modal,'Grosor',1,80,v.size,n=>v.size=n,' px')
 range(modal,'Curvatura',-100,100,v.bend,n=>v.bend=n)
 toggle(modal,'Simetría',v.mirror,n=>v.mirror=n)
 btn(modal,'Aplicar cambios',()=>{modal.close();change(()=>{l.vector=v;l.img=vectorImage(v)})})
}
function prepare(l){
 if(gesture.kind==='brush'&&['Pulir','Matizar'].includes(settings.tip)){
 if(l.polish!==settings.tip){
 const m=canvas(),c=ctx(m)
 c.fillStyle=settings.tip==='Pulir'?'#fffefa':'#09090c';c.fillRect(0,0,m.width,m.height)
 l=layer(settings.tip,m);l.polish=settings.tip;l.alpha=.12;l.cut=canvas()
 layers().push(l);doc().sel=layers().length-1
 }
 gesture.paintMask=true;gesture.originalCut=l.cut;gesture.mask=selection()
 ctx(temp).clearRect(0,0,temp.width,temp.height);return
 }
 if(l.polish&&gesture.kind==='eraser'){
 gesture.eraseMask=true;gesture.originalCut=l.cut;gesture.mask=selection()
 ctx(temp).clearRect(0,0,temp.width,temp.height);return
 }
 if(l.polish){l=layer('Detalle');layers().push(l);doc().sel=layers().length-1}
 if(!l.alphaLock&&!l.fabricBrush&&settings.material!=='Plano'&&
 (gesture.kind==='brush'&&settings.tip==='Redondo'||['all','paint-bucket'].includes(gesture.kind))){
 if(!l.quickMaterial||l.fabric?.name!==settings.material||l.fabric.color!==$('color').value){
 const o={...defaults,...recipe,...realism,name:settings.material,color:$('color').value,bodyZone:idx,quality:2}
 l=layer(o.name,cloth(o));l.fabric=o;l.quickMaterial=true;l.cut=canvas()
 layers().push(l);doc().sel=layers().length-1
 }
 gesture.paintMask=true;gesture.originalCut=l.cut;gesture.mask=selection();ctx(temp).clearRect(0,0,temp.width,temp.height);return
 }
 if(l.fabric&&l.fabricBrush&&(gesture.kind==='brush'&&settings.tip==='Redondo'||['all','paint-bucket'].includes(gesture.kind))){
 gesture.paintMask=true;gesture.originalCut=l.cut;gesture.mask=selection();ctx(temp).clearRect(0,0,temp.width,temp.height);return
 }
 if((l.atelier||l.fabric||l.obj||l.vector||l.route)&&(gesture.kind==='eraser'||gesture.kind==='brush'&&['Desgaste','Rasgado'].includes(settings.tip))){
 gesture.eraseMask=true;gesture.originalCut=l.cut;gesture.mask=selection();ctx(temp).clearRect(0,0,temp.width,temp.height);return
 }
 if(l.atelier||l.fabric||l.obj||l.vector||l.route){
 l=layer('Detalle');if(gesture.kind==='brush'&&['Luz','Sombra'].includes(settings.tip)){l.clip=true;gesture.shade=true}layers().push(l);doc().sel=layers().length-1
 }

 used();gesture.mask=selection()
 if(['Difuminar','Clonar'].includes(settings.tip)){gesture.sample=canvas();ctx(gesture.sample).drawImage(textures[idx],0,0)}
 if(['brush','all','paint-bucket'].includes(gesture.kind)&&settings.material!=='Plano'&&(gesture.kind!=='brush'||settings.tip==='Redondo'))gesture.fabric=material()
 let base=canvas();paintLayer(ctx(base),{...l,alpha:1,blend:'source-over',adjust:null,grade:null})

 gesture.base=base
 beginStroke(gesture,l,{rawMask,scope,size,ink,mirror,depth,reverse,wrinkle,color:$('color').value,
  zone:$('zone').selectedIndex,low:+$('low').value,high:+$('high').value})
 delete l.sewing
 Object.assign(l,layer(l.name,canvas()),{alpha:l.alpha,obj:false})
 ctx(temp).clearRect(0,0,temp.width,temp.height)
}
$('fillZone').onclick=()=>{
 if(L().lock||!L().visible||gesture)return say('Selecciona una capa visible y desbloqueada')
 save();gesture={kind:'all'};prepare(L());stroke(null);finishStroke(gesture,L());gesture=null;render()
}
function area(){
 let m=alphaMask(selection());if(rawMask){let c=ctx(m);c.globalCompositeOperation='destination-in';c.drawImage(rawMask,0,0);c.globalCompositeOperation='source-over'}return m
}
function setArea(m){
 clearArea();rawMask=asCanvas(m);lasso=maskPath(rawMask);status();schedule()
}
function combine(m){
 if(rawMask&&areaMode){
 let q=canvas(),c=ctx(q);c.drawImage(rawMask,0,0)
 c.globalCompositeOperation=['copy','source-over','destination-out','destination-in'][areaMode];c.drawImage(m,0,0);m=q
 }
 rawMask=m;lasso=maskPath(m);status();schedule()
}
function outline(p){
 if(areaShape===1||areaShape===2)trace=trace.length?[trace[0],p]:[p]
 else trace.push(p)
 let path=new Path2D()
 for(let flip of mirror?[false,true]:[false]){
 let points=trace.map(x=>flip?symmetrical(x):x)
 let a=points[0],b=points.at(-1),dx=b.x-a.x,dy=b.y-a.y
 let tmp=new Path2D()
 if(areaShape===1)tmp.rect(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.abs(dx),Math.abs(dy))
 else if(areaShape===2)tmp.ellipse(a.x+dx/2,a.y+dy/2,Math.abs(dx/2),Math.abs(dy/2),0,0,7)
 else {if(flip)points.reverse();for(let q of points)tmp.lineTo(q.x,q.y);tmp.closePath()}
 path.addPath(tmp)
 }
 if(gesture)gesture.path=path
 pending=path;showMask(path);display()
}
let pending
function completeOutline(){
 if(trace.length>=((areaShape===1||areaShape===2)?2:3)){combine(alphaMask(pending));choose('brush')}
 else {showMask(lasso);display()}
 trace=[]
}
function height(p){
 let a=gesture.start
 if(p.f.part!==a.f.part)return
 const y=q=>q.f.n===4?0:q.f.n===5?100:(q.y-q.f.y)/1.28
 $('zone').selectedIndex=!p.f.part?1:mirror?4:7+p.f.part
 $('low').value=Math.min(99,Math.floor(Math.min(y(a),y(p))))
 $('high').value=Math.max(+$('low').value+1,Math.ceil(Math.max(y(a),y(p))))
 status()
}

function focusBody(name,position){
 rig.focus=name;rig.walk=false;camera.zoom=1;camera.x=0;camera.y=0;display()
 if(position){
 let s=screen(position.x,position.y)
 if(s){camera.zoom=2.35;camera.x=(view.clientWidth/2-s.x)*camera.zoom;camera.y=(view.clientHeight/2+12-s.y)*camera.zoom}
 }
 display()
}
view.ondblclick=e=>{
 if(mobile?.navigating())return
 if(mode===0&&tool==='move'&&!L().obj){const p=where(e);if(p?.body)focusBody(p.body,p);return}
 if(tool!=='move'||!L().obj||L().lock||L().fixed)return
 if(L().decoration)accessory(api,L());else if(L().text)textTool(L());else extras.crop()
}
function start(e,cv=e.currentTarget){
 if(gesture)return
 if(rig.walk){rig.walk=false;display();say('Movimiento en pausa para editar')}
 const p=where(e,cv)
 if(e.pointerType!=='touch'||cv!==view)cv.setPointerCapture(e.pointerId)
 let kind=space||e.shiftKey||e.button===1?'pan':e.button===2||!p?(mode===1?'pan':'orbit'):tool
 if(cv===view&&mobile?.navigating())kind=mode===1?'pan':'orbit'
 if(cv===uv&&!p)return

 if(p&&!['orbit','pan'].includes(kind)&&controls.intercept(p,e))return
 if(kind==='pipette'){
 let rgb=ctx(textures[idx]).getImageData(p.x*S,p.y*S,1,1).data;color(rgb[3]?toHex(rgb):skin);choose('brush');return
 }
 if(kind==='wand-sparkles'){combine(selectColor(textures[idx],p,wandTolerance,wandGlobal));choose('brush');return}
 if(kind==='brush'&&settings.tip==='Clonar'&&(e.altKey||!source)){source=p;schedule();say('Origen de clonación fijado');return}
 gesture={kind,firstX:e.clientX,firstY:e.clientY,pressure:e.pointerType==='pen'&&settings.pressure?.2+.8*e.pressure:1,id:e.pointerId,x:e.clientX,y:e.clientY,start:p}
 if(['pan','orbit'].includes(kind))return
 if(kind==='scan-line'){clearArea();height(p);return}
 if(kind==='lasso'){if(areaShape!==3||trace[0]?.f!==p.f)trace=[];outline(p);return}
 if(kind==='move'){selectAt(p);render()
 if(L().atelier||L().fabric||L().route||L().vector){say('Capa seleccionada · Edítala desde Capas');gesture=null;return}
 }
 let l=L()
 if(kind==='move'&&l.fixed){say('Posición bloqueada');gesture=null;return}
 if(l.lock||!l.visible){say('Activa y desbloquea la capa para editarla');gesture=null;return}
 save()
 if(kind==='move'){gesture.origin=[l.x,l.y];return}
 if((settings.vector||kind==='spline'&&trim)&&['spline','circle','square','slash'].includes(kind)){
 l=layer('Forma');layers().push(l);doc().sel=layers().length-1;gesture.vector=true
 }
 prepare(l)
 stroke(p)
 if(kind==='paint-bucket')end(e)
}
function move(e){
 let g=gesture;if(!g||g.id!==e.pointerId)return
 let dx=e.clientX-g.x,dy=e.clientY-g.y;g.x=e.clientX;g.y=e.clientY
 if(Math.hypot(e.clientX-g.firstX,e.clientY-g.firstY)>6)clearTimeout(hold)
 if(g.kind==='orbit')return turn(dx*.012,dy*.011)
 if(g.kind==='pan'){camera.x+=dx;camera.y+=dy;display();return}
 const p=where(e)
 if(!p){if(!g.last?.f||g.last.flat||Math.hypot(e.clientX-(g.px??g.firstX),e.clientY-(g.py??g.firstY))>14)g.last=null;return}
 g.px=e.clientX;g.py=e.clientY
 if(g.kind==='scan-line'){height(p);return}
 if(e.pointerType==='pen'&&settings.pressure)g.pressure=.2+.8*e.pressure
 if(g.kind==='lasso'){if(areaShape!==3&&p.f===g.start.f)outline(p);return}
 if(g.kind==='move'){
 L().x=g.origin[0]+p.x-g.start.x;L().y=g.origin[1]+p.y-g.start.y
 if(L().obj&&(!locate(L().x,L().y)||g.start.f!==p.f)){L().x=p.x;L().y=p.y}
 if(L().obj&&!e.altKey){
 const f=locate(L().x,L().y)
 if(f){
 let dx=f.x+f.w/2,dy=f.y+f.h/2
 g.xsnap=g.ysnap=false
 for(let other of layers())if(other!==L()&&other.obj&&other.visible&&locate(other.x,other.y)===f){
 if(Math.abs(L().x-other.x)<2.5)dx=other.x
 if(Math.abs(L().y-other.y)<2.5)dy=other.y
 }
 if(Math.abs(L().x-dx)<2.5){L().x=dx;g.xsnap=true}
 if(Math.abs(L().y-dy)<2.5){L().y=dy;g.ysnap=true}
 }
 }
 repaint()
 }else stroke(p)
}
function end(e){
 if(gesture?.id!==e.pointerId)return
 clearTimeout(hold)
 if(gesture.kind==='lasso'&&areaShape!==3)completeOutline()
 if(['orbit','pan','scan-line'].includes(gesture.kind))schedule()
 if(gesture.kind==='scan-line')choose('brush')
 if(gesture.vector){L().alpha=ink;L().cut=area();L().img=vectorImage(L().vector);refresh()}
 finishStroke(gesture,L())
 gesture=null;prefix=null;$('snapx').hidden=$('snapy').hidden=true;if(frame)refresh();panel();icons()
}
let touches=new Map(),pinch,hold,dual,lastTap=0,touchStart
// Esperar al primer movimiento o al toque completo evita pintar al iniciar un pellizco.
function startTouch(){
 const first=touchStart
 touchStart=null
 if(!first)return
 start(first,view)
}
function touchInfo(){let [[x,y],[a,b]]=[...touches.values()];return {angle:Math.atan2(b-y,a-x),x:(x+a)/2,y:(y+b)/2,d:Math.max(1,Math.hypot(x-a,y-b))}}
for(let cv of [uv,view]){
 cv.oncontextmenu=e=>e.preventDefault();cv.onpointerdown=e=>{
 if(e.pointerType==='touch'&&gesture?.pen)return
 if(e.pointerType==='touch'&&cv===view){
 touches.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)
 if(touches.size>1){
 clearTimeout(hold);touchStart=null;dual={at:performance.now(),moved:false}
 if(gesture&&!['lasso','scan-line','pan','orbit'].includes(gesture.kind))travel(history,future)
 gesture=null;pinch=touchInfo();return
 }
 if(!controls.active()&&!mobile?.navigating()){
 touchStart=e
 clearTimeout(hold)
 if(tool==='brush'&&settings.tip!=='Clonar'&&where(e,view)){
 hold=setTimeout(()=>{
 if(touchStart!==e||touches.size!==1)return
 const p=where(e,view)
 if(!p)return
 touchStart=null
 const v=ctx(textures[idx]).getImageData(p.x*S,p.y*S,1,1).data
 color(v[3]?toHex(v):skin);say('Color '+$('hex').value)
 },570)
 }
 return
 }
 }
 start(e);if(gesture&&e.pointerType==='pen')gesture.pen=true
 }
 cv.onpointermove=e=>{
 if(cv===view&&e.pointerType==='mouse'){
 let r=cv.getBoundingClientRect(),cur=$('cursor')
 cur.hidden=controls.active()||mode!==0||!['brush','eraser'].includes(tool)||!where(e)||gesture?.kind==='orbit'
 cur.style.left=e.clientX-r.left+'px';cur.style.top=e.clientY-r.top+'px';cur.style.width=cur.style.height=size*scale+'px'
 }
 if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY])
 if(touchStart?.pointerId===e.pointerId){
  if(Math.hypot(e.clientX-touchStart.clientX,e.clientY-touchStart.clientY)<3)return
  clearTimeout(hold);startTouch()
 }
 if(pinch&&touches.size>=2){
 const n=touchInfo(),r=view.getBoundingClientRect()
 if(dual&&Math.abs(n.d-pinch.d)+Math.hypot(n.x-pinch.x,n.y-pinch.y)>2)dual.moved=true
 if(mode!==1)camera.yaw+=n.angle-pinch.angle
 const zoom=Math.max(.45,Math.min(5,camera.zoom*n.d/pinch.d)),ratio=zoom/camera.zoom
 const cx=r.left+r.width/2,cy=r.top+r.height/2
 camera.x=n.x-cx-(pinch.x-cx-camera.x)*ratio
 camera.y=n.y-cy-(pinch.y-cy-camera.y)*ratio
 camera.zoom=zoom;pinch=n;display();return
 }move(e)}
 cv.onpointerleave=()=>$('cursor').hidden=true
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{
 if(touchStart?.pointerId===e.pointerId){
  clearTimeout(hold)
  if(e.type==='pointerup')startTouch()
  else touchStart=null
 }
 if(touches.delete(e.pointerId)&&!touches.size&&dual){
 let now=performance.now()
 if(!dual.moved&&now-dual.at<290){
 if(now-lastTap<450){travel(history,future);lastTap=0}else lastTap=now
 }
 dual=null
 }
 if(touches.size<2&&pinch){pinch=null;schedule()}
 end(e)
 }
 cv.ondragover=e=>e.preventDefault()
 cv.ondrop=e=>{
 e.preventDefault();let p=where(e),key=e.dataTransfer.getData('text/plain')
 const file=e.dataTransfer.files[0]
 if(file){
  if(/\.oltl$/i.test(file.name))openFile(file)
  else importFile(file,p)
 }
 }
}
view.onwheel=e=>{e.preventDefault();camera.zoom=Math.min(5,Math.max(.45,camera.zoom*Math.exp(-e.deltaY*.0015)));display()}
function object(name,img,p,meta={}){
 mobile?.close();mobile?.paintMode()
 let l=layer(name,img,p?.x??(idx?249:295),p?.y??(idx?411:138));l.obj=true;Object.assign(l,meta)
 tool='move';$('right').scrollTop=0;add(l);say('Arrastra el elemento para moverlo')
}
function setTip(t){
 if(t==='Personalizado'&&!settings.custom){$('tipFile').click();options();icons();return}
 source=null;settings.tip=t;choose('brush');shelf()
}
function shelf(){
 $('shelf').replaceChildren()
 for(let name of tips){
 let b=btn($('shelf'),name,()=>{if(name==='Personalizado')$('tipFile').click();else setTip(name);$('shelf').hidden=true;mobile?.close()})
 b.classList.toggle('active',settings.tip===name)
 let pic=canvas(168,60);preview(ctx(pic),name,$('color').value,$('second').value);b.prepend(pic)
 }
}
$('library').onclick=()=>{shelf();$('shelf').hidden=!$('shelf').hidden}
$('tipFile').onchange=async e=>{
 try{let im=await createImageBitmap(e.target.files[0]);let m=canvas(128,128),k=128/Math.max(im.width,im.height)
 ctx(m).drawImage(im,(128-im.width*k)/2,(128-im.height*k)/2,im.width*k,im.height*k);settings.custom=m;setTip('Personalizado');schedule()}
 catch{say('No se pudo abrir la punta')}e.target.value=''
}

async function importFile(file,p){
 try{
 insertBitmap(file.name,await createImageBitmap(file),p)
 }catch{say('No se pudo abrir la imagen')}
}
function insertBitmap(name,bmp,p){
 const full=bmp.width===W&&bmp.height===H
 let r=full&&!p?S:Math.min(512/bmp.width,512/bmp.height),img=canvas(Math.max(1,bmp.width*r),Math.max(1,bmp.height*r))
 try{ctx(img).drawImage(bmp,0,0,img.width,img.height)}finally{bmp.close()}
 if(full&&!p)add(layer(name,img))
 else {object(name,img,p);L().k=.25;render()}
}
const openFiles=fileManager({insertBitmap,download})
function dialog(title,html){
 modal.oninput=null;modal.scrollTop=0;modal.innerHTML='<h2>'+title+'<button class="close" title="Cerrar">'+icon('x')+'</button></h2>'+html
 modal.querySelector('.close').onclick=()=>modal.close();icons();if(!modal.open)modal.showModal()
}
function rename(){
 dialog('Nombre de capa','<input id="name" maxlength="50">');$('name').value=L().name
 btn(modal,'Guardar',()=>{if($('name').value.trim())change(()=>L().name=$('name').value.trim());modal.close()})
}
function textTool(l=null){
 dialog(l?'Editar texto':'Añadir texto','<input id="words" maxlength="80" value="OpenLienzo"><select id="font"><option>Corm</option><option>Georgia</option><option>Arial</option><option>monospace</option></select><input type="button" data-tone id="letterColor">')
 $('letterColor').value=l?.text?.color||$('color').value
 if(l){$('words').value=l.text.value;$('font').value=l.text.font}
 btn(modal,l?'Aplicar cambios':'Añadir a la prenda',()=>{
 const t=$('words').value;if(!t.trim())return
 let text={value:t,font:$('font').value,color:$('letterColor').value}
 let img=extractText(t,text.font,text.color)
 if(l)change(()=>{l.name=t;l.img=img;l.text=text})
 else object(t,img,null,{text,k:Math.min(.55,190/img.width)})
 modal.close()
 })
}

$('settings').onclick=()=>{
 dialog('Maniquí R15','<label>Piel<input type="button" data-tone id="skin"></label><label>Separación de brazos<input id="pose" type="range" min="0" max="90"></label><label>Codos<input id="elbow" type="range" max="95"></label><label>Rodillas<input id="knee" type="range" max="75"></label><label>Iluminación<select id="light"><option>Estudio</option><option>Plano</option></select></label><label><input id="smile" type="checkbox"> Rostro</label><label><input id="hideHead" type="checkbox"> Ocultar cabeza</label><label><input id="hideArms" type="checkbox"> Ocultar brazos</label><label><input id="solo" type="checkbox"> Solo prenda activa</label>')
 const rigModes=document.createElement('div');rigModes.className='pair'
 modal.querySelector('h2').after(rigModes)
 const poses=['Diseño','Natural','Técnica','Caminar']
 combo(rigModes,'Vista',poses,rig.walk?3:rig.technical?2:0,i=>{
 rig.walk=i===3;rig.technical=i===2;rig.focus='';pose=[.28,.055,.4,.12][i]
 rig.elbow=rig.knee=0;$('pose').value=pose*180/Math.PI;$('elbow').value=$('knee').value=0
 dirty();schedule();modal.close();reset()
 })
 const parts=['Todo','Torso','Brazos','Piernas','UpperTorso','LowerTorso','RightUpperArm','RightLowerArm','RightHand','LeftUpperArm','LeftLowerArm','LeftHand','RightUpperLeg','RightLowerLeg','RightFoot','LeftUpperLeg','LeftLowerLeg','LeftFoot']
 const codes=['','0','1','2',...parts.slice(4)]
 combo(rigModes,'Aislar', ['Todo','Torso','Brazos','Piernas','Pecho','Cintura','Brazo der.','Antebrazo der.','Mano der.','Brazo izq.','Antebrazo izq.','Mano izq.','Muslo der.','Pantorrilla der.','Pie der.','Muslo izq.','Pantorrilla izq.','Pie izq.'],codes.indexOf(rig.focus),i=>{focusBody(codes[i]);schedule()})
 range(rigModes,'Anchura',80,120,rig.width,v=>{rig.width=v;display()},'%')
 range(rigModes,'Altura',85,110,rig.height,v=>{rig.height=v;display()},'%')
 toggle(rigModes,'Resto translúcido',rig.ghost,v=>{rig.ghost=v;display()})
 $('skin').value=skin;$('pose').value=pose*180/Math.PI;$('smile').checked=smile
 for(let key of ['elbow','knee'])$(key).value=rig[key]*180/Math.PI
 for(let key of ['hideHead','hideArms','solo'])$(key).checked=rig[key]
 $('light').value=rig.light
 modal.oninput=()=>{if(!$('skin'))return;skin=$('skin').value;pose=$('pose').value*Math.PI/180;smile=$('smile').checked
 for(let key of ['elbow','knee'])rig[key]=$(key).value*Math.PI/180
 for(let key of ['hideHead','hideArms','solo'])rig[key]=$(key).checked
 rig.light=$('light').value;schedule();dirty();display()}
 btn(modal,'Listo',()=>modal.close())
}

function download(blob,name){
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function png(i){
 compose(i)
 let out=raster(textures[i])
 const name=garmentName(projectTitle,i)
 out.toBlob(blob=>download(blob,name))
}
$('export').onclick=()=>{png(idx);say((idx?'Pantalón':'Camisa')+' · PNG de 585 × 559 px')}
$('finishMode').onchange=e=>{
 rig.finalView=e.target.value==='png';rig.light='Estudio';rig.technical=false;dirty();render()
 }
$('review').onclick=()=>{
 compose(idx)
 const {out,summary}=inspect(textures[idx],idx,textures[1-idx])
 dialog('Revisar prenda','<div class="row" id="reviewButtons"></div><p id="coverage"></p><div id="inspection"></div><small>El damero indica transparencia. Las marcas ámbar señalan cambios fuertes de color u opacidad entre laterales. Pueden ser intencionales. El azul marca cambios de cobertura en articulaciones. Los detalles finos y el solapamiento son estimaciones. Las marcas no se exportan.</small>')
 $('coverage').textContent=summary;$('inspection').append(out)
 for(let [name,value] of [['Materiales',false],['PNG en 3D',true]])btn($('reviewButtons'),name,()=>{
 rig.finalView=value;if(!value)rig.light='Estudio';rig.technical=false;modal.close();mode=0;dirty();render();say(value?'PNG con luz plana · Aproximación R15':'Materiales · Luz de estudio')
 })
 btn(modal,'Exportar PNG revisado',()=>{modal.close();png(idx)})
}
let projectTitle=newName()
function setName(value){
 projectTitle=cleanName(value)||projectTitle
 const file=projectTitle+'.oltl'
 $('saveFile').querySelector('span').textContent=file
 $('saveFile').title='Guardar '+file+' (Ctrl S)'
}
function saveFile(){
 if(gesture)return say('Termina el trazo antes de guardar')
 try{
  const file=projectTitle+'.oltl'
  download(projectBlob(pack()),file)
  say('Guardado · '+file)
 }catch(error){
  console.error(error)
  say('No se pudo guardar el proyecto .oltl')
 }
}
$('saveFile').onclick=saveFile
setName(projectTitle)
$('moreExport').onclick=()=>outputs(api)
let draftTimer,draftPending=false
function localDraft(data,key='oltl2:local'){
 return new Promise((ok,fail)=>{
 const req=indexedDB.open('OpenLienzo',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('proyectos')
 req.onerror=()=>fail(req.error)
 req.onsuccess=()=>{
 let db=req.result,tx=db.transaction('proyectos',data?'readwrite':'readonly'),store=tx.objectStore('proyectos')
 let r=store.get(key)
 if(data)r.onsuccess=()=>{
 if(r.result&&r.result!==data)store.put(r.result,'oltl2:previo')
 store.put(data,key)
 }
 tx.oncomplete=()=>{db.close();ok(r.result)}
 tx.onabort=()=>{db.close();fail(tx.error)}
 }
 })
}
function schedule(){
 draftPending=true;clearTimeout(draftTimer);$('draft').textContent='Editando…'
 draftTimer=setTimeout(async()=>{
 if(gesture)return schedule()
 try{
  const timer=draftTimer
  await localDraft(pack())
  if(timer===draftTimer){draftPending=false;$('draft').textContent='Borrador local guardado'}
 }catch{$('draft').textContent='Guarda el proyecto en el menú'}
 },1400)
}
function backupPending(){
 if(!draftPending)return
 // Conservar también los cambios previos al primer autoguardado.
 try{localDraft(pack()).catch(()=>say('No se pudo conservar el borrador anterior'))}
 catch{say('No se pudo conservar el borrador anterior')}
}
function editorState(){
 return {tool,mode,work:$('work').selectedIndex,mapUV:$('mapUV').open,size,ink,scope,mirror,
  areaMode,areaShape,wandTolerance,wandGlobal,depth,reverse,wrinkle,trim,spacing,
  settings:{...settings},camera:{...camera},palette:projectPalette(),
  source:source?{x:source.x,y:source.y}:null}
}
function pack(){
 return writeOLTL({name:projectTitle,current:snapshot(),editor:editorState(),timeline:{history,future}})
}
function applyProject({name,current,editor,timeline}){
 mobile?.close();mobile?.paintMode()
 const custom=asCanvas(editor.settings.custom)
 ;({history,future}=timeline)
 ;({tool,mode,size,ink,scope,mirror,areaMode,areaShape,wandTolerance,wandGlobal,depth,
    reverse,wrinkle,trim,spacing,source}=editor)
 Object.assign(settings,{scope:0,single:false,vector:false},editor.settings,{custom:custom||null})
 Object.assign(camera,editor.camera)
 restorePalette(editor.palette)
 extras.fit(editor.work);$('mapUV').open=editor.mapUV
 $('findLayer').value='';$('shelf').hidden=true
 setName(name)
 applyState(current)
}
let opening=false
async function restore(xml){
 if(opening||gesture)throw new Error()
 opening=true
 document.querySelector('main').inert=true
 document.querySelector('header').inert=true
 try{
  const next=await readOLTL(xml)
  const before={name:projectTitle,current:snapshot(),editor:editorState(),timeline:{history,future}}
  backupPending()
  try{applyProject(next)}catch(error){applyProject(before);throw error}
  schedule()
 }finally{
  document.querySelector('main').inert=false
  document.querySelector('header').inert=false
  opening=false
 }
}
async function openFile(file){
 if(!file)return
 if(!/\.oltl$/i.test(file.name))return say('Solo se admiten proyectos .oltl')
 try{await restore(await file.text());say('Proyecto abierto · '+projectTitle)}
 catch{say('Se esperaba un proyecto .oltl de marcado, versión 2')}
}
$('open').onchange=e=>{const file=e.target.files[0];e.target.value='';openFile(file)}
function editMarkup(){
 let xml
 try{xml=pack()}catch{return say('No se pudo generar el código del proyecto')}
 dialog('Código OLTL',`<label for="oltlSource">Código del proyecto</label>
 <small class="projectNote">Edita las etiquetas de las prendas o pega otro proyecto. Al aplicar, se cargará el contenido completo del código, incluido su historial.</small>
 <textarea id="oltlSource" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea>
 <small id="oltlError" role="alert"></small>`)
 const field=$('oltlSource'),error=$('oltlError')
 field.value=xml
 const apply=btn(modal,'Aplicar código',async()=>{
  if(field.value===xml){modal.close();return}
  apply.disabled=true
  try{
   await restore(field.value)
   modal.close();say('Código aplicado · '+projectTitle)
  }catch(e){
   error.textContent=e.message||'Revisa el código del proyecto.'
   apply.disabled=false
  }
 })
 field.oninput=()=>{error.textContent=''}
 field.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();apply.click()}
 }
}
$('project').onclick=()=>{
 dialog('Proyecto',`<label for="projectName">Nombre del proyecto</label>
 <div class="row projectName"><input id="projectName" maxlength="56" autocomplete="off" spellcheck="false">
 <span>.oltl</span><button id="suggestName" aria-label="Sugerir otro nombre" title="Sugerir otro nombre">${icon('shuffle')}</button></div>`)
 const field=$('projectName')
 field.value=projectTitle
 function renameProject(){
  const prev=projectTitle
  setName(field.value);field.value=projectTitle
  if(prev!==projectTitle)schedule()
 }
 field.onchange=renameProject
 field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();renameProject();modal.close();saveFile()}}
 $('suggestName').onclick=()=>{field.value=newName();renameProject()}
 const action=(s,fn)=>btn(modal,s,()=>{renameProject();modal.close();return fn()})
 action('Guardar proyecto .oltl',saveFile).id='saveProject'
 const note=document.createElement('small')
 note.className='projectNote'
 note.textContent='Incluye ambas prendas y el historial, incluso las capas eliminadas que puedas recuperar con Deshacer.'
 modal.append(note)
 action('Abrir proyecto .oltl',()=>$('open').click())
 action('Editar código .oltl',editMarkup)
 action('Recuperar último borrador local',async()=>{
 try{let s=await localDraft();if(!s)return say('Todavía no hay borrador');await restore(s);say('Borrador recuperado')}catch{say('No se pudo recuperar el borrador')}
 })
 action('Recuperar borrador anterior',async()=>{
 try{const data=await localDraft(null,'oltl2:previo');if(!data)return say('Todavía no hay una versión anterior');await restore(data);say('Versión anterior recuperada')}catch{say('No se pudo recuperar la versión anterior')}
 })
 action('Vaciar prenda actual',()=>change(()=>docs[idx]={layers:[layer('Capa 1')],sel:0}))
 action('Nuevo conjunto en blanco',()=>{
  // Un conjunto nuevo nunca debe incluir capas del proyecto anterior en su historial.
  backupPending()
  applyProject({name:newName(),current:{...initial.current,docs:blankDocs()},editor:initial.editor,
   timeline:{history:[],future:[]}})
  schedule()
 })
 action('Guardar vista del maniquí',()=>{
 let m=canvas(view.width,view.height),c=ctx(m),g=c.createRadialGradient(m.width/2,m.height/2,0,m.width/2,m.height/2,m.height*.75)
 g.addColorStop(0,'#55525a');g.addColorStop(1,'#19191c');c.fillStyle=g;c.fillRect(0,0,m.width,m.height)
 let old=tool;tool='brush';showMask(null);display();c.drawImage(view,0,0);tool=old;if($('status').textContent)status();display()
 const name=projectTitle+'-Vista.png'
 m.toBlob(b=>download(b,name))
 })
 action("Volver al inicio",()=>window.open(document.body.dataset.inicio,"_blank","noopener"))
}
document.onkeydown=e=>{
 if(opening||$('fm-main').open||$('croma')?.open)return
 if(!modal.open&&e.key==='Escape'&&mobile?.visible()){e.preventDefault();mobile.close();return}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&(!modal.open||$('saveProject')?.isConnected)){
  e.preventDefault()
  if(modal.open)$('saveProject').click()
  else saveFile()
  return
 }
 if(!modal.open&&e.key==='Escape'&&document.body.classList.contains('focus')){e.preventDefault();extras.fit(1);return}
 if(modal.open||gesture||['INPUT','SELECT'].includes(e.target.tagName))return
 let key=e.key.toLowerCase()
 if(e.ctrlKey||e.metaKey){
 if(['d','y','z'].includes(key)){e.preventDefault();if(key==='d')duplicate();else $(key==='y'||e.shiftKey?'redo':'undo').click()}return}
 if(key===' '){space=true;e.preventDefault()}
 if(key==='delete')remove()
 if(key==='escape'){controls.off();options();icons();clearArea();$('shelf').hidden=true;schedule()}
 all('#tools button').find(b=>b.querySelector('small').textContent.toLowerCase()===key)?.click()
}
document.onkeyup=e=>{if(e.key===' ')space=false};window.onblur=()=>space=false
const api={mobilePanel:name=>mobile?.open(name),name:()=>projectTitle,object,choose,refresh,schedule,compose,view,display,textures,pack,download,vectorImage,docs:()=>docs,colors:()=>colors(docs),front:y=>({x:295,y:74+y}),
 resetView(){mode=0;rig.hideArms=false;rig.focus='';rig.walk=false;rig.elbow=rig.knee=0;reset();mobile?.close()},
 transparent(){let old=mode;mode=0;rig.clear=true;showMask(null);display();const m=canvas(view.width,view.height);ctx(m).drawImage(view,0,0);rig.clear=false;mode=old;if($('status').textContent)status();display();return m},
 dialog,btn,modal,say,L,doc,change,add,render,layer,area,setArea,reset:clearArea,save,setTip,composite,editText:textTool,editShape,brush:()=>({size,ink}),loadBrush:a=>{size=a.size;ink=a.ink}}
controls=atelier(api,direct(api))
api.controls=controls
api.ornament=l=>accessory(api,l)
extras=extensions(api)
$('directCut').onclick=()=>{
 if(L().fabric)return controls.cut()
 dialog('Corte 3D','<p>Elige una capa de tela o empieza con el color actual. Los puntos se ajustan sobre el maniquí.</p>')
 btn(modal,'Crear tela lisa',()=>{
 modal.close()
 const fabric={...defaults,...recipe,name:'Plano',color:$('color').value,tint:0}
 let l=layer('Corte',cloth(fabric));l.fabric=fabric;add(l);controls.cut()
 })
 btn(modal,'Elegir tejido',()=>$('cloth').click())
}
$('newRoute').onclick=()=>controls.route()
$('accessory').onclick=()=>accessory(api)
$('variants').onclick=()=>variants(api)
$('findLayer').oninput=filterLayers
function filterLayers(){
 const q=$('findLayer').value.toLowerCase().trim()
 for(let [i,row] of Array.from($('layers').children).entries()){
 const l=layers()[layers().length-1-i]
 row.hidden=(!q&&doc().folded?.some(g=>g===l.group||l.group?.startsWith(g+'/')))||!row.textContent.toLowerCase().includes(q)
 }
}

handleUI=setupControls({layer:L,save,refresh,render,commands:{duplicate,flip:()=>change(()=>L().flip=!L().flip),crop:extras.crop,remove}})
function blankDocs(){return [0,1].map(()=>({layers:[layer('Capa 1')],sel:0}))}
docs=blankDocs();render()
mobile=mobileEditor({choose,shelf,say})
const initial={current:snapshot(),editor:editorState()}
// También actualizar el borrador al cambiar ajustes sin modificar píxeles.
document.addEventListener('change',e=>{
 if(!modal.open&&!opening&&!$('fm-main').open&&!e.target.matches('input[type=file],#findLayer'))schedule()
})

document.addEventListener('click',e=>{
 if(!opening&&e.target.closest('[data-mode],#nav button,#minus,#plus,#zoom,#swap,#wide,#palette button,#shades button'))schedule()
})
view.addEventListener('wheel',schedule,{passive:true})
new ResizeObserver(display).observe(view)
