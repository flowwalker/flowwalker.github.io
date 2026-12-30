import * as T from '../lib/three.module.min.js'
import {V,C,TAU,seed,lerp,noise,geometry,meshOf,matte,Batch,attachUniforms} from './base.mjs'
import {veil} from './clouds.mjs'
import {stair,sideAt} from './terrain.mjs'

// 远山松林的层层侧枝与树梢都使用三维轮廓。随山脊的凹凸成簇分布。
export function summitWoods(env,root,points){
  const rand=seed(1821)
  const xyz=[],faces=[],rgb=[]
  function triangle(a,b,c,col){
    const n=xyz.length/3
    faces.push(n,n+1,n+2)
    for(const p of [a,b,c]){xyz.push(...p);rgb.push(col.r,col.g,col.b)}
  }
  for(let i=0;i<4;i++){
    const a=i*TAU/4
    triangle([.018*Math.cos(a),0,.018*Math.sin(a)],[.018*Math.cos(a+1.57),0,.018*Math.sin(a+1.57)],[0,1,0],C(0x574435))
  }
  for(let i=0;i<21;i++){
    const t=i/21
    const a=i*2.4+.03, h=.22+.71*t
    const long=(.107+.137*rand())*(1.-.64*t)
    const tip=[long*Math.cos(a),h-.042,long*Math.sin(a)]
    const edge=b=>[long*.72*Math.cos(a+b),h+(rand()-.5)*.106,long*.72*Math.sin(a+b)]
    const col=C(0x233935).lerp(C(0x7e8a5a),.29*t+.35*rand())
    const mid=[0,h+.078,0]
    triangle(mid,edge(-.735),tip,col)
    triangle(mid,tip,edge(.668),col)
    triangle(mid,[0,h-.04,0],tip,col.clone().multiplyScalar(.67))
  }
  const mat=attachUniforms(matte(0xffffff,{vertexColors:true,side:T.DoubleSide}),'needles-in-cloud',shader=>{
    shader.uniforms.snow=env.sky.snow
    shader.vertexShader='varying vec3 vSpruce;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vSpruce=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    `)
    shader.fragmentShader='varying vec3 vSpruce;\n'+shader.fragmentShader
    veil(shader,env.sky,'vSpruce')
    shader.fragmentShader='uniform float snow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.65,.71),snow*min(1.,diffuseColor.g*6.));
    `)
  })
  const b=new Batch(root,geometry(xyz,faces,rgb),mat,false,false)
  for(let i=0;i<points.length;i++){
    if(env.small&&i%3===0)continue
    const {p,size,lean,angle}=points[i]
    b.add(p,V(size*(1+rand()*.37),size,size),C(0xe1f0fd).multiplyScalar(.71+.42*rand()),new T.Euler(0,angle,lean,'YXZ'))
  }
  b.patches(64)
}

// 石阶旁的长草、疏花与残叶都在坡面上扎根。叶尖弯曲，叶基固定。
export function groundCover(env,root,hillside){
  const rand=seed(841)
  const xyz=[],rgb=[],indices=[],uv=[]
  const {cos,sin}=Math
  const vertex=(v,c,h)=>{
    xyz.push(v.x,v.y,v.z);rgb.push(c.r,c.g,c.b);uv.push(0,h)
  }
  const grass=(p,height,colour,count)=>{
    for(let j=0;j<count;j++){
      const a=rand()*TAU,l=height*(.29+.8*rand())
      const origin=p.clone().add(V((rand()-.5)*.18,-.043,(rand()-.5)*.18))
      const width=.009+.012*rand()
      const blade=V(width*cos(a),0,width*sin(a))
      const bow=V(-sin(a),0,cos(a))
      const tip=origin.clone().addScaledVector(bow,l*(.28+.99*rand()))
      tip.y+=l*(.51+.62*rand())
      const mid=origin.clone().lerp(tip,.4)
      mid.y+=l*(.25+.19*rand())
      const n=xyz.length/3
      const c=colour.clone().multiplyScalar(.74+.476*rand())
      for(const sign of [-1,1])vertex(origin.clone().addScaledVector(blade,sign),c.clone().multiplyScalar(.417),0)
      for(const sign of [-1,1])vertex(mid.clone().addScaledVector(blade,sign*.78),c,.42)
      vertex(tip,c.clone().multiplyScalar(1.42),1)
      indices.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4)
    }
  }
  for(let i=0;i<(env.small?656:1370);i++){
    const t=rand()*.986
    const east=rand()<.76
    const w=east?.142+.556*(rand()**1.5):-.23-.169*rand()
    const p=hillside(.5+.5*w,t).p
    if(p.y<-.39)continue
    const lump=noise(p.x*.695,p.z*.613)
    if(lump<.24)continue
    const c=C(0x4b632f).lerp(C(0xb49c4e),.66*lump+.19*rand())
    grass(p,.132+.379*lump*rand(),c,5+Math.floor(rand()*5))
  }
  const grassMaterial=attachUniforms(matte(0xffffff,{vertexColors:true,side:T.DoubleSide}),'understory',shader=>{
    shader.uniforms.gust=env.sky.t
    shader.uniforms.frost=env.sky.snow
    shader.vertexShader='uniform float gust;uniform float frost;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float breeze=sin(gust*1.54+position.z*.97+position.x*1.24)+.38*sin(gust*3.35+position.x*2.17);
      transformed.x+=uv.y*uv.y*.037*breeze;
      transformed.y-=uv.y*.087*frost;
    `)
    shader.fragmentShader='uniform float frost;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.783,.844),.83*frost);
    `)
  })
  const herbs=meshOf(root,geometry(xyz,indices,rgb,uv),grassMaterial)
  herbs.name='石阶旁的芒草'
  const leafShape=[0,.055,0,.025,.016,.009,.084,.03,.002,.066,-.009,.014,.117,-.024,.001,.052,-.037,.009,.061,-.072,0,.0,-.031,.012,-.061,-.072,0,-.052,-.037,.011,-.117,-.024,.003,-.066,-.009,.013,-.084,.03,0,-.025,.016,.012,0,.098,.004]
  const coords=[]
  for(let i=0;i<leafShape.length;i+=3)coords.push(leafShape[i],leafShape[i+2],-leafShape[i+1])
  const fan=[]
  for(let i=1;i<14;i++)fan.push(0,i,i+1)
  const leaves=new Batch(root,geometry(coords,fan),matte(0xffffff,{side:T.DoubleSide}),false,true)
  const copper=[0xae4a1d,0x972514,0xd17719,0xbc6032,0xc5984a]
  for(let i=0;i<355;i++){
    const t=Math.floor(38*rand())/38
    const n=stair(t)
    const offset=(i%2?1:-1)*lerp(.084,1.217,1-rand()**3)
    n.addScaledVector(sideAt(t),offset)
    n.add(V(0,.004+rand()*.005,(rand()-.5)*.34))
    leaves.add(n,.237+.49*rand(),copper[i%5],rand()*TAU)
  }
  const fallen=leaves.flush()
  env.ticks.push(({season})=>{fallen.visible=season==='autumn'})
}
