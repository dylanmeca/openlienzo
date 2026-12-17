import {canvas,faces,W,H,S} from './art.js'
import {tips,trims,finishes} from './paint.js'
import {types} from './adornos.js'
import {photoField} from './photo.js'

// OLTL 1. Cada atributo tiene un tipo y cada elemento tiene hijos conocidos.
// El lector nunca crea propiedades a partir de nombres arbitrarios del archivo.
function check(ok){
 if(!ok)throw new Error('Proyecto OLTL no válido')
}
const text=s=>s
const flag=s=>{check(s==='true'||s==='false');return s==='true'}
const oneOf=values=>s=>{check(values.includes(s));return s}
const tone=s=>{check(/^#[a-f\d]{6}$/i.test(s));return s}
const number=(min=-1e7,max=1e7,integer=false)=>s=>{
 check(/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s))
 const n=Number(s)
 check(n>=min&&n<=max&&(!integer||Number.isInteger(n)))
 return n
}
const index=max=>number(0,max,true)
const num=number(),percent=number(0,100),unit=number(0,1)
const tuple=(size,read)=>s=>{
 const a=s.split(',').map(x=>read(x))
 check(a.length===size)
 return a
}
const point=tuple(2,number(-65536,65536))
const face=s=>faces[index(faces.length-1)(s)]
const image=(s,{images})=>{check(images.has(s));return images.get(s)}
const photo=s=>{check(photoField(s));return s}
const list=(tag,item)=>({tag,item})
const record=(fields,required=Object.keys(fields))=>({fields,required})
const optional=(fields,...keys)=>record(fields,Object.keys(fields).filter(k=>!keys.includes(k)))
const points=list('punto',point)
const fabric=record({
 name:oneOf([...finishes,'Fotografía']),color:tone,angle:num,scale:number(1,300),grain:percent,
 shine:percent,wear:percent,seed:num,loom:num,fit:text,quality:number(1,8,true),density:percent,
 relief:percent,rough:percent,tint:percent,trans:percent,other:text,thread:tone,mix:percent,mode:text,
 light:num,volume3:percent,creases:percent,stress:percent,patina:percent,bodyZone:index(1),
 lapels:percent,zip:number(0,128),pockets:percent,cuffs:percent,photo
},['name','color','scale','density','rough','shine','thread'])
const tailoring=record({
 contact:percent,stiffness:percent,tension:percent,weight:percent,volume:percent,folds:percent,
 shadow:percent,hem:percent,seam:percent,width:number(2,12),pitch:number(2,12),stitch:tone
})
const pattern=record({
 pants:flag,waist:num,hem:num,top:num,end:num,neck:number(0,64),depth:num,style:index(2),
 pair:flag,otherEnd:num
},['pants','waist','hem','top','end','neck','depth','style'])
const atelier=optional({
 name:oneOf(finishes),color:tone,seed:num,length:num,left:num,right:num,both:flag,trim:oneOf(finishes),
 edge:tone,cuff:num,cuffs:tuple(2,flag),hem:num,front:num,seam:percent,folds:percent,collar:num,
 openNeck:flag,neck:points,band:num,y:num,belt:tone,buckle:flag,gold:tone,track:points,count:number(1,24,true),
 gap:percent,size:number(1,24),finish:text,button:tone,curve:num,
 holes:list('corte',record({face:index(faces.length-1),points}))
},'openNeck')
const endpoint=record({x:num,y:num,f:face})
const vector=record({
 kind:oneOf(['spline','circle','square','slash']),trim:index(trims.length-1),spacing:number(50,200),
 thread:tone,start:endpoint,end:endpoint,mirror:flag,wrap:flag,bend:number(-100,100),color:tone,size:number(1,80)
})
const route=record({
 part:index(2),points,curve:number(0,150),gap:number(40,240),size:number(1,36),
 tip:oneOf(trims),color:tone,thread:tone,closed:flag,fill:flag,mirror:flag
},['part','points','curve','gap','size','tip','color','thread'])
const decoration=record({
 style:oneOf(types),w:number(8,384),h:number(6,128),n:number(1,64,true),weight:number(.5,4),
 drop:percent,round:number(0,24),color:tone,metal:tone,shade:percent
})
const layer=record({
 name:text,img:image,cut:image,x:num,y:num,k:number(.00001,10),a:num,alpha:unit,
 visible:flag,lock:flag,flip:flag,group:text,marked:flag,obj:flag,clip:flag,alphaLock:flag,fixed:flag,
 blend:oneOf(['source-over','multiply','screen','overlay','soft-light']),
 projection:oneOf(['Envolvente','Estampado','Repetir']),stretch:number(.1,5),shear:number(-1.5,1.5),
 crop:tuple(4,percent),mesh:list('nodo',tuple(2,unit)),polish:oneOf(['Pulir','Matizar']),
 quickMaterial:flag,fabricBrush:flag,fabric,tailoring,pattern,atelier,vector,route,decoration,
 text:record({value:text,font:oneOf(['Corm','Georgia','Arial','monospace']),color:tone}),
 adjust:record({bright:num,contrast:num,sat:num,hue:num}),
 grade:record({dark:tone,light:tone,amount:percent,gamma:number(30,250),selective:flag,source:tone,tolerance:number(1,440)})
},['name','img','x','y','k','a','alpha','visible','lock','flip'])
const garment=record({
 sel:index(Number.MAX_SAFE_INTEGER),layers:list('capa',layer),folded:list('grupo',text),
 areas:list('area',record({name:text,img:image}))
},['sel','layers'])
const rigState=record({
 focus:text,walk:flag,width:number(80,120),height:number(85,110),ghost:flag,technical:flag,
 finalView:flag,elbow:num,knee:num,light:oneOf(['Estudio','Plano']),hideArms:flag,hideHead:flag,solo:flag
})
const selection=record({zone:index(11),low:percent,high:percent,active:flag,rawMask:image},
 ['zone','low','high','active'])
const state=record({idx:index(1),skin:tone,pose:num,smile:flag,rigState,selection,docs:list('prenda',garment)})
const brush=record({
 pressure:flag,flow:percent,scatter:percent,twist:num,variation:percent,weight:number(30,250),
 tip:oneOf(tips),material:oneOf(finishes),bend:number(-100,100),gap:number(40,250),soft:percent,
 smooth:number(0,85),wrap:flag,single:flag,scope:index(4),vector:flag,custom:image
},['pressure','flow','scatter','twist','variation','weight','tip','material','bend','gap','soft','smooth','wrap'])
const palette=record({primary:tone,secondary:tone,collection:index(9),imported:list('color',tone)})
const editor=optional({
 tool:text,mode:index(2),work:index(2),mapUV:flag,size:number(1,80),ink:unit,scope:index(4),mirror:flag,
 areaMode:index(3),areaShape:index(3),wandTolerance:number(0,120),wandGlobal:flag,depth:percent,
 reverse:flag,wrinkle:flag,trim:index(trims.length-1),spacing:number(50,200),settings:brush,
 camera:record({yaw:num,pitch:num,zoom:number(.45,5),x:num,y:num}),palette,source:record({x:num,y:num})
},'source')
const project=record({
 version:oneOf(['1']),name:text,current:state,editor,
 timeline:record({history:list('estado',state),future:list('estado',state)})
})
const names={
 name:'nombre',current:'actual',timeline:'historial',history:'deshacer',future:'rehacer',
 idx:'activa',skin:'piel',smile:'rostro',rigState:'maniqui',selection:'seleccion',rawMask:'mascara',
 docs:'prendas',sel:'indice',layers:'capas',areas:'areas',folded:'plegados',img:'imagen',cut:'mascara',
 fabric:'tejido',pattern:'patron',tailoring:'acabados',atelier:'confeccion',text:'texto',adjust:'ajustes',
 grade:'curvas',vector:'forma',route:'recorrido',points:'puntos',decoration:'adorno',mesh:'malla',
 holes:'cortes',start:'inicio',end:'fin',neck:'cuello',track:'trazado',camera:'camara',settings:'pincel',
 palette:'paleta',imported:'extraidos',source:'origen',custom:'punta',lock:'bloqueo',alpha:'opacidad',
 blend:'fusion',group:'grupo',flip:'voltear'
}
const xmlName=k=>names[k]||k

// Los dibujos terminados son inmutables. Una misma imagen puede aparecer en
// varias capas, máscaras y pasos, pero se codifica una sola vez.
const pngPrefix='data:image/png;base64,'
const encoded=new WeakMap()
function pngData(m){
 if(!encoded.has(m)){
  const url=m instanceof HTMLImageElement?m.src:m.toDataURL('image/png')
  check(url.startsWith(pngPrefix))
  encoded.set(m,url.slice(pngPrefix.length))
 }
 return encoded.get(m)
}
export function asCanvas(img){
 if(!img||img instanceof HTMLCanvasElement)return img
 const m=canvas(img.width,img.height)
 m.getContext('2d').drawImage(img,0,0)
 encoded.set(m,pngData(img))
 return m
}

// Las versiones antiguas pueden liberar los búferes RGBA sin perder pasos.
const compressed=new WeakMap()
export function compact(state){
 const tasks=[]
 function reduce(l,key){
  const m=l[key]
  if(!(m instanceof HTMLCanvasElement))return
  if(!compressed.has(m)){
   const promise=Promise.resolve().then(()=>decodePNG(pngData(m)))
   compressed.set(m,promise)
  }
  tasks.push(compressed.get(m).then(im=>{if(l[key]===m)l[key]=im},()=>compressed.delete(m)))
 }
 for(const d of state.docs){
  for(const l of d.layers){reduce(l,'img');reduce(l,'cut')}
  for(const area of d.areas||[])reduce(area,'img')
 }
 reduce(state.selection,'rawMask')
 return Promise.all(tasks)
}

const entities={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\r':'&#13;','\n':'&#10;','\t':'&#9;'}
function escape(s){
 check(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(s))
 return s.replace(/[&<>"\r\n\t]/g,ch=>entities[ch])
}
export function writeOLTL(data){
 const ids=new Map(),resources=new Map(),layers=new Map()
 validateState(data.current)
 for(const step of data.timeline.history)validateState(step)
 for(const step of data.timeline.future)validateState(step)
 function attribute(value,type){
  if(type===image){
   if(!ids.has(value)){
    const png=pngData(value)
    if(!resources.has(png))resources.set(png,'i'+resources.size)
    ids.set(value,resources.get(png))
   }
   return ids.get(value)
  }
  const s=String(type===face?faces.indexOf(value):value)
  type(s)
  return escape(s)
 }
 function write(tag,value,schema,indent=''){
  // Una capa sin cambios entre pasos solo necesita una referencia.
  if(schema===layer&&indent){
   const xml=write(tag,value,schema)
   if(layers.has(xml))return indent+'<capa ref="'+layers.get(xml)+'"/>\n'
   const id='c'+layers.size
   layers.set(xml,id)
   const tagged=xml.replace('<capa ','<capa id="'+id+'" ')
   return indent+tagged.trimEnd().replaceAll('\n','\n'+indent)+'\n'
  }
  if(typeof schema==='function')return indent+'<'+tag+'>'+attribute(value,schema)+'</'+tag+'>\n'
  let start=indent+'<'+tag,body=''
  const pad=indent+'  '
  if(schema.item){
   for(const item of value)body+=write(schema.tag,item,schema.item,pad)
  }else{
   for(const key of Object.keys(value))check(Object.hasOwn(schema.fields,key))
   for(const [key,type] of Object.entries(schema.fields)){
    const v=value[key]
    if(v==null){check(!schema.required.includes(key));continue}
    if(typeof type==='function')start+=' '+xmlName(key)+'="'+attribute(v,type)+'"'
    else body+=write(xmlName(key),v,type,pad)
   }
  }
  if(schema===project){
   body+=pad+'<recursos>\n'
   for(const [png,id] of resources)body+=pad+'  <imagen id="'+id+'" formato="png" codificacion="base64">'+png+'</imagen>\n'
   body+=pad+'</recursos>\n'
  }
  return body?start+'>\n'+body+indent+'</'+tag+'>\n':start+'/>\n'
 }
 return '<?xml version="1.0" encoding="UTF-8"?>\n'+write('oltl',{version:'1',...data},project)
}

function parseNode(node,schema,resources){
 if(typeof schema==='function'){
  check(!node.attributes.length&&!node.children.length)
  return schema(node.textContent,resources)
 }
 for(const child of node.childNodes)check(child.nodeType===1||child.nodeType===3&&!child.data.trim())
 if(schema.item){
  check(!node.attributes.length)
  return Array.from(node.children,el=>{
   check(el.tagName===schema.tag)
   return parseNode(el,schema.item,resources)
  })
 }
 if(schema===layer&&node.hasAttribute('ref')){
  const original=resources.layers.get(node.getAttribute('ref'))
  check(original&&node.attributes.length===1&&!node.children.length)
  // Cada paso mantiene su propia selección, opacidad y transformaciones.
  return {...original}
 }
 const result={},children=new Map()
 for(const el of node.children){
  check(!children.has(el.tagName))
  children.set(el.tagName,el)
 }
 if(schema===project)children.delete('recursos')
 let attrs=0
 if(schema===layer&&node.hasAttribute('id')){
  const id=node.getAttribute('id')
  check(/^c\d+$/.test(id)&&!resources.layers.has(id))
  resources.layers.set(id,result)
  attrs++
 }
 for(const [key,type] of Object.entries(schema.fields)){
  const name=xmlName(key)
  if(typeof type==='function'){
   if(!node.hasAttribute(name))continue
   result[key]=type(node.getAttribute(name),resources)
   attrs++
  }else if(children.has(name)){
   result[key]=parseNode(children.get(name),type,resources)
   children.delete(name)
  }
 }
 check(!children.size&&attrs===node.attributes.length&&schema.required.every(k=>Object.hasOwn(result,k)))
 return result
}

function validateState(state){
 check(state.docs.length===2&&state.selection.low<state.selection.high)
 for(const d of state.docs){
  check(d.sel<d.layers.length)
  for(const l of d.layers){
   if(l.route)check(l.route.points.length<=128)
   if(l.mesh)check(l.mesh.length===9)
   if(l.crop)check(l.crop[0]<l.crop[2]&&l.crop[1]<l.crop[3])
   if(l.fabric?.name==='Fotografía'||l.fabric?.other==='Fotografía')check(l.fabric.photo)
   if(l.vector)for(const {x,y,f} of [l.vector.start,l.vector.end]){
    check(x>=f.x-1&&x<=f.x+f.w+1&&y>=f.y-1&&y<=f.y+f.h+1)
   }
  }
 }
}
async function decodePNG(data){
 // Comprobar la firma PNG y las dimensiones de IHDR antes de decodificar.
 check(data.length>=60&&data.length<=8*1024*1024&&data.length%4===0&&!/[^A-Za-z0-9+/]/.test(data.slice(0,-2)))
 check(atob(data.slice(-20)).endsWith('\0\0\0\0IEND\xaeB\x60\x82'))
 const header=atob(data.slice(0,32))
 check(header.startsWith('\x89PNG\r\n\x1a\n\0\0\0\rIHDR'))
 const bytes=new DataView(Uint8Array.from(header,c=>c.charCodeAt(0)).buffer)
 const w=bytes.getUint32(16),h=bytes.getUint32(20)
 check(w>0&&w<=W*S&&h>0&&h<=H*S)
 const img=new Image()
 img.src=pngPrefix+data
 await img.decode()
 check(img.naturalWidth===w&&img.naturalHeight===h)
 encoded.set(img,data)
 return img
}
export async function readOLTL(xml){
 check(typeof xml==='string'&&!/<!|<\?(?!xml\s)/i.test(xml))
 const root=new DOMParser().parseFromString(xml,'application/xml').documentElement
 check(root.tagName==='oltl'&&root.getAttribute('version')==='1')
 const items=Array.from(root.children).find(e=>e.tagName==='recursos')
 check(items&&!items.attributes.length)
 for(const node of items.childNodes)check(node.nodeType===1||node.nodeType===3&&!node.data.trim())
 const resources={images:new Map(),layers:new Map()}
 for(const el of items.children){
  const id=el.getAttribute('id')
  check(el.tagName==='imagen'&&!el.children.length&&el.attributes.length===3&&/^i\d+$/.test(id)&&!resources.images.has(id))
  check(el.getAttribute('formato')==='png'&&el.getAttribute('codificacion')==='base64')
  resources.images.set(id,await decodePNG(el.textContent.trim()))
 }
 const data=parseNode(root,project,resources)
 const {current,editor,timeline}=data
 check(data.name.trim()&&(editor.settings.tip!=='Personalizado'||editor.settings.custom))
 check(Array.from(document.querySelectorAll('[data-tool]')).some(b=>b.dataset.tool===editor.tool&&
  !['type','image-plus'].includes(editor.tool)))
 validateState(current)
 for(const s of timeline.history)validateState(s)
 for(const s of timeline.future)validateState(s)
 return data
}
