const marks={
  dial:'<circle cx="12" cy="12" r="9"/><path d="M12 3v3m9 6h-3m-6 9v-3m-9-6h3M12 12l3-5m-3 5 4 2"/>',
  compass:'<circle cx="12" cy="12" r="9.5"/><path d="m8 16 2.25-5.8L16 8l-2.3 5.7zM10.25 10.2l3.45 3.5M12 1v2"/>',
  arrow:'<path d="M5 14.6 12 8l7 6.6"/>',
  stop:'<path d="M9 6v12m6-12v12"/>',
  play:'<path d="m8 5 10 7-10 7Z"/>',
  wings:'<path d="M2 8c5 0 8 2 10 7 1-5 5-9 10-10-3 3-5 6-6 9l-4 5-3-5Z"/><path d="m12 16-1-9 2-3"/>',
  jump:'<path d="m6 11 6-6 6 6M12 5v12M5 21h14"/>',
  exit:'<path d="M4 8h10a6 6 0 0 1 0 12h-1M8 4 4 8l4 4"/>'
}
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+marks[n]+'</svg>'
const locations={home:'山门',study:'听风亭',bridge:'云桥',falls:'观瀑台',pool:'水潭',ridge:'松岭',peaks:'群峰',stars:'观星台'}
const seasons={spring:'春',summer:'夏',autumn:'秋',winter:'冬'}
export const hourName=n=>n<5.43||n>19.1?'night':n<6.7||n>16.33?'dusk':'day'
export function bindDial(node,actions){
  let sheet=null,opener=null
  node.innerHTML=`
    <div class="dial-box">
      <button type="button" class="dial-open" aria-expanded="false" aria-controls="hour-sheet" aria-label="调节时辰和四季">
        ${icon('dial')}<span data-clock></span><small></small>${icon('arrow')}
      </button>
      <section class="summit-sheet" id="hour-sheet" aria-label="时辰与四季" hidden>
        <div class="wheel-seasons">${Object.entries(seasons).map(([k,v])=>'<button data-s="'+k+'" aria-label="'+v+'季" type="button">'+v+'</button>').join('')}</div>
        <div class="sun-track">
          <button class="time-toggle" aria-label="暂停昼夜" type="button">${icon('stop')}</button>
          <input type="range" min="0" max="1439" step="1" aria-label="山中时间">
          <output></output>
        </div>
        <div class="wheel-times">
          <button type="button" data-t="6.58">日出</button>
          <button type="button" data-t="11.7">白昼</button>
          <button type="button" data-t="17.41">落日</button>
          <button type="button" data-t="20.98">星夜</button>
        </div>
        <button class="sync" type="button" aria-pressed="false">跟随本地时间</button>
      </section>
    </div>
    <div class="roam-tools">
      <button class="flight" type="button" aria-label="切换飞行" title="切换飞行　F" aria-pressed="false">${icon('wings')}<span>飞行</span></button>
      <button class="return-look" type="button" aria-label="视角复位" hidden>${icon('exit')}<span>复位</span></button>
      <button type="button" class="route-open" aria-expanded="false" aria-controls="map-sheet">${icon('compass')}<span>游山</span>${icon('arrow')}</button>
      <section class="summit-sheet" id="map-sheet" aria-label="山间去处" hidden>
        <nav aria-label="选一处风景">${Object.entries(locations).map(([id,name])=>'<button type="button" data-view="'+id+'">'+name+'</button>').join('')}</nav>
        <a href="#library" class="map-library">翻阅藏书阁 ${icon('arrow')}</a>
        <div class="modes"><button type="button" data-mode="walk">步行</button><button type="button" data-mode="fly">自由飞行</button></div>
        <p class="pc-help">WASD 或方向键移动 · 点击山景环顾<br>空格跳跃 · F 或双击空格飞行<br>空格上升 · Shift 下降 · R 复位</p>
        <p class="touch-help">左手推摇杆 · 右手滑动环顾<br>轻推慢行，推远加速 · 双指缩放</p>
      </section>
    </div>
    <nav class="steps" aria-label="方向键漫步">
      ${['Left','Up','Down','Right'].map((key,i)=>'<button type="button" aria-label="'+['向左移动','前进','后退','向右移动'][i]+'" title="'+['向左　A','前进　W','后退　S','向右　D'][i]+'" data-step="Arrow'+key+'">'+icon('arrow')+'</button>').join('')}
    </nav>
    <div class="thumbstick" role="group" aria-label="移动摇杆，沿任意方向拖动，松手停止">
      <span class="stick-knob" aria-hidden="true"></span>
    </div>
    <div class="lift">
      <button aria-label="跳跃" type="button" data-step="Space">${icon('jump')}</button>
      <button aria-label="下降" type="button" data-step="ShiftLeft" hidden>${icon('arrow')}</button>
    </div>
  `
  const $=s=>node.querySelector(s), $$=s=>[...node.querySelectorAll(s)]
  const close=()=>{
    if(!sheet)return
    sheet.hidden=true
    opener.setAttribute('aria-expanded','false')
    sheet=null
  }
  for(const button of $$('button[aria-controls]'))button.onclick=()=>{
    const target=$('#'+button.getAttribute('aria-controls'))
    const visible=sheet===target
    close()
    if(!visible){releaseStick();sheet=target;opener=button;sheet.hidden=false;button.setAttribute('aria-expanded','true')}
  }
  const away=e=>{if(sheet&&!sheet.contains(e.target)&&!opener.contains(e.target))close()}
  document.addEventListener('pointerdown',away)
  document.addEventListener('focusin',away)
  $('.map-library').onclick=close
  document.addEventListener('keydown',e=>{
    if(sheet&&e.key==='Escape'){e.preventDefault();close();opener.focus({preventScroll:true})}
  },true)
  for(const b of $$('[data-view]'))b.onclick=()=>{close();actions.visit(b.dataset.view)}
  for(const b of $$('[data-s]'))b.onclick=()=>actions.change({season:b.dataset.s})
  for(const b of $$('[data-t]'))b.onclick=()=>actions.change({hour:Number(b.dataset.t)})
  const range=$('input')
  range.oninput=()=>actions.change({hour:Number(range.value)/60,scrub:true})
  $('.sync').onclick=()=>actions.change({sync:true})
  $('.time-toggle').onclick=()=>actions.change({toggle:true})
  $('.return-look').onclick=()=>{close();actions.reset();shift(false)}
  $('.flight').onclick=()=>{close();actions.mode('toggle')}
  for(const b of $$('[data-mode]'))b.onclick=()=>{close();actions.mode(b.dataset.mode)}
  for(const b of $$('[data-step]')){
    const code=b.dataset.step
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);actions.press(code,true)}
    b.onpointercancel=b.onpointerup=b.onlostpointercapture=()=>actions.press(code,false)
    b.onclick=e=>{if(e.detail===0){actions.press(code,true);actions.press(code,false)}}
  }
  const releaseStick=bindThumbstick($('.thumbstick'),actions.steer)
  const pressed=(b,active)=>b.setAttribute('aria-pressed',String(active))
  const clock=$('[data-clock]'),zone=$('small'),pause=$('.time-toggle'),out=$('output'),synced=$('.sync')
  let last=''
  function refresh({hour,season,sync,hold,scene}){
    const minutes=Math.max(0,Math.min(1439,Math.floor(hour*60)))
    const signature=[minutes,season,sync,hold,scene].join()
    if(signature===last)return
    last=signature
    const label=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
    const branch='子丑寅卯辰巳午未申酉戌亥'[Math.floor((hour+1)/2)%12]
    clock.textContent=seasons[season]+' · '+branch+'时'
    zone.textContent=label
    out.value=label;range.value=minutes
    range.setAttribute('aria-valuetext',label)
    for(const b of $$('[data-s]'))pressed(b,b.dataset.s===season)
    for(const b of $$('[data-view]'))pressed(b,b.dataset.view===scene)
    pressed(synced,sync)
    if(pause.getAttribute('data-hold')!==String(hold)){
      pause.setAttribute('data-hold',String(hold))
      pause.innerHTML=icon(hold?'play':'stop')
      pause.setAttribute('aria-label',hold?'继续昼夜':'暂停昼夜')
    }
  }
  function shift(on){$('.return-look').hidden=!on}
  function trail(mode){
    const flight=mode==='fly'
    node.classList.toggle('on-foot',!!mode)
    node.classList.toggle('flying',flight)
    $('.lift [data-step=ShiftLeft]').hidden=!flight
    $('.lift [data-step=Space]').setAttribute('aria-label',flight?'上升':'跳跃')
    $('.flight span').textContent=flight?'落地':'飞行'
    pressed($('.flight'),flight)
    for(const b of $$('[data-mode]'))pressed(b,b.dataset.mode===mode)
  }
  return {refresh,shift,trail,close,releaseStick}
}


