// 自动播放由浏览器决定。用同一个音频上下文接续首次操作，不重复叠放环境声。
export function soundscape(button,notify){
  const preference='pavilion:mute:v1'
  let enabled=true,context,master,filter,panner,bells,lastT=0,serial=0,loading=false
  const data=new Map(),sources=new Map()
  try{enabled=localStorage.getItem(preference)!=='yes'}catch{}
  function reflect(){
    const waiting=enabled&&(!sources.size||context?.state!=='running')
    const label=!enabled?'开启山风、瀑布与檐铃':waiting?'静音（环境声将在允许播放后响起）':'静音'
    button.setAttribute('aria-pressed',String(enabled))
    button.setAttribute('aria-label',label)
    button.title=label
    button.classList.toggle('awaiting',waiting)
  }
  function fail(){
    set(false)
    notify('山风暂时没有载入，稍后可重试')
  }
  function init(){
    if(context)return
    const AudioEngine=window.AudioContext||window.webkitAudioContext
    context=new AudioEngine()
    master=context.createGain()
    master.gain.value=0
    master.connect(context.destination)
    filter=context.createBiquadFilter()
    filter.type='lowpass'
    panner=context.createStereoPanner()
    filter.connect(panner).connect(master)
    context.addEventListener('statechange',()=>{
      if(context.state==='running'&&(!enabled||document.hidden)){suspend();return}
      if(context.state==='running')start()
      reflect()
    })
  }
  function buffer(id){
    if(!data.has(id)){
      const file=new URL('audio/'+id+'.mp3',import.meta.url)
      data.set(id,fetch(file).then(response=>{
        if(!response.ok)throw Error('音频加载失败')
        return response.arrayBuffer()
      }).then(raw=>context.decodeAudioData(raw)).catch(e=>{data.delete(id);throw e}))
    }
    return data.get(id)
  }
  function suspend(){
    if(context?.state==='running')context.suspend().catch(()=>{})
  }
  function stop(){
    serial++
    loading=false
    for(const {source} of sources.values())source.stop()
    sources.clear()
    if(bells){bells.stop();bells=null}
    suspend()
  }
  async function chime(){
    if(!enabled||document.hidden)return
    const current=serial
    try{
      wake()
      const clip=await buffer('bell')
      if(!enabled||document.hidden||current!==serial)return
      if(bells)bells.stop()
      bells=context.createBufferSource()
      bells.buffer=clip
      const g=context.createGain()
      g.gain.value=.278
      bells.connect(g).connect(master)
      bells.start()
    }catch{notify('檐铃暂时无法播放')}
  }
  async function start(){
    if(!enabled||sources.size||loading||document.hidden||context.state!=='running')return
    loading=true
    const current=serial
    try{
      const clips=await Promise.all(['wind','falls','evening'].map(async id=>[id,await buffer(id)]))
      if(!enabled||current!==serial||document.hidden||context.state!=='running')return
      const now=context.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(0,now)
      for(const [id,clip] of clips){
        const source=context.createBufferSource(),level=context.createGain()
        source.buffer=clip;source.loop=true;level.gain.value=id==='wind'?.31:.012
        source.connect(level).connect(id==='falls'?filter:master)
        source.start();sources.set(id,{source,level})
      }
      master.gain.linearRampToValueAtTime(.91,now+1.31)
    }catch{
      if(current===serial)fail()
    }finally{
      if(current===serial)loading=false
      reflect()
    }
  }
  function wake(event){
    if(!enabled||document.hidden||event&&button.contains(event.target))return
    try{
      init()
      if(context.state==='running'){start();return}
      // 有些设备在用户操作前会让 resume 一直挂起，有些会直接拒绝。
      // 只在受信任的输入事件或页面恢复时重试，静音操作始终优先。
      context.resume().then(()=>{
        if(!enabled||document.hidden)suspend()
        else start()
      }).catch(()=>reflect())
    }catch{fail()}
  }
  function set(on){
    enabled=on
    if(!on)stop()
    else wake()
    reflect()
  }
  function mix({camera,sky,anchors}){
    if(!enabled||!sources.size||context.currentTime-lastT<.097)return
    const now=lastT=context.currentTime
    const dist=camera.position.distanceTo(anchors.falls)
    const close=1/(1+(dist/13.5)**2)
    const dx=anchors.falls.x-camera.position.x,dz=anchors.falls.z-camera.position.z
    const elements=camera.matrixWorld.elements
    const pan=(dx*elements[0]+dz*elements[2])/Math.max(.91,Math.hypot(dx,dz))
    const volume=(id,gain)=>sources.get(id).level.gain.setTargetAtTime(gain,now,.26)
    volume('falls',.011+.743*close)
    volume('wind',.396*(1-.64*close))
    volume('evening',.253*sky.night.value+.052*sky.dusk.value)
    panner.pan.setTargetAtTime(pan*.763,now,.19)
    filter.frequency.setTargetAtTime(1510+14100*close,now,.27)
  }
  button.onclick=()=>{
    const want=!enabled
    try{localStorage.setItem(preference,want?'no':'yes')}catch{}
    set(want)
  }
  for(const type of ['pointerdown','pointerup','touchend','keydown','click']){
    document.addEventListener(type,wake,{capture:true,passive:true})
  }
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake())
  window.addEventListener('pagehide',suspend)
  window.addEventListener('pageshow',()=>wake())
  set(enabled)
  return {mix,chime}
}
