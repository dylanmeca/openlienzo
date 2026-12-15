// Coordinates in final template pixels. Each side strip is a continuous loop.
import {S,canvas} from './art.js'
const {abs,sin,cos,exp,sqrt,min,max,PI}=Math
const clamp=x=>max(0,min(1,x))
const profiles={
 'Cuero':[.88,.87,.48],'Cuero curtido':[.98,.65,.63],'Charol':[.78,1.23,.23],
 'Plata antigua':[.26,1.45,.42],'Metal':[.24,1.35,.38],'Látex':[.66,1.25,.24],
 'Satén':[1.16,1,.36],'Seda':[1.28,.85,.36],'Terciopelo':[.96,.44,.73],
 'Denim':[.92,.23,.86],'Lana':[.75,.11,.96],'Algodón':[1,.16,.92]
}
export function profile(o){
 const [flex,polish,base]=profiles[o.name]||[1,.22,.82]
 return {flex,polish,rough:max(.22,min(.98,base+(o.rough-40)*.006)),metal:['Metal','Plata antigua'].includes(o.name)}
}
export const realism={volume3:68,creases:65,stress:52,patina:14,bodyZone:0,lapels:0,zip:0,pockets:0,cuffs:0}
export function bake(ctx,o,part,cap=false){
 if(!o.volume3||o.name==='Plano')return
 const {flex,polish,rough,metal}=profile(o)
 const {width:w,height:h}=ctx.canvas,W=w/S,H=h/S
 const im=ctx.getImageData(0,0,w,h),d=im.data,z=new Float32Array(w*h)
 const seed=o.seed+part*213,phase=seed*.739
 let state=(seed+1)*12347
 const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const arm=!!part,pants=o.bodyZone===1
 const stress=o.stress/100,strength=o.creases/100,vol=o.volume3/100
 // Tapered curved ridges with an offset trough and a softened tip.
 function crease(x,y,dx,dy,rise,width,bow){
 const len=Math.hypot(dx,dy),u=dx/len,v=dy/len
 const bx=abs(bow)+width*3+2
 for(let j=max(0,Math.floor((y+min(dy,0)-bx)*S));j<min(h,(y+max(0,dy)+bx)*S);j++){
 for(let i=Math.floor((x+min(dx,0)-bx)*S);i<(x+max(0,dx)+bx)*S;i++){
 const X=i/S-x,Y=j/S-y,t=(X*u+Y*v)/len
 if(t<=0||t>=1)continue
 const f=4*t*(1-t),a=(Y*u-X*v-bow*f+.32*sin(t*9+phase)+.14*sin(t*19)+.08*sin(t*33))/(width*(.23+.77*f))
 if(abs(a)>3.6)continue
 z[j*w+(i+w)%w]+=rise*f*f*(exp(-1.4*a*a)-.65*exp(-1.65*(a-1.21)**2))
 }
 }
 }
 if(!cap&&strength){
 const count=arm?4:2,fw=arm?64:128
 for(let n=0;n<count;n++){
 const left=arm?64*n:192*n
 for(let k=0;k<(arm?13:16);k++){
 const sign=k%2?1:-1
 const joint=arm?(pants?62:55):100
 let x=left+(sign>0?-8:fw+8)+sign*rnd()*15
 let y=joint+(rnd()-.45)*(arm?44:34)
 if(k<5)y=arm?(k<3?10:113)+rnd()*12:22+rnd()*27
 if(k===5||k===6)y=116+rnd()*10
 const dx=sign*fw*(.29+rnd()*.53),dy=(rnd()-.5)*26+(k<5?17:-10)*stress
 const width=(1.08+rnd()*3.3)/flex,amp=(.6+rnd()*.88)*width*strength
 const bow=(rnd()-.5)*(arm?8:15)
 crease(x,y,dx,dy,amp,width,bow)
 if(k%3===1)crease(x+sign*4,y+width*1.9,dx*.62,dy*.57,amp*.6,width*.46,bow*.6)
 }
 if(!arm)for(let side of [1,-1]){
 const x=left+(side===1?6:122)
 crease(x,1,side*37,91,7*strength,8,side*9)
 crease(x+side*9,6,side*17,52,3.2*strength,3,-side*5)
 }
 }
 }
 const angle=o.light*PI/180,ax=-cos(angle),ay=-sin(angle)
 const shine=o.shine/55,wear=o.patina/100+(o.name==='Cuero curtido'?.32:0)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=y*w+x,t=x/w*PI*2,p=y/S
 z[i]+=cap?.58*sin(t*2+p*.034)+.42*cos(t+p*.069):1.9*sin(t*(arm?5:8)+.026*p+phase)+1.3*cos(t*3-.041*p)+.46*sin(t*13+p*.12+phase)*strength
 z[i]+=o.relief*.0018*(rnd()-.5)*(1+polish)
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=y*w+x,j=i*4
 if(!d[j+3])continue
 const a=z[x?i-1:i+w-1],b=z[x<w-1?i+1:i-w+1],c=z[y?i-w:i],e=z[y<h-1?i+w:i]
 const nx=a-b,ny=c-e,nz=1/sqrt(1+nx*nx+ny*ny),slope=(nx*ax+ny*ay)*nz
 const pit=max(0,a+b+c+e-4*z[i])
 const diff=.45*slope+.28*(nz-1)-min(.46,pit*.83)
 const spec=clamp((.51*slope+.86*nz))**(5+26*(1-rough))
 const lobe=clamp(.85*slope+.51*nz)**(7+21*(1-rough))
 const grain=(rnd()-.5)*o.grain*.12
 const patina=wear*max(0,z[i]-1)*(5+grain*1.4)
 const highlight=(spec*.86+lobe*.64)*shine*polish*(96-50*rough)
 const velvet=o.name==='Terciopelo'?38*(1-nz):0
 for(let k=0;k<3;k++){
 const v=d[j+k]
 d[j+k]=v+vol*((v+20)*diff+grain+patina+(highlight+velvet)*(metal?.65+v/290:.88+.06*k))
 }
 }
 ctx.putImageData(im,0,0)
}
// Packed RGB texture for Three's bump, roughness and metalness shader channels.
const cache=new WeakMap()
export function response(l){
 const o=l.fabric,old=cache.get(l.img)
 if(old)return old
 const m=canvas(l.img.width,l.img.height),ctx=m.getContext('2d')
 ctx.drawImage(l.img,0,0)
 const im=ctx.getImageData(0,0,m.width,m.height),d=im.data
 const {rough,metal,polish}=profile(o)
 const r=255*max(.29,min(.98,rough+.16-.001*o.shine))
 for(let i=0;i<d.length;i+=4){
 const v=(d[i]+2*d[i+1]+d[i+2])/4
 d[i]=93+v*.54
 d[i+1]=r+(.5-v/255)*12*polish
 d[i+2]=metal?123:0
 }
 ctx.putImageData(im,0,0);cache.set(l.img,m);return m
}

