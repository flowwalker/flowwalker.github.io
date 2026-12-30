import * as T from '../lib/three.module.min.js'
import {V,clamp,lerp,smoothstep} from './base.mjs'
import {bridgeAt} from './terrain.mjs'

// 单位为米、秒、小时。每段独立设置滑轨、注视点和焦距，竖屏时收拢主体。
// 片头、片尾的云雾只隐藏换机位的瞬间。亭内从日落到月升一直不切镜。
function scene(name,seconds,clock,fov,eye,aim,portrait){
  const path=points=>new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal')
  return {name,seconds,clock,fov,eye:path(eye),aim:path(aim),portrait:portrait?path(portrait):null}
}
const bridge=t=>bridgeAt(t).add(V(0,2.05+.6*(1-t),0)).toArray()
export const chapters=[
  scene('云开见山',13,[16.63,16.79,16.99],[51,61],
    [[0,10.46,25.53],[-2.6,12.13,21.8],[-3.4,13.28,16.2],[-.82,12.52,10.88],[2.5,10.43,8.24]],
    [[0,7.56,-5],[.26,6.93,-7],[1.78,6.46,-6.22],[5,7.55,-2.24],[7.96,8.1,-.71]],
    [[7.247,9.18,-5],[6.5,8.51,-3],[6,8.46,-2.25],[7.4,8.42,-2],[8,8.32,-.94]]),
  scene('檐下日月',39,[16.99,17.44,17.92,18.76,19.64,20.26,21.18],[57,53],
    [[7.41,7.95,1.34],[7.64,8.02,.92],[7.96,8.03,.55],[8.22,8.08,.26],[8.44,8.13,-.14],[8.63,8.12,-.58]],
    [[9.12,8.06,-10],[8.36,8.28,-10],[7.96,8.56,-10],[7.58,8.8,-10],[8.66,9.18,-10],[9.65,9.41,-10]]),
  scene('灯照松间',15,[21.18,21.43,21.79],[54,63],
    [[1.65,7.91,8.39],[-1.74,9.83,7.56],[-4.74,12.97,5.21],[-6.61,16.39,.39],[-6.95,19.7,-5.1]],
    [[8,8.55,0],[8,8.37,0],[7.3,8.36,0],[5.4,7.8,0],[3.19,6.71,-.4]],
    [[8,8.41,.01],[8,8.36,0],[8,8.43,0],[7.97,8.68,0],[7.17,8.87,0]]),
  scene('星河渡岭',15,[21.79,22.68,23.57],[65,70],
    [[-6.8,21.8,6.76],[-19.47,24.8,-6.67],[-32.12,27.71,-25.66],[-40.6,29.24,-47.56]],
    [[2,12.5,-41],[5,22.7,-55],[6.68,37.92,-72],[11,52.7,-89]]),
  scene('飞瀑生烟',14,[6.32,6.92,8.25],[68,60],
    [[-15.79,-7.08,-4.47],[-14.62,-6.39,-3.51],[-12.1,-3.91,-3.81],[-10.77,.43,-4.66],[-10.81,5.41,-5.74],[-12.1,8.96,-6.32]],
    [[-13.25,-5.74,-8.7],[-13.25,-2.12,-8.95],[-13.25,.29,-9.47],[-13.25,2.33,-10.1],[-14.88,4.19,-11.3],[-17.59,5.81,-17.38]],
    [[-13.25,-4.52,-8.7],[-13.25,-2.76,-8.95],[-13.25,-.38,-9.47],[-13.25,1.73,-10.1],[-13.73,3.7,-10.58],[-17.59,5.81,-17.38]]),
  scene('踏桥归亭',14,[13.56,15.78,16.63],[65,58],
    [bridge(.945),bridge(.79),bridge(.56),bridge(.31),bridge(.095),[3.26,8.72,1.24],[5.48,8.53,2.28]],
    [bridge(.63),bridge(.42),[1.8,6.91,-.41],[4.97,8.32,.5],[7.38,8.31,.07],[8,8.3,-.47],[8,8.14,-1.65]])
]
export const duration=chapters.reduce((sum,c)=>{c.at=sum;return sum+c.seconds},0)
export function chapterAt(seconds){
  return chapters.findIndex((c,i)=>seconds<c.at+c.seconds||i===chapters.length-1)
}
function clockAt(samples,t){
  // 单调的三次插值，避免太阳在关键帧处变速或倒退。
  const x=t*(samples.length-1),i=Math.min(Math.floor(x),samples.length-2)
  const a=samples[i],b=samples[i+1],r=x-i
  const va=i?(b-samples[i-1])*.5:b-a
  const vb=i+2<samples.length?(samples[i+2]-a)*.5:b-a
  return a+(b-a)*r*r*(3-2*r)+r*(1-r)*(va*(1-r)-vb*r)
}
const gaze=V(),other=V()
export function sample(seconds,camera){
  const index=chapterAt(seconds)
  const c=chapters[index],local=clamp(seconds-c.at,0,c.seconds)
  const t=local/c.seconds,k=.33*t+.67*t*t*(3-2*t)
  const tall=1-smoothstep(camera.aspect,.53,1.58)
  c.eye.getPointAt(k,camera.position)
  c.aim.getPointAt(k,gaze)
  if(c.portrait)gaze.lerp(c.portrait.getPointAt(k,other),tall)
  if(index===0){
    camera.position.y+=.54*tall*(1-k)
    camera.position.z+=6.23*tall*(1-k)
  }
  camera.lookAt(gaze)
  const vfov=lerp(c.fov[0],c.fov[1],k)+tall*(index===1?17:14)
  // 超宽屏也保留可用的水平视野，上限避免两侧柱子过分拉长。
  camera.fov=clamp(Math.min(vfov,360/Math.PI*Math.atan(1.64/camera.aspect)),36,84)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const mist=1-smoothstep(Math.min(local,c.seconds-local),.09,1.24)
  return {index,hour:clockAt(c.clock,t),mist}
}
