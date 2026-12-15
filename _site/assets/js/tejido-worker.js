import {wovenCloth} from './loom.js'
self.onmessage=e=>{
 const img=wovenCloth(e.data).transferToImageBitmap()
 self.postMessage(img,[img])
}
