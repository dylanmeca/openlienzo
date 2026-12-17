import {recipe,weave,wovenCloth} from './loom.js'
import {canvas,faces,locate,S,W,H} from './art.js'
const TAU=Math.PI*2
export const materials=['Plano','Algodón','Terciopelo','Satén','Cuero','Denim','Malla','Metal','Seda','Lana','Látex','Encaje','Tul','Espiga','Canalé','Bouclé','Lino','Cuero curtido','Charol','Plata antigua','Pelaje sintético','Lana esponjosa','Algodón afelpado']
export const defaults={name:'Terciopelo',color:'#663044',angle:0,scale:100,grain:50,shine:55,wear:0,seed:7}
export function tile(o){return weave({...recipe,...o})}
const cache=new WeakMap()
export function cloth(o){
 if(!cache.has(o))cache.set(o,wovenCloth({...recipe,...o}))
 return cache.get(o)
}
export function alphaMask(path,old=null,op='source-over'){
 let m=canvas(),c=m.getContext('2d')
 if(old)c.drawImage(old,0,0)
 c.globalCompositeOperation=op;c.fillStyle='white';c.scale(S,S);c.fill(path)
 return m
}
export function selectColor(img,p,tolerance,global){
 const c=img.getContext('2d'),w=img.width,h=img.height,d=c.getImageData(0,0,w,h).data
 let j=Math.floor(p.y*S)*w+Math.floor(p.x*S),f=p.f,arr=new Uint8Array(w*h)
 const match=i=>Math.max(...[0,1,2,3].map(k=>Math.abs(d[i*4+k]-d[j*4+k])))<=tolerance
 if(global){
 for(let q of faces)for(let y=q.y*S;y<(q.y+q.h)*S;y++)for(let x=q.x*S;x<(q.x+q.w)*S;x++){let i=y*w+x;if(match(i))arr[i]=1}
 }else{
 let stack=[j]
 while(stack.length){
 let i=stack.pop(),x=i%w,y=Math.floor(i/w)
 if(arr[i]||x<f.x*S||x>=(f.x+f.w)*S||y<f.y*S||y>=(f.y+f.h)*S)continue
 if(!match(i)){arr[i]=2;continue}arr[i]=1;stack.push(i+1,i-1,i+w,i-w)
 }}
 let m=canvas(),mc=m.getContext('2d'),data=mc.createImageData(w,h)
 for(let i=0;i<arr.length;i++)if(arr[i]===1)data.data[i*4+3]=255
 mc.putImageData(data,0,0);return m
}
// El visor traza esta ruta con una línea discontinua. Los bordes compartidos
// por píxeles seleccionados deben quedar fuera de la ruta, incluso en diagonales.
export function maskPath(m){
 const w=m.width,h=m.height,p=new Path2D(),stride=w+1
 const data=m.getContext('2d').getImageData(0,0,w,h).data
 // En cada vértice se registran las aristas que salen hacia la derecha,
 // abajo, izquierda y arriba. El área seleccionada queda siempre a la derecha.
 const edges=new Uint8Array(stride*(h+1)),step=[1,stride,-1,-stride]
 for(let y=0;y<h;y++){
  for(let x=0,i=y*w*4+3,v=y*stride;x<w;x++,i+=4,v++){
   if(data[i]<128)continue
   if(!y||data[i-w*4]<128)edges[v]|=1
   if(x===w-1||data[i+4]<128)edges[v+1]|=2
   if(y===h-1||data[i+w*4]<128)edges[v+stride+1]|=4
   if(!x||data[i-4]<128)edges[v+stride]|=8
  }
 }
 // Seguir cada contorno cerrado, incluidos los huecos. En un contacto
 // diagonal, girar a la derecha mantiene las dos regiones independientes.
 for(let start=0;start<edges.length;start++){
  while(edges[start]){
   let v=start,dir=0
   while(!(edges[v]&(1<<dir)))dir++
   p.moveTo(v%stride/S,Math.floor(v/stride)/S)
   for(;;){
    edges[v]&=~(1<<dir)
    v+=step[dir]
    if(v===start)break
    if(edges[v]&(1<<dir))continue
    p.lineTo(v%stride/S,Math.floor(v/stride)/S)
    const right=(dir+1)%4
    dir=edges[v]&(1<<right)?right:(dir+3)%4
   }
   p.closePath()
  }
 }
 return p
}
export function alterMask(m,mode,amount){
 let out=canvas(),c=out.getContext('2d')
 if(mode==='invert'){
 c.fillStyle='#fff';for(let f of faces)c.fillRect(f.x*S,f.y*S,f.w*S,f.h*S)
 c.globalCompositeOperation='destination-out';c.drawImage(m,0,0)
 }else{
 c.drawImage(m,0,0);if(mode==='shrink')c.globalCompositeOperation='destination-in'
 for(let r=1;r<=amount;r++)for(let n=0;n<16;n++)c.drawImage(m,Math.round(S*r*Math.cos(n*TAU/16)),Math.round(S*r*Math.sin(n*TAU/16)))
 }
 return out
}
export function paletteFrom(im){
 let c=canvas(96,96).getContext('2d');c.drawImage(im,0,0,96,96)
 let d=c.getImageData(0,0,96,96).data,clusters=new Map()
 for(let i=0;i<d.length;i+=4){
 if(d[i+3]<100)continue
 let key=(d[i]>>5)*64+(d[i+1]>>5)*8+(d[i+2]>>5),v=clusters.get(key)||[0,0,0,0]
 for(let j=0;j<3;j++)v[j]+=d[i+j]
 v[3]++;clusters.set(key,v)
 }
 return [...clusters.values()].sort((a,b)=>b[3]-a[3]).slice(0,9).map(v=>'#'+v.slice(0,3).map(t=>Math.round(t/v[3]).toString(16).padStart(2,'0')).join(''))
}
