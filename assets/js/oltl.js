import {faces,W,H,locate} from './art.js'
import {settings,tips,trims,finishes} from './paint.js'
import {camera,rig} from './view.js'
import {types} from './adornos.js'
import {recipe} from './loom.js'
import {defaults} from './studio.js'
import {realism} from './realismo.js'
import {check,catalog,childrenOnly,readCatalog} from './oltl-recursos.js'
import {activate,validateLayer,describe,basicTips,strokeTools} from './oltl-dibujo.js'

// OLTL 2. El esquema describe las etiquetas admitidas y sus tipos.
// Los valores predeterminados permiten escribir prendas completas a mano.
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
const photo=(s,{samples})=>{check(samples.has(s));return samples.get(s)}
const position=s=>{check(['camisa','pantalon'].includes(s));return +(s==='pantalon')}
function samples(s){
 if(!s.trim())return []
 return s.trim().split(/\s+/).map(pair=>{
  const a=pair.split(',')
  check(a.length===2||a.length===3)
  return a.map((v,i)=>i===2?number(.01,1)(v):num(v))
 })
}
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
 weight:number(30,250),kind:oneOf(['spline','circle','square','slash']),trim:index(trims.length-1),spacing:number(50,200),
 thread:tone,start:endpoint,end:endpoint,mirror:flag,wrap:flag,bend:number(-100,100),color:tone,size:number(1,80)
},['kind','start','end'])
const route=record({
 weight:number(30,250),part:index(2),points,curve:number(0,150),gap:number(40,240),size:number(1,36),
 tip:oneOf(trims),color:tone,thread:tone,closed:flag,fill:flag,mirror:flag
},['part','points','curve','gap','size','tip','color','thread'])
const decoration=optional({
 threadWeight:number(30,250),
 style:oneOf(types),w:number(8,384),h:number(6,128),n:number(1,64,true),weight:number(.5,4),
 drop:percent,round:number(0,24),color:tone,metal:tone,shade:percent
},'threadWeight')
const stroke=record({
 kind:oneOf(strokeTools),color:tone,size:number(1,80),ink:unit,points:samples,
 mirror:flag,alphaLock:flag,zone:index(11),low:percent,high:percent,scope:number(1,4,true),
 tip:oneOf(basicTips),flow:percent,soft:percent,smooth:number(0,85),bend:number(-100,100),
 wrap:flag,depth:percent,reverse:flag,wrinkle:flag
},[])
const sewing=optional({pants:flag,fabric,pattern,cut:image,params:tailoring},'pattern','cut')
const lettering=record({value:text,font:oneOf(['Corm','Georgia','Arial','monospace']),color:tone})
const layer=record({
 name:text,img:image,cut:image,x:num,y:num,k:number(.00001,10),a:num,alpha:unit,
 visible:flag,lock:flag,flip:flag,group:text,marked:flag,obj:flag,clip:flag,alphaLock:flag,fixed:flag,
 blend:oneOf(['source-over','multiply','screen','overlay','soft-light']),
 projection:oneOf(['Envolvente','Estampado','Repetir']),stretch:number(.1,5),shear:number(-1.5,1.5),
 crop:tuple(4,percent),mesh:list('nodo',tuple(2,unit)),polish:oneOf(['Pulir','Matizar']),
 quickMaterial:flag,fabricBrush:flag,fabric,tailoring,pattern,atelier,vector,route,decoration,
 text:lettering,sewing,usePattern:flag,strokes:list('trazo',stroke),
 adjust:record({bright:num,contrast:num,sat:num,hue:num}),
 grade:record({dark:tone,light:tone,amount:percent,gamma:number(30,250),selective:flag,source:tone,tolerance:number(1,440)})
},['name','x','y','k','a','alpha','visible','lock','flip'])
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
const state=record({idx:position,skin:tone,pose:num,smile:flag,shirt:garment,pantsDoc:garment,rigState,selection},[])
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
const timeline=record({history:list('estado',state),future:list('estado',state)},[])
const project=record({version:oneOf(['2']),name:text,...state.fields,editor,timeline},['version','name'])
const names={
 name:'nombre',timeline:'historial',history:'deshacer',future:'rehacer',shirt:'camisa',pantsDoc:'pantalon',
 idx:'activa',skin:'piel',smile:'rostro',rigState:'maniqui',selection:'seleccion',rawMask:'mascara',
 sel:'indice',layers:'capas',folded:'plegados',img:'imagen',cut:'mascara',usePattern:'usarPatron',
 fabric:'tejido',pattern:'patron',tailoring:'acabados',atelier:'confeccion',text:'texto',adjust:'ajustes',
 grade:'curvas',vector:'forma',route:'recorrido',points:'puntos',decoration:'adorno',mesh:'malla',
 holes:'cortes',start:'inicio',end:'fin',neck:'cuello',track:'trazado',camera:'camara',settings:'pincel',
 palette:'paleta',imported:'extraidos',source:'origen',custom:'puntaPersonalizada',lock:'bloqueo',alpha:'opacidad',
 blend:'fusion',group:'grupo',flip:'voltear',quickMaterial:'materialRapido',fabricBrush:'pintarTela',bodyZone:'prenda',
 k:'escala',a:'giro',marked:'marcada',obj:'objeto',clip:'recortar',fixed:'fija',projection:'proyeccion',
 shear:'inclinacion',stretch:'estirar',crop:'recorte',polish:'pulido',alphaLock:'bloquearAlfa',params:'parametros',
 sewing:'costura',photo:'muestra',angle:'angulo',scale:'escala',grain:'textura',shine:'brillo',wear:'desgaste',
 seed:'semilla',loom:'telar',fit:'ajuste',quality:'calidad',density:'densidad',relief:'relieve',rough:'rugosidad',
 tint:'tinte',trans:'transparencia',other:'segundoTejido',thread:'hilo',mix:'mezcla',mode:'modo',light:'luz',
 volume3:'volumen3D',creases:'pliegues',stress:'tension',patina:'patina',lapels:'solapas',zip:'cierre',
 pockets:'bolsillos',cuffs:'punos',contact:'contacto',stiffness:'rigidez',tension:'tension',weight:'peso',
 volume:'volumen',folds:'pliegues',shadow:'sombra',hem:'dobladillo',seam:'costura',width:'ancho',pitch:'paso',
 stitch:'hilo',pants:'pantalon',waist:'cintura',top:'inicio',depth:'profundidad',style:'tipo',pair:'simetrico',
 otherEnd:'otroFin',length:'largo',left:'izquierda',right:'derecha',both:'ambos',trim:'borde',edge:'ribete',
 cuff:'puno',front:'frente',collar:'cuelloExterior',openNeck:'abrirCuello',band:'banda',belt:'cinturon',
 buckle:'hebilla',gold:'dorado',count:'cantidad',gap:'separacion',size:'grosor',finish:'acabado',button:'boton',
 curve:'curvatura',face:'cara',f:'cara',kind:'tipo',spacing:'espaciado',mirror:'simetria',wrap:'envolver',
 bend:'curvatura',part:'pieza',tip:'punta',closed:'cerrado',fill:'rellenar',w:'ancho',h:'alto',
 n:'cantidad',drop:'caida',round:'redondez',shade:'sombra',threadWeight:'grosorHilo',font:'fuente',
 bright:'brillo',contrast:'contraste',sat:'saturacion',hue:'tono',dark:'sombras',amount:'intensidad',
 selective:'selectivo',tolerance:'tolerancia',focus:'aislar',walk:'caminar',height:'alto',ghost:'traslucido',
 technical:'tecnica',finalView:'vistaFinal',elbow:'codo',knee:'rodilla',hideArms:'ocultarBrazos',hideHead:'ocultarCabeza',
 zone:'zona',low:'desde',high:'hasta',active:'activa',pressure:'presion',flow:'flujo',scatter:'dispersion',
 twist:'rotacion',variation:'variacion',soft:'suavidad',smooth:'estabilizacion',single:'unaCara',scope:'alcance',
 primary:'principal',secondary:'secundario',tool:'herramienta',work:'espacio',ink:'opacidad',areaMode:'operacion',
 areaShape:'contorno',wandTolerance:'tolerancia',wandGlobal:'global',reverse:'invertir',wrinkle:'arrugas',
 yaw:'giro',collection:'coleccion'
}
const xmlName=(schema,k)=>schema.labels?.[k]||names[k]||k
fabric.labels={name:'tipo'}
decoration.labels={weight:'grosor'}
editor.fields.camera.labels={pitch:'inclinacion'}
editor.labels={size:'tamano'}
brush.labels={vector:'editable'}
pattern.labels={style:'estilo'}
const simpleLayer={name:'Capa',obj:false,x:W/2,y:H/2,k:1,a:0,alpha:1,visible:true,lock:false,flip:false}
layer.base=s=>({...simpleLayer,...(s.text||s.decoration?{x:295,y:138,obj:true}:{})})
garment.base={sel:0}
state.base={idx:0,skin:'#eee9e5',pose:.19,smile:true}
project.base=state.base
rigState.base={...rig}
selection.base={zone:0,low:0,high:100,active:false}
fabric.base={...defaults,...recipe,...realism,volume3:0}
pattern.base={pants:false,waist:0,hem:128,top:0,end:128,neck:0,depth:0,style:0,pair:true}
tailoring.base={contact:0,stiffness:50,tension:50,weight:50,volume:0,folds:0,shadow:0,hem:60,seam:68,width:4,pitch:4,stitch:'#cebda7'}
lettering.base={font:'Georgia',color:'#ffffff'}
decoration.base={style:'Botón',w:14,h:14,n:4,weight:1.5,drop:65,round:3,color:'#222222',metal:'#e9c581',shade:48}
vector.base={trim:0,spacing:100,thread:'#cccccc',mirror:false,wrap:false,bend:0,color:'#ffffff',size:4}
route.base={part:0,curve:80,gap:100,size:6,tip:'Cadena',color:'#ffffff',thread:'#cccccc'}
stroke.base={kind:'pincel',color:'#000000',size:12,ink:1,mirror:false,alphaLock:false,zone:0,low:0,high:100,
 scope:3,tip:'Redondo',flow:100,soft:0,smooth:0,bend:0,wrap:false,depth:75,reverse:false,wrinkle:false}
