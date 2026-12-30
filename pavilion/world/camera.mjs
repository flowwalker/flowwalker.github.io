import * as T from '../lib/three.module.min.js'
import {V,clamp,lerp,smoothstep} from './base.mjs'
import {stair,bridgeAt} from './terrain.mjs'
import {explorer} from './explore.mjs'
const point=(a,b,fov)=>({eye:V(...a),target:V(...b),fov})

function viewpoints(aspect){
  const tall=1-smoothstep(aspect,.53,1.6)
  const mapZ=-27.78+Math.max(1.84-aspect,0)*42
  const atlasFov=clamp(2*Math.atan(84/((105+mapZ)*aspect))*180/Math.PI,49,80)
  const deskZ=Math.max(1.89+2.03*tall,2.42/Math.max(.31,aspect)-1.33)
  const deskFov=clamp(Math.max(45.9,2*Math.atan(2.157/((deskZ+1.74)*aspect))*180/Math.PI),45.9,79.3)
  return {
    home:point([0,10.46+tall*.54,25.53+tall*6.23],[7.247*tall,7.56+tall*1.62,-5],46.3+12*tall),
    study:point([8,8.211+tall*.495,deskZ],[8-.046*tall,8.19-.07*tall,-1.6],deskFov),
    peaks:aspect<=1.05?point([89,84,-110],[11,14,-109],63):point([-12,24.8,mapZ],[-12,14.27,-118],atlasFov),
    falls:point([-9.83,-1.03,.69+tall*2.4],[-13.52,-2.677,-8.84],73.69+5.14*tall),
    stars:point([31.5,21.48,-35.2],[32,46,-105],66.7),
    bridge:point(bridgeAt(.285).add(V(0,1.69,0)).toArray(),[-11.18,4.37,-18.49],58.1),
    ridge:point([17.72,15.54,13.78],[6.53,6.41,-.4],52.3),
    pool:point([-17.43,-6.647,-4.37],[-12.18,-6.867,-8.55],68.5+11.26*tall)
  }
}
const eyeAt=t=>stair(t).add(V(0,1.71,0))
const middle={
  study:()=>[eyeAt(.29).add(V(0,1.56,0)),eyeAt(.48).add(V(0,.34,0)),eyeAt(.661),eyeAt(.849),eyeAt(1)],
  falls:()=>[V(-4.12,8.91,18.22),V(-7.83,5.68,11.74),V(-9.04,.14,6.743)],
  stars:()=>[V(4.4,18.2,17.1),V(15.7,22.3,4.3),V(25,24,-17)],
  peaks:()=>[V(-4.24,18,12.3)],
  bridge:()=>[V(1.46,9.4,16),V(1.37,8.67,5.6),V(2.58,7.43,.3)],
  ridge:()=>[V(7.64,16.44,21.66)],
  pool:()=>[V(-8.2,7,12.1),V(-14.43,1.3,3.26)]
}

