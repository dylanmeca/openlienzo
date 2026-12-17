import {canvas,faces,S,locate,region} from './art.js'
import {mask} from './corte.js'
import {screen,hit,camera} from './view.js'
import {slider,combo,toggle} from './advanced.js'
import {trims,mark,settings} from './paint.js'
const $=id=>document.getElementById(id)
const limit=(x,a,b)=>Math.max(a,Math.min(x,b))
function offset(f){return f.part?64*f.n:[0,128,192,320][f.n]}
export function routeImage(o){
 const m=canvas(),c=m.getContext('2d');c.scale(S,S)
 const faces4=faces.slice(o.part*6,o.part*6+4),w=o.part?256:384
 if(!o.points.length)return m
 const points=o.points.map(p=>p.slice())
 if(o.closed&&points.length>2)points.push(points[0])
 const track=new Path2D()
 track.moveTo(...points[0])
 for(let i=1;i<points.length;i++){
 let a=points[i-1],b=points[i],before=points[i-2]||a,after=points[i+1]||b
 let f=o.curve/600
 track.bezierCurveTo(a[0]+(b[0]-before[0])*f,a[1]+(b[1]-before[1])*f,b[0]-(after[0]-a[0])*f,b[1]-(after[1]-a[1])*f,...b)
 }
 const path=document.createElementNS('http://www.w3.org/2000/svg','path')
 let d='M'+points[0].join(' ')
 for(let i=1;i<points.length;i++){
 let a=points[i-1],b=points[i],u=points[i-2]||a,v=points[i+1]||b,k=o.curve/600
 d+=' C'+[a[0]+(b[0]-u[0])*k,a[1]+(b[1]-u[1])*k,b[0]-(v[0]-a[0])*k,b[1]-(v[1]-a[1])*k,...b].join(' ')
 }
 path.setAttribute('d',d)
 const len=path.getTotalLength(),gap=Math.max(1,o.size*o.gap/100*(o.tip==='Cadena'?.75:1))
 const img=canvas(w*S,128*S),t=img.getContext('2d');t.scale(S,S)
 for(let k=-1;k<=1;k++){
 t.save();t.translate(k*w,0);t.fillStyle=t.strokeStyle=o.color;t.lineWidth=o.size;t.lineCap='round'
 if(o.fill&&points.length>2)t.fill(track)
 else if(o.tip===trims[0])t.stroke(track)
 else for(let i=0;i<len;i+=gap){
 const a=path.getPointAtLength(i),b=path.getPointAtLength(i+.25)
 mark(t,a.x,a.y,o.size/2,Math.atan2(b.y-a.y,b.x-a.x),o.tip,o.color,o.thread)
 }
 t.restore()
 }
 for(let f of faces4){
 c.drawImage(img,offset(f)*S,0,f.w*S,128*S,f.x,f.y,f.w,128)
 if(o.mirror){
 const g=faces[(o.part?3-o.part:0)*6+[0,3,2,1][f.n]]
 c.save();c.translate(g.x+g.w,g.y);c.scale(-1,1);c.drawImage(img,offset(f)*S,0,f.w*S,128*S,0,0,g.w,128);c.restore()
 }
 }
 return m
}
export function direct(api){
 const {L,save,refresh,render,btn,add,layer,choose,say,resetView,change}=api
 const stage=$('stage'),plane=document.createElement('div');plane.id='pins';stage.append(plane)
 let current,mode='',dragging=false,items=[],marking=false
 function off(){current=null;mode='';items=[];plane.replaceChildren();$('directBar').hidden=true;marking=false}
 function stop(){off();render()}
 function redraw(){
 if(!current)return
 if(current!==L()||current.lock||!current.visible){off();return}
 for(let {el,anchor} of items){
 const [x,y]=anchor(),pos=screen(x,y)
 el.hidden=!pos||!hit(pos.x,pos.y)||Math.abs((hit(pos.x,pos.y)?.x??-1000)-x)>6
 if(pos){el.style.left=pos.x+'px';el.style.top=pos.y+'px'}
 }
 }
 function pin(label,anchor,update){
 const el=btn(plane,label,()=>{});el.textContent='';el.className='pin'
 items.push({el,anchor})
 el.onpointerdown=e=>{e.preventDefault();save();dragging=true;el.setPointerCapture(e.pointerId)}
 el.onpointermove=e=>{
 if(!el.hasPointerCapture(e.pointerId)||!current)return
 const r=stage.getBoundingClientRect(),q=hit(e.clientX-r.left,e.clientY-r.top)
 if(q&&q.f.n<4){update(q);refresh()}
 }
 el.onlostpointercapture=()=>{dragging=false;render()}
 }
 function sync(){
 plane.replaceChildren();items=[]
 if(!current)return
 if(mode==='cut'){
 const o=current.pattern
 function field(key,part,x,y,isX=false){
 const f=faces[part*6]
 pin(key,()=>[f.x+limit(x(),1, f.w-1),f.y+limit(y(),1,127)],p=>{
 if(p.f.part!==part)return
 let v=Math.round(isX?p.x-p.f.x-64:p.y-p.f.y),n={...current.pattern}
 if(key==='neck')v=limit(v,0,62)
 if(key==='depth')v=limit(v,0,92)
 if(key==='top')v=limit(v,0,Math.min(n.end,n.otherEnd)-1)
 if(key==='end'||key==='otherEnd')v=limit(v,n.top+1,128)
 if(key==='waist')v=limit(v,0,127)
 if(key==='hem')v=limit(v,1,128)
 n[key]=v
 if(n.pair&&(key==='end'||key==='otherEnd'))n.end=n.otherEnd=v
 current.pattern=n;current.cut=mask(n)
 })
 }
 const a=()=>current.pattern
 if(!o.pants){
 field('neck',0,()=>64+a().neck,()=>2,true);field('depth',0,()=>64,()=>a().depth);field('hem',0,()=>64,()=>a().hem)
 }else field('waist',0,()=>64,()=>a().waist)
 field('top',1,()=>20,()=>a().top)
 field('end',1,()=>32,()=>a().end);field('otherEnd',2,()=>32,()=>a().otherEnd)
 }else{
 current.route.points.forEach((_,i)=>pin('Nodo '+(i+1),()=>{
 let o=current.route,[x,y]=o.points[i],w=o.part?256:384;x=(x%w+w)%w
 let f=faces.slice(o.part*6,o.part*6+4).reverse().find(f=>x>=offset(f))
 return [f.x+limit(x-offset(f),.5,f.w-.5),f.y+limit(y,.5,127.5)]
 },q=>{let o=current.route;if(q.f.part!==o.part)return
 const points=o.points.slice();points[i]=coord(q,points[i]);current.route={...o,points};current.img=routeImage(current.route)}))
 }
 redraw()
 }
 function coord(p,prev){
 let x=p.x-p.f.x+offset(p.f),w=p.f.part?256:384
 if(prev)x+=Math.round((prev[0]-x)/w)*w
 return [x,p.y-p.f.y]
 }
 function start(kind,l){
 off();choose('brush');resetView();$('directBar').hidden=false
 mode=kind;current=l;marking=kind==='route'
 $('directLabel').textContent=kind==='cut'?'Arrastra los puntos del corte':'Marca puntos o arrástralos'
 $('directUndo').hidden=kind!=='route'
 sync();render()
 }
 function cut(){
 let l=L(),pants=$('piece').selectedIndex===1
 if(!l.fabric||l.lock||!l.visible)return say('Selecciona una tela visible y desbloqueada')
 const o={pants,waist:pants?96:0,hem:pants?128:109,depth:20,neck:24,style:0,top:0,end:48,pair:true,...l.pattern}
 if(!l.pattern&&pants)o.end=105
 o.otherEnd??=o.end
 save();l.pattern=o;l.cut=mask(o);start('cut',l)
 }
 function route(l){
 if(!l){
 l=layer('Recorrido');l.route={weight:settings.weight,part:0,points:[],curve:80,gap:100,size:6,tip:'Cadena',color:$('color').value,thread:$('second').value};add(l)
 }
 start('route',l)
 }
 function intercept(p){
 if(!current)return false
 if(mode==='cut'||p.f.n>=4){say(mode==='cut'?'Arrastra un punto dorado o pulsa Listo':'Elige una cara vertical');return true}
 let o=current.route
 if(o.points.length&&o.part!==p.f.part){say('El recorrido debe seguir la misma pieza');return true}
 if(o.points.length>=128)return true
 save();current.route={...o,part:p.f.part,points:[...o.points,coord(p,o.points.at(-1))]}
 current.img=routeImage(current.route);sync();render();return true
 }
 function options(p){
 if(!current||current!==L())return false
 p.querySelector('h2').textContent=mode==='cut'?'Corte 3D':'Recorrido'
 const l=current,k=mode==='cut'?'pattern':'route',o=l[k]
 function set(key,value,record=true){
 if(record)save()
 let v=l[k]={...l[k],[key]:value}
 if(k==='pattern'){if(v.pair)v.otherEnd=v.end;l.cut=mask(v)}else l.img=routeImage(v)
 refresh()
 }
 if(k==='pattern'){
 toggle(p,'Ambos lados iguales',o.pair,v=>set('pair',v))
 if(!o.pants)combo(p,'Cuello',['Redondo','En V','Cuadrado'],o.style,i=>set('style',i))
 }else{
 combo(p,'Adorno',trims,trims.indexOf(o.tip),i=>set('tip',trims[i]))
 for(let key of ['color','thread']){
 const el=document.createElement('input');el.type='button';el.dataset.tone='';el.value=o[key];el.onchange=()=>set(key,el.value);p.append(el)
 }
 for(let [key,title,min,max] of [['size','Tamaño',1,36],['curve','Curvatura',0,150],['gap','Separación',40,240]]){
 let el=slider(p,title,min,max,o[key],v=>set(key,v,false));el.onpointerdown=save;el.onchange=api.schedule
 }
 for(let [key,title] of [['closed','Cerrar recorrido'],['fill','Rellenar panel'],['mirror','Simetría']])toggle(p,title,!!o[key],v=>set(key,v))
 btn(p,'Usar como selección',()=>{const m=l.img;stop();api.setArea(m);change(()=>l.visible=false)})
 }
 btn(p,'Listo',stop)
 return true
 }
 $('directDone').onclick=stop
 $('directUndo').onclick=()=>{if(current?.route?.points.length){save();current.route={...current.route,points:current.route.points.slice(0,-1)};current.img=routeImage(current.route);sync();render()}}
 return {redraw,off,cut,route,intercept,options,active:()=>!!current}
}