// 只跟踪按住摇杆的手指。右手可以同时环顾、升降和跳跃。
export function bindThumbstick(pad,steer){
  const knob=pad.querySelector('.stick-knob')
  let id=null,x=0,y=0,radius=1
  function sample(e){
    if(id===null||e.pointerId!==id)return
    const dx=e.clientX-x,dy=e.clientY-y
    const length=Math.hypot(dx,dy)
    const radial=Math.min(1,length/radius)
    const scale=length>radius?radius/length:1
    knob.style.transform='translate3d('+dx*scale+'px,'+dy*scale+'px,0)'
    // 中心留有静止区，拇指轻微抖动时不会误入漫游。
    const speed=radial<=.125?0:Math.pow((radial-.125)/.875,1.18)
    const gain=speed/Math.max(1,length)
    steer(dx*gain,-dy*gain)
  }
  function release(e){
    if(id===null||e?.pointerId!=null&&e.pointerId!==id)return
    const pointer=id
    id=null
    pad.classList.remove('held')
    knob.style.transform=''
    steer(0,0)
    if(pad.hasPointerCapture(pointer))pad.releasePointerCapture(pointer)
  }
  pad.addEventListener('pointerdown',e=>{
    if(id!==null||e.button!==0)return
    e.preventDefault()
    const box=pad.getBoundingClientRect()
    x=box.left+.5*box.width
    y=box.top+.5*box.height
    radius=Math.max(1,(box.width-knob.offsetWidth)*.5-3)
    pad.setPointerCapture(e.pointerId)
    id=e.pointerId
    pad.classList.add('held')
    sample(e)
  })
  pad.addEventListener('pointermove',sample)
  for(const name of ['lostpointercapture','pointercancel','pointerup'])pad.addEventListener(name,release)
  pad.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('resize',release)
  window.addEventListener('pagehide',release)
  return release
}
