import {preview,settings} from './paint.js'

const $=id=>document.getElementById(id)
const compact=matchMedia('(max-width: 880px), (max-width: 1120px) and (pointer: coarse), (max-height: 520px) and (max-width: 1050px)')
const landscape=matchMedia('(orientation: landscape) and (min-width: 530px)')
const titles={tools:'Herramientas',colors:'Color',layers:'Capas',tips:'Pinceles',more:'Más opciones',
 options:'Ajustes',map:'Mapa UV',zones:'Selección',tailor:'Confección 3D'}

// Las dos disposiciones usan los mismos nodos, valores, eventos e historial.
export function mobileEditor({choose,shelf,say}){
 const body=document.body,sheet=$('mSheet'),scroll=$('mScroll'),article=$('stage').parentElement
 const grip=$('mGrip'),orbit=$('mOrbit'),expand=$('mExpand')
 const tabs=[...document.querySelectorAll('button[data-sheet]')]
 const ranges=[['mSize','size',' px'],['mInk','ink','%']]
 const positions=new Map()
 let current=null,drag=null,oldTool,erasedFrom='brush',lastTip
 function move(node,target,first=false){
  const mark=document.createComment(node.id||'vista')
  node.before(mark)
  positions.set(node,mark)
  if(first)$(target).prepend(node)
  else $(target).append(node)
 }
 function layout(){
  close()
  orbit.setAttribute('aria-pressed','false')
  body.classList.toggle('mobile',compact.matches)
  if(compact.matches){
   article.prepend($('mView'))
   article.append($('mContext'))
   for(const [id,target] of [['tools','m-tools'],['colors','m-colors'],['options','m-options'],
    ['layerPanel','m-layers'],['zones','m-zones'],['tailorPanel','m-tailor'],['mapUV','m-map'],
    ['shelf','m-tips'],['finishMode','mFinish'],['work','mWork'],['atelier','mDesign'],
    ['creative','mDesign'],['quick','mContext'],['directBar','mContext']])move($(id),target,id==='colors')
   for(const button of document.querySelectorAll('#views [data-mode]')){
    button.setAttribute('aria-label',button.title)
    move(button,'mModes')
   }
   $('shelf').hidden=true
   $('mReset').querySelector('span').textContent=$('zoom').textContent
   sync()
  }else{
   for(const [node,mark] of positions)mark.replaceWith(node)
   positions.clear()
   $('shelf').hidden=true
  }
 }
 function open(name){
  if(!name||!compact.matches||body.classList.contains('focus'))return close()
  if(current==='tips'&&name!=='tips')$('shelf').hidden=true
  if(name==='options'&&$('left').classList.contains('tailoring'))name='tailor'
  if(name==='tips'){shelf();$('shelf').hidden=false}
  if(name==='map')$('mapUV').open=true
  current=name
  for(const page of scroll.children)page.hidden=page.id!=='m-'+name
  sheet.hidden=false
  body.dataset.sheet=name
  scroll.scrollTop=0
  $('mBack').hidden=!['zones','map'].includes(name)
  for(const tab of tabs){
   tab.setAttribute('aria-expanded',tab.dataset.sheet===name||(name==='tailor'&&tab.dataset.sheet==='options'))
  }
  sync()
 }
 function close(){
  if(current==='tips')$('shelf').hidden=true
  sheet.hidden=true
  current=drag=null
  delete body.dataset.sheet
  for(const tab of tabs)tab.setAttribute('aria-expanded','false')
  resize(false)
 }
 function resize(expanded){
  sheet.style.removeProperty('--drag-size')
  sheet.classList.toggle('expanded',expanded)
  expand.setAttribute('aria-expanded',expanded)
  expand.setAttribute('aria-label',expanded?'Reducir panel':'Ampliar panel')
 }
 for(const tab of tabs){
  tab.setAttribute('aria-controls','mSheet')
  tab.onclick=()=>{
   const name=tab.dataset.sheet
   if(current===name||name==='options'&&current==='tailor')close()
   else open(name)
  }
 }
 $('mClose').onclick=close
 expand.onclick=()=>resize(!sheet.classList.contains('expanded'))
 grip.onpointerdown=e=>{
  if(e.target.closest('button')||e.button!==0)return
  const side=landscape.matches
  drag={side,id:e.pointerId,at:side?e.clientX:e.clientY,size:side?sheet.offsetWidth:sheet.offsetHeight}
  grip.setPointerCapture(e.pointerId)
 }
 grip.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  drag.delta=drag.at-(drag.side?e.clientX:e.clientY)
  sheet.style.setProperty('--drag-size',Math.max(100,drag.size+drag.delta)+'px')
 }
 grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return
  const delta=drag.delta||0
  drag=null
  if(e.type!=='pointerup')return resize(sheet.classList.contains('expanded'))
  if(delta < -70||delta < -32&&!sheet.classList.contains('expanded'))close()
  else resize(Math.abs(delta)>20?delta>0:!sheet.classList.contains('expanded'))
 }
 for(const btn of document.querySelectorAll('button[data-action]'))btn.onclick=()=>{
  if(!btn.closest('#mCamera'))close()
  $(btn.dataset.action).click()
 }
 $('mDesign').addEventListener('click',e=>{if(e.target.closest('button'))close()},true)
 $('mImage').onclick=()=>choose('image-plus')
 $('mReset').onclick=()=>$('reset').click()
 const navigating=()=>compact.matches&&orbit.getAttribute('aria-pressed')==='true'
 function paintMode(){orbit.setAttribute('aria-pressed','false')}
 orbit.onclick=()=>{
  const active=!navigating()
  orbit.setAttribute('aria-pressed',active)
  if(active)say($('nav').hidden?'Arrastra para desplazar la plantilla':'Arrastra para girar el maniquí')
 }
 $('mErase').onclick=()=>{
  const tool=document.querySelector('#tools .active')?.dataset.tool
  if(tool!=='eraser')erasedFrom=tool||'brush'
  choose(tool==='eraser'?erasedFrom:'eraser')
 }
 function syncRange(id,kind,unit){
  const slider=$(id),source=$('options').querySelector('[data-control="'+kind+'"]')
  slider.parentElement.hidden=!source
  if(!source)return false
  slider.value=source.value
  slider.previousElementSibling.value=source.value+unit
  slider.style.setProperty('--pct',100*(slider.value-slider.min)/(slider.max-slider.min)+'%')
  return true
 }
 for(const [id,kind,unit] of ranges){
  $(id).oninput=()=>{
   const source=$('options').querySelector('[data-control="'+kind+'"]')
   if(!source)return
   source.value=$(id).value
   source.dispatchEvent(new Event('input',{bubbles:true}))
  }
  $('options').addEventListener('input',e=>{
   if(compact.matches&&e.target.dataset.control===kind)syncRange(id,kind,unit)
  })
 }
 function sync(){
  if(!compact.matches)return
  const tool=document.querySelector('#tools button.active')
  const name=tool?.getAttribute('aria-label')||'Pincel'
  if(oldTool!==tool&&tool){
   oldTool=tool
   const icon=tool.querySelector('svg')
   if(icon)$('mobileTools').querySelector('.m-icon').firstElementChild.replaceWith(icon.cloneNode(true))
   $('mToolName').textContent=name
   $('mobileTools').setAttribute('aria-label','Herramientas · '+name)
  }
  const isFlat=$('nav').hidden
  const action=isFlat?'Mover':'Girar'
  orbit.querySelector('span').textContent=action
  orbit.setAttribute('aria-label',action+' con un dedo')
  for(const b of $('mModes').children)b.setAttribute('aria-pressed',b.classList.contains('active'))
  $('mPiece').textContent=$('piece').selectedOptions[0].textContent.split(' ')[0]
  $('mSwatch').style.backgroundColor=$('color').value
  $('mLayerCount').textContent=$('layers').childElementCount
  const hasRange=ranges.map(args=>syncRange(...args)).some(Boolean)
  $('mPaint').hidden=!hasRange
  $('mTips').hidden=tool?.dataset.tool!=='brush'
  $('mErase').setAttribute('aria-label',tool?.dataset.tool==='eraser'?'Volver a la herramienta anterior':'Borrador')
  $('mErase').setAttribute('aria-pressed',tool?.dataset.tool==='eraser')
  if(settings.tip!==lastTip||settings.tip==='Personalizado'){
   lastTip=settings.tip
   preview($('mTips').querySelector('canvas').getContext('2d'),lastTip,'#f2f2f2','#dfb462')
   $('mTips').title=lastTip
  }
  if(current==='tailor'&&!$('left').classList.contains('tailoring'))return close()
  if(current)$('mTitle').textContent=current==='options'?($('options').querySelector('h2')?.textContent||name)+' · Ajustes':titles[current]
 }
 const changes=new MutationObserver(sync)
 for(const id of ['options','layers'])changes.observe($(id),{childList:true})
 changes.observe($('color'),{attributes:true,attributeFilter:['value']})
 changes.observe($('left'),{attributes:true,attributeFilter:['class']})
 new MutationObserver(()=>{if(body.classList.contains('focus')){paintMode();close()}}).observe(body,{attributes:true,attributeFilter:['class']})
 new MutationObserver(()=>{if(compact.matches)$('mReset').querySelector('span').textContent=$('zoom').textContent}).observe($('zoom'),{childList:true})
 compact.addEventListener('change',layout)
 landscape.addEventListener('change',()=>{drag=null;resize(false)})
 layout()
 return {open,close,navigating,paintMode,visible:()=>!!current}
}
