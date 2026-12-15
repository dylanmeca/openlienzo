import {canvas,W,H} from './art.js'
import {raster} from './review.js'
import {slider,toggle} from './advanced.js'
export function dateName(date=new Date()){
 return [date.getDate(),date.getMonth()+1,date.getFullYear()%100].map(v=>String(v).padStart(2,'0')).join('-')
}
export const projectName=()=>dateName()+'.openlienzo'
const bytes=s=>new TextEncoder().encode(s)
async function archive(files){
 const data=[],dir=[];let pos=0,len=0
 for(const [name,blob] of files){
 const n=bytes(name),b=new Uint8Array(await blob.arrayBuffer())
 let sum=-1
 for(let v of b){sum^=v;for(let j=0;j<8;j++)sum=(sum>>>1)^((sum&1)?0xedb88320:0)}
 const h=new Uint8Array(30+n.length),v=new DataView(h.buffer)
 v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,2048,true);v.setUint16(12,33,true)
 v.setUint32(14,~sum,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);h.set(n,30)
 const c=new Uint8Array(46+n.length),q=new DataView(c.buffer)
 q.setUint32(0,0x02014b50,true);q.setUint16(4,20,true);c.set(h.subarray(4,30),6);q.setUint32(42,pos,true);c.set(n,46)
 data.push(h,b);dir.push(c);pos+=h.length+b.length;len+=c.length
 }
 const last=new DataView(new ArrayBuffer(22))
 last.setUint32(0,0x06054b50,true);last.setUint16(8,files.length,true);last.setUint16(10,files.length,true);last.setUint32(12,len,true);last.setUint32(16,pos,true)
 return new Blob([...data,...dir,last],{type:'application/zip'})
}
function sharpen(m,strength){
 if(!strength)return m
 const c=m.getContext('2d'),img=c.getImageData(0,0,W,H),p=img.data,s=p.slice()
 for(let i=4*W;i<s.length-4*W;i+=4){
 if(!s[i+3])continue
 for(let j=i;j<i+3;j++){
 let diff=0
 for(let n of [-4,4,-4*W,4*W])if(s[i+n+3]>96)diff+=s[j]-s[j+n]
 p[j]+=diff*strength/400
 }
 }
 c.putImageData(img,0,0);return m
}
export function outputs(api){
 const {modal,btn,dialog,compose,textures,pack,download,view,display,docs,idx,say}=api
 dialog('Exportar','<p>La ropa clásica se exporta en PNG transparente de 585 × 559. La nitidez afecta solo a las prendas de este menú.</p>')
 let sharp=0,add=true
 slider(modal,'Nitidez',0,100,0,v=>sharp=v,'%')
 toggle(modal,'Incluir el proyecto en el ZIP',true,v=>add=v)
 const png=m=>new Promise((resolve,reject)=>m.toBlob(b=>b?resolve(b):reject(Error())))
 const make=i=>{compose(i);return png(sharpen(raster(textures[i]),sharp))}
 const action=(s,fn)=>btn(modal,s,async e=>{
 const b=e.currentTarget;b.disabled=true
 try{await fn();modal.close()}catch{say('No se pudo preparar el archivo')}finally{b.disabled=false}
 })
 for(let i of [0,1])action(i?'Pantalón PNG':'Camisa PNG',async()=>download(await make(i),i?'Pantalon.png':'Camisa.png'))
 action('Conjunto ZIP',async()=>{
 const entries=[['Camisa.png',await make(0)],['Pantalon.png',await make(1)]]
 if(add)entries.push([projectName(),new Blob([pack()])])
 download(await archive(entries),dateName()+'.zip')
 })
 action('Maniquí transparente',async()=>{
 const m=api.transparent();download(await png(m),'OpenLienzo-3D.png')
 })
 const fabrics=docs().flatMap(d=>d.layers.filter(l=>l.fabric).map(l=>({name:l.name,params:l.fabric})))
 action('Materiales y colores',()=>download(new Blob([JSON.stringify({fabrics,colors:api.colors()},null,2)]),'Materiales.json'))
}

