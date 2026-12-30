// 只在点击后解码。扬声器左右方向取自相机，距离同时影响音量与高频衰减。
export function soundscape(button,notify){
  let enabled=false,context,master,filter,panner,bells,lastT=0,serial=0
  const data=new Map(),sources=new Map()
  async function unlock(){
    if(!context){
      const AudioEngine=window.AudioContext||window.webkitAudioContext
      context=new AudioEngine()
      master=context.createGain()
      master.gain.value=0
      master.connect(context.destination)
      filter=context.createBiquadFilter()
      filter.type='lowpass'
      panner=context.createStereoPanner()
      filter.connect(panner).connect(master)
    }
    if(context.state!=='running')await context.resume()
  }
  async function buffer(id){
    if(!data.has(id)){
      const file=new URL('audio/'+id+'.mp3',import.meta.url)
      data.set(id,fetch(file).then(response=>{
        if(!response.ok)throw Error('音频加载失败')
        return response.arrayBuffer()
      }).then(raw=>context.decodeAudioData(raw)).catch(e=>{data.delete(id);throw e}))
    }
    return data.get(id)
  }
  function stop(){
    for(const {source} of sources.values())source.stop()
    sources.clear()
    if(bells){bells.stop();bells=null}
  }
  async function chime(){
    try{
      await unlock()
      const clip=await buffer('bell')
      if(document.hidden)return
      if(bells)bells.stop()
      bells=context.createBufferSource()
      bells.buffer=clip
      const g=context.createGain()
      g.gain.value=.278
      bells.connect(g).connect(context.destination);bells.start()
    }catch{notify('檐铃暂时无法播放')}
  }
  async function set(on){
    const current=++serial
    enabled=on
    button.setAttribute('aria-pressed',String(on))
    button.title=on?'静音':'听风'
    button.setAttribute('aria-label',on?'静音':'开启山风、瀑布与檐铃')
    if(!on){stop();return}
    try{
      await unlock()
      const clips=await Promise.all(['wind','falls','evening'].map(async id=>[id,await buffer(id)]))
      if(!enabled||current!==serial)return
      master.gain.cancelScheduledValues(context.currentTime)
      master.gain.setValueAtTime(0,context.currentTime)
      for(const [id,clip] of clips){
        const source=context.createBufferSource(),level=context.createGain()
        source.buffer=clip;source.loop=true;level.gain.value=id==='wind'?.31:.012
        source.connect(level).connect(id==='falls'?filter:master)
        source.start();sources.set(id,{source,level})
      }
      master.gain.linearRampToValueAtTime(.91,context.currentTime+1.31)
      if(document.hidden)context.suspend()
    }catch{
      if(current===serial){
        set(false)
        notify('山风暂时没有载入，稍后可重试')
      }
    }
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
  button.onclick=()=>set(!enabled)
  function muteBackground(){
    if(!context)return
    if(document.hidden){context.suspend().catch(()=>{});return}
    if(enabled)context.resume().catch(()=>set(false))
  }
  document.addEventListener('visibilitychange',muteBackground)
  window.addEventListener('pagehide',()=>{context?.suspend().catch(()=>{})})
  window.addEventListener('pageshow',muteBackground)
  return {mix,chime}
}
