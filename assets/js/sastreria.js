import {canvas,faces,S} from './art.js'
import {screen,hit,rig} from './view.js'
import {slider,toggle,combo} from './advanced.js'
import {cloth,defaults} from './studio.js'
import {recipe} from './loom.js'
import {realism} from './realismo.js'
import {ornament} from './adornos.js'
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const fabrics=['Algodón','Terciopelo','Satén','Cuero','Denim','Lino','Lana','Seda','Pelaje sintético','Lana esponjosa','Algodón afelpado']
const pages=['Prenda','Cuello','Puños','Franja','Bordes','Botones','Cortes']
const init=()=>({name:'Algodón',color:$('color').value,seed:7,length:128,left:92,right:92,both:true,trim:'Algodón afelpado',edge:'#fff4df',cuff:15,cuffs:[false,false],hem:0,front:0,seam:45,folds:55,collar:10,neck:[],band:0,y:84,belt:'#271e22',buckle:false,gold:'#daa540',track:[],count:3,gap:100,size:8,finish:'Metal',button:'#ddb059',holes:[],curve:80})
const cache=new Map()
function textile(o){
 const key=JSON.stringify(o)
 if(!cache.has(key)){
 if(cache.size>=6)cache.delete(cache.keys().next().value)
 cache.set(key,cloth(o))
 }
 return cache.get(key)
}
function curve(points,smooth=80,closed=false){
 if(points.length<2)return ''
 let d='M'+points[0].join(' '),k=smooth/600
 for(let i=1;i<points.length;i++){
 let a=points[i-1],b=points[i],u=points[i-2]||a,v=points[i+1]||b
 d+=' C'+[a[0]+(b[0]-u[0])*k,a[1]+(b[1]-u[1])*k,b[0]-(v[0]-a[0])*k,b[1]-(v[1]-a[1])*k,...b].join(' ')
 }
 return d+(closed?'Z':'')
}
function decorate(c,o){
 if(o.track.length<2)return
 const path=document.createElementNS('http://www.w3.org/2000/svg','path')
 path.setAttribute('d',curve(o.track,o.curve))
 const length=path.getTotalLength(),span=length*o.gap/100
 const pic=ornament({style:'Botón',w:o.size,h:o.size,n:1,weight:Math.min(1.6,o.size*.13),shade:75,metal:o.button,color:o.finish==='Metal'?'#372a23':o.button})
 for(let i=0;i<o.count;i++){
 const {x,y}=path.getPointAtLength(length/2+(o.count===1?0:i/(o.count-1)-.5)*span)
 c.save();c.translate(x,y)
 const r=o.size/2
 if(o.finish==='Metal')c.drawImage(pic,-r-8,-r-8,o.size+16,o.size+16)
 else{
 c.shadowColor='#0009';c.shadowBlur=3;c.shadowOffsetY=2
 c.fillStyle=o.button;c.beginPath();c.arc(0,0,r,0,7);c.fill()
 c.shadowColor='transparent'
 const g=c.createRadialGradient(-r*.35,-r*.45,.1,0,0,r)
 g.addColorStop(0,o.finish==='Nácar'?'#fffe':'#fff4');g.addColorStop(.6,'#fff0');g.addColorStop(1,'#0008')
 c.fillStyle=g;c.fill()
 if(o.finish==='Tela'){c.fillStyle='#0009';for(let s of [-1,1]){c.beginPath();c.arc(s*r*.32,0,r*.15,0,7);c.fill()}}
 }
 c.restore()
 }
}
export function make(l,o){
 const data={...defaults,...recipe,...realism,name:o.name,color:o.color,seed:o.seed,quality:2,creases:o.folds}
 const img=canvas(),c=img.getContext('2d'),base=textile(data)
 const border=canvas(),b=border.getContext('2d',{willReadFrequently:true})
 const lining=(o.hem||o.front||o.neck.length||o.cuffs.some(Boolean))?textile({...data,name:o.trim,color:o.edge,volume3:30,creases:12}):null
 let seed=273
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const fuzz=[3.2,2,1.1][fabrics.indexOf(o.trim)-8]||0
 function stitch(p){
 if(!o.seam)return
 c.save();c.globalAlpha=o.seam/100;c.lineWidth=2;c.strokeStyle='#0009';c.stroke(p)
 c.translate(0,1);c.lineWidth=.7;c.strokeStyle='#fff9';c.setLineDash([1.8,1.2]);c.stroke(p);c.restore()
 }
 c.scale(S,S);b.scale(S,S)
 for(const f of faces){
 const limb=f.part!==0,top=f.n===4,bottom=f.n===5,h=limb?(f.part===1?o.left:o.right):o.length,w=f.w
 if(bottom&&h<128)continue
 for(const t of [c,b]){
 t.save();t.translate(f.x,f.y);t.beginPath();t.rect(0,0,w,f.n>=4?f.h:h);t.clip()
 }
 c.drawImage(base,f.x*S,f.y*S,w*S,f.h*S,0,0,w,f.h)
 function strip(path,width){
 if(!width)return
 b.lineWidth=width;b.lineCap='round';b.lineJoin='round';b.stroke(path)
 }
 if(f.n<4){
 const depth=limb?(o.cuffs[f.part-1]?o.cuff:0):o.hem
 if(depth)strip(new Path2D('M0 '+h+'h'+w),2*depth)
 if(!limb&&f.n===0){
 if(o.neck.length>1&&o.openNeck){c.save();c.globalCompositeOperation='destination-out';c.fill(new Path2D(curve(o.neck,o.curve)+'L'+o.neck.at(-1)[0]+' 0L'+o.neck[0][0]+' 0Z'));c.restore()}
 if(o.front)strip(new Path2D('M64 '+(o.neck.length>1?Math.max(...o.neck.map(pt=>pt[1])):0)+'V128'),o.front)
 if(o.neck.length>1)strip(new Path2D(curve(o.neck,o.curve)),o.collar)
 }
 if(!limb&&o.neck.length>1&&f.n===2)strip(new Path2D('M36 0 Q64 9 92 0'),o.collar)
 stitch(new Path2D('M0 '+(h-depth-1.6)+'h'+w))
 if(o.folds){
 // Compression at the moving hem or cuff, independent of the joint creases.
 c.save();c.translate(0,h-depth);c.globalAlpha=o.folds/100
 for(let j=0;j<(limb?4:6);j++){
 const x=(j+.5)*w/(limb?4:6),len=6+rand()*19
 c.save();c.translate(x,0);c.rotate((rand()-.5)*.94)
 const g=c.createLinearGradient(-5,0,5,0)
 for(let [n,v] of [[0,'#0000'],[.34,'#0006'],[.68,'#fff4'],[1,'#fff0']])g.addColorStop(n,v)
 c.fillStyle=g;c.beginPath();c.moveTo(-5,0);c.quadraticCurveTo(-3,-len*.75,1,-len);c.lineTo(5,0);c.fill();c.restore()
 }
 c.restore()
 }
 }else if(!limb&&top&&o.neck.length>1){
 const a=o.neck[0][0],z=o.neck.at(-1)[0]
 strip(new Path2D('M'+a+' 64L'+(a<z?36:92)+' 0M'+z+' 64L'+(a<z?92:36)+' 0'),o.collar)
 }
 if(fuzz&&lining){
 const pixels=b.getImageData(f.x*S,f.y*S,w*S,f.h*S).data,W=w*S
 b.lineWidth=.55;b.strokeStyle='#000a';b.beginPath()
 for(let y=1;y<f.h*S-1;y++)for(let x=1;x<W-1;x++){
 const i=(y*W+x)*4+3
 if(!pixels[i]||pixels[i+4]&&pixels[i-4]&&pixels[i+4*W]&&pixels[i-4*W])continue
 b.moveTo(x/S,y/S);b.lineTo(x/S+(rand()-.5)*2*fuzz,y/S+(rand()-.5)*2*fuzz)
 }
 b.stroke()
 }
 c.restore();b.restore()
 }
 if(lining){const pile=canvas(),d=pile.getContext('2d');d.drawImage(lining,0,0);d.globalCompositeOperation='destination-in';d.drawImage(border,0,0)
 c.save();c.shadowColor='#000a';c.shadowBlur=4;c.shadowOffsetY=2;c.drawImage(pile,0,0,img.width/S,img.height/S);c.restore()}
 for(const f of faces.filter(f=>f.n<4)){
 c.save();c.translate(f.x,f.y);c.beginPath();c.rect(0,0,f.w,f.part?(f.part===1?o.left:o.right):o.length);c.clip()
 if(!f.part){
 if(o.band){
 const y=o.y-o.band/2,g=c.createLinearGradient(0,y,0,y+o.band)
 c.fillStyle=o.belt;c.fillRect(0,y,f.w,o.band)
 g.addColorStop(0,'#fff5');g.addColorStop(.2,'#fff1');g.addColorStop(.88,'#0005');g.addColorStop(1,'#0009')
 c.fillStyle=g;c.fillRect(0,y,f.w,o.band)
 for(let a of [y+1.3,y+o.band-2]){c.strokeStyle='#ffffff55';c.lineWidth=.65;c.setLineDash([2,1]);c.stroke(new Path2D('M0 '+a+'h'+f.w))}
 if(!f.n&&o.buckle){
 const w=o.band*1.52,h=o.band+2
 let m=ornament({style:'Hebilla',w,h,round:3,color:o.belt,metal:o.gold,weight:Math.min(4,h*.19),shade:80})
 c.drawImage(m,64-w/2-8,y-9,w+16,h+16)
 }
 }
 if(!f.n)decorate(c,o)
 }
 for(let cut of o.holes)if(cut.face===faces.indexOf(f)&&cut.points.length>2){
 const path=new Path2D(curve(cut.points,o.curve,true));stitch(path);c.globalCompositeOperation='destination-out';c.fill(path);c.globalCompositeOperation='source-over'
 }
 c.restore()
 }
 l.img=img;l.atelier=o
}
export function atelier(api,ctrl){
 const {L,save,render,refresh,btn,say,view}=api
 const box=$('tailorPanel'),plane=$('pins'),left=$('left')
 let current=null,selectedCut=-1,page=0,drag=null,pins=[],raf=0
 function stop(){
 if(!current)return
 cancelAnimationFrame(raf);current=null;drag=null;plane.replaceChildren();pins=[]
 left.classList.remove('tailoring');$('directBar').hidden=true;box.replaceChildren()
 }
 function update(delta){
 if(!current)return
 make(current,{...current.atelier,...delta});refresh()
 }
 function position(){
 if(!current)return
 if(current!==L()||!current.visible||current.lock){stop();return}
 for(const [el,fn] of pins){
 const [f,x,y]=fn(current.atelier),s=screen(f.x+clamp(x,2,f.w-2),f.y+clamp(y,2,126))
 el.hidden=!s||hit(s.x,s.y)?.f!==f
 if(s){el.style.left=s.x+'px';el.style.top=s.y+'px'}
 }
 }
 function pin(name,fn,move){
 const el=btn(plane,name,()=>{});el.className='pin tailorPin';el.textContent='';pins.push([el,fn])
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);save()}
 el.onpointermove=e=>{
 if(!el.hasPointerCapture(e.pointerId)||!current)return
 const r=view.getBoundingClientRect(),q=hit(e.clientX-r.left,e.clientY-r.top)
 if(q&&q.f.n<4)move(q,current.atelier)
 }
 el.onlostpointercapture=()=>{if(current){panel();render()}}
 }
 function panel(){
 const o=current.atelier
 if(selectedCut<0||selectedCut>=o.holes.length)selectedCut=o.holes.length-1
 plane.replaceChildren();pins=[];box.replaceChildren()
 const title=document.createElement('h2');title.textContent='Confección 3D';box.append(title)
 const nav=document.createElement('div');nav.id='stages';box.append(nav)
 pages.forEach((name,i)=>btn(nav,name,()=>{page=i;panel();if(innerWidth<=880&&[1,2,3,5,6].includes(i))left.classList.remove('show')}).classList.toggle('active',page===i))
 const help=document.createElement('p');box.append(help)
 help.textContent=['Arrastra los puntos de las mangas y el bajo. Se ajustan a la muñeca al acercarse.','Dibuja el cuello de un hombro al otro sobre el pecho. Arrastra los puntos para corregirlo.','Toca una muñeca para añadir o quitar el puño. Arrastra su borde superior.','Toca el torso para rodearlo con una franja. Arrastra el punto central para moverla.','Ajusta el acabado compartido del cuello, el bajo, la abertura y los puños.','Traza una línea sobre el pecho. Los botones se distribuyen a lo largo de la curva.','Dibuja un contorno en una cara del torso o de la manga. Al soltar se cerrará y recortará la tela.'][page]
 $('directLabel').textContent=pages[page]
 const set=(k,v)=>{save();update(k==='both'&&v?{both:true,right:o.left,cuffs:[o.cuffs[0],o.cuffs[0]]}:{[k]:v});panel();render()}
 function bar(k,name,a,b){
 const el=slider(box,name,a,b,o[k],v=>update({[k]:v}));el.id='tail_'+k
 el.onpointerdown=save;el.onkeydown=e=>{if(!e.repeat)save()};el.onchange=()=>{api.schedule();render()}
 }
 function pick(k,name,list){combo(box,name,list,list.indexOf(o[k]),i=>set(k,list[i])).id='tail_'+k}
 function tint(k,name){
 const lab=document.createElement('label');lab.textContent=name
 const el=document.createElement('input');el.id='tail_'+k;el.type='button';el.dataset.tone='';el.value=o[k]
 el.onchange=()=>set(k,el.value);lab.append(el);box.append(lab)
 }
 function check(k,name){toggle(box,name,o[k],v=>set(k,v)).id='tail_'+k}
 function clear(k,label){btn(box,label,()=>set(k,[]))}
 const torso=faces[0],Y=q=>Math.round(q.y-q.f.y)
 if(page===0){
 pick('name','Tejido',fabrics);tint('color','Color de la tela')
 check('both','Mangas simétricas');bar('folds','Pliegues',0,100)
 for(let [k,i] of [['left',1],['right',2]])pin('Manga '+i,v=>[faces[i*6],32,v[k]-1],(q,v)=>{
 if(q.f.part!==i)return
 let end=clamp(Y(q),4,128);if(Math.abs(end-92)<5)end=92
 update(v.both?{left:end,right:end}:{[k]:end})
 })
 pin('Bajo',v=>[torso,64,v.length-2],q=>{if(!q.f.part)update({length:clamp(Y(q),12,128)})})
 btn(box,'Hasta las muñecas',()=>{save();update({left:92,right:92})})
 }else if(page===1){
 check('openNeck','Abrir escote');bar('collar','Grosor',2,36);bar('curve','Curvatura',0,150);clear('neck','Quitar cuello')
 }else if(page===2){
 check('both','Ambos puños');bar('cuff','Grosor',3,36)
 for(let i of [1,2])if(o.cuffs[i-1]){
 const key=i===1?'left':'right'
 pin('Borde del puño '+i,v=>[faces[i*6],32,v[key]-v.cuff],(q,v)=>{if(q.f.part===i)update({cuff:clamp(v[key]-Y(q),3,36)})})
 }
 btn(box,'Quitar puños',()=>set('cuffs',[false,false]))
 }else if(page===3){
 bar('band','Grosor',0,40);tint('belt','Color de la franja');check('buckle','Añadir hebilla')
 if(o.buckle)tint('gold','Metal de la hebilla')
 if(o.band)pin('Centro de la franja',v=>[torso,64,v.y],q=>{if(!q.f.part)update({y:clamp(Y(q),1,127)})})
 }else if(page===4){
 bar('hem','Bajo',0,32);bar('front','Abertura central',0,32);bar('seam','Costura hundida',0,100)
 }else if(page===5){
 bar('count','Cantidad',1,24);bar('gap','Separación (%)',10,100);bar('size','Tamaño',3,24)
 pick('finish','Material',['Metal','Nácar','Tela']);tint('button','Color del botón');clear('track','Quitar botones')
 }else{
 bar('curve','Curvatura',0,150)
 if(o.holes.length){
 combo(box,'Corte activo',o.holes.map((_,i)=>'Corte '+(i+1)),selectedCut,i=>{selectedCut=i;panel()})
 btn(box,'Eliminar corte',()=>set('holes',o.holes.filter((_,i)=>i!==selectedCut)))
 }
 }
 if([1,2,4].includes(page)){pick('trim','Material de bordes',fabrics);tint('edge','Color de bordes')}
 if([1,5,6].includes(page)){
 const key=page===1?'neck':'track',last=o.holes[selectedCut],f=page===6?faces[last?.face]:torso
 const points=v=>page===6?v.holes[selectedCut]?.points||[]:v[key]
 points(o).forEach((_,i)=>pin('Punto '+(i+1),v=>[f,...points(v)[i]],(q,v)=>{
 if(q.f!==f)return
 const a=points(v).slice();a[i]=[q.x-f.x,q.y-f.y]
 update(page===6?{holes:v.holes.map((h,n)=>n===selectedCut?{face:last.face,points:a}:h)}:{[key]:a})
 }))
 }
 position()
 }
 function begin(){
 if($('piece').selectedIndex)return say('Selecciona Camisa clásica para confeccionar')
 if(L().atelier&&(L().lock||!L().visible))return say('Selecciona una capa visible y desbloqueada')
 api.choose('brush');api.reset();api.resetView();rig.finalView=false
 if(!L().atelier){const l=api.layer('Camisa 3D');make(l,init());api.add(l)}
 current=L();page=0;left.classList.add('tailoring');if(innerWidth<=880)left.classList.add('show');left.scrollTop=0
 $('directBar').hidden=false;$('directUndo').hidden=true
 panel();render()
 }
 function point(p){return [Math.round(p.x-p.f.x),Math.round(p.y-p.f.y)]}
 function intercept(p,e){
 if(!current)return false
 if(p.flat)return true
 if(p.f.n>=4&&page!==1)return true
 const o=current.atelier
 if(page===2&&p.f.part){
 const a=o.cuffs.slice(),i=p.f.part-1;a[i]=!a[i]
 save();update({cuffs:o.both?[a[i],a[i]]:a});panel();render()
 }else if(page===3&&!p.f.part){
 save();update({band:o.band||18,y:Math.round(p.y-p.f.y)});panel();render()
 }else if(page===6||([1,5].includes(page)&&p.f===faces[0])||page===1&&p.f===faces[4]){
 drag={id:e.pointerId,f:page===1?faces[0]:p.f,pts:[p.f===faces[4]?[Math.round(p.x-p.f.x),0]:point(p)],before:o};save()
 }else say('Elige una zona de la prenda o arrastra un punto')
 return true
 }
 function trace(e,end){
 if(!drag||drag.id!==e.pointerId||!current)return
 const r=view.getBoundingClientRect(),q=hit(e.clientX-r.left,e.clientY-r.top),{pts,f,before}=drag
 if(q?.f===f){
 let pt=point(q),a=pts.at(-1)
 if(Math.hypot(a[0]-pt[0],a[1]-pt[1])>=(end?1:7)&&pts.length<40)pts.push(pt)
 }
 const apply=()=>{
 if(!current||!drag)return
 let samples=pts.slice()
 if(samples.length<2)return
 if(page===6){
 if(samples.length>2){selectedCut=before.holes.length;update({holes:[...before.holes,{face:faces.indexOf(f),points:samples}]})}
 }else{
 if(page===5&&samples.every(([x])=>Math.abs(x-64)<5))samples=samples.map(([x,y])=>[64,y])
 update({[page===1?'neck':'track']:samples})
 }
 }
 cancelAnimationFrame(raf)
 if(end){apply();drag=null;panel();render()}else raf=requestAnimationFrame(apply)
 }
 view.addEventListener('pointermove',e=>trace(e,false))
 view.addEventListener('pointerup',e=>trace(e,true))
 view.addEventListener('pointercancel',()=>{if(drag&&current){update(drag.before);drag=null;panel()}})
 $('atelier').onclick=begin
 $('directDone').addEventListener('click',()=>{if(current){stop();render()}})
 return {...ctrl,off(){stop();ctrl.off()},active:()=>!!current||ctrl.active(),redraw(){position();ctrl.redraw()},intercept:(p,e)=>current?intercept(p,e):ctrl.intercept(p),options:p=>{if(!current)return ctrl.options(p);p.replaceChildren();const h=document.createElement('h2');h.textContent='Camisa 3D';p.append(h);btn(p,'Finalizar confección',()=>{stop();render()});return true},begin}
}
