export const W=585,H=559,S=2
export function canvas(w=W*S,h=H*S){if(typeof document==='undefined')return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c}
export const faces=[]
for(let part=0;part<3;part++){
 let x=[231,217,308][part],y=part?355:74,w=part?64:128
 let xs=[[231,361,427,165],[217,19,85,151],[308,374,440,506]][part]
 for(let n=0;n<6;n++)faces.push({part,n,x:xs[n]??x,y:n===4?y-66:n===5?y+130:y,w:n===1||n===3?64:w,h:n>=4?64:128})
}
export const locate=(x,y)=>faces.find(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h)
export function region(c,f,paint){
 c.save();c.translate(f.x,f.y);c.beginPath();c.rect(0,0,f.w,f.h);c.clip();paint(c,f);c.restore()
}