// Optional construction details painted in atlas coordinates, before masking.
export function finish(ctx,o,part,cap){
 if(o.bodyZone||cap||!(o.lapels||o.zip||o.pockets||o.cuffs))return
 ctx.save();ctx.scale(S,S)
 const c=ctx
 const black='rgba(0,0,0,.79)',line='rgba(238,228,213,.48)'
 function edge(path,stroke,width=1,dash=[]){
 c.lineWidth=width;c.strokeStyle=stroke;c.setLineDash(dash);c.stroke(new Path2D(path));c.setLineDash([])
 }
 function fill(path,col){c.fillStyle=col;c.fill(new Path2D(path))}
 function seam(p){
 edge(p,'#0008',2.8);edge(p,'#dad6d341',1.45);edge(p,'#000b',.8)
 c.save();c.translate(0,1.55);edge(p,line,.52,[1.5,1]);c.restore()
 }
 function panel(path,x,y,u,v){
 const g=c.createLinearGradient(x,y,u,v)
 for(let [a,col] of [[0,'#ffffff2e'],[.15,'#ffffff07'],[.47,'#0002'],[.86,'#0007'],[1,'#fff2']])g.addColorStop(a,col)
 c.save();c.translate(.6,2);edge(path,'#0006',3);c.restore()
 fill(path,g);edge(path,'#000c',1);edge(path,'#fff3',.4)
 }
 if(part){
 const y=128-o.cuffs
 if(o.cuffs){
 fill('M0 '+y+'h256v30H0Z','#0005')
 seam('M0 '+y+'h256');seam('M0 125h256')
 }
 c.restore();return
 }
 if(o.zip){
 const x=o.zip
 c.save();c.translate(x,0)
 fill('M-4 0H4V128H-4Z','#0007')
 for(let i of [-1,1]){
 edge('M'+i*4+' 0v128','#0009',1.7)
 edge('M'+i*5+' 0v128',line,.52,[1.8,1.4])
 edge('M'+i*2.9+' 0v128','#ffffff42',.58)
 }
 edge('M0 0v128','#09090b',2.9)
 for(let j=4;j<128;j+=1.6){
 c.fillStyle=j%7<3?'#989596':'#59585c';c.fillRect(-1,j,1.3,.82)
 c.fillStyle='#75767a';c.fillRect(0,j+.66,1,.78)
 }
 fill('M-2 17h4v5l-1 1h-2l-1-1Z','#a8a6a3')
 edge('M-.6 20l-2 8h2l1-8','#aaa9a7',.9)
 c.restore()
 }
 for(let side of [-1,1]){
 c.save();c.translate(64,0);c.scale(side,1)
 if(o.pockets){
 const y=o.pockets
 c.save();c.translate(21,y);c.rotate(-.095)
 panel('M0 0H29V27L16 32L0 27Z',0,0,31,22)
 edge('M2 2V26L16 30L27 26V2',line,.5,[1.6,1])
 panel('M-1 0H30V7L15 11L-1 7Z',1,0,1,11)
 edge('M0 6L15 10L29 6',line,.52,[1.5,1])
 c.fillStyle='#131316';c.beginPath();c.arc(15,6,1.9,0,7);c.fill()
 c.fillStyle='#989799';c.beginPath();c.arc(14.8,5.6,1.12,0,7);c.fill()
 c.restore()
 }
 if(o.lapels){
 c.scale(o.lapels/26,1)
 fill('M-.1 0H22Q8 14 0 19Z','#08080a')
 edge('M0 17Q10 12 20 0','#ffffff32',1.2)
 panel('M0 17Q15 11 19 0L30 4L22 27L12 16Z',12,5,25,22)
 edge('M19 2L28 5L21.5 24L12 15','#ffffff60',.56,[1.5,1])
 edge('M29 4L63 9','#000b',1.3)
 }
 c.restore()
 }
 c.restore()
}
