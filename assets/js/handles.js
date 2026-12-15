import {screen,hit} from './view.js'
import {S,locate} from './art.js'
const $=id=>document.getElementById(id)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function setupControls({layer,save,refresh,render,commands}){
 let frame=$('frame'),cm=$('quick'),state=null,p
 for(let b of cm.querySelectorAll('button'))b.onclick=()=>commands[b.dataset.cmd]()
 for(let btn of frame.querySelectorAll('button')){
 btn.onpointerdown=e=>{
 e.stopPropagation();btn.setPointerCapture(e.pointerId)
 let l=layer(),q=$('view').getBoundingClientRect(),x=e.clientX-q.left-p.x,y=e.clientY-q.top-p.y
 save()
 state={x,y,dx:e.clientX,dy:e.clientY,a:l.a,k:l.k,w:l.stretch||1,tilt:l.shear||0,center:p,action:btn.dataset.drag}
 }
 btn.onpointermove=e=>{
 if(!state||!btn.hasPointerCapture(e.pointerId))return
 let l=layer(),s=state,X=e.clientX-s.dx,Y=e.clientY-s.dy,x=X+s.x,y=Y+s.y
 if(s.action==='turn')l.a=Math.atan2(Math.sin(s.a+Math.atan2(y,x)-Math.atan2(s.y,s.x)),Math.cos(s.a+Math.atan2(y,x)-Math.atan2(s.y,s.x)))
 else if(s.action==='width')l.stretch=clamp(s.w*(1+(X*Math.cos(s.a)+Y*Math.sin(s.a))/Math.max(8,Math.hypot(s.x,s.y))),.1,5)
 else if(s.action==='tilt')l.shear=clamp(s.tilt+X/80,-1.5,1.5)
 else l.k=clamp(s.k*Math.hypot(x,y)/Math.max(1,Math.hypot(s.x,s.y)),.025,5)
 refresh()
 }
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=()=>{if(state){state=null;render()}}
 }
 return (enabled)=>{
 let l=layer();frame.hidden=cm.hidden=true
 if(!enabled||!l.obj||l.lock||!l.visible)return
 p=screen(l.x,l.y);if(!p)return
 let check=hit(p.x,p.y)
 if(!state&&(!check||check.f!==locate(l.x,l.y)))return
 const w=Math.max(42,l.img.width*l.k*(l.stretch||1)*p.k/S),h=Math.max(32,l.img.height*l.k*p.k/S)
 frame.hidden=cm.hidden=false
 Object.assign(frame.style,{left:p.x+'px',top:p.y+'px',width:w+'px',height:h+'px',transform:'translate(-50%,-50%) rotate('+l.a+'rad) skewX('+Math.atan(l.shear||0)+'rad)'})
 cm.style.left=clamp(p.x,92,$('view').clientWidth-92)+'px';cm.style.top=clamp(p.y+h/2+22,16,$('view').clientHeight-56)+'px'
 }
}
