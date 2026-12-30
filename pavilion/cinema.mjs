// 片段切换、自动隐去的控制条与漫游交接。巡游时钟不写入访客的时辰偏好。
export function bindCinema(panel,takeOver){
  const $=s=>panel.querySelector(s)
  const audio=document.querySelector('#audio-toggle'),capture=document.querySelector('#capture')
  const pause=$('[data-film-pause]'),track=$('.film-track')
  const title=$('.film-name span'),serial=$('.film-name small')
  const home=document.querySelector('#home'),controls=$('.film-tools')
  const audioSlot=audio.nextElementSibling,photoSlot=capture.nextElementSibling
  let movie,active=false,paused=false,elapsed=0,chapter=-1,hour=17,veil=0
  let timer=0,pending=-1,fade=0,opening=false,lastFrame=-1
  const buttons=[]
  function wake(){
    if(!active)return
    clearTimeout(timer)
    panel.classList.remove('dim')
    if(!paused)timer=setTimeout(()=>{
      if(panel.contains(document.activeElement)&&!document.activeElement.matches(':focus-visible'))home.focus({preventScroll:true})
      panel.classList.add('dim')
    },3700)
  }
  function toggle(){
    if(!active)return
    paused=!paused
    pause.setAttribute('aria-label',pause.title=paused?'继续观景':'暂停观景')
    pause.classList.toggle('paused',paused)
    wake()
  }
  function show(index,position){
    if(chapter!==index){
      chapter=index
      serial.textContent=String(index+1).padStart(2,'0')
      title.textContent=movie.chapters[index].name
      buttons.forEach((b,i)=>{
        if(i===index)b.setAttribute('aria-current','step')
        else b.removeAttribute('aria-current')
        b.style.setProperty('--played',i<index?'1':'0')
      })
    }
    if(lastFrame!==Math.floor(position*20)){
      lastFrame=Math.floor(position*20)
      const c=movie.chapters[index]
      buttons[index].style.setProperty('--played',String(Math.min(1,(position-c.at)/c.seconds)))
    }
  }
  function jump(i){
    if(!active)return
    const n=buttons.length
    pending=(i+n)%n
    opening=false
    wake()
  }
  function init(program){
    movie=program
    movie.chapters.forEach((c,i)=>{
      const b=document.createElement('button'),s=document.createElement('span')
      b.type='button'
      s.textContent=c.name
      b.append(s)
      b.setAttribute('aria-label','观看'+c.name)
      b.style.setProperty('--seconds',c.seconds)
      b.onclick=()=>jump(i)
      buttons.push(b);track.append(b)
    })
  }
  function start(){
    if(active||!movie)return
    active=opening=true
    elapsed=0;chapter=pending=lastFrame=-1;fade=veil=0
    paused=false
    pause.classList.remove('paused')
    pause.setAttribute('aria-label',pause.title='暂停观景')
    controls.append(audio,capture)
    capture.hidden=panel.hidden=false
    document.body.classList.add('touring')
    show(0,0)
    home.focus({preventScroll:true})
    wake()
  }
  function end(){
    if(!active)return
    active=false
    clearTimeout(timer)
    veil=0
    panel.hidden=capture.hidden=true
    audioSlot.before(audio)
    photoSlot.before(capture)
    document.body.classList.remove('touring')
  }
  function step(dt,camera){
    if(pending>=0){
      fade=Math.min(1,fade+dt/.32)
      if(fade>=1){
        elapsed=movie.chapters[pending].at+1.25
        pending=-1
      }
    }else{
      fade=Math.max(0,fade-dt/.52)
      if(!paused){
        elapsed+=dt
        if(elapsed>=movie.duration){elapsed%=movie.duration;opening=false}
      }
    }
    const result=movie.sample(elapsed,camera)
    if(elapsed>1.26)opening=false
    veil=Math.max(fade,opening||paused?0:result.mist)
    hour=result.hour
    show(result.index,elapsed)
    return hour
  }
  function take(){if(active)takeOver(hour)}
  $('[data-film-take]').onclick=take
  $('[data-film-prev]').onclick=()=>jump((pending<0?chapter:pending)-1)
  $('[data-film-next]').onclick=()=>jump((pending<0?chapter:pending)+1)
  pause.onclick=toggle
  panel.addEventListener('focusin',wake)
  panel.addEventListener('pointerdown',wake)
  document.addEventListener('pointermove',e=>{if(active&&e.pointerType==='mouse')wake()},{passive:true})
  return {init,start,end,step,wake,take,toggle,jump,
    get active(){return active},get mist(){return veil},get hour(){return hour},get index(){return chapter}}
}
