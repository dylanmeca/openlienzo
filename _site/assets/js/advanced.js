import {canvas,faces,region,S} from './art.js'
export function fold(c,start,p,size,depth,reverse,bend,wrinkle){
 let f=start.f;if(p.f!==f)return
 region(c,f,()=>{
 let x=start.x-f.x,y=start.y-f.y,dx=p.x-start.x,dy=p.y-start.y,len=Math.hypot(dx,dy)
 if(len<1)return
 c.translate(x,y);c.rotate(Math.atan2(dy,dx))
 let sign=reverse?-1:1
 for(let i=-size;i<=size;i+=.5){
 let n=i/size,amp=Math.sin(n*Math.PI)*Math.exp(-n*n*2.6)*depth/100
 let g=c.createLinearGradient(0,0,len,0),v=amp*sign>0?'255,243,220':'8,4,14'
 for(let t of [0,.22,.74,1])g.addColorStop(t,'rgba('+v+','+((t===0||t===1)?0:Math.abs(amp))+')')
 c.lineWidth=.84;c.strokeStyle=g;c.beginPath()
 for(let j=0;j<=len;j+=.75){
 let t=j/len
 c.lineTo(j,2*bend*t*(1-t)+i*(.1+.9*Math.sin(Math.PI*t))+(wrinkle?Math.sin(t*19)*size*.15:0))
 }
 c.stroke()
 }
 })
}
export function effects(layer,c){
 const a=layer.adjust
 if(!a)return
 c.filter='brightness('+a.bright+'%) contrast('+a.contrast+'%) saturate('+a.sat+'%) hue-rotate('+a.hue+'deg)'
}
export function pickBitmap(img,x,y,r){
 let c=canvas(r*2,r*2),p=c.getContext('2d')
 p.drawImage(img,r-x,r-y);return c
}
export function sampled(c,g,p,size,tip,source){
 const f=p.f,r=size/2
 const dx=p.x-(g.last?.x??p.x),dy=p.y-(g.last?.y??p.y)
 let count=g.last?.f===f?Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(1,r/3))):1
 region(c,f,()=>{
 for(let i=1;i<=count;i++){
 let x=p.x-dx*(1-i/count),y=p.y-dy*(1-i/count)
 c.save();c.beginPath();c.arc(x-f.x,y-f.y,r,0,7);c.clip()
 if(tip==='Difuminar'){c.filter='blur('+Math.max(1,r/4)+'px)';c.globalAlpha*=.6}
 c.drawImage(g.sample,(tip==='Clonar'?g.start.x-source.x:0)-f.x,(tip==='Clonar'?g.start.y-source.y:0)-f.y,g.sample.width/S,g.sample.height/S)
 c.restore()
 }
 })
}
export function extractText(text,font,color){
 let m=canvas(16,16),c=m.getContext('2d');c.font='72px '+font
 let w=Math.min(1024,Math.ceil(c.measureText(text).width)+16)
 m.width=w;m.height=100;c.font='72px '+font;c.fillStyle=color;c.textAlign='center';c.fillText(text,w/2,74,w-12)
 return m
}
export function slider(el,title,min,max,value,fn,suffix=''){
 let label=document.createElement('label'),o=document.createElement('output'),bar=document.createElement('input')
 bar.type='range';bar.min=min;bar.max=max;bar.value=value;label.textContent=title;o.textContent=value+suffix
 bar.oninput=()=>{o.textContent=bar.value+suffix;fn(+bar.value)}
 label.append(o,bar);el.append(label);return bar
}
export function combo(el,title,list,index,fn){
 let label=document.createElement('label'),s=document.createElement('select');label.textContent=title
 for(let v of list){let o=document.createElement('option');o.textContent=v;s.append(o)}
 s.selectedIndex=index;s.onchange=()=>fn(s.selectedIndex);label.append(s);el.append(label);return s
}
export function toggle(el,title,value,fn){
 let label=document.createElement('label'),b=document.createElement('input');b.type='checkbox';b.checked=value;b.onchange=()=>fn(b.checked);label.append(b,' '+title);el.append(label);return b
}
