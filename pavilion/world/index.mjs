import * as T from '../lib/three.module.min.js'
import {loadArt,lerp} from './base.mjs'
import {setupOptics} from './optics.mjs'
import {buildSky} from './sky.mjs'
import {buildLife} from './life.mjs'
import {buildScans} from './scans.mjs'
import {buildWater} from './water.mjs'
import {buildLand} from './terrain.mjs'
import {buildForest} from './forest.mjs'
import {buildArchitecture} from './architecture.mjs'
import {prepareSpace} from './collision.mjs'
import {cameraRig} from './camera.mjs'

export async function createWorld(canvas,options){
  const small=matchMedia('(max-width:740px), (pointer:coarse)').matches
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(46,canvas.clientWidth/canvas.clientHeight,.044,1040)
  const art=await loadArt()
  const env={scene,renderer,camera,canvas,small,art,ticks:[],anchors:{},effects:{},onShift:options.onShift,onTrail:options.onTrail,onLock:options.onLock,onStop:options.onStop,tour:options.tour,onAim:options.onAim,message:options.message}
  env.sky=buildSky(env)
  const terrain=buildLand(env)
  buildArchitecture(env)
  buildScans(env,terrain)
  buildForest(env,terrain)
  buildWater(env)
  buildLife(env)
  prepareSpace(env,terrain).then(space=>{env.space=space}).catch(error=>{
    console.error('地形计算未能完成',error)
    options.message?.('山路暂未载入，可使用游山菜单切换景点')
  })
  const render=setupOptics(env)
  const rig=cameraRig(env)
  let air=0,time=0,stamp=0,frameId=0,viewable=true,fresh=true,w=1,h=1,last=0,frames=0
  let budget=small?918000:1800000
  let captureRequest=null,previous=null,idle=false,photoRatio=0
  let lastCovered=0,slowFrames=0,fastFrames=0
  let available=true
  const stats=new URLSearchParams(location.search).has('stats')?document.createElement('output'):null
  if(stats){
    stats.style.cssText='position:fixed;top:78px;right:8px;z-index:20000;color:#ddd;background:#121c27b3;font:11px monospace;padding:5px;pointer-events:none'
    document.body.append(stats)
  }
  function resize(){
    const oldAspect=w/h
    w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight)
    renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(budget/(w*h)),2))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    if(Math.abs(w/h-oldAspect)>.0001)rig.resize()
    camera.updateProjectionMatrix()
    previous=null
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  rig.visit(options.scene||'home',true)
  function animate(now){
    if(document.hidden||!viewable||!available){frameId=0;return}
    frameId=requestAnimationFrame(animate)
    // 阅读时降低卷后景物的帧率。镜头开始合卷的第一帧就恢复刷新。
    const covered=rig.opened&&options.covered?.()&&!captureRequest
    if(covered&&now-lastCovered<110)return
    if(covered||lastCovered){
      lastCovered=covered?now:0
      frames=0;last=0
    }
    if(photoRatio){
      renderer.setPixelRatio(photoRatio)
      previous=null;photoRatio=0
    }
    const dt=stamp?Math.min(.12,(now-stamp)*.001):0
    stamp=now
    const settings=options.settings(dt,camera)
    const {hour,season,paused}=settings
    if(!paused)time+=dt
    if(!settings.cinematic)rig.update(dt,paused)
    // 减少动态效果时，在视角、日照和季节不变的帧跳过绘制。
    if(paused&&!fresh&&!captureRequest){
      const signature=[hour,season,rig.mist,rig.busy,rig.mode,rig.locked,camera.fov,...camera.matrixWorld.elements].join()
      if(previous===signature){idle=true;return}
      previous=signature
    }else previous=null
    if(idle){frames=0;last=0;idle=false}
    env.sky.update(hour,time,season,dt,paused||fresh)
    const high=rig.key==='peaks'&&camera.aspect<=1.05?1:0
    air=lerp(air,high,(fresh||paused)?1:1-Math.exp(-dt*2.81))
    scene.fog.density*=1-.59*air
    const tick={time,camera,dt,season,instant:paused||fresh,hour}
    for(const callback of env.ticks)callback(tick)
    if(captureRequest){
      // 只为留影渲染一帧高分辨率画面，漫游中的自适应分辨率不影响成片。
      const target=Math.min(2.5,Math.sqrt((small?1850000:3800000)/(w*h)),renderer.capabilities.maxTextureSize/Math.max(w,h))
      if(target>renderer.getPixelRatio()){
        photoRatio=renderer.getPixelRatio()
        renderer.setPixelRatio(target)
      }
    }
    const stats3d=render()
    if(captureRequest){
      const {resolve,reject}=captureRequest
      captureRequest=null
      // 在本帧呈现之后、缓冲区被清除之前取图，无需持续保留帧缓冲。
      try{canvas.toBlob(image=>image?resolve(image):reject(Error('留影失败')),'image/png')}
      catch(error){reject(error)}
    }
    fresh=false
    options.frame?.(rig,env,w,h)
    if(covered||photoRatio){frames=0;last=0;return}
    if(!last){last=now;frames=0;return}
    frames++
    if(now-last>1780){
      const fps=frames*1000/(now-last)
      if(stats)stats.textContent=Math.round(fps)+' fps · '+Math.round(stats3d.triangles/1000)+'k △ · '+stats3d.calls+' calls · '+canvas.width+'×'+canvas.height+' · '+camera.position.toArray().map(n=>n.toFixed(1)).join(',')
      const min=small?412000:632000,max=small?918000:1800000
      slowFrames=fps<32?slowFrames+1:0
      fastFrames=fps>53?fastFrames+1:0
      if((slowFrames>=2||fps<21)&&budget>min){
        budget=Math.max(min,budget*.78)
        resize();slowFrames=0
      }else if(fastFrames>=4&&budget<max){
        budget=Math.min(max,budget*1.23)
        resize();fastFrames=0
      }
      frames=0;last=now
    }
  }
  function resume(){
    if(!frameId&&!document.hidden&&viewable){stamp=0;last=0;frames=0;frameId=requestAnimationFrame(animate)}
  }
  document.addEventListener('visibilitychange',resume)
  const intersection=new IntersectionObserver(([entry])=>{
    viewable=entry.isIntersecting
    resume()
  })
  intersection.observe(canvas)
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    available=false;captureRequest?.reject(Error('图形上下文丢失'))
    captureRequest=null
    options.context?.(false)
  })
  canvas.addEventListener('webglcontextrestored',()=>{available=true;fresh=true;previous=null;renderer.shadowMap.needsUpdate=true;options.context?.(true);resume()})
  animate(performance.now())
  return {rig,
    effect(name){previous=null;env.effects[name]?.()},
    capture(){return new Promise((resolve,reject)=>{
      if(!viewable||captureRequest||document.hidden)return reject(Error('无法留影'))
      captureRequest={resolve,reject}
      resume()
    })}
  }
}
