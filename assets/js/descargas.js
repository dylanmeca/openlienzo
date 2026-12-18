import {safeName} from './almacen.js'

export function downloadName(item){
 const name=safeName(item.name)
 return item.note&&!/\.txt$/i.test(name)?name+'.txt':name
}

// Un solo ZIP evita que el navegador bloquee la segunda descarga y las siguientes.
export async function archive(items,signal){
 const {Zip,ZipPassThrough}=await import('./vendor/fflate.js')
 const parts=[],names=new Set()
 const zip=new Zip((error,data)=>{
  if(error)throw error
  parts.push(new Blob([data]))
 })
 for(const item of items){
  const original=downloadName(item).replace(/[<>:"|?*]/g,'_').replace(/[. ]+$/,'')||'Archivo'
  const at=original.lastIndexOf('.')>0?original.lastIndexOf('.'):original.length
  let name=original
  for(let n=2;names.has(name.toLowerCase());n++)name=original.slice(0,at)+' ('+n+')'+original.slice(at)
  names.add(name.toLowerCase())
  const entry=new ZipPassThrough(name)
  entry.mtime=new Date(item.date)
  zip.add(entry)
  for(let pos=0;pos<item.blob.size;pos+=1048576){
   if(signal.aborted)return
   const block=await item.blob.slice(pos,pos+1048576).arrayBuffer()
   entry.push(new Uint8Array(block))
  }
  entry.push(new Uint8Array(0),true)
 }
 zip.end()
 return new Blob(parts,{type:'application/zip'})
}
