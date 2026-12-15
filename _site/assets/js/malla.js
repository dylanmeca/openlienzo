import {canvas} from './art.js'
import {slider} from './advanced.js'
const cache=new WeakMap()
const base=()=>Array.from({length:9},(_,i)=>[i%3/2,Math.floor(i/3)/2])
export function warp(src,points){
 if(!points)return src
 let old=cache.get(points);if(old?.src===src)return old.m
 const {width:w,height:h}=src,m=canvas(w,h),c=m.getContext('2d')
 // Map the source triangles to nine movable control points.
 for(let j of [0,1,3,4])for(let [a,b,d,sign] of [[j,j+1,j+3,1],[j+4,j+3,j+1,-1]]){
 let [x,y]=points[a],u=points[b],v=points[d]
 c.save();c.beginPath();c.moveTo(x*w,y*h);c.lineTo(u[0]*w,u[1]*h);c.lineTo(v[0]*w,v[1]*h);c.closePath();c.clip()
 c.setTransform(2*(u[0]-x)*sign,2*(u[1]-y)*h/w*sign,2*(v[0]-x)*w/h*sign,2*(v[1]-y)*sign,x*w,y*h)
 c.drawImage(src,-a%3*w/2,-Math.floor(a/3)*h/2)
 c.restore()
 }
 cache.set(points,{src,m});return m
}
export function mesh(api){
 const {L,dialog,modal,change,btn}=api,l=L()
 dialog('Deformación libre','<canvas id="mesh" class="sample2" width="600" height="440"></canvas><p>Arrastra los nueve nodos para adaptar la forma.</p>')
 const cv=document.getElementById('mesh'),c=cv.getContext('2d')
 let nodes=l.mesh||base(),drag=-1
 function draw(){
 c.clearRect(0,0,600,440);c.drawImage(warp(l.img,nodes),24,24,552,392)
 c.lineWidth=2;c.strokeStyle='#ffffffa0'
 nodes.forEach(([x,y],i)=>{
 for(let n of [i%3<2?i+1:-1,i+3])if(nodes[n]){c.beginPath();c.moveTo(24+x*552,24+y*392);c.lineTo(24+nodes[n][0]*552,24+nodes[n][1]*392);c.stroke()}
 c.beginPath();c.arc(24+x*552,24+y*392,9,0,7);c.fillStyle='#dfb462';c.fill();c.stroke()
 })
 }
 function point(e){let r=cv.getBoundingClientRect();return [((e.clientX-r.left)*600/r.width-24)/552,((e.clientY-r.top)*440/r.height-24)/392]}
 cv.onpointerdown=e=>{let [x,y]=point(e);drag=nodes.findIndex(([a,b])=>Math.hypot(a-x,b-y)<.09);cv.setPointerCapture(e.pointerId)}
 cv.onpointermove=e=>{if(drag<0)return;nodes=nodes.slice();nodes[drag]=point(e).map(v=>Math.max(0,Math.min(1,v)));draw()}
 cv.onlostpointercapture=()=>drag=-1
 slider(modal,'Perspectiva',-40,40,0,v=>{nodes=base().map(([x,y])=>[x+(.5-x)*Math.abs(v)/50*(v>0?y:1-y),y]);draw()})
 draw()
 btn(modal,'Aplicar malla',()=>{modal.close();change(()=>l.mesh=nodes)})
 btn(modal,'Quitar malla',()=>{modal.close();change(()=>delete l.mesh)})
}