layer.fields.adjust.base={bright:100,contrast:100,sat:100,hue:0}
layer.fields.grade.base={dark:'#000000',light:'#ffffff',amount:80,gamma:100,selective:false,source:'#000000',tolerance:100}
editor.base={tool:'brush',mode:0,work:1,mapUV:false,size:12,ink:1,scope:2,mirror:false,areaMode:0,
 areaShape:0,wandTolerance:18,wandGlobal:false,depth:75,reverse:false,wrinkle:false,trim:0,spacing:100}
brush.base={...settings}
palette.base={primary:'#663044',secondary:'#ddd2c3',collection:0}
editor.fields.camera.base={...camera}
const base=(schema,value)=>typeof schema.base==='function'?schema.base(value):schema.base||{}
const inline=new Set([garment.fields.layers,layer.fields.strokes])
const implicit=new Set([rigState,selection,editor,brush,palette,editor.fields.camera,timeline])
const entities={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\r':'&#13;','\n':'&#10;','\t':'&#9;'}
function escape(s){
 check(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(s))
 return s.replace(/[&<>"\r\n\t]/g,ch=>entities[ch])
}
function printable({docs,...s}){
 return {...s,shirt:docs[0],pantsDoc:docs[1]}
}
export function writeOLTL(data){
 const resources=catalog(),layers=new Map()
 const hasHistory=data.timeline.history.length+data.timeline.future.length>0
 function attribute(value,type){
  if(type===image||type===photo)return resources.reference(value,type===photo)
  if(type===position)return ['camisa','pantalon'][value]
  const s=type===samples?value.join(' '):String(type===face?faces.indexOf(value):value)
  type(s)
  return escape(s)
 }
 function write(tag,value,schema,indent=''){
  const pad=indent+'  '
  if(typeof schema==='function')return indent+'<'+tag+'>'+attribute(value,schema)+'</'+tag+'>\n'
  if(schema.item){
   if(!value.length)return ''
   if(inline.has(schema))return value.map(v=>write(schema.tag,v,schema.item,indent)).join('')
   const body=value.map(v=>write(schema.tag,v,schema.item,pad)).join('')
   return indent+'<'+tag+'>\n'+body+indent+'</'+tag+'>\n'
  }
  if(schema===layer&&indent){
   const xml=write(tag,describe(value),layer)
   if(hasHistory&&layers.has(xml))return indent+'<capa ref="'+layers.get(xml)+'"/>\n'
   const id='capa'+(layers.size+1)
   layers.set(xml,id)
   const tagged=hasHistory?xml.replace(/^<capa/,'<capa id="'+id+'"'):xml
   return indent+tagged.trimEnd().replaceAll('\n','\n'+indent)+'\n'
  }
  if(schema===state)value=printable(value)
  let start=indent+'<'+tag,body=''
  const def=base(schema,value)
  for(const key of Object.keys(value))check(Object.hasOwn(schema.fields,key))
  for(const [key,type] of Object.entries(schema.fields)){
   const v=value[key]
   const explicit=schema===fabric&&['name','color'].includes(key)||schema===decoration&&key==='style'||
     schema===lettering&&['font','color'].includes(key)||schema===stroke&&['kind','color'].includes(key)
   if(v==null||!explicit&&v===def[key]||schema===lettering&&key==='value')continue
   if(schema===endpoint&&key==='f'&&v===locate(value.x,value.y))continue
   const name=xmlName(schema,key)
   if(typeof type==='function'){
    const str=attribute(v,type)
    if(type===samples&&!str)continue
    let attr=name+'="'+str+'"'
    if(type===samples&&attr.length>96){
     const lines=[]
     let line=''
     for(const pair of str.split(' ')){
      if(line.length+pair.length>90){lines.push(line);line=''}
      line+=(line?' ':'')+pair
     }
     attr=name+'="'+[...lines,line].join('\n'+pad+'        ')+'"'
    }
    if(start.slice(start.lastIndexOf('\n')+1).length+attr.length>104)start+='\n'+pad+attr
    else start+=' '+attr
   }else body+=write(name,v,type,pad)
  }
  if(schema===lettering)return start+'>'+escape(value.value)+'</texto>\n'
  if(schema===project)body+=resources.print()
  if(!body&&start===indent+'<'+tag&&implicit.has(schema))return ''
  return body?start+'>\n'+body+indent+'</'+tag+'>\n':start+'/>\n'
 }
 const values={version:'2',name:data.name,...printable(data.current),editor:data.editor,timeline:data.timeline}
 return '<?xml version="1.0" encoding="UTF-8"?>\n'+write('oltl',values,project)
}

// Solo se ejecutan instrucciones de dibujo conocidas. Una repetición produce
// capas independientes y no admite bucles anidados ni expresiones de JavaScript.
function repeated(el,resources){
 childrenOnly(el)
 const times=number(1,64,true)(el.getAttribute('veces'))
 let attrs=1,dx=0,dy=0
 if(el.hasAttribute('dx')){dx=num(el.getAttribute('dx'));attrs++}
 if(el.hasAttribute('dy')){dy=num(el.getAttribute('dy'));attrs++}
 check(el.attributes.length===attrs&&el.children.length===1)
 const item=el.children[0]
 check(item.tagName==='capa'&&!item.hasAttribute('id'))
 const original=parseNode(item,layer,resources)
 return Array.from({length:times},(_,i)=>({...original,x:original.x+i*dx,y:original.y+i*dy}))
}
function parseNode(node,schema,resources){
 if(typeof schema==='function'){
  check(!node.attributes.length&&!node.children.length)
  return schema(node.textContent,resources)
 }
 if(schema!==lettering)childrenOnly(node)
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
  return {...original}
 }
 const values={},children=new Map()
 let attrs=0
 if(schema===layer&&node.hasAttribute('id')){
  const id=node.getAttribute('id')
  check(/^[a-z][\w-]*$/i.test(id)&&!resources.layers.has(id))
  attrs++
 }
 if(schema===lettering){
  check(!node.children.length&&node.textContent.trim())
  values.value=node.textContent
 }
 for(const el of node.children){
  const name=el.tagName
  if(schema===garment&&(name==='capa'||name==='repetir')){
   values.layers??=[]
   if(name==='capa')values.layers.push(parseNode(el,layer,resources))
   else values.layers.push(...repeated(el,resources))
   continue
  }
  if(schema===layer&&name==='trazo'){
   values.strokes??=[]
   values.strokes.push(parseNode(el,stroke,resources))
   continue
  }
  check(!children.has(name))
  children.set(name,el)
 }
 if(schema===project)children.delete('recursos')
 for(const [key,type] of Object.entries(schema.fields)){
  if(inline.has(type)||schema===lettering&&key==='value')continue
  const name=xmlName(schema,key)
  if(typeof type==='function'){
   if(!node.hasAttribute(name))continue
   try{values[key]=type(node.getAttribute(name),resources)}
   catch{throw new Error('Revisa el atributo «'+name+'» de <'+node.tagName+'>.')}
   attrs++
  }else if(children.has(name)){
   values[key]=parseNode(children.get(name),type,resources)
   children.delete(name)
  }else if(type.item&&schema.required.includes(key))values[key]=[]
 }
 if(children.size)throw new Error('La etiqueta <'+children.keys().next().value+'> no se admite dentro de <'+node.tagName+'>.')
 check(attrs===node.attributes.length,'Hay un atributo desconocido en <'+node.tagName+'>.')
 const result={...base(schema,values),...values}
 if((schema===state||schema===project)&&!result.shirt&&values.idx==null)result.idx=1
 if(schema===endpoint)result.f??=locate(result.x,result.y)
 if(schema===stroke)result.points??=[]
 if(schema===layer&&node.hasAttribute('id'))resources.layers.set(node.getAttribute('id'),result)
 if(schema===editor){
  result.settings??={...brush.base}
  result.camera??={...editor.fields.camera.base}
  result.palette??={...palette.base,imported:[]}
 }
 for(const k of schema.required)check(result[k]!=null,'Falta «'+xmlName(schema,k)+'» en <'+node.tagName+'>.')
 return result
}
function restoreState({shirt,pantsDoc,...s}){
 check(shirt||pantsDoc)
 const docs=[shirt,pantsDoc].map(d=>d||{sel:0,layers:[{...simpleLayer,name:'Capa 1'}]})
 s.selection??={...selection.base};s.rigState??={...rigState.base}
 check(s.selection.low<s.selection.high)
 for(const d of docs){
  check(d.sel<d.layers.length)
  for(const l of d.layers){
   if(l.route)check(l.route.points.length<=128&&l.route.points.every(([x,y])=>Math.abs(x)<=32768&&y>=-1&&y<=129))
   if(l.mesh)check(l.mesh.length===9)
   if(l.crop)check(l.crop[0]<l.crop[2]&&l.crop[1]<l.crop[3])
   for(const f of [l.fabric,l.sewing?.fabric])if(f?.name==='Fotografía'||f?.other==='Fotografía')check(f.photo)
   if(l.vector)for(const {x,y,f} of [l.vector.start,l.vector.end]){
    check(x>=f.x-1&&x<=f.x+f.w+1&&y>=f.y-1&&y<=f.y+f.h+1)
   }
   validateLayer(l)
  }
 }
 return {...s,docs}
}
function defaultEditor(){
 return {...editor.base,settings:{...brush.base},camera:{...editor.fields.camera.base},
  palette:{...palette.base,imported:[]}}
}
export async function readOLTL(xml){
 check(typeof xml==='string'&&!/<!(?!--)|<\?(?!xml\s)/i.test(xml))
 const root=new DOMParser().parseFromString(xml,'application/xml').documentElement
 check(root?.tagName==='oltl','Revisa el cierre de las etiquetas y la raíz <oltl>.')
 check(root.getAttribute('version')==='2','El proyecto debe usar <oltl version="2">.')
 const items=Array.from(root.children).find(e=>e.tagName==='recursos')
 const {name,version,editor:e=defaultEditor(),timeline:t={},...state}=parseNode(root,project,readCatalog(items))
 check(name.trim()&&(e.settings.tip!=='Personalizado'||e.settings.custom))
 check(Array.from(document.querySelectorAll('[data-tool]')).some(b=>b.dataset.tool===e.tool&&
  !['type','image-plus'].includes(e.tool)))
 const current=restoreState(state)
 const history=(t.history||[]).map(restoreState),future=(t.future||[]).map(restoreState)
 if(document.fonts&&current.docs.some(d=>d.layers.some(l=>l.text?.font==='Corm')))await document.fonts.load('72px Corm')
 activate(current)
 return {name,version,current,editor:e,timeline:{history,future}}
}