const ease=k=>k*k*(3-2*k)
export function cameraRig(env){
  const {canvas,camera,anchors}=env
  const player=explorer(env),pointers=new Map()
  const euler=new T.Euler(0,0,0,'YXZ'),projected=V(),look=V()
  let key='home',frame=viewpoints(camera.aspect),route=null,reading=null
  let yaw=0,tilt=0,scale=1,shifted=false,wash=0,held=false,unlockTime=-1
  let clickOrigin=null,disturbed=false
  let pending=false,relative=false,mouse=null,edgeX=0,edgeY=0,clickable=false
  const nativeLock=()=>document.pointerLockElement===canvas
  const locked=()=>relative||nativeLock()
  const modal=()=>document.querySelector('dialog[open]')
  function shift(value){
    if(shifted===value)return
    shifted=value;env.onShift?.(value)
  }
  function stop(){
    pointers.clear()
    clickOrigin=null;clickable=false
    mouse=null;edgeX=edgeY=0
    player.stop()
    env.onStop?.()
    canvas.classList.remove('moving')
  }
  function release(){
    stop()
    pending=false
    if(relative){relative=false;syncLock()}
    if(nativeLock())document.exitPointerLock()
  }
  function home(){
    release()
    route=reading=null;wash=0
    env.effects.lift?.(0)
    player.reset()
    shift(false)
    yaw=tilt=0;scale=1
    frame=viewpoints(camera.aspect)
  }
  function updateMatrices(fov){
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function pose(){
    return {eye:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov}
  }
  function restore(p){
    camera.position.copy(p.eye)
    camera.quaternion.copy(p.q)
    updateMatrices(p.fov)
  }
  function travel(dest,instant=false){
    if(!Object.hasOwn(frame,dest))return
    const free=!!player.mode||!!reading||!!route,from=key,start=pose()
    home()
    key=dest
    if(instant)return
    const next=frame[dest]
    const fromGate=from==='home'&&!free
    const toGate=dest==='home'&&!free
    // 跨谷的长距离移动以云雾衔接，避免镜头切进山壁或掠过屋顶内侧。
    const local=start.eye.distanceTo(next.eye)<4.27&&env.space?.visible(start.eye,next.eye,.13)
    const veil=!local&&!fromGate&&!toGate
    let path=[]
    if(!local&&!veil){
      if(toGate)path=middle[from]?.().reverse()||[]
      else path=middle[dest]?.()||[]
      if(camera.aspect<=1.05&&(dest==='peaks'||from==='peaks')){
        if(toGate)path.unshift(V(52,63,-49))
        else path.push(V(29,46,-25),V(65,74,-79))
      }
    }
    const curve=new T.CatmullRomCurve3([start.eye,...path,next.eye.clone()])
    const duration=veil?1.18:local?.93:clamp(1.06+curve.getLength()*.062,1.43,3.43)
    const arrival=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(next.eye,next.target,V(0,1,0)))
    route={curve,duration,elapsed:0,start,from,arrival,veil,local}
  }
  function across(dt){
    const r=route, next=frame[key]
    r.elapsed+=dt
    const v=Math.min(1,r.elapsed/r.duration)
    const t=ease(v)
    if(r.veil){
      wash=smoothstep(v,0,.436)*(1.-smoothstep(v,.513,1))
      if(v<.46){
        restore(r.start)
        camera.translateZ(-.37*t)
        updateMatrices(r.start.fov+4*t)
      }else{
        camera.position.copy(next.eye)
        camera.quaternion.copy(r.arrival)
        updateMatrices(next.fov+6.14*(1-ease((v-.46)/.54)))
      }
    }else{
      r.curve.getPointAt(t,camera.position)
      camera.quaternion.copy(r.start.q).slerp(r.arrival,t)
      if(!r.local){
        const waterfall=key==='falls'||r.from==='falls'
        if(waterfall||key==='study'||r.from==='study'){
          if(waterfall)look.set(-13.25,-2.42,-9)
          else look.set(8,8.44,1.61)
          const mix=Math.sin(t*Math.PI)*.81*(waterfall?1:smoothstep(camera.position.z,4,7))
          const track=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,look,V(0,1,0)))
          camera.quaternion.slerp(track,mix)
        }
      }
      updateMatrices(lerp(r.start.fov,next.fov,t)+(r.local?2:7)*Math.sin(t*Math.PI))
    }
    if(v>=1){route=null;wash=0}
  }

  // 看卷时仅暂借相机。自由移动的朝向、俯仰与世界位置保持不变。
  function read(kind,done,instant=false,quick=false){
    release()
    const start=reading?.start||pose()
    const paper=kind==='library',target=anchors[paper?'scroll':'books'].clone()
    const dist=start.eye.distanceTo(target),tall=Math.max(0,1.1-camera.aspect)
    const readFov=paper?clamp(45+21*tall,43,69):48
    const reach=Math.max(1.254,1.404/camera.aspect)/(2*Math.tan(readFov*Math.PI/360))
    if(paper)target.add(V(0,.378,.138))
    const end=target.clone().add(paper?V(0,Math.cos(.351)*reach,Math.sin(.351)*reach):V(.21,1.11+.51*tall,.893))
    const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(end,target,V(0,1,0)))
    const desk=dist<5.97&&Math.abs(start.eye.y-8.22)<2.15&&(!env.space||env.space.visible(start.eye,end,.108))
    const fromGate=!player.mode&&key==='home'&&!route&&!reading
    const veil=!desk&&!fromGate
    const near=V(8,8.331,1.84)
    const points=desk?[start.eye,end]:fromGate?
      [start.eye,V(3.17,10.56,15.46),V(7.83,8.724,6.1),near,end]:[near,end]
    const curve=new T.CatmullRomCurve3(points)
    const duration=quick?.59:desk?1.06:fromGate?2.04:1.37
    reading={start,end,q,target,paper,curve,duration,progress:instant?1:0,veil,desk,fromGate,done,closing:false,
      fov:readFov,base:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(near,target,V(0,1,0)))}
    wash=0
    if(instant)focus(0,true)
  }
  function focus(dt,instant){
    const r=reading
    if(!r)return
    const speed=r.closing?-1.54:1
    const progress=r.progress=instant?(r.closing?0:1):clamp(r.progress+speed*dt/r.duration,0,1)
    env.effects.lift?.(r.paper?smoothstep(progress,r.desk?.09:r.veil?.442:.597,.95):0)
    if(r.veil&&progress<.359){
      restore(r.start)
      wash=smoothstep(progress,.02,.333)
    }else{
      const v=r.veil?(progress-.359)/.641:progress
      wash=r.veil?1-smoothstep(v,0,.572):0
      const t=ease(v)
      r.curve.getPointAt(t,camera.position)
      if(r.fromGate){
        const approach=smoothstep(v,.56,1)
        const track=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,r.target,V(0,1,0)))
        camera.quaternion.copy(r.start.q).slerp(track,smoothstep(v,0,.49)).slerp(r.q,approach)
      }else camera.quaternion.copy(r.veil?r.base:r.start.q).slerp(r.q,t)
      updateMatrices(lerp(r.veil?48:r.start.fov,r.fov,t)+5*Math.sin(t*Math.PI))
    }
    if(!r.closing&&progress>=1&&r.done){
      const done=r.done;r.done=null
      done()
    }
    if(r.closing&&progress<=0){
      restore(r.start);reading=null;wash=0
    }
  }
  function dismiss(instant){
    if(!reading)return
    reading.done=null;reading.closing=true
    if(instant)focus(0,true)
  }
  function update(dt,still){
    if(reading){focus(dt,still);return}
    if(relative&&(edgeX||edgeY))player.look(edgeX*dt*1.84,edgeY*dt*1.39)
    if(player.tick(camera,dt,still,scale))return
    if(route&&!still){across(dt);return}
    route=null;wash=0
    const view=frame[key]
    camera.position.copy(view.eye)
    camera.lookAt(view.target)
    euler.setFromQuaternion(camera.quaternion,'YXZ')
    euler.x=clamp(euler.x+tilt,-1.55,1.55)
    euler.y+=yaw
    camera.quaternion.setFromEuler(euler)
    updateMatrices(clamp(view.fov*scale,19,94))
  }
  function project(id,w,h){
    const a=anchors[id]
    if(!a)return null
    projected.copy(a).project(camera)
    if(Math.abs(projected.x)>1.04||Math.abs(projected.y)>1.03||Math.abs(projected.z)>1)return null
    const dist=a.distanceTo(camera.position)
    if(player.mode){
      if(key!=='peaks'&&dist>8.1&&['tea','books','scroll','cat','lamp','sphere','chime'].includes(id))return null
      if(!env.space?.visible(camera.position,a,id==='study'?4.37:id.startsWith('peak')?5.31:dist>11?2.81:.342))return null
    }
    return {x:(1+projected.x)*.5*w,y:(1-projected.y)*.5*h,distance:dist}
  }
  function prepare(){
    route=null;wash=0
    if(!player.mode)scale=1
    shift(true)
  }
  function begin(mode){
    if(reading||modal())return false
    prepare()
    player.begin(camera,key,mode)
    return true
  }
  function steer(x,forward){
    if((x||forward)&&!player.mode&&!begin())return
    player.steer(x,forward)
  }
  function press(code,down){
    if(down&&(modal()||reading))return false
    const was=player.mode
    if(!player.input(code,down,camera,key))return false
    if(down){
      if(!was)scale=1
      prepare()
    }
    return true
  }
  // 有些嵌入页无法锁定鼠标。保留窗口内的自由环顾，靠近边缘可连续转身。
  function fallback(){
    if(!pending||locked())return
    pending=false
    if(!player.mode||modal()||reading||document.hidden)return
    relative=true
    syncLock()
  }
  function lock(e){
    if(locked()||pending||!begin())return
    mouse=e?[e.clientX,e.clientY]:null
    pending=true
    if(!canvas.requestPointerLock){fallback();return}
    try{canvas.requestPointerLock()?.catch(fallback)}catch{fallback()}
  }
  function syncLock(){
    const was=held
    held=locked()
    if(held){
      if(modal()||reading){release();return}
      env.message?.(relative?'在窗口内移动鼠标环顾，按 Esc 退出':'移动鼠标环顾，按 Esc 松开鼠标')
    }else if(was){
      unlockTime=performance.now()
      stop()
    }
    env.onLock?.(held)
  }
  document.addEventListener('pointerlockchange',()=>{
    if(nativeLock()&&!pending&&!held){document.exitPointerLock();return}
    pending=relative=false
    edgeX=edgeY=0
    syncLock()
  })
  document.addEventListener('pointerlockerror',fallback)
  function edge(x,size){
    const distance=Math.min(x,size-x)
    return Math.sign(x-size*.5)*(1-smoothstep(distance,2,Math.min(52,size*.078)))
  }
  document.addEventListener('mousemove',e=>{
    if(!locked()||reading||modal())return
    if(nativeLock()){player.look(e.movementX*.00228,e.movementY*.00228);return}
    if(mouse)player.look((e.clientX-mouse[0])*.0038,(e.clientY-mouse[1])*.0038)
    mouse=[e.clientX,e.clientY]
    edgeX=edge(e.clientX,canvas.clientWidth);edgeY=edge(e.clientY,canvas.clientHeight)
  })
  document.addEventListener('mouseleave',()=>{if(relative)release()})
  canvas.addEventListener('pointerdown',e=>{
    clickable=false
    if(e.button!==0||reading||modal())return
    if(locked()){
      if(env.onAim?.())release()
      return
    }
    if(route)return
    pointers.set(e.pointerId,[e.clientX,e.clientY])
    if(pointers.size===1){
      clickOrigin=[e.clientX,e.clientY]
      disturbed=!!document.querySelector('.summit-sheet:not([hidden])')
    }else disturbed=true
    canvas.setPointerCapture(e.pointerId)
    canvas.classList.add('moving')
  })
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId)
    if(!p||locked()||route||reading)return
    const dx=e.clientX-p[0],dy=e.clientY-p[1]
    if(clickOrigin&&Math.hypot(e.clientX-clickOrigin[0],e.clientY-clickOrigin[1])>3.8)disturbed=true
    if(disturbed&&env.tour?.active)env.tour.take()
    if(pointers.size===2){
      const q=[...pointers.values()].find(a=>a!==p)
      const dist=(x,y)=>Math.max(1,Math.hypot(x-q[0],y-q[1]))
      scale=clamp(scale*dist(...p)/dist(e.clientX,e.clientY),.54,1.43)
    }else if(disturbed){
      const k=scale*(e.pointerType==='touch'?.00477:.00337)
      if(player.mode)player.look(dx*k,dy*k)
      else{
        yaw-=dx*k
        tilt=clamp(tilt-dy*k,-1.55,1.55)
      }
    }
    if(disturbed)shift(true)
    p[0]=e.clientX;p[1]=e.clientY
  })
  function drop(e){
    const clicked=pointers.delete(e.pointerId)&&!disturbed&&clickOrigin
    if(!pointers.size){
      canvas.classList.remove('moving');clickOrigin=null
      if(env.tour?.active){
        env.tour.wake()
        return
      }
      if(clicked&&e.type==='pointerup'&&performance.now()-unlockTime>290){
        const hit=env.pickProp?.(e.clientX/canvas.clientWidth*2-1,1-e.clientY/canvas.clientHeight*2)
        if(hit&&env.onAim?.(hit))return
        clickable=e.pointerType==='mouse'
      }
    }
  }
  for(const ev of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(ev,drop)
  canvas.addEventListener('click',e=>{
    if(clickable){clickable=false;lock(e)}
  })
  canvas.addEventListener('wheel',e=>{
    if(modal()||reading||env.tour?.active)return
    e.preventDefault()
    scale=clamp(scale*Math.exp(clamp(e.deltaY,-92,92)*.00114),.54,1.41)
    shift(true)
  },{passive:false})
  window.addEventListener('keydown',e=>{
    if(env.tour?.active||e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||modal())return
    if(e.target.matches('input,textarea,[contenteditable=true]')||reading)return
    if(e.code==='Space'&&!locked()&&e.target.matches('button:focus-visible,a:focus-visible'))return
    if(e.key==='Escape'&&(locked()||pending)){e.preventDefault();release();return}
    if(e.code==='Enter'&&locked()){
      e.preventDefault()
      if(env.onAim?.())release()
      return
    }
    if(e.code==='KeyR'&&!e.repeat){e.preventDefault();home();return}
    if(!e.repeat&&press(e.code,true))e.preventDefault()
    else if(e.repeat&&/^(Space|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.code))e.preventDefault()
  })
  window.addEventListener('keyup',e=>press(e.code,false))
  window.addEventListener('blur',release)
  window.addEventListener('pagehide',release)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
  document.addEventListener('focusin',e=>{if(e.target.closest('dialog,input'))release()})
  return {
    update,project,press,steer,home,begin,lock,release,read,dismiss,visit:travel,
    resize(){frame=viewpoints(camera.aspect)},
    get mode(){return player.mode},
    get locked(){return locked()},
    get unlocking(){return locked()||performance.now()-unlockTime<260},
    get walking(){return !!player.mode},
    get place(){
      if(!player.mode)return key
      const local=player.location()
      if(local!=='wild')return local
      return key==='peaks'?'peaks':'home'
    },
    get busy(){return !!(route||reading)},get mist(){return wash},
    get reading(){return !!reading},get key(){return key},
    get opened(){return reading?.progress===1&&!reading.closing}
  }
}
