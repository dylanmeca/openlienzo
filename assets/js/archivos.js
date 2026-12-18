import {library,bytes,safeName,storageError} from './almacen.js'
import {downloadName,archive} from './descargas.js'
import {devicePanel} from './dispositivos.js'

const el=id=>document.getElementById('fm-'+id)
const isImage=item=>!item.note&&/^image\//i.test(item.blob.type)
const categories={
 all:()=>true,images:isImage,notes:item=>item.note,
 other:item=>!item.note&&!isImage(item),received:item=>item.received
}
const extension=item=>item.name.toLowerCase().match(/\.([a-z0-9]{1,10})$/)?.[1]||''
const label=item=>item.note?'Nota':extension(item).toUpperCase()||item.blob.type||'Archivo'
const compare={
 date:(a,b)=>b.date-a.date||b.id-a.id,
 name:(a,b)=>a.name.localeCompare(b.name,'es',{numeric:true,sensitivity:'base'}),
 size:(a,b)=>b.blob.size-a.blob.size
}
function node(tag,cls='',text=''){
 const n=document.createElement(tag)
 if(cls)n.className=cls
 n.textContent=text
 return n
}
function fileIcon(item){
 const type=item.blob.type,ext=extension(item)
 let icon='File',tone='gray'
 if(item.note){icon='StickyNote';tone='yellow'}
 else if(isImage(item)){icon='FileImage';tone='teal'}
 else if(type.startsWith('audio/')){icon='FileAudio';tone='pink'}
 else if(type.startsWith('video/')){icon='FileVideo';tone='teal'}
 else if(ext==='pdf'){icon='FileText';tone='red'}
 else if(['xls','xlsx','csv','ods'].includes(ext)){icon='FileSpreadsheet';tone='green'}
 else if(['zip','rar','7z','gz','tar','bz2'].includes(ext)){icon='FileArchive';tone='gold'}
 else if(['html','css','js','json','xml','py','oltl'].includes(ext)){icon='FileCode2';tone='green'}
 else if(type.startsWith('text/')||['doc','docx','odt'].includes(ext)){icon='FileText';tone='blue'}
 const wrap=node('div','fm-doc fm-'+tone)
 wrap.append(lucide.createElement(lucide[icon]),node('span','',label(item).slice(0,7)))
 wrap.setAttribute('aria-hidden','true')
 return wrap
}

