import {canvas,faces,W,H} from './art.js'
export function raster(src){
 const out=canvas(W,H),c=out.getContext('2d');c.drawImage(src,0,0,W,H)
 return out
}
// Compare corresponding boundary pixels in premultiplied color. Marks are display-only.
export function inspect(src,pants,other){
 const out=raster(src),c=out.getContext('2d'),d=c.getImageData(0,0,W,H).data
 let transparent=0,ink=0,partial=0,edges=0,issues=0
 const names=['Torso',pants?'Pierna derecha':'Brazo derecho',pants?'Pierna izquierda':'Brazo izquierdo']
 const affected=new Set(),off=(x,y)=>4*(x+y*W)
 for(let f of faces){
 for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++){
 const a=d[off(x,y)+3]
 if(!a)transparent++;else {ink++;if(a<255)partial++}
 }
 if(f.n>=4)continue
 let next=faces[f.part*6+(f.n+1)%4]
 for(let y=0;y<f.h;y++){
 let a=off(f.x+f.w-1,f.y+y),b=off(next.x,next.y+y)
 let delta=Math.abs(d[a+3]-d[b+3])
 for(let ch=0;ch<3;ch++)delta=Math.max(delta,Math.abs(d[a+ch]*d[a+3]-d[b+ch]*d[b+3])/255)
 if(d[a+3]||d[b+3])edges++
 if(delta>70){
 issues++;affected.add(names[f.part]);c.fillStyle='#ffbb61'
 c.fillRect(f.x+f.w-2,f.y+y,2,1);c.fillRect(next.x,next.y+y,2,1)
 }
 }
 }
 let joints=0,fine=0,overlap=0
 const second=other?raster(other).getContext('2d').getImageData(0,0,W,H).data:null
 for(let f of faces){
 if(f.n<4)for(let h of f.part?[52,92]:[96])for(let x=f.x;x<f.x+f.w;x++){
 const i=off(x,f.y+h)
 if(Math.abs(d[i+3]-d[i-W*4+3])>120){joints++;c.fillStyle='#75ddff';c.fillRect(x,f.y+h-1,1,2)}
 }
 for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++){
 const i=off(x,y)
 if(!f.part&&second&&second[i+3]>127&&d[i+3]>127)overlap++
 if(d[i+3]>127&&((d[i-1]<64&&d[i+7]<64)||(d[i-W*4+3]<64&&d[i+W*4+3]<64)))fine++
 }
 }
 c.globalCompositeOperation='destination-over'
 for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=8){c.fillStyle=(x+y)%16?'#484848':'#333';c.fillRect(x,y,8,8)}
 c.globalCompositeOperation='source-over';c.strokeStyle='#ffffff70'
 for(let f of faces)c.strokeRect(f.x-.5,f.y-.5,f.w+1,f.h+1)
 const summary=ink?('Cobertura '+(100*ink/(ink+transparent)).toFixed(1)+' % · '+partial+' píxeles semitransparentes. '+(issues?issues+' de '+edges+' pares de borde con contraste alto en '+[...affected].join(', ')+'.':'Sin saltos fuertes en las uniones laterales.')):'Esta prenda está vacía. El PNG saldrá transparente.'
 return {out,summary:summary+(ink?' Articulaciones · '+joints+' cambios. Trazos de 1 px · '+fine+'. Torso superpuesto · '+overlap+' px.':'')}
}
