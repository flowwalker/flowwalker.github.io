import * as T from '../lib/three.module.min.js'
import {V,TAU,seed,fbm,matte,meshOf,grid,attachUniforms} from './base.mjs'

// 水墨画只铺在实际摊开的立体卷轴上，图案由笔划生成。
function scrollPainting(root){
  const w=1024,h=720,can=document.createElement('canvas')
  can.width=w;can.height=h
  const ctx=can.getContext('2d')
  const r=seed(58)
  for(let i=0;i<6;i++){
    const path=new Path2D()
    for(let x=0;x<=w;x++){
      const y=113+i*80+99*Math.sin(x*.006-i*1.43)+73*Math.sin(x*.013+.47*i)-143*(fbm(x*.024,i*2.09)-.47)
      if(x===0)path.moveTo(x,y)
      else path.lineTo(x,y)
      if(i>3 && r()<.054){
        ctx.fillStyle='rgba(55,49,42,.7)'
        const size=3+r()*20
        ctx.fillRect(x,y-size,1.6,size)
        for(let j=0;j<3;j++)ctx.fillRect(x-size*.24,y-size*(.38+.23*j),size*.455,1+r()*3)
      }
    }
    path.lineTo(w,h);path.lineTo(0,h);path.closePath()
    const wash=ctx.createLinearGradient(0,88+i*80,0,421+i*80)
    wash.addColorStop(0,'rgba(46,51,55,'+(.12+i*.117)+')')
    wash.addColorStop(1,'rgba(61,57,52,0)')
    ctx.fillStyle=wash;ctx.fill(path)
    ctx.strokeStyle='rgba(67,57,45,.34)';ctx.lineWidth=1.55;ctx.stroke(path)
  }
  ctx.fillStyle='#ab3925'
  ctx.beginPath();ctx.arc(713,173,43,0,TAU);ctx.fill()
  ctx.font='42px "Wind Kai",serif'
  ctx.fillStyle='#413832'
  Array.from('藏书阁').forEach((s,i)=>ctx.fillText(s,89,86+i*52))
  ctx.fillStyle='#94311f';ctx.fillRect(97,274,34,35)
  ctx.fillStyle='#eee0c2';ctx.font='23px serif';ctx.fillText('卷',102,299)
  const map=new T.CanvasTexture(can)
  map.colorSpace=T.SRGBColorSpace
  const painting=meshOf(root,new T.PlaneGeometry(.95,.698),matte(0xffffff,{map,transparent:true,depthWrite:false}))
  painting.position.set(-.337,1.041,-1.551)
  painting.rotation.x=-Math.PI/2
  return painting
}
function ribbon(root,sky,base,len,width,sign,phase){
  const g=grid(2,26,(s,t)=>({p:V((s-.5)*width*(.63+.37*t),-len*t,0)}))
  let shake=0
  const m=attachUniforms(matte(0xc82719,{side:T.DoubleSide}),'silk-flag',shader=>{
    shader.uniforms.breeze=sky.t
    shader.uniforms.dir={value:sign}
    shader.uniforms.speed={value:phase}
    shader.uniforms.widen={value:len}
    shader.uniforms.pulse={get value(){return shake}}
    shader.vertexShader='uniform float breeze,dir,speed,widen,pulse;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float s=uv.y, a=breeze*2.7+speed;
      float motion=sin(a*.83)-pulse*1.4;
      transformed.x+=s*widen*dir*(.45+.21*motion+.16*sin(s*7.-a));
      transformed.y+=s*widen*(.24+.185*sin(1.4*a)+.093*sin(a-s*6.)+.22*pulse);
      transformed.z+=s*widen*(.103*sin(a*1.25-s*6.)+.132);
    `)
  })
  meshOf(root,g,m).position.copy(base)
  return v=>{shake=v}
}
// 轴头、包边与卷芯共享一个原点，抬卷时正面对准镜头。横向位移和旋转完全在世界空间中发生。
export function mountScroll(env,root,study,soot){
  const center=V(-.337,1.041,-1.551)
  const roll=new T.Group()
  roll.name='藏书阁 · 展卷'
  root.add(roll)
  roll.position.copy(center)
  const meshes=[study.parchment,study.roll_gold,study.roll_bronze,study.roll_azurite,study.roll_inlay]
  if(env.canvas)meshes.push(scrollPainting(root))
  for(const m of meshes){
    if(!m)continue
    roll.add(m)
    m.position.sub(center)
  }
  env.effects.lift=k=>{
    roll.position.copy(center)
    roll.position.y+=.398*k
    roll.position.z+=.129*k
    roll.rotation.x=.351*k
  }
  // 精确选取实体表面，尤其是近距离斜看卷纸时。柱子、桌板和石壁可遮挡射线。
  const targets=new Map()
  for(const m of meshes)if(m)targets.set(m,'scroll')
  for(const m of soot.children)targets.set(m,'cat')
  const items={lamp:['light'],sphere:['orbit'],chime:['bell'],books:['books','binding','paper'],tea:['tea','celadon','clay']}
  for(const [id,names] of Object.entries(items))for(const name of names)if(study[name])targets.set(study[name],id)
  const objects=[...targets.keys()],ray=new T.Raycaster(),screen=new T.Vector2()
  ray.near=.045;ray.far=7.3
  env.pickProp=(x=0,y=0)=>{
    if(env.camera.position.distanceToSquared(env.anchors.scroll)>67)return null
    ray.setFromCamera(screen.set(x,y),env.camera)
    const hit=ray.intersectObjects(objects,false)[0]
    if(!hit||env.space&&!env.space.visible(env.camera.position,hit.point,.078))return null
    return targets.get(hit.object)
  }
}
export function decorate(env,root,{house,study,soot}){
  const orbit=study.orbit
  orbit.geometry.translate(-1.337,-1.588,1.81)
  orbit.position.set(1.337,1.588,-1.81)
  const bell=study.bell
  bell.geometry.translate(-1.207,-2.789,1.6)
  bell.position.set(1.207,2.789,-1.6)
  const sway=ribbon(root,env.sky,V(1.207,2.473,-1.6),.411,.047,-1,1.41)
  for(const s of [-1,1])for(const z of [3.97,-3.97]){
    ribbon(root,env.sky,V(3.94*s,2.477,z),1.142,.146,-1,z*.57)
    ribbon(root,env.sky,V(3.94*s,2.477,z-.057),1.43,.086,-1,z*.57+.52)
  }
  let pet=-99,toll=-99,pour=-99
  env.effects.cat=()=>{pet=env.sky.t.value}
  env.effects.chime=()=>{toll=env.sky.t.value}
  env.effects.tea=()=>{pour=env.sky.t.value}
  const texture=new T.CanvasTexture((()=>{
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=96
    const ctx=canvas.getContext('2d')
    const grad=ctx.createRadialGradient(48,48,0,48,48,46)
    grad.addColorStop(0,'rgba(255,251,237,.61)');grad.addColorStop(1,'rgba(255,251,234,0)')
    ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
    return canvas
  })())
  const steam=Array.from({length:19},()=>{
    const p=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}))
    root.add(p);return p
  })
  env.ticks.push(({time,camera})=>{
    orbit.rotation.y=time*.197
    orbit.rotation.z=Math.sin(time*.31)*.23
    soot.scale.y=1+Math.sin(time*2.64)*.029+Math.exp(-(time-pet)*1.79)*.16
    soot.rotation.z=Math.sin(time*1.32)*.006+.062*Math.exp(-(time-pet)*1.55)
    const ring=Math.exp(-1.24*(time-toll))*Math.sin((time-toll)*15.)
    bell.rotation.z=.053*Math.sin(time*2.45)+ring*.73
    sway(ring)
    const visible=camera.position.distanceToSquared(root.position)<85
    steam.forEach((p,i)=>{
      p.visible=visible
      if(!visible)return
      const k=(i/steam.length+time*.427)%1
      p.position.set(.588+k*(.049*Math.sin(k*9.-time*1.4)+.05),1.261+k*.439,-1.258+Math.cos(i*2.03+time)*.027)
      p.scale.setScalar(.029+k*.14)
      p.material.opacity=Math.sin(k*3.14)*(.238+Math.exp(-(time-pour)*1.6)*.34)
    })
  })
}

