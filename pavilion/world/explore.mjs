import * as T from '../lib/three.module.min.js'
import {V,clamp,lerp} from './base.mjs'

const eyeHeight=1.658
const codes={
  KeyW:'forward',KeyA:'left',KeyS:'back',KeyD:'right',
  ArrowUp:'forward',ArrowLeft:'left',ArrowDown:'back',ArrowRight:'right',
  ShiftLeft:'shift',ShiftRight:'shift',Space:'rise',
  KeyQ:'turnLeft',KeyE:'turnRight',KeyI:'up',KeyK:'down',KeyF:'flight'
}
const offsets=[[.124,0],[-.124,0],[0,.124],[0,-.124]]
const limitLow=V(-187,-9.61,-231),limitHigh=V(184,143,153)
const direction=new T.Euler(0,0,0,'YXZ')

// 相机朝向只由鼠标和视角按键控制。站在斜坡、跨过台阶都不会改变视线。
export function explorer(env){
  const keys=new Map(),eye=V(),vel=V(),target=V(),side=V(),old=V()
  let mode='',yaw=0,pitch=0,grounded=false,phase=0,stepLag=0,lens=62,boost=false
  let stickX=0,stickForward=0
  let grace=0,jumpQueue=0,lastSpace=-1,lastW=-1
  let approach=0,entryY=0,entryZ=0
  const touch=()=>typeof matchMedia==='function'?matchMedia('(max-width:680px),(pointer:coarse)').matches:env.small
  const is=key=>{for(const k of keys.values())if(k.action===key)return true;return false}
  const axis=(a,b)=>Number(is(a))-Number(is(b))
  function stop(){
    keys.clear()
    stickX=stickForward=0
    vel.set(0,0,0)
    boost=false;lastSpace=lastW=-1;jumpQueue=0;grace=0
  }
  function change(next,announce=true){
    if(next===mode)return
    if(approach>0&&next==='fly')eye.copy(env.camera.position)
    approach=0
    mode=next
    grounded=false;stepLag=0;grace=0;jumpQueue=0
    if(next==='walk'&&env.space){
      const base=env.space.ground(eye.x,eye.y+.052,eye.z,eyeHeight+.072)
      if(Number.isFinite(base))eye.y=Math.max(eye.y,base+eyeHeight)
    }
    vel.set(0,0,0)
    env.onTrail?.(mode)
    if(!announce)return
    if(touch()){
      env.message?.(mode==='fly'?'飞行　右侧按键升降，推摇杆前行':'步行　轻推慢行，推远加速')
      return
    }
    if(mode==='fly')env.message?.('飞行　空格升高 · Shift 降低 · F 落地')
    if(mode==='walk')env.message?.('步行　空格跳跃 · Shift 快走 · F 飞行')
  }
  function begin(camera,key,prefer=''){
    if(mode){
      if(prefer)change(prefer)
      return
    }
    direction.setFromQuaternion(camera.quaternion,'YXZ')
    yaw=direction.y
    pitch=direction.x
    lens=camera.fov
    eye.copy(camera.position)
    const aerial=key!=='home'&&(['peaks','ridge','stars'].includes(key)||eye.y>13||eye.z>28)
    change(prefer||(aerial?'fly':'walk'))
    // 山门开场是悬空全景。首次步行平稳落在台阶上，鼠标朝向和水平输入始终有效。
    if(mode==='walk'&&key==='home'&&eye.z>24.85&&eye.y>7.62){
      entryY=eye.y-(.46+eyeHeight)
      entryZ=eye.z-25.53
      eye.z=25.53;eye.y=.46+eyeHeight
      approach=1
    }
  }
  function input(code,on,camera,key,now=performance.now()*.001){
    const action=codes[code]
    if(!action)return false
    if(!on){
      const k=keys.get(code)
      if(k)k.down=false
      if(!mode)keys.delete(code)
      if(action==='forward')boost=false
      return true
    }
    if(keys.get(code)?.down)return true
    if(!mode&&action==='shift'){
      keys.set(code,{action,down:true,elapsed:1})
      return false
    }
    if(action==='flight'){
      begin(camera,key,mode==='fly'?'walk':'fly')
      keys.set(code,{action,down:true,elapsed:1})
      return true
    }
    begin(camera,key)
    keys.set(code,{action,down:true,elapsed:0})
    if(action==='rise'){
      if(lastSpace>=0&&now-lastSpace<.323){
        change(mode==='fly'?'walk':'fly')
        lastSpace=-1
      }else{
        lastSpace=now
        if(mode==='walk')jumpQueue=.152
      }
    }
    if(action==='forward'){
      if(lastW>=0&&now-lastW<.316)boost=true
      lastW=now
    }
    return true
  }
  const floorY=(p,step,depth,feet=true)=>{
    const y=p.y-eyeHeight+step
    const {ground}=env.space
    let level=ground(p.x,y,p.z,depth+step)
    if(feet)for(const [x,z] of offsets){
      const h=ground(p.x+x,y,p.z+z,depth+step)
      if(h>level)level=h
    }
    return level
  }
  function walk(dt){
    const {space}=env
    const beforeY=eye.y
    const jumping=jumpQueue>0&&(grounded||grace>0)
    if(jumping){
      vel.y=5.29
      grounded=false
      grace=jumpQueue=0
    }
    jumpQueue-=dt
    grace-=dt
    // 胶囊平移先于垂直解算。栏杆会阻断横向运动，沿着栏杆的速度仍然保留。
    eye.x+=vel.x*dt
    eye.z+=vel.z*dt
    space.resolve(eye)
    let foot=eye.y-eyeHeight
    const level=floorY(eye,grounded?.351:.082,grounded?.407:.53,true)
    if(vel.y<=0&&level>=foot-(grounded?.36:.036)){
      eye.y=level+eyeHeight
      vel.y=0
      grounded=true;grace=.082
      stepLag+=beforeY-eye.y
    }else{
      grounded=false
      vel.y=Math.max(-21.8,vel.y-15.61*dt)
      eye.y+=vel.y*dt
      if(vel.y<=0&&level>=eye.y-eyeHeight){
        eye.y=level+eyeHeight
        vel.y=0
        grounded=true;grace=.082
      }
    }
    const goalY=eye.y
    if(space.resolve(eye)&&eye.y<goalY-.001&&vel.y>0)vel.y=0
    if(!grounded&&eye.y< -8.146&&vel.y<0){
      change('fly',false)
      env.message?.(touch()?'已在云上悬停，点右侧上升':'已在云上悬停，按空格升高')
    }
    stepLag=clamp(stepLag,-.22,.22)*Math.exp(-dt*15.875)
    const speed=Math.hypot(eye.x-old.x,eye.z-old.z)
    if(grounded)phase+=speed*4.91
  }
  function advance(dt){
    old.copy(eye)
    const air=mode==='fly'
    const forward=axis('forward','back')+stickForward,lateral=axis('right','left')+stickX
    yaw+=axis('turnLeft','turnRight')*dt*1.629
    pitch=clamp(pitch+axis('up','down')*dt*1.301,-1.549,1.549)
    const angle=air?pitch:0
    const c=Math.cos(yaw),s=Math.sin(yaw),t=Math.cos(angle)
    target.set(-s*t,Math.sin(angle),-c*t).multiplyScalar(forward)
    target.addScaledVector(side.set(c,0,-s),lateral)
    if(air)target.y+=axis('rise','shift')
    const speed=air?(boost?28.61:10.41):boost||is('shift')?6.13:3.178
    if(target.lengthSq()>1)target.normalize()
    const push=Math.max(0,(Math.hypot(stickX,stickForward)-.8)*5)
    target.multiplyScalar(speed*(1+push*(air?.52:.48)))
    const response=1-Math.exp(-dt*(air?10.76:18.8))
    vel.x=lerp(vel.x,target.x,response)
    vel.z=lerp(vel.z,target.z,response)
    if(air){
      vel.y=lerp(vel.y,target.y,response)
      eye.addScaledVector(vel,dt)
      env.space.resolve(eye,true)
    }else walk(dt)
    eye.clamp(limitLow,limitHigh)
    if(!Number.isFinite(eye.lengthSq())){eye.copy(old);stop()}
    for(const [key,k] of keys){
      k.elapsed+=dt
      if(!k.down&&k.elapsed>=.092)keys.delete(key)
    }
  }
  function tick(camera,dt,still,zoom=1){
    if(!mode)return false
    if(env.space){
      const time=Math.min(dt,.099)
      const n=Math.max(1,Math.ceil(time*90),Math.ceil(time*vel.length()/.108))
      for(let i=0;i<n;i++)advance(time/n)
    }
    const moving=grounded&&!still?Math.min(1,Math.hypot(vel.x,vel.z)*.33):0
    camera.position.copy(eye)
    if(approach){
      approach=still?0:Math.max(0,approach-dt/.91)
      const s=approach*approach*(3-2*approach)
      camera.position.y+=entryY*s
      camera.position.z+=entryZ*s
    }
    camera.position.y+=stepLag+moving*.017*Math.sin(phase)
    camera.rotation.set(pitch,yaw,0,'YXZ')
    const fov=(mode==='fly'?65.5:63.2)+(boost?4.2:0)
    lens=lerp(lens,fov,still?1:1-Math.exp(-dt*4.89))
    camera.fov=clamp(lens*zoom,21,93)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return true
  }
  function look(dx,dy){
    yaw-=dx
    pitch=clamp(pitch-dy,-1.549,1.549)
  }
  function reset(){
    stop()
    change('',false)
  }
  function location(){
    if(eye.distanceToSquared(env.anchors.books)<28&&eye.y>6.21&&eye.y<10.37)return 'study'
    if(eye.distanceToSquared(env.anchors.falls)<82&&eye.y<4.88)return 'falls'
    if(eye.distanceToSquared(env.anchors.peaks)<78)return 'bridge'
    return 'wild'
  }
  function steer(x,forward){
    stickX=x
    stickForward=forward
  }
  return {begin,reset,stop,look,input,tick,location,steer,
    get mode(){return mode},get grounded(){return grounded},
    get moving(){return stickX!==0||stickForward!==0||keys.size>0||vel.lengthSq()>.001||!grounded&&mode==='walk'}
  }
}
