// Base independiente del borrador OLTL. Guardamos los bytes como Blob, sin base64.
const storeName='elementos'

async function transaction(mode,work){
 const db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('OpenLienzo-Archivos',1)
  req.onupgradeneeded=()=>req.result.createObjectStore(storeName,{keyPath:'id',autoIncrement:true})
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>resolve(req.result)
 })
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(storeName,mode)
   tx.onabort=()=>reject(tx.error)
   const requests=work(tx.objectStore(storeName))
   // No dar por guardado un envío hasta que se confirme toda la transacción.
   tx.oncomplete=()=>resolve(requests.map(r=>r.result))
  })
 }finally{db.close()}
}

export const library={
 async list(){
  const [items]=await transaction('readonly',s=>[s.getAll()])
  return items
 },
 save(items){return transaction('readwrite',s=>items.map(item=>s.put(item)))},
 remove(ids){return transaction('readwrite',s=>ids.map(id=>s.delete(id)))}
}

export function bytes(size){
 let unit=0
 while(size>=1024&&unit<4){size/=1024;unit++}
 return size.toLocaleString('es-PE',{maximumFractionDigits:unit?1:0})+' '+['B','KB','MB','GB','TB'][unit]
}

export function safeName(name){
 return name.replace(/[\\/\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'_').trim()||'Sin nombre'
}

export function storageError(error){
 return error?.name==='QuotaExceededError'
  ?'No hay suficiente espacio. Libera espacio en el navegador y vuelve a intentarlo.'
  :'No se pudo acceder a los archivos locales. Revisa los permisos de almacenamiento del sitio.'
}
