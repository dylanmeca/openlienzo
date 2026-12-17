import {canvas,W,H,S,faces,locate} from './art.js'
import {settings,shape,selection,pathBrush,trims,trimPath} from './paint.js'
import {cloth} from './studio.js'
import {ornament} from './adornos.js'
import {routeImage} from './directo.js'
import {extractText,fold} from './advanced.js'
import {make} from './sastreria.js'
import {patternMask,mask} from './corte.js'
import {tailor} from './loom.js'
import {check} from './oltl-recursos.js'

export const blank=canvas()
const drawings=new WeakMap(),pending=new WeakSet()
export const basicTips=['Redondo','Aerógrafo','Lápiz','Píxel','Acuarela']
const tools={brush:'pincel',eraser:'borrar',all:'relleno','paint-bucket':'relleno',
 slash:'linea',circle:'elipse',square:'rectangulo',spline:'curva','fold-vertical':'pliegue'}
export const strokeTools=[...new Set(Object.values(tools))]
export function symmetrical(p){
 const f=p.f,g=faces[(f.part?3-f.part:0)*6+([0,3,2,1,4,5][f.n])]
 return {x:g.x+g.w-(p.x-f.x),y:g.y+p.y-f.y,f:g}
}

function withSettings(changes,fn){
 const prev={...settings}
 try{Object.assign(settings,changes);return fn()}
 finally{Object.assign(settings,prev)}
}

export function vectorImage(v){
 const m=canvas(),c=m.getContext('2d');c.scale(S,S);c.fillStyle=v.color
 withSettings({bend:v.bend,weight:v.weight??100},()=>{
  const draw=(a,b,sign)=>{
   if(v.kind==='spline'&&v.trim)trimPath(c,a,b,v.size,sign*v.bend,trims[v.trim],v.spacing,v.color,v.thread)
   else shape(c,v.kind,a,b,v.size,v.wrap)
  }
  draw(v.start,v.end,1)
  if(v.mirror)draw(symmetrical(v.start),symmetrical(v.end),-1)
 })
 return m
}

// La pintura se guarda a partir de las muestras originales del puntero.
// Cuando interviene el azar, una fusión o el muestreo de píxeles, se conserva
// el resultado exacto en una imagen de colores.
export function beginStroke(g,l,options){
 if(g.vector||g.fabric||!tools[g.kind]||options.rawMask||g.kind==='paint-bucket'&&options.scope===0)return
 const brush=['brush','eraser'].includes(g.kind)
 if(brush&&(settings.scatter||settings.variation||settings.single||settings.scope||
   g.kind==='brush'&&!basicTips.includes(settings.tip)))return
 const normal=l.x===W/2&&l.y===H/2&&l.k===1&&!l.a&&!l.flip&&!l.stretch&&!l.shear&&!l.crop&&!l.mesh&&!l.projection
 g.previous=normal?(drawings.get(l.img)||{img:l.img===blank?null:l.img,strokes:[]}):{img:g.base,strokes:[]}
 const s={kind:tools[g.kind],color:options.color,ink:options.ink,mirror:options.mirror,
  zone:options.zone,low:options.low,high:options.high,alphaLock:!!l.alphaLock,points:[]}
 if(g.kind==='paint-bucket')s.scope=options.scope
 if(s.kind!=='relleno')s.size=options.size
 if(brush)Object.assign(s,{tip:g.kind==='eraser'?'Redondo':settings.tip,soft:settings.soft,flow:settings.flow,smooth:settings.smooth})
 if(s.kind==='curva'||s.kind==='pliegue')s.bend=settings.bend
 if(s.kind==='linea')s.wrap=settings.wrap
 if(s.kind==='pliegue')Object.assign(s,{depth:options.depth,reverse:options.reverse,wrinkle:options.wrinkle})
 g.action=s
}
export function recordPoint(g,p,geometric){
 const s=g.action
 if(!s||!p)return
 if(!locate(p.x,p.y)||(!geometric&&s.points.length&&!g.last)){g.action=null;return}
 if(geometric&&s.points.length>1)s.points.pop()
 if(geometric&&!s.points.length)s.points.push([p.x,p.y])
 s.points.push(g.pressure!=null&&g.pressure!==1&&!geometric?[p.x,p.y,g.pressure]:[p.x,p.y])
}
export function finishStroke(g,l){
 if(g.action)drawings.set(l.img,{img:g.previous.img,strokes:[...g.previous.strokes,g.action]})
}
export function fillFaces(c,p,scope){
 if(scope===4){
  const f=p.f,y=f.n===4?0:f.n===5?127:p.y-f.y,cut=f.part?[0,52,92,128]:[0,96,128],i=cut.findIndex(v=>v>y)
  for(const h of faces.filter(h=>h.part===f.part)){
   if(h.n<4)c.fillRect(h.x,h.y+cut[i-1],h.w,cut[i]-cut[i-1])
   else if(h.n===4&&i===1||h.n===5&&i===cut.length-1)c.fillRect(h.x,h.y,h.w,h.h)
  }
 }else for(const f of faces)if(scope===3||scope===2&&f.part===p.f.part||f===p.f)c.fillRect(f.x,f.y,f.w,f.h)
}

