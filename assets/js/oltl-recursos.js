// Recursos de OLTL. El origen es la esquina superior izquierda. Las filas
// contienen colores CSS en orden de lectura. Una celda omitida es transparente.
import {canvas,W,H,S} from './art.js'

export function check(ok,reason='Revisa los valores y la estructura del proyecto OLTL.'){
 if(!ok)throw new Error(reason)
}
export function asCanvas(img){
 if(!img||img instanceof HTMLCanvasElement)return img
 const m=canvas(img.width,img.height)
 m.getContext('2d').drawImage(img,0,0)
 return m
}
const hex=Array.from({length:256},(_,n)=>n.toString(16).padStart(2,'0'))
const printed=new WeakMap()
function pixels(m){
 if(printed.has(m))return printed.get(m)
 const w=m.width,h=m.height
 check(w>0&&w<=W*S&&h>0&&h<=H*S)
 const data=asCanvas(m).getContext('2d').getImageData(0,0,w,h).data
 const words=new Uint32Array(data.buffer,data.byteOffset,w*h)
 function color(i){
  const j=i*4
  return '#'+hex[data[j]]+hex[data[j+1]]+hex[data[j+2]]+(data[j+3]===255?'':hex[data[j+3]])
 }
 const result=[]
 let last=new Map()
 for(let y=0;y<h;y++){
  const row=y*w,now=new Map()
  let x=0
  while(x<w){
   if(!data[4*(row+x)+3]){x++;continue}
   const a=x,word=words[row+x]
   while(x<w&&words[row+x]===word)x++
   if(x-a>=10){
    // Un área de color uniforme se expresa como un solo rectángulo.
    const key=a+' '+x+' '+word
    const r=last.get(key)||{x:a,y,width:x-a,height:0,color:color(row+a)}
    if(!r.height)result.push(r)
    r.height++
    now.set(key,r)
   }else{
    // Mantener juntas las zonas de detalle, sin crear un nodo por píxel.
    let stop=x
    while(x<w){
     const first=x,v=words[row+x]
     while(x<w&&words[row+x]===v)x++
     if(x-first>=10){x=first;break}
     if(data[4*(row+first)+3])stop=x
    }
    const lines=[]
    for(let i=a;i<stop;i+=12){
     const colors=[]
     for(let p=i;p<Math.min(i+12,stop);p++)colors.push(color(row+p))
     lines.push(colors.join(' '))
    }
    const contents=lines.length===1?lines[0]:'\n        '+lines.join('\n        ')+'\n      '
    result.push('      <fila x="'+a+'" y="'+y+'">'+contents+'</fila>')
   }
  }
  last=now
 }
 const xml=result.map(r=>typeof r==='string'?r:
  '      <rectangulo x="'+r.x+'" y="'+r.y+'" ancho="'+r.width+'" alto="'+r.height+'" color="'+r.color+'"/>').join('\n')
 printed.set(m,xml)
 return xml
}
function sample(values){
 check(Array.isArray(values)&&values.length===128*128)
 const lines=[]
 for(let i=0;i<values.length;i+=32){
  const group=values.slice(i,i+32)
  check(group.every(n=>Number.isInteger(n)&&n>=0&&n<=255))
  lines.push('      '+group.join(' '))
 }
 return lines.join('\n')
}
export function catalog(){
 const images=new Map(),samples=new Map(),ids=new Map()
 function reference(value,photo){
  if(ids.has(value))return ids.get(value)
  const pool=photo?samples:images
  const xml=photo?sample(value):pixels(value)
  const body=photo?xml:' ancho="'+value.width+'" alto="'+value.height+'">\n'+xml
  if(!pool.has(body))pool.set(body,(photo?'muestra':'imagen')+(pool.size+1))
  const id=pool.get(body)
  ids.set(value,id)
  return id
 }
 function print(){
  if(!images.size&&!samples.size)return ''
  let out='  <recursos>\n'
  for(const [body,id] of images)out+='    <imagen id="'+id+'"'+body+'\n    </imagen>\n'
  for(const [body,id] of samples)out+='    <muestra id="'+id+'">\n'+body+'\n    </muestra>\n'
  return out+'  </recursos>\n'
 }
 return {reference,print}
}
export function childrenOnly(node){
 for(const child of node.childNodes)check(child.nodeType===1||child.nodeType===8||child.nodeType===3&&!child.data.trim())
}
function integer(el,key,max,min=0){
 const s=el.getAttribute(key)
 check(/^\d+$/.test(s)&&+s>=min&&+s<=max)
 return +s
}
function rgba(value){
 check(/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value))
 const bytes=[]
 for(let i=1;i<value.length;i+=2)bytes.push(parseInt(value.slice(i,i+2),16))
 if(bytes.length===3)bytes.push(255)
 return bytes
}
function readImage(el){
 check(el.tagName==='imagen'&&el.attributes.length===3)
 childrenOnly(el)
 const w=integer(el,'ancho',W*S,1),h=integer(el,'alto',H*S,1)
 const m=canvas(w,h),c=m.getContext('2d'),p=c.createImageData(w,h)
 let count=0
 for(const item of el.children){
  check(!item.children.length)
  const x=integer(item,'x',w-1),y=integer(item,'y',h-1)
  if(item.tagName==='rectangulo'){
   check(item.attributes.length===5&&!item.textContent.trim())
   const width=integer(item,'ancho',w-x,1),height=integer(item,'alto',h-y,1)
   const color=rgba(item.getAttribute('color'))
   count+=width*height;check(count<=w*h*4)
   for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)p.data.set(color,4*(j*w+i))
  }else{
   check(item.tagName==='fila'&&item.attributes.length===2)
   const values=item.textContent.trim().split(/\s+/)
   count+=values.length;check(count<=w*h*4&&x+values.length<=w)
   for(let i=0;i<values.length;i++)p.data.set(rgba(values[i]),4*(y*w+x+i))
  }
 }
 c.putImageData(p,0,0)
 return m
}
export function readCatalog(node){
 const images=new Map(),samples=new Map()
 if(node){
  check(!node.attributes.length);childrenOnly(node)
  for(const el of node.children){
   const id=el.getAttribute('id')
   check(id&&/^[a-z][\w-]*$/i.test(id)&&!images.has(id)&&!samples.has(id))
   if(el.tagName==='muestra'){
    check(!el.children.length&&el.attributes.length===1)
    const values=el.textContent.trim().split(/\s+/)
    check(values.length===16384&&values.every(s=>/^\d{1,3}$/.test(s)&&+s<=255))
    samples.set(id,values.map(Number))
   }else images.set(id,readImage(el))
  }
 }
 return {images,samples,layers:new Map()}
}