export function fileManager({insertBitmap,download}){
 const main=el('main'),box=el('items'),form=el('form'),viewer=el('viewer'),stage=el('preview')
 const folders=[...el('categories').querySelectorAll('button')]
 let packing,items=[],visible=[],selection=new Set(),anchor=null,filter='all',timer,bitmap,revision=0,previewURL,loadVersion=0
 const urls=[],selected=()=>visible.filter(item=>selection.has(item.id))
 const devices=devicePanel({selected,receive,notify})
 function notify(message){
  clearTimeout(timer)
  el('message').textContent=message
  timer=setTimeout(()=>el('message').textContent='',5800)
 }
 function disposePreview(){
  if(previewURL)URL.revokeObjectURL(previewURL)
  previewURL=null
  stage.replaceChildren()
 }
 function clearGrid(){
  for(const url of urls)URL.revokeObjectURL(url)
  urls.length=0
  box.replaceChildren()
 }
 function clearBitmap(){
  revision++
  bitmap?.close()
  bitmap=null
  el('add').disabled=true
 }
 function resetFilter(){
  filter='all'
  el('search').value=''
  el('sort').value='date'
 }
 async function load(received=false){
  const version=++loadVersion
  try{
   const result=await library.list()
   if(!main.open||version!==loadVersion)return
   items=result
   render(received)
  }catch(error){notify(storageError(error))}
 }
 async function save(entries,received=false){
  const ids=await library.save(entries)
  if(!main.open)return
  if(!received){
   resetFilter()
   exitPreview()
   selection=new Set(ids)
   anchor=ids[0]
   box.scrollTop=0
  }
  await load(received)
  if(!received)box.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'})
 }
 async function receive({name,blob,note}){
  await save([{name,blob,note,received:true,date:Date.now()}],true)
 }
 async function upload(files){
  if(!files.length)return
  try{
   const date=Date.now()
   await save(files.map(file=>({name:safeName(file.name),blob:file,note:false,received:false,date})))
   notify(files.length===1?'Archivo guardado en este navegador.':files.length+' archivos guardados en este navegador.')
  }catch(error){notify(storageError(error))}
 }
 el('upload').onclick=()=>el('input').click()
 el('input').onchange=e=>{
  const files=Array.from(e.target.files)
  e.target.value=''
  upload(files)
 }
 main.onpaste=e=>{
  if(e.target.matches('input,textarea')||!e.clipboardData?.files.length)return
  e.preventDefault()
  upload([...e.clipboardData.files])
 }
 main.ondragover=e=>{
  e.preventDefault()
  if(e.dataTransfer.types.includes('Files'))el('drop').hidden=false
 }
 main.ondragleave=e=>{if(!main.contains(e.relatedTarget))el('drop').hidden=true}
 main.ondrop=e=>{
  e.preventDefault()
  el('drop').hidden=true
  upload([...e.dataTransfer.files])
 }
 function select(item,event){
  const id=item.id
  const first=visible.findIndex(x=>x.id===anchor),last=visible.indexOf(item)
  if(event.shiftKey&&first>=0){
   if(!event.ctrlKey&&!event.metaKey)selection.clear()
   for(const entry of visible.slice(Math.min(first,last),Math.max(first,last)+1))selection.add(entry.id)
  }else{
   if(event.ctrlKey||event.metaKey||event.target.closest('.fm-check')){
    if(selection.has(id))selection.delete(id)
    else selection.add(id)
   }else selection=new Set([id])
   anchor=id
  }
  sync()
 }
 function toggleAll(){
  selection=selection.size===visible.length?new Set():new Set(visible.map(x=>x.id))
  anchor=visible[0]?.id
  sync()
 }
 el('all').onchange=toggleAll
 function tile(item){
  const b=node('button','fm-tile'),picture=node('div','fm-picture')
  b.title=item.name
  b.dataset.id=item.id
  b.setAttribute('aria-label',item.name)
  const check=node('span','fm-check')
  check.title='Alternar selección'
  check.append(lucide.createElement(lucide.Check))
  if(isImage(item)){
   const img=node('img')
   img.loading='lazy';img.alt='';img.draggable=false
   img.onerror=()=>picture.replaceChildren(fileIcon(item))
   img.src=URL.createObjectURL(item.blob)
   urls.push(img.src)
   picture.append(img)
  }else picture.append(fileIcon(item))
  const name=node('b','',item.name)
  name.dir='auto'
  b.append(check,picture,name,node('span','fm-type',label(item)),node('span','fm-size',bytes(item.blob.size)))
  b.onclick=e=>select(item,e)
  b.ondblclick=e=>{if(!e.target.closest('.fm-check'))show(item)}
  return b
 }
 function render(received=false){
  const query=el('search').value.trim().toLocaleLowerCase('es')
  visible=items.filter(x=>categories[filter](x)&&x.name.toLocaleLowerCase('es').includes(query)).sort(compare[el('sort').value])
  selection=new Set(selected().map(x=>x.id))
  el('space').textContent=bytes(items.reduce((sum,i)=>sum+i.blob.size,0))+' en uso'
  for(const button of folders){
   const key=button.dataset.filter
   button.setAttribute('aria-pressed',key===filter)
   button.querySelector('span').textContent=items.filter(categories[key]).length
  }
  clearGrid()
  box.append(...visible.map(tile))
  box.hidden=!visible.length
  el('empty').hidden=!!visible.length
  if(!visible.length){
   const search=!!query,notes=filter==='notes',inbox=filter==='received'
   el('emptyTitle').textContent=search?'Sin resultados':notes?'Tus notas':inbox?'Aún no has recibido archivos':matchMedia('(pointer: coarse)').matches?'Agrega tu primer archivo':'Arrastra tus archivos aquí'
   el('emptyHint').textContent=search?'Prueba con otro nombre o cambia de carpeta.':notes?'Guarda ideas y compártelas con otro dispositivo.':inbox?'Conecta otro dispositivo para recibir archivos y notas.':'Guarda cualquier formato en este navegador. Solo las imágenes compatibles se pueden añadir al editor.'
   const target=search?null:notes?'new':inbox?'devices':'upload'
   el('emptyAction').textContent=search?'Borrar búsqueda':notes?'Crear nota':inbox?'Conectar dispositivo':'Elegir archivos'
   el('emptyAction').onclick=()=>{if(target)el(target).click();else{el('search').value='';render()}}
  }
  if(!viewer.hidden){
   if(selection.size!==1)exitPreview()
   else if(!received)return show(selected()[0])
   else{
    // La llegada de archivos no debe reiniciar la reproducción ni cambiar el foco.
    updateIndex(selected()[0])
   }
  }
  sync()
 }
 function sync(){
  for(const b of box.children)b.setAttribute('aria-pressed',selection.has(+b.dataset.id))
  const count=selection.size,one=count===1?selected()[0]:null
  el('all').checked=!!count&&count===visible.length
  el('all').indeterminate=!!count&&count<visible.length
  el('all').disabled=!visible.length
  el('count').textContent=count?count+(count===1?' seleccionado':' seleccionados'):visible.length+(visible.length===1?' elemento':' elementos')
  el('send').disabled=el('delete').disabled=!count
  el('download').disabled=!count||!!packing
  el('download').title=count>1?'Descargar selección en ZIP':'Descargar'
  el('download').querySelector('span').textContent=count>1?'Descargar ZIP':'Descargar'
  el('view').disabled=el('edit').disabled=!one
  el('view').hidden=!viewer.hidden
  const edit=one?.note?'Editar nota':'Renombrar'
  el('edit').title=edit+' (F2)'
  el('edit').setAttribute('aria-label',edit)
  clearBitmap()
  const hint=el('hint')
  hint.textContent=!count?'Selecciona un archivo':!one?'Selecciona una sola imagen para añadirla':one.note?'Nota de texto':!isImage(one)?'Solo puedes añadir imágenes':'Comprobando imagen…'
  if(!one||!isImage(one))return
  // Mismo filtro image/* y mismo decodificador que la herramienta Imagen original.
  const token=revision
  createImageBitmap(one.blob).then(bmp=>{
   if(token!==revision){bmp.close();return}
   bitmap=bmp
   hint.textContent=bmp.width+' × '+bmp.height+' px · '+bytes(one.blob.size)
   el('add').disabled=false
  }).catch(()=>{if(token===revision)hint.textContent='Imagen dañada o no compatible con el editor'})
 }
 el('add').onclick=()=>{
  const [item]=selected()
  if(selection.size!==1||!item||!isImage(item)||!bitmap)return
  const ready=bitmap
  bitmap=null
  try{insertBitmap(item.name,ready);main.close()}
  catch{notify('No se pudo añadir la imagen.');sync()}
 }
 el('download').onclick=async()=>{
  const group=selected(),item=group[0]
  if(group.length===1)return download(item.blob.slice(0,item.blob.size,'application/octet-stream'),downloadName(item))
  if(group.length>=65535||group.reduce((n,f)=>n+f.blob.size+4096,0)>=2**32){
   return notify('La selección supera el tamaño del formato ZIP. Descarga en lotes más pequeños.')
  }
  const controller=packing=new AbortController()
  el('download').disabled=true
  notify('Preparando ZIP…')
  try{
   const zip=await archive(group,controller.signal)
   if(!controller.signal.aborted){download(zip,'OpenLienzo-archivos.zip');notify('')}
  }catch{if(!controller.signal.aborted)notify('No se pudo crear el ZIP. Prueba con menos archivos.')}
  finally{
   if(controller===packing){packing=null;el('download').disabled=!selection.size}
  }
 }
 folders.forEach(b=>b.onclick=()=>{
  filter=b.dataset.filter
  selection.clear();anchor=null
  el('search').value='';box.scrollTop=0;render()
 })
 el('search').oninput=()=>{box.scrollTop=0;render()}
 el('sort').onchange=()=>{box.scrollTop=0;render()}
 for(const id of ['grid','list'])el(id).onclick=()=>{
  box.classList.toggle('fm-list',id==='list')
  for(const mode of ['list','grid'])el(mode).setAttribute('aria-pressed',mode===id)
  box.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'})
 }

 function updateIndex(item){
  el('index').textContent=(visible.indexOf(item)+1)+' / '+visible.length
  el('prev').disabled=el('next').disabled=visible.length<2
 }
 function show(item){
  if(!item)return
  selection=new Set([item.id]);anchor=item.id
  viewer.hidden=false;el('browser').hidden=true;el('searchbox').hidden=true
  disposePreview()
  sync()
  el('filename').textContent=item.name
  updateIndex(item)
  el('info').textContent=[label(item),bytes(item.blob.size),new Date(item.date).toLocaleString('es-PE'),item.received?'Recibido':'Local'].join('  ·  ')
  const blob=item.blob,type=blob.type
  function fallback(){
   stage.replaceChildren(fileIcon(item),node('p','','Vista previa no disponible. Puedes descargar el archivo.'))
  }
  // Ningún documento se abre como HTML ni se incrusta con permisos del sitio.
  if(isImage(item)||/^(video|audio)\/(?!.*(?:mpegurl|playlist))/.test(type)){
   const media=node(isImage(item)?'img':type.startsWith('audio/')?'audio':'video')
   media.controls=true;media.draggable=false;media.alt=item.name
   media.onerror=()=>{if(stage.contains(media))fallback()}
   media.src=previewURL=URL.createObjectURL(blob)
   stage.append(media)
  }else if(item.note||type.startsWith('text/')||['txt','md','json','xml','oltl','log','csv','js'].includes(extension(item))){
   const pre=node('pre')
   stage.append(pre)
   const limit=256*1024
   blob.slice(0,limit).text().then(text=>{
    pre.textContent=text+(blob.size>limit?'\n\n… Vista parcial. Descarga el archivo para leerlo completo.':'')
   }).catch(()=>{if(stage.contains(pre))fallback()})
  }else fallback()
  el('back').focus({preventScroll:true})
 }
 function slide(step){
  const index=visible.findIndex(i=>selection.has(i.id))
  show(visible[(index+step+visible.length)%visible.length])
 }
 function exitPreview(){
  disposePreview()
  viewer.hidden=true
  el('browser').hidden=false;el('searchbox').hidden=false
  el('view').hidden=false
 }
 function back(){
  exitPreview()
  box.querySelector('[aria-pressed="true"]')?.focus()
 }
 el('view').onclick=()=>show(selected()[0])
 el('back').onclick=back
 el('prev').onclick=()=>slide(-1)
 el('next').onclick=()=>slide(1)
 let touch
 stage.addEventListener('touchstart',e=>{
  touch=e.touches.length===1&&!e.target.closest('audio,video')?e.touches[0]:null
 },{passive:true})
 stage.addEventListener('touchcancel',()=>touch=null)
 stage.addEventListener('touchend',e=>{
  if(!touch)return
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
  touch=null
  if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy))slide(dx<0?1:-1)
 },{passive:true})

 async function edit(mode){
  const targets=selected(),item=mode==='edit'?targets[0]:null
  const deleting=mode==='delete',note=mode==='new'||item?.note
  const name=el('name'),text=el('text'),saveButton=el('save')
  el('formTitle').textContent=deleting?'Eliminar archivos':!item?'Nueva nota':note?'Editar nota':'Renombrar'
  el('confirm').hidden=!deleting
  el('confirm').textContent='Se eliminará '+(targets.length===1?'«'+targets[0].name+'»':'la selección de '+targets.length+' elementos')+' de este navegador. Esta acción no se puede deshacer.'
  el('nameLabel').hidden=deleting
  el('textLabel').hidden=!note
  name.value=item?.name||''
  name.placeholder=note?'Título de la nota':'Nombre del archivo'
  text.value=''
  if(item?.note){
   try{text.value=await item.blob.text()}
   catch{return notify('No se pudo leer la nota.')}
   if(!main.open||form.open||el('link').open)return
  }
  el('formError').textContent=''
  saveButton.textContent=deleting?'Eliminar':'Guardar'
  saveButton.classList.toggle('fm-danger',deleting)
  saveButton.disabled=false
  form.showModal()
  if(deleting)el('cancel').focus()
  else{name.focus();name.select()}
  el('fields').onsubmit=async e=>{
   e.preventDefault()
   if(saveButton.disabled)return
   const title=name.value.trim()||(note?text.value.trim().split('\n')[0].slice(0,50):'')
   if(!deleting&&(!title||(note&&!text.value.trim()))){
    el('formError').textContent=note?'Escribe el contenido de la nota.':'Escribe un nombre.'
    return
   }
   saveButton.disabled=true
   try{
    if(deleting){
     await library.remove(targets.map(x=>x.id))
     selection.clear();anchor=null
     exitPreview()
     await load()
    }else{
     const blob=note?new Blob([text.value],{type:'text/plain;charset=utf-8'}):item.blob
     await save([{...item,name:safeName(title),blob,note:!!note,date:Date.now()}])
    }
    form.close()
   }catch(error){el('formError').textContent=storageError(error)}
   finally{saveButton.disabled=false}
  }
 }
 el('new').onclick=()=>edit('new')
 el('edit').onclick=()=>edit('edit')
 el('delete').onclick=()=>edit('delete')
 el('cancel').onclick=()=>form.close()
 form.onclose=()=>{el('fields').onsubmit=null;el('text').value='';el('name').value=''}
 form.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
   e.preventDefault()
   if(!el('nameLabel').hidden)el('save').click()
  }
 }
 el('devices').onclick=devices.open
 el('send').onclick=devices.send
 main.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();el('download').click();return}
  if(e.key==='Escape'&&!viewer.hidden){e.preventDefault();back();return}
  if(e.target.matches('input:not([type=checkbox]),select,textarea'))return
  const tile=e.target.closest('.fm-tile')
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'&&viewer.hidden){
   e.preventDefault()
   if(selection.size!==visible.length)toggleAll()
  }else if(e.key==='Delete')el('delete').click()
  else if(e.key==='F2'){e.preventDefault();el('edit').click()}
  else if(!viewer.hidden&&['ArrowLeft','ArrowRight'].includes(e.key)&&!e.target.matches('audio,video')){
   e.preventDefault();slide(e.key==='ArrowLeft'?-1:1)
  }else if(tile){
   const list=[...box.children],index=list.indexOf(tile)
   const cols=list.findIndex(x=>x.offsetTop!==list[0].offsetTop)
   const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-(cols<1?list.length:cols),ArrowDown:cols<1?list.length:cols}[e.key]
   if(e.key==='Enter'||(e.key===' '&&!e.ctrlKey&&!e.metaKey)){
    e.preventDefault();show(visible[index])
   }else if(delta){
    e.preventDefault()
    if(list[index+delta]){
     list[index+delta].focus()
     if(!e.ctrlKey&&!e.metaKey)select(visible[index+delta],e)
    }
   }
  }
 }
 el('close').onclick=()=>main.close()
 main.onclose=()=>{
  devices.close()
  packing?.abort();packing=null
  ++loadVersion
  clearBitmap();clearGrid();exitPreview();notify('')
  el('drop').hidden=true
  selection.clear();anchor=null;items=[];visible=[]
 }
 return ()=>{
  if(main.open)return
  resetFilter()
  main.showModal()
  render()
  load()
 }
}
