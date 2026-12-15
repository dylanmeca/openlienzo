import {canvas} from './art.js'
// Normalize luminance against a blurred copy, then mirror both axes to join tile edges.
export async function extract(file){
 const bitmap=await createImageBitmap(file),side=Math.min(bitmap.width,bitmap.height)
 const m=canvas(128,128),c=m.getContext('2d')
 c.fillStyle='#808080';c.fillRect(0,0,128,128)
 c.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,128,128);bitmap.close()
 const a=c.getImageData(0,0,128,128).data
 const base=canvas(128,128).getContext('2d')
 base.filter='blur(10px)';base.drawImage(m,0,0)
 const b=base.getImageData(0,0,128,128).data
 let result=''
 const light=(a,i)=>a[i]*.2126+a[i+1]*.7152+a[i+2]*.0722
 for(let i=0;i<a.length;i+=4){
 let z=(light(a,i)-light(b,i))*170/(40+light(b,i))
 result+=String.fromCharCode(Math.min(255,Math.max(0,Math.round(128+z))))
 }
 return btoa(result)
}
export function photoField(data){
 if(typeof data!=='string'||data.length!==21848)return null
 let src
 try{src=atob(data)}catch{return null}
 if(src.length!==16384)return null
 return (x,y)=>src.charCodeAt(Math.min(x,255-x)+Math.min(y,255-y)*128)-128
}
