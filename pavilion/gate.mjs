import {setupReading,makeSky} from './reading.mjs'
import {bindDial,hourName} from './controls.mjs'
import {bindLeaf} from './leaf.mjs'
import {bindCinema} from './cinema.mjs'
import {soundscape} from './ambience.mjs'

const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const body=document.body,home=$('#home'),canvas=$('#valley')
const gallery=$('#gallery'),directory=$('#directory')
const media=matchMedia('(prefers-reduced-motion:reduce)')
const title=document.title
const places={home:'山门',study:'听风亭',peaks:'五峰手札',stars:'观星台',bridge:'云桥',falls:'观瀑台',pool:'水潭',ridge:'松岭'}
const titles={...places,tour:'自动观景',gallery:'浮光绘馆',library:'藏书阁'}
let active='home',toastTimer,engine=null,step=null
let still=media.matches,starReturn=null
const settings={hour:17.26,season:'autumn',sync:false,hold:false,scene:'home',paused:still}
const route=()=>Object.hasOwn(titles,location.hash.slice(1))?location.hash.slice(1):'home'
const seasons={spring:'春',summer:'夏',autumn:'秋',winter:'冬'}
const keyStore='pavilion:mountain:v1'
const mapGroups=$$('.pins').map(nav=>({nav,buttons:[...nav.querySelectorAll('[data-at]')]}))
function notify(text){
  const area=$('#notice')
  area.textContent=text
  area.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>area.classList.remove('visible'),2530)
}
const audio=soundscape($('#audio-toggle'),notify)
const tour=bindCinema($('#cinema'),hour=>{
  if(!engine)return
  tour.end()
  active=settings.scene=body.dataset.scene='home'
  settings.hour=hour;settings.sync=false;settings.hold=false;step=null
  history.replaceState({gate:true,parent:null},'',location.pathname+location.search)
  document.title=title
  home.focus({preventScroll:true})
  engine.rig.begin('fly')
  updateDial()
})
const reading=setupReading(notify)
const library=$('#library'),sheet=$('#library .paper')
const shiftStar=makeSky(reading.posts)
const leaf=bindLeaf(reading.posts,address=>{
  if(active!=='library')go('library')
  history.pushState({gate:true,parent:'library',article:address},'','#library')
  if(library.open)leaf.open(address)
})
const isLayer=key=>key==='library'||key==='gallery'
let aimed=null,searchRequested=false,closing=false
const dial=bindDial($('.mountain-dock'),{
  visit:key=>go(key),reset:()=>engine?.rig.home(),change:changeTime,
  mode(mode){
    if(!engine)return
    home.focus({preventScroll:true})
    engine.rig.begin(mode==='toggle'?(engine.rig.mode==='fly'?'walk':'fly'):mode)
  },
  steer:(x,forward)=>engine?.rig.steer(x,forward),
  press:(code,on)=>engine?.rig.press(code,on)
})
function followClock(){
  const n=new Date()
  settings.hour=n.getHours()+n.getMinutes()/60+n.getSeconds()/3600
  settings.season=['winter','spring','summer','autumn'][Math.floor((n.getMonth()+1)%12/3)]
}
function save(){
  try{
    const {sync,season,hour,hold}=settings
    localStorage.setItem(keyStore,JSON.stringify({sync,season,hour,hold,still}))
  }catch{}
}
function restore(){
  try{
    const pref=JSON.parse(localStorage.getItem(keyStore))
    if(!pref)return
    if(['spring','summer','autumn','winter'].includes(pref.season))settings.season=pref.season
    if(pref.hold===true&&Number.isFinite(pref.hour)&&pref.hour>=0&&pref.hour<24){
      settings.hour=pref.hour;settings.hold=true
    }
    still=still||pref.still===true
    if(pref.sync){settings.sync=true;followClock()}
  }catch{}
}
function setMotion(on){
  still=on
  settings.paused=on
  const b=$('#motion-toggle')
  b.setAttribute('aria-pressed',String(on))
  b.textContent=on?'开启动效':'暂停动效'
  body.classList.toggle('still',on)
  body.classList.toggle('chosen-motion',!on&&media.matches)
}
function advance(hour,snap=false){
  const gap=(hour-settings.hour+36)%24-12
  if(still||snap){step=null;settings.hour=hour}
  else step={from:settings.hour,gap,duration:1.15+.083*Math.abs(gap),elapsed:0}
}
function changeTime({hour,season,sync,toggle,scrub}){
  if(toggle){
    if(settings.sync)settings.hold=true
    else if(still){setMotion(false);settings.hold=false}
    else settings.hold=!settings.hold
    settings.sync=false;step=null
  }
  if(sync){
    settings.sync=!settings.sync
    settings.hold=!settings.sync;step=null
    if(settings.sync){followClock();notify('已跟随本地季节与时刻')}
  }
  if(season||hour!=null){
    settings.sync=false
    if(season)settings.season=season
    if(hour!=null){
      if(scrub)settings.hold=true
      advance(hour,scrub)
    }
  }
  save()
  updateDial()
}
function updateDial(){
  dial.refresh(still&&!settings.sync?{...settings,hold:true}:settings)
  const tag=hourName(settings.hour)
  if(body.dataset.hour!==tag)body.dataset.hour=tag
  if(body.dataset.season!==settings.season)body.dataset.season=settings.season
}
function skyTime(dt,camera){
  if(tour.active){
    const hour=tour.step(dt,camera)
    const tag=hourName(hour)
    if(body.dataset.hour!==tag)body.dataset.hour=tag
    return {hour,season:settings.season,paused:false,cinematic:true}
  }
  if(step){
    step.elapsed+=dt
    const k=still?1:Math.min(1,step.elapsed/step.duration)
    settings.hour=(step.from+step.gap*(k*k*(3-2*k))+24)%24
    if(k===1){step=null;if(settings.scene!=='stars')save()}
  }else if(settings.sync)followClock()
  else if(!still&&!settings.hold){
    // 晨昏在山谷中停留得更久。完整昼夜约二十分钟，可随时拖动或暂停。
    const h=settings.hour
    const rate=36+73*(Math.exp(-(((h-17.85)/1.36)**2))+Math.exp(-(((h-6.24)/1.22)**2)))
    settings.hour=(h+dt/rate)%24
  }
  updateDial()
  return settings
}
function setClean(hidden){
  if(hidden)dial.releaseStick()
  dial.close()
  body.classList.toggle('clean',hidden)
  $('#show-ui').hidden=$('#capture').hidden=!hidden
  if(hidden)$('#show-ui').focus({preventScroll:true})
  else if(document.activeElement===$('#show-ui'))$('#quiet').focus({preventScroll:true})
}
function go(key,replace=false){
  if(key!==active||replace){
    const state={gate:true,parent:replace?null:active}
    history[replace?'replaceState':'pushState'](state,'',key==='home'?location.pathname+location.search:'#'+key)
  }
  visit(key)
}
function returnFromLayer(){
  if(history.state?.gate&&history.state.parent)history.back()
  else go('home',true)
}
function dismissPanel(){
  if(library.open&&leaf.current){history.back();return}
  const panel=library.open?library:gallery.open?gallery:null
  if(!panel||closing)return
  closing=true
  panel.classList.add('closing')
  const finish=()=>{
    if(!closing)return
    closing=false
    panel.classList.remove('closing')
    if(active===panel.id)returnFromLayer()
  }
  if(still)finish()
  else {
    const motion=panel.getAnimations().find(a=>a.animationName==='put-back')
    if(motion)motion.finished.then(finish,finish)
    else finish()
  }
}
function showLayer(key){
  if(active!==key)return
  if(key==='gallery')reading.showWork()
  else{
    const span=Math.min(innerWidth*.89,1176)
    const startRoll=Math.max(3,50-53.7*innerWidth/(Math.max(1.254*innerWidth/innerHeight,1.404)*span))
    library.style.setProperty('--start-roll',startRoll+'%')
    if(!library.open)library.showModal()
    leaf.open(history.state?.article)
    if(searchRequested){sheet.scrollTop=0;reading.input.focus({preventScroll:true})}
    searchRequested=false
  }
}
function visit(key,first=false){
  const was=active
  if(tour.active)tour.end()
  active=key;closing=false
  if(key!=='library')leaf.leave()
  if(key==='library'&&was==='library'&&library.open){showLayer('library');return}
  for(const panel of $$('dialog[open]')){
    panel.classList.remove('closing')
    if(panel.id!==key)panel.close()
  }
  setClean(false)
  document.title=key==='home'?title:titles[key]+' · 浮境听风亭'
  body.classList.toggle('exhibiting',isLayer(key))
  if(isLayer(key)){
    if(engine&&!body.classList.contains('fallback')){
      engine.rig.read(key,()=>showLayer(key),still||first||isLayer(was),searchRequested)
    }else showLayer(key)
    return
  }
  searchRequested=false
  if(!first)home.focus({preventScroll:true})
  if(engine&&key!==settings.scene&&!still)body.classList.add('crossing-scene')
  const prior=settings.scene
  if(key==='stars'&&prior!=='stars'){
    starReturn={hour:settings.hour,sync:settings.sync,hold:settings.hold}
    settings.sync=false;settings.hold=true;advance(21.13,first)
  }
  if(key!=='stars'&&starReturn){
    const back=starReturn
    starReturn=null
    settings.sync=back.sync;settings.hold=back.hold
    advance(back.hour,first)
  }
  const autoplay=key==='tour'
  if(autoplay)key='home'
  settings.scene=key
  body.dataset.scene=key
  const from=history.state?.parent
  $('[data-return]').hidden=key==='home'
  $('[data-return] span').textContent='返回'+(titles[from]||'山门')
  $('.identity').hidden=key!=='home'
  for(const block of $$('[data-layer]'))block.hidden=block.dataset.layer!==key
  for(const a of $$('.main-nav a')){
    if(a.hash==='#'+key)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  if(engine){
    if(autoplay){
      engine.rig.visit('home',true)
      tour.start()
    }else if(isLayer(was)&&key===prior)engine.rig.dismiss(still)
    else engine.rig.visit(key,first||still||home.classList.contains('is-loading')||prior===key&&!engine.rig.walking)
  }
  updateDial()
}
function onShift(value){
  body.classList.toggle('looking',value)
  dial.shift(value)
}
function onTrail(mode){
  body.classList.toggle('walking',!!mode)
  dial.trail(mode)
}
function onLock(locked){
  dial.close()
  body.classList.toggle('pointer-view',locked)
  $('#aim').hidden=$('#unlock').hidden=!locked
}
const props=new Map([...document.querySelectorAll('[data-map="study"] [data-at]')].map(b=>[b.dataset.at,b]))
function onAim(prop){
  if(body.classList.contains('clean'))return false
  const pick=prop?props.get(prop):aimed
  if(!pick)return false
  pick.click()
  return true
}
const cursor=$('#aim span'),passing=$('#passing')
function frame(rig,world,w,h){
  audio.mix(world)
  body.classList.toggle('crossing-scene',rig.busy)
  const mist=(tour.active?tour.mist:rig.mist).toFixed(3)
  if(passing.dataset.opacity!==mist){
    passing.style.opacity=mist
    passing.dataset.opacity=mist
  }
  if(tour.active)return
  const group=rig.place
  let target=null,best=Infinity
  for(const {nav,buttons} of mapGroups){
    const show=nav.dataset.map===group&&!rig.busy
    if(show===nav.hidden)nav.hidden=!show
    if(!show)continue
    for(const el of buttons){
      const point=rig.project(el.dataset.at,w,h)
      const visible=point&&point.y>42&&point.y<h-58&&point.x>13&&point.x<w-13
      if(el.hidden===!!visible)el.hidden=!visible
      if(!visible)continue
      const x=point.x.toFixed(1)+'px',y=point.y.toFixed(1)+'px'
      if(el.style.left!==x)el.style.left=x
      if(el.style.top!==y)el.style.top=y
      if(rig.locked){
        const d=Math.hypot((point.x-w*.5)/(el.dataset.at==='scroll'?1.61:1),point.y-h*.5)
        if(d<best&&d<Math.max(29,h*.061)){target=el;best=d}
      }
    }
  }
  if(rig.locked&&!rig.busy)target=props.get(world.pickProp?.())||target
  if(target!==aimed){
    aimed=target
    cursor.textContent=aimed?.getAttribute('aria-label')||''
  }
}
function context(ok){
  if(!ok){tour.end();setClean(false);if(isLayer(active))showLayer(active)}
  body.classList.toggle('fallback',!ok)
  $('.offline').hidden=ok
}
async function boot(){
  try{
    const [{createWorld},movie]=await Promise.all([import('./world/index.mjs'),import('./world/itinerary.mjs')])
    tour.init(movie)
    engine=await createWorld(canvas,{scene:settings.scene,settings:skyTime,frame,tour,onShift,onTrail,onLock,onAim,onStop:()=>dial.releaseStick(),message:notify,context,covered:()=>library.open||gallery.open})
    if(engine.rig.key!==settings.scene)engine.rig.visit(settings.scene,true)
    if(isLayer(active))engine.rig.read(active,null,true)
    else if(active==='tour')tour.start()
  }catch(e){
    console.error('无法进入三维山景',e)
    context(false)
  }finally{
    home.classList.remove('is-loading')
  }
}
window.addEventListener('popstate',()=>visit(route()))
document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.shiftKey||event.ctrlKey||event.altKey)return
  const target=event.target.closest('a[href^="#"]')
  if(!target)return
  const key=target.hash.slice(1)
  if(!Object.hasOwn(titles,key))return
  event.preventDefault()
  if(target.id==='film-exit')go('home',true)
  else if(target.hasAttribute('data-return'))returnFromLayer()
  else go(key)
})
for(const panel of $$('dialog')){
  const exit=()=>isLayer(panel.id)?dismissPanel():panel.close()
  if(isLayer(panel.id))panel.addEventListener('cancel',e=>{e.preventDefault();exit()})
  panel.addEventListener('click',e=>{
    if(e.target.closest('[data-close],[data-roll-up]')){exit();return}
    if(e.target!==panel)return
    const b=panel.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)exit()
  })
}
$$('[data-open-menu]').forEach(b=>b.onclick=()=>{dial.close();engine?.rig.release();directory.showModal()})
function search(){
  searchRequested=true
  go('library')
}
$('[data-search]').onclick=search
$('[data-retry]').onclick=()=>location.reload()
$('#motion-toggle').onclick=()=>{setMotion(!still);save()}
$('#quiet').onclick=()=>{if(engine)setClean(true)}
$('#show-ui').onclick=()=>setClean(false)
$('#capture').onclick=async event=>{
  if(!engine)return
  const b=event.currentTarget
  b.disabled=true
  const minutes=Math.floor((tour.active?tour.hour:settings.hour)*60)
  const label=[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join('-')
  const season=seasons[settings.season]
  try{
    const photo=await engine.capture()
    const link=document.createElement('a')
    link.download='听风亭-'+season+'-'+label+'.png'
    link.href=URL.createObjectURL(photo)
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }catch{notify('暂时无法留影，请稍后再试')}
  finally{b.disabled=false}
}
media.addEventListener('change',e=>setMotion(e.matches))
for(const b of $$('button[data-action]')){
  b.onclick=()=>{
    const key=b.dataset.action
    engine?.effect(key)
    if(key==='lamp')changeTime({hour:{day:17.36,dusk:20.94,night:11.7}[hourName(settings.hour)]})
    if(key==='chime')audio.chime()
    if(key==='tea'||key==='cat')reading.draw(key)
  }
}
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||$('dialog[open]'))return
  if(e.target.matches('input,textarea,[contenteditable=true]'))return
  if(tour.active){
    tour.wake()
    if(e.key==='Escape'){e.preventDefault();go('home',true);return}
    if(e.code==='Space'&&!e.target.closest('button,a')){
      e.preventDefault();if(!e.repeat)tour.toggle()
    }else if(/^(Arrow(Up|Down|Left|Right)|Key[WASDIQEK])$/.test(e.code))tour.take()
    else if(e.code==='KeyF'){e.preventDefault();tour.take()}
    return
  }
  if(e.key==='/'){e.preventDefault();search();return}
  if(e.key==='Escape'){
    if(engine?.rig.unlocking)return
    if(isLayer(active))returnFromLayer()
    else if(body.classList.contains('clean'))setClean(false)
    else if(body.classList.contains('looking'))engine?.rig.home()
    else if(settings.scene!=='home')returnFromLayer()
    return
  }
  if(isLayer(active))return
  if(!e.repeat&&e.key.toLowerCase()==='h'&&engine&&!body.classList.contains('fallback'))setClean(!body.classList.contains('clean'))
  if(settings.scene==='stars'&&e.target.closest('#firmament')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
    e.preventDefault()
    shiftStar(e.key==='ArrowRight'?1:-1)
  }
})
restore()
setMotion(still)
visit(route(),true)
boot()