function drawStroke(c,s){
 const points=s.points.map(([x,y,pressure=1])=>({x,y,f:locate(x,y),pressure}))
 check(points.every(p=>p.f)&&s.low<s.high)
 c.save();c.scale(S,S);c.clip(selection(s.zone,s.low,s.high));c.fillStyle=s.color
 if(s.kind==='relleno'){
  check(s.scope===3||points.length)
  fillFaces(c,points[0],s.scope)
  if(s.mirror&&s.scope!==3)fillFaces(c,symmetrical(points[0]),s.scope)
 }else if(s.kind==='pincel'||s.kind==='borrar'){
  check(points.length)
  const g={kind:s.kind==='borrar'?'eraser':'brush',start:points[0]}
  withSettings({tip:s.tip,soft:s.soft,smooth:s.smooth,flow:s.flow,scatter:0,variation:0,single:false},()=>{
   for(const p of points)g.last=pathBrush(c,g,p,s.size*p.pressure,s.mirror,symmetrical)
  })
 }else{
  check(points.length===2&&points[0].f===points[1].f)
  const tool=Object.keys(tools).find(k=>tools[k]===s.kind)
  const draw=(a,b,sign)=>{
   if(tool==='fold-vertical')fold(c,a,b,s.size,s.depth,s.reverse,s.bend*sign,s.wrinkle)
   else withSettings({bend:s.bend},()=>shape(c,tool,a,b,s.size,s.wrap))
  }
  draw(...points,1)
  if(s.mirror)draw(...points.map(symmetrical),-1)
 }
 c.restore()
}
function paint(img,strokes){
 const m=canvas(),dest=m.getContext('2d'),scratch=canvas(),c=scratch.getContext('2d')
 if(img)dest.drawImage(img,0,0)
 for(const s of strokes){
  c.clearRect(0,0,scratch.width,scratch.height)
  drawStroke(c,s)
  dest.globalAlpha=s.ink
  dest.globalCompositeOperation=s.kind==='borrar'?'destination-out':s.alphaLock?'source-atop':'source-over'
  dest.drawImage(scratch,0,0)
 }
 dest.globalAlpha=1;dest.globalCompositeOperation='source-over'
 drawings.set(m,{img:img||null,strokes})
 return m
}

const sources=['fabric','decoration','route','vector','text','atelier','polish','sewing']
function withoutGenerated(l){
 const obj={...l}
 if(obj.pattern){
  if(!obj.cut)obj.usePattern=false
  else if(patternMask(obj.cut))delete obj.cut
 }
 if(sources.some(k=>l[k])||l.img===blank)delete obj.img
 else if(drawings.has(l.img))Object.assign(obj,drawings.get(l.img))
 return obj
}
export function describe(l){
 return pending.has(l)?l:withoutGenerated(l)
}
export function compact(state){
 for(const d of state.docs)d.layers=d.layers.map(l=>{
  const summary=describe(l)
  pending.add(summary)
  return summary
 })
}
export function validateLayer(l){
 check(sources.filter(k=>l[k]).length+(l.img||l.strokes?.length?1:0)<=1)
 if(l.strokes)for(const s of l.strokes){
  check(s.points.every(([x,y])=>locate(x,y))&&s.low<s.high)
  if(s.kind==='relleno')check(s.scope===3||s.points.length===1)
  else if(s.kind==='pincel'||s.kind==='borrar')check(s.points.length)
  else check(s.points.length===2&&locate(...s.points[0])===locate(...s.points[1]))
 }
 pending.add(l)
}
// Las referencias del historial comparten las mismas recetas inmutables.
// Se reutilizan sus lienzos mientras sigan en memoria.
const pictures=new WeakMap(),masks=new WeakMap()
function remember(cache,key,m){
 if(typeof WeakRef==='function')cache.set(key,new WeakRef(m))
}
function render(l){
 if(l.pattern&&!l.cut&&l.usePattern!==false){
  l.cut=masks.get(l.pattern)?.deref()||mask(l.pattern)
  remember(masks,l.pattern,l.cut)
 }
 delete l.usePattern
 const key=l.strokes||l.fabric||l.decoration||l.route||l.vector||l.text||l.atelier||l.sewing
 const existing=pictures.get(key)?.deref()
 if(existing)l.img=existing
 else if(l.fabric)l.img=cloth(l.fabric)
 else if(l.decoration)l.img=withSettings({weight:l.decoration.threadWeight??100},()=>ornament(l.decoration))
 else if(l.route)l.img=withSettings({weight:l.route.weight??100},()=>routeImage(l.route))
 else if(l.vector)l.img=vectorImage(l.vector)
 else if(l.text)l.img=extractText(l.text.value,l.text.font,l.text.color)
 else if(l.atelier)make(l,l.atelier)
 else if(l.sewing){
  const {fabric,pattern,cut,params,pants}=l.sewing
  l.img=tailor({fabric,img:cloth(fabric),cut:cut||(pattern&&mask(pattern))},params,pants)
 }else if(l.polish){
  l.img=canvas()
  const c=l.img.getContext('2d')
  c.fillStyle=l.polish==='Pulir'?'#fffefa':'#09090c';c.fillRect(0,0,l.img.width,l.img.height)
 }else if(l.strokes?.length)l.img=paint(l.img,l.strokes)
 else l.img??=blank
 if(key&&!existing)remember(pictures,key,l.img)
 delete l.strokes
}
export function activate(state){
 for(const d of state.docs)for(const l of d.layers)if(pending.has(l)){
  render(l)
  pending.delete(l)
 }
 return state
}
