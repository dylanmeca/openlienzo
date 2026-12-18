import {bytes,safeName,storageError} from './almacen.js'

// Vacío para usar PeerJS Cloud. Aquí se puede configurar un PeerServer propio.
const peerOptions={}
const prefix='openlienzo-',channel='openlienzo-files-v1',key='openlienzo:device'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const validCode=code=>/^[A-HJ-NP-Z2-9]{8}$/.test(code)
const pretty=code=>code.slice(0,4)+'-'+code.slice(4)
const chunkSize=16384,maxSize=128*1024*1024,maxOffer=15000
const el=id=>document.getElementById('fm-'+id)

function sessionCode(renew=false){
 let code
 try{code=sessionStorage.getItem(key)}catch{}
 if(renew||!validCode(code)){
  code=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('')
  try{sessionStorage.setItem(key,code)}catch{}
 }
 return code
}

function validEntry(file){
 return file&&typeof file.name==='string'&&file.name.length>0&&file.name.length<=512&&
  typeof file.type==='string'&&file.type.length<=255&&typeof file.note==='boolean'&&
  Number.isSafeInteger(file.size)&&file.size>=0&&file.size<=maxSize&&
  (!file.note||file.size<=256*1024)
}

export function devicePanel({selected,receive,notify}){
 const dialog=el('link'),accept=el('accept'),reject=el('reject'),stop=el('stop'),result=el('result')
 const state=el('state'),progress=el('progress'),code=el('code'),remote=el('remote')
 let peer,conn,local,phase='off',job,timer,generation=0,pending
 const paired=()=>['paired','offered','sending','receiving','saving'].includes(phase)
 const other=()=>pretty(conn.peer.slice(prefix.length))
 const show=()=>{if(!dialog.open)dialog.showModal()}
 function info(message){
  result.textContent=message
  if(message&&!dialog.open&&el('main').open)notify(message)
 }
 function timeout(ms=90000){
  clearTimeout(timer)
  timer=setTimeout(()=>shutdown('La conexión agotó el tiempo de espera. Vuelve a intentarlo.'),ms)
 }
 function setPhase(next,message){
  phase=next
  clearTimeout(timer)
  state.textContent=message
  result.textContent=''
  el('devices').classList.toggle('fm-online',paired())
  el('pair').hidden=phase!=='ready'
  el('copy').disabled=['off','starting'].includes(phase)
  accept.hidden=reject.hidden=true
  stop.hidden=false
  stop.textContent=phase==='off'?'Reintentar':job?'Cancelar y desconectar':'Desconectar'
  el('transfer').hidden=!job
  progress.hidden=!['sending','receiving','saving'].includes(phase)
  if(!job)el('manifest').replaceChildren()
  if(!['off','ready','paired'].includes(phase))timeout(phase==='starting'?18000:90000)
 }
 function ask(action,yes,no){
  accept.textContent=action
  accept.hidden=false;accept.onclick=yes
  reject.hidden=!no;reject.onclick=no||null
 }
 function shutdown(message=''){
  generation++
  const old=peer
  peer=conn=job=pending=null
  setPhase('off',message)
  old?.destroy()
  if(message&&!dialog.open&&el('main').open)notify(message)
 }
 function idle(message=''){
  job=null
  setPhase('paired','Conectado con '+other())
  const count=selected().length
  if(count)ask(count===1?'Enviar selección':'Enviar '+count+' elementos',()=>offer())
  else ask('Elegir archivos',()=>dialog.close())
  info(message||'Pulsa Enviar en Mis archivos. Los archivos y las notas se guardan automáticamente en Recibidos.')
 }
 function resetConnection(message){
  const old=conn
  conn=job=pending=null
  old?.close()
  if(peer?.open){
   setPhase('ready','Listo para conectar')
   info(message)
  }else shutdown(message)
 }
 function write(data){
  if(!conn?.open)throw new Error('Canal cerrado')
  conn.send(data instanceof ArrayBuffer?data:JSON.stringify(data))
 }
 function failed(){
  shutdown('Se interrumpió la transferencia. Se conservan los archivos que ya se guardaron.')
 }
 function attach(link,incoming){
  if(conn||phase!=='ready'||link.label!==channel||link.serialization!=='raw'||
     !link.peer.startsWith(prefix)||!validCode(link.peer.slice(prefix.length))){
   link.close();return
  }
  // Una selección pendiente solo puede enviarse al ID que el usuario marque.
  if(incoming)pending=null
  conn=link
  setPhase('dial','Conectando con '+other()+'…')
  timeout(25000)
  link.on('close',()=>{
   if(link===conn)resetConnection(job?'Transferencia interrumpida. Solo se conservaron los archivos completos.':'El otro dispositivo se desconectó.')
  })
  link.on('error',()=>{if(link===conn)resetConnection('Error de conexión. Comprueba el ID e inténtalo de nuevo.')})
  link.on('open',()=>{
   if(link!==conn)return
   if(incoming){
    if(el('form').open)return resetConnection('Solicitud omitida mientras editabas.')
    show()
    setPhase('request',other()+' quiere conectarse. Si aceptas, sus archivos y notas se guardarán automáticamente en Recibidos.')
    stop.hidden=true
    ask('Aceptar conexión',()=>{
     if(link!==conn||phase!=='request')return
     write({kind:'paired'})
     idle()
    },()=>resetConnection('Conexión rechazada.'))
   }else setPhase('wait','Esperando que '+other()+' acepte la conexión…')
  })
  link.on('data',data=>{
   if(link!==conn)return
   try{onData(data)}
   catch{shutdown('Se cerró la conexión porque llegaron datos inesperados.')}
  })
 }
 async function start(renew=false){
  const version=++generation
  local=sessionCode(renew)
  code.value=pretty(local)
  setPhase('starting','Conectando con PeerJS…')
  try{
   await import('./vendor/peerjs.min.js')
   if(version!==generation)return
   const p=peer=new window.Peer(prefix+local,peerOptions)
   p.on('open',()=>{if(p===peer)setPhase('ready','Listo para conectar')})
   p.on('connection',link=>{if(p===peer)attach(link,true);else link.close()})
   p.on('call',call=>call.close())
   p.on('error',error=>{
    if(p!==peer)return
    if(error.type==='unavailable-id'&&!renew){
     shutdown()
     start(true)
    }else if(error.type==='peer-unavailable'){
     resetConnection('No encontramos ese ID. Abre Dispositivos en el otro equipo y verifica su código.')
    }else if(!paired())shutdown('No se pudo conectar. Revisa Internet y el acceso a PeerJS.')
   })
   p.on('disconnected',()=>{if(p===peer&&!paired())shutdown('Se perdió la conexión con PeerJS.')})
   p.on('close',()=>{if(p===peer)shutdown('Se cerró la conexión.')})
  }catch{if(version===generation)shutdown('No se pudo iniciar PeerJS. Usa un navegador con WebRTC y abre el sitio mediante HTTPS o localhost.')}
 }
 el('pair').onsubmit=e=>{
  e.preventDefault()
  const id=remote.value.toUpperCase().replace(/[\s-]/g,'')
  if(phase!=='ready')return
  if(!validCode(id))return info('Comprueba los ocho caracteres del ID.')
  if(id===local)return info('Escribe el ID del otro dispositivo.')
  try{attach(peer.connect(prefix+id,{label:channel,reliable:true,serialization:'raw'}),false)}
  catch{resetConnection('No se pudo iniciar la conexión.')}
 }
 el('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(code.value);info('ID copiado.')}
  catch{code.focus();code.select();info('Selecciona y copia el ID de esta pestaña.')}
 }
 stop.onclick=()=>{
  if(phase==='off')return start()
  shutdown()
  dialog.close()
 }
 el('hideLink').onclick=()=>dialog.close()
 dialog.onclose=()=>{
  if(dialog.open)return
  if(!paired()&&phase!=='off')shutdown()
 }
 window.addEventListener('pagehide',()=>shutdown())
 function open(){
  show()
  if(phase==='off')start()
  else if(phase==='paired')idle()
 }
 function send(){
  if(phase==='paired')return offer()
  if(phase==='off'||phase==='ready')pending=selected()
  open()
 }

 // El canal admite un lote a la vez. Los equipos coordinan el envío sin otro diálogo.
 function begin(files,outgoing){
  job={files,outgoing,index:0,offset:0,parts:[],done:0,total:files.reduce((n,f)=>n+f.size,0)}
  el('manifest').replaceChildren(...files.map(f=>{
   const li=document.createElement('li')
   li.textContent=(f.note?'Nota · ':'')+safeName(f.name)+' · '+bytes(f.size)
   return li
  }))
  el('summary').textContent=files.length+(files.length===1?' elemento':' elementos')+' · '+bytes(job.total)
  progress.value=0
 }
 function offer(entries=selected()){
  if(phase!=='paired')return
  if(!entries.length)return
  const files=entries.map(({name,blob,note})=>({name,type:blob.type,size:blob.size,note}))
  const message={kind:'offer',files}
  if(files.some(f=>f.size>maxSize))return info('El límite de envío es de 128 MB por archivo.')
  if(files.length>50||!files.every(validEntry)||new TextEncoder().encode(JSON.stringify(message)).length>maxOffer){
   return info('Reduce la selección o acorta los nombres. Puedes enviar hasta 50 elementos a la vez.')
  }
  begin(files,entries)
  setPhase('offered','Preparando envío a '+other()+'…')
  if(!dialog.open)notify('Enviando a '+other()+'…')
  write(message)
 }
 function incoming(files){
  if(phase==='offered'){write({kind:'busy'});return}
  if(phase!=='paired'||!Array.isArray(files)||!files.length||files.length>50||!files.every(validEntry))throw Error()
  begin(files)
  setPhase('receiving','Recibiendo de '+other())
  if(!dialog.open)notify('Recibiendo de '+other()+'…')
  write({kind:'ready'})
 }
 function update(){
  const count=job.files.length,ratio=(job.done+job.offset)/(job.total||1)
  progress.value=ratio
  el('summary').textContent=(job.index+1)+' de '+count+' · '+bytes(job.done+job.offset)+' de '+bytes(job.total)+' · '+Math.floor(ratio*100)+' %'
  timeout()
 }
 async function transmit(batch){
  const blob=batch.outgoing[batch.index].blob
  const active=()=>job===batch&&phase==='sending'
  try{
   update()
   while(batch.offset<blob.size){
    // Acotar la memoria en cola incluso con enlaces lentos.
    while(active()&&conn.dataChannel.bufferedAmount>512*1024)await new Promise(r=>setTimeout(r,25))
    if(!active())return
    const block=await blob.slice(batch.offset,batch.offset+chunkSize*16).arrayBuffer()
    if(!active())return
    if(!block.byteLength)throw Error()
    for(let i=0;i<block.byteLength;i+=chunkSize)write(block.slice(i,i+chunkSize))
    batch.offset+=block.byteLength
    update()
   }
   batch.waiting=true
   write({kind:'end'})
  }catch{if(job===batch)failed()}
 }
 function advance(){
  job.done+=job.offset
  job.offset=0;job.waiting=false
  if(++job.index===job.files.length){
   const count=job.files.length
   const received=!job.outgoing
   const message=job.outgoing?'Envío completado. El otro equipo guardó '+count+(count===1?' elemento.':' elementos.')
    :(count===1?'Se guardó 1 elemento':'Se guardaron '+count+' elementos')+' en Recibidos.'
   idle(message)
   if(received)ask('Ver recibidos',()=>{
    dialog.close()
    if(!el('viewer').hidden)el('back').click()
    el('categories').querySelector('[data-filter="received"]').click()
   })
   else ask('Volver a mis archivos',()=>dialog.close())
  }else if(job.outgoing)transmit(job)
  else setPhase('receiving','Recibiendo de '+other())
 }
 async function store(batch){
  const file=batch.files[batch.index]
  try{
   setPhase('saving','Guardando en este navegador…')
   const blob=new Blob(batch.parts,{type:file.note?'text/plain;charset=utf-8':file.type})
   batch.parts=[]
   await receive({name:safeName(file.name),note:file.note,blob})
   if(job!==batch)return
   write({kind:'stored'})
   advance()
  }catch(error){if(job===batch)shutdown(storageError(error))}
 }
 function onData(data){
  if(data instanceof ArrayBuffer){
   if(phase!=='receiving')throw Error()
   const size=job.files[job.index].size
   if(!data.byteLength||data.byteLength!==Math.min(chunkSize,size-job.offset))throw Error()
   job.parts.push(data)
   job.offset+=data.byteLength
   if(job.offset===size||job.parts.length%16===0)update()
   return
  }
  if(typeof data!=='string'||data.length>maxOffer)throw Error()
  const msg=JSON.parse(data)
  if(phase==='wait'&&msg.kind==='paired'){
   const entries=pending
   pending=null
   idle()
   if(entries?.length)offer(entries)
   return
  }
  if(!paired())throw Error()
  if(msg.kind==='offer')return incoming(msg.files)
  if(phase==='offered'){
   if(msg.kind==='decline')return idle('El otro dispositivo rechazó el envío.')
   if(msg.kind==='busy')return idle('El otro dispositivo está ocupado. Inténtalo de nuevo.')
   if(msg.kind==='ready'){
    setPhase('sending','Enviando a '+other())
    return void transmit(job)
   }
  }
  if(phase==='sending'&&msg.kind==='stored'&&job.waiting)return advance()
  if(phase==='receiving'&&msg.kind==='end'&&job.offset===job.files[job.index].size)return void store(job)
  throw Error()
 }
 return {open,send,close:()=>{shutdown();dialog.close();remote.value=''}}
}
