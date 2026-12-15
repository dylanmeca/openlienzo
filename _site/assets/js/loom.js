import {bake,finish} from './realismo.js'
import {photoField} from './photo.js'
import {canvas,faces,S} from './art.js'
export const recipe={loom:2,fit:'Ajustar al perímetro',quality:4,density:50,relief:50,rough:40,tint:20,trans:0,other:'Encaje',thread:'#d2bca5',mix:0,mode:'Mezcla',light:35}
export const gothic=[
 ['Terciopelo de luto','Terciopelo','#171419',77,42],
 ['Satén borgoña','Satén','#521c30',70,17],
 ['Encaje victoriano','Encaje','#211d25',40,60],
 ['Cuero obsidiana','Cuero','#151517',80,32],
 ['Seda ciruela','Seda','#382337',62,24],
 ['Tul espectral','Tul','#887b91',30,66],
 ['Algodón envejecido','Algodón','#b9ada0',28,76],
 ['Hilo de plata antigua','Metal','#98949b',77,20]
]
const {sin,cos,PI,abs,pow,exp}=Math,τ=2*PI
const clamp=x=>Math.max(0,Math.min(1,x))
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
// Seeded periodic fields keep the edges continuous without painting folds into the fabric.
function field(nx,ny,rand){
 const a=Float32Array.from({length:nx*ny},()=>rand()*2)
 return (x,y)=>{
 const u=x*nx/256,v=y*ny/256,i=Math.floor(u),j=Math.floor(v)
 const X=(i+1)%nx,Y=(j+1)%ny,p=u-i,q=v-j
 const tx=p*p*(3-2*p),ty=q*q*(3-2*q)
 return (1-ty)*(a[i+j*nx]*(1-tx)+a[X+j*nx]*tx)+ty*(a[i+Y*nx]*(1-tx)+a[X+Y*nx]*tx)
 }
}
function pebbles(n,rand){
 const points=Array.from({length:n*n},()=>[rand()*.88+.5,rand()*.88+.5])
 return (x,y)=>{
 const u=x*n/256,v=y*n/256,ix=Math.floor(u),iy=Math.floor(v)
 let first=10,second=10
 for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
 let p=points[(j+n)%n*n+(i+n)%n],z=(u-i-p[0])**2+(v-j-p[1])**2
 if(z<first){second=first;first=z}else if(z<second)second=z
 }
 return clamp((Math.sqrt(second)-Math.sqrt(first))*4)
 }
}
const fract=t=>t-Math.floor(t)
const crown=t=>Math.sqrt(Math.max(0,1-(2*fract(t)-1)**2))

function yarn(o,name,dye){
 const m=canvas(256,256),ctx=m.getContext('2d'),im=ctx.createImageData(256,256),d=im.data
 const photo=name==='Fotografía'?photoField(o.photo):null
 const col=rgb(dye),rough=o.rough/100,grain=o.grain/50,rel=o.relief/50,
 spec=o.shine/50,dir=o.light*PI/180,density=o.density/100,k=name==='Lana'?6+6*Math.round(density*6):name==='Satén'?10+5*Math.round(density*6):8+4*Math.round(density*8)
 let seed=89+o.seed*41
 const random=()=>((seed=seed*16807%2147483647)/2147483647-.5)
 const nap=field(2*k,Math.ceil(k*.6),random),slub=field(6,2*k,random),
 wool=field(k,k,random),cloud=field(7,7,random),cells=pebbles(k,random)
 const side=cos(dir),up=sin(dir),gloss=1-.78*rough
 for(let y=0,i=0;y<256;y++)for(let x=0;x<256;x++,i+=4){
 const u=τ*x/256,v=τ*y/256,r=random(),s=random(),wear=random()
 const X=k*x/256,Y=k*y/256,px=Math.floor(X),py=Math.floor(Y)
 const h=crown(X),w=crown(Y),fine=nap(x,y),cross=slub(x,y),tuft=wool(x,y),dyeNoise=cloud(x,y)
 let a=1,g=0,l=0,b=0,warp=cos(k*u),weft=cos(k*v)
 const fuzz=r*grain,glint=clamp(.4+side*fine*.48+up*cross*.48)
 switch(name){
 case 'Fotografía':g=photo?photo(x,y)*grain:0;l=photo?photo(x,y)*.18:0;break
 case 'Pelaje sintético':g=22*fuzz+18*fine+11*tuft+6*cross;l=6*glint;break
 case 'Lana esponjosa':g=25*fuzz+14*tuft+8*cross+7*fine;l=5*glint;break
 case 'Algodón afelpado':g=20*fuzz+6*cross+9*tuft+5*fine;l=3*glint;break
 case 'Lino':g=28*fuzz+11*(warp+weft)+13*cross+14*fine+6*tuft;l=4*glint;break
 case 'Algodón':{
 const over=(px+py)%2?h:w
 g=24*fuzz+34*(over-.78)+6*tuft;l=3*glint;break}
 case 'Terciopelo':
 g=23*fuzz+13*fine+4*tuft;l=6*dyeNoise+4*side*fine;b=17*glint**2;break
 case 'Satén':{
 const bind=(px+2*py)%5===0
 g=5*fuzz+6*(bind?h:w)+6*cross-6
 b=gloss*(bind?6:21)*(1+.6*up*cross+.25*side*fine);break}
 case 'Cuero curtido':case 'Charol':case 'Cuero':{
 const pebble=cells(x,y)
 if(o.volume3){
 const scale=name==='Charol'?.21:name==='Cuero curtido'?1.12:.72
 g=scale*(15*fuzz+12*(pebble-.7)+5*tuft+4*dyeNoise);b=4*pebble*glint
 }else{g=18*fuzz+22*(pebble-.7)+4*tuft;b=13*pebble*glint;}break}
 case 'Denim':g=((((px+py)%4)<2?1:-1)*14+19*(h+w-1.56))+fuzz*22+6*cross;l=5*glint;break
 case 'Malla':a=clamp((Math.max(cos(k/2*(u-v)),cos(k/2*(u+v)))-.75+density*.38)*6);g=8*fuzz+8*warp;break
 case 'Plata antigua':case 'Metal':g=fuzz*16+13*cross+10*(w-.78);b=58*glint**3+11;break
 case 'Seda':g=7*fuzz+5*cross+3*fine;l=3*dyeNoise;b=11*glint+6*gloss;break
 case 'Lana':{
 const dx=abs(fract(X/2)-.5),leg=crown(Y/1.5-dx*1.15)
 g=35*fuzz+48*(leg-.78)+9*tuft-13*exp(-dx*dx*240);l=6*glint;break}
 case 'Espiga':{
 const row=fract(X/4)<.5?X:-X
 g=26*(crown((row+Y)/2)-.78)+9*(fract((row+Y)/2)<.5?1:-1)+16*fuzz+6*cross;l=5*glint;break}
 case 'Canalé':g=58*(crown(X/2)-.78)+12*(w-.78)+14*fuzz+6*fine;b=10*h*glint;break
 case 'Bouclé':g=34*fuzz+18*tuft+12*fine+13*cross;b=9*glint;break
 case 'Látex':g=2*fuzz;l=3*dyeNoise;b=gloss*(14+9*(side*tuft+up*dyeNoise));break
 case 'Encaje':{
 let X=(x%64-32)/2,Y=(y%64-32)/2,h=Math.hypot(X,Y),t=Math.atan2(Y,X)
 let petal=abs(h-10-4*cos(6*t)),net=Math.max(cos(k*(u+v)),cos(k*(u-v)))
 a=Math.max(clamp(1+2.5*density-petal),clamp(3.5-h),clamp(4*(net-.83))*.55)
 g=fuzz*14+7*warp+7*weft;b=11*glint;break}
 case 'Tul':a=.09+.56*clamp(6*(Math.max(cos(k*(u+v)),cos(k*(u-v)))-.92+density*.17));g=8*fuzz;break
 }
 const shade=g*rel+(l+b*(1.3-.85*rough))*spec
 let mottling=o.tint*.12*(dyeNoise+tuft*.6+s)
 for(let j=0;j<3;j++)d[i+j]=col[j]+shade+mottling*(1-j*.65)
 d[i+3]=wear+.5<o.wear/160?0:255*a*(1-o.trans/100)
 }
 ctx.putImageData(im,0,0)
 if(["Pelaje sintético","Lana esponjosa","Algodón afelpado"].includes(name)){
 const length=name==="Pelaje sintético"?19:name==="Lana esponjosa"?10:5
 ctx.globalCompositeOperation="source-atop";ctx.lineWidth=1.25
 for(let n=0;n<3600;n++){
 const x=(random()+.5)*256,y=(random()+.5)*256,dy=length*(.65+random()),dx=dy*(random()+.45*sin(x*.07+y*.02))
 ctx.strokeStyle=random()>0?"#ffffff43":"#170c151d";ctx.beginPath()
 for(const u of [x,x<128?x+256:x-256])for(const v of [y,y-256]){ctx.moveTo(u,v);ctx.quadraticCurveTo(u+dx*.15,v+dy*.65,u+dx,v+dy)}ctx.stroke()
 }
 }return m
}
export function weave(o){
 const m=yarn(o,o.name,o.color)
 if(o.mix){
 const c=m.getContext('2d');c.globalAlpha=o.mix/100
 if(o.mode==='Entrelazar'){
 let top=yarn(o,o.other,o.thread),t=top.getContext('2d')
 for(let y=0;y<256;y++)if(y%8<4)t.clearRect(0,y,256,1)
 c.drawImage(top,0,0)
 }else{
 const other=yarn(o,o.other,o.thread)
 if(o.mode==='Mezcla'){
 c.globalAlpha=1-o.mix/100;c.globalCompositeOperation='destination-in';c.fillRect(0,0,256,256)
 c.globalCompositeOperation='lighter';c.globalAlpha=o.mix/100
 }
 c.drawImage(other,0,0)
 }
 }
 return m
}
// Unwrap each ring before sampling, so side panels share their phase.
export function wovenCloth(o){
 let out=canvas(),c=out.getContext('2d'),swatch=weave(o)
 for(let part=0;part<3;part++){
 const all=faces.filter(f=>f.part===part)
 for(let strip of [all.slice(0,4),[all[4]],[all[5]]]){
 const w=strip.reduce((n,f)=>n+f.w,0),h=strip[0].h
 const q=[1,2,4,8].includes(o.quality)?o.quality:4
 const tmp=canvas(w*q,h*q),t=tmp.getContext('2d'),pattern=t.createPattern(swatch,'repeat')
 const rad=o.angle*Math.PI/180
 const size=Math.max(2,64*o.scale/100)
 let transform=new DOMMatrix().rotate(o.angle).scale(q*size/256)
 if(strip.length===4&&o.fit==='Ajustar al perímetro'){
 // A full turn must translate the texture by integer periods on both axes.
 let a=Math.round(w*Math.cos(rad)/size),b=Math.round(-w*Math.sin(rad)/size)
 if(!a&&!b)a=1
 transform=new DOMMatrix([a,b,-b,a,0,0]).scale(256/(w*q)).inverse()
 }else if(o.fit==='Escala común')transform=new DOMMatrix().rotate(o.angle).scale(q*64/256)
 pattern.setTransform(transform)
 t.fillStyle=pattern;t.fillRect(0,0,tmp.width,tmp.height)
 if(o.volume3||o.zip||o.lapels||o.pockets||o.cuffs){
 const final=canvas(w*S,h*S),fc=final.getContext('2d')
 fc.drawImage(tmp,0,0,final.width,final.height)
 bake(fc,o,part,strip.length===1);finish(fc,o,part,strip.length===1)
 let offset=0
 for(let f of strip){c.drawImage(final,offset,0,f.w*S,h*S,f.x*S,f.y*S,f.w*S,h*S);offset+=f.w*S}
 continue
 }
 let pos=0
 for(let f of strip){
 c.drawImage(tmp,pos*q,0,f.w*q,h*q,f.x*S,f.y*S,f.w*S,h*S);pos+=f.w
 }
 }
 }
 return out
}
// Work on unwrapped side strips to avoid artificial seams along UV cuts.
export function tailor(l,o,pants){
 const result=canvas(),dst=result.getContext('2d'),thread=rgb(o.stitch)
 for(let part=0;part<3;part++){
 const ring=faces.filter(f=>f.part===part&&f.n<4),w=ring.reduce((sum,f)=>sum+f.w*S,0),h=128*S
 const strip=canvas(w,h),c=strip.getContext('2d')
 function unwrap(src){
 let x=0
 for(let f of ring){c.drawImage(src,f.x*S,f.y*S,f.w*S,h,x,0,f.w*S,h);x+=f.w*S}
 }
 unwrap(l.cut||l.img)
 const mask=c.getImageData(0,0,w,h).data,dist=new Float32Array(w*h)
 // Chamfer distance with a circular horizontal axis.
 for(let i=0;i<dist.length;i++)dist[i]=mask[4*i+3]<64?0:Math.min(32,h-Math.floor(i/w))
 for(let sign of [1,-1]){
 for(let j=0;j<h;j++)for(let z=0;z<w+32;z++){
 let y=sign>0?j:h-1-j,x=sign>0?z%w:w-1-z%w,i=y*w+x,prev=y*w+(x+w-sign)%w
 dist[i]=Math.min(dist[i],dist[prev]+1)
 if(j)dist[i]=Math.min(dist[i],dist[i-sign*w]+1,dist[prev-sign*w]+1.414,dist[(y-sign)*w+(x+w+sign)%w]+1.414)
 }
 }
 c.clearRect(0,0,w,h);unwrap(l.img)
 const opacity=c.getImageData(0,0,w,h).data,im=c.createImageData(w,h),d=im.data
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let i=y*w+x,at=i*4,edge=dist[i]/S
 if(!edge)continue
 let t=y/S,u=x*τ/w
 let joint=part?(pants?59:52):96
 // A few short tapered creases near the joint instead of bands around the limb.
 let dx=x/S-(part?32:64),dy=t-joint
 const crease=(x,y,len)=>exp(-(x*x)/(len*len))*(exp(-y*y*.38)-exp(-((y-2.5)**2)*.42))
 let ripple=crease(dx+12,dy+dx*.23,17)+.72*crease(dx-13,dy-6-dx*.12,12)
 let shoulder=part&&!pants?.72*crease(dx-10,t-9+dx*.42,13):0
 let axilla=!part&&!pants?exp(-pow((t-36+4*cos(2*u))/11,2))*pow(abs(sin(u+PI/3)),8):0
 const turn=part?x/S/64:(x/S<128?x/S/128:x/S<192?1+(x/S-128)/64:x/S<320?2+(x/S-192)/128:3+(x/S-320)/64)
 const z=fract(turn),rim=exp(-Math.min(z,1-z)*13)
 const contact=exp(-edge/3.8)
 const clothType=l.fabric?.name
 const stiffness=(o.stiffness??50)/100,weight=(o.weight??50)/50,stretch=(o.tension??50)/50
 const body=clothType==='Cuero'?.65:clothType==='Seda'?1.3:1
 const gather=crease(dx-6,dy+9+dx*.25*stretch,12+weight*4)
 ripple=(ripple+gather*.45*weight)*(1.45-stiffness*.9)*body
 let v=(o.volume||0)*.002*(.26*(1-rim)-rim-contact*.9)+o.folds*.003*(ripple+shoulder)-axilla*o.shadow*.005
 v-=(o.contact||0)*.003*exp(-edge/2.4)
 v+=o.hem*.004*(exp(-pow(edge-1.6,2))-exp(-pow(edge-o.width,2)))
 let vertical=abs(dist[i]-dist[i-i%w+(x+1)%w])>.5
 let dash=(vertical?y:x)%(o.pitch*S)<o.pitch*S*.65
 let sewing=o.seam>0&&abs(edge-o.width+.5)<.55&&dash
 let a=sewing?o.seam/100:abs(v)
 for(let j=0;j<3;j++)d[at+j]=sewing?thread[j]:v>0?244:6
 d[at+3]=255*clamp(a)*mask[at+3]/255*opacity[at+3]/255
 }
 c.putImageData(im,0,0)
 let x=0
 for(let f of ring){dst.drawImage(strip,x,0,f.w*S,h,f.x*S,f.y*S,f.w*S,h);x+=f.w*S}
 }
 return result
}
