import * as T from '../lib/three.module.min.js'
import {veil} from './clouds.mjs'
import {groundCover,summitWoods} from './grove.mjs'
import {V,C,seed,TAU,lerp,matte,surface,meshOf,attachUniforms,Batch,flatten,geometry} from './base.mjs'

const palettes={
  spring:[0xcdeda0,0xffc7c3,0xffddd1,0xef95a0,0xaecc62],
  summer:[0x80a350,0x8eb857,0x488043,0x86c366,0xbdd56b],
  autumn:[0xef6a23,0xf5a735,0xba351d,0xe43419,0xd85713],
  winter:[0xadb4b7,0xc8d6df,0xf9f4ea,0xd2c5b3,0xbed4df]
}
function foliage(env,texture){
  const mat=matte(0xffffff,{map:env.art.maps[texture],side:T.DoubleSide,alphaTest:.32})
  return attachUniforms(mat,'foliage-motion',shader=>{
    shader.uniforms.gust=env.sky.t
    shader.uniforms.ice=env.sky.snow
    shader.vertexShader='uniform float gust;varying vec3 vLeaf;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 wp=instanceMatrix*vec4(transformed,1.);
      float movement=sin(gust*1.34+wp.x*.73+wp.z*.36)+.38*sin(wp.y*3.6+gust*2.63);
      wp.x+=movement*(uv.y*.025+.013);
      wp.z+=cos(wp.y+gust*1.58)*uv.y*.031;
      vLeaf=(modelMatrix*wp).xyz;
      vec4 mvPosition=modelViewMatrix*wp;
      gl_Position=projectionMatrix*mvPosition;
    `)
    shader.fragmentShader='uniform float ice;varying vec3 vLeaf;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 leaf=texture2D(map,vMapUv);
      diffuseColor*=vec4(vec3(.33+leaf.g*2.68),leaf.a);
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.744,.814),.62*ice*smoothstep(.23,.89,vMapUv.y));
    `).replace('#include <opaque_fragment>',`
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=diffuseColor.rgb*(.123+.212*rim*rim);
      #include <opaque_fragment>
    `)
    veil(shader,env.sky,'vLeaf')
  })
}
export function buildForest(env,{trees,grass,hillside,summits}){
  const {scene,art,sky}=env
  const random=seed(10423),root=new T.Group()
  root.name='山林 · 近树、远木、草叶';scene.add(root)
  const parts={}
  art.models.trees.traverse(m=>{if(m.isMesh)parts[m.material.name]=flatten(m)})
  const bark=surface(env,'knotted_pine_bark',.559,.69,true)
  const ash=foliage(env,'ash'),pine=foliage(env,'pine')
  const colors={}
  Object.entries(palettes).forEach(([season,c])=>{colors[season]=c.map(C)})
  let lastSeason='',elapsed=3
  const changeable=[]
  for(const type of ['maple','bush','fir','grove','cedar']){
    const evergreen=type==='fir'||type==='cedar'
    const trunk=new Batch(root,parts[type+'_stem'],bark,type!=='bush')
    const canopy=new Batch(root,parts[type+'_crown'],evergreen?pine:ash,type==='maple'||type==='fir')
    const variations=[]
    for(const tree of trees.filter(t=>t.type===type)){
      const {size,p,lean,yaw,tint}=tree
      const rotation=new T.Euler(0,yaw,lean,'ZYX')
      const q=V(size*(type==='cedar'?.95:1.09),size,size)
      const variant=Math.floor(random()*5),strength=tint*(.66+random()*.39)
      const permanent=evergreen||type==='bush'&&variant<3||type==='grove'&&variant<2
      const c=permanent?C(evergreen?0x456748:0x70853c):colors.autumn[variant].clone()
      canopy.add(p,q,c.multiplyScalar(strength),rotation)
      trunk.add(p,q,0x6f5740,rotation)
      variations.push(permanent?null:{variant,strength,prior:c.clone()})
    }
    trunk.patches()
    for(const {mesh,ids} of canopy.patches()){
      if(!evergreen)changeable.push({mesh,variations:ids.map(i=>variations[i])})
    }
  }
  const tmp=C(0)
  env.ticks.push(({season,dt,instant})=>{
    if(season!==lastSeason){
      for(const {mesh,variations} of changeable)variations.forEach((v,i)=>{if(v)mesh.getColorAt(i,v.prior)})
      elapsed=0;lastSeason=season
    }
    if(elapsed>=1)return
    elapsed=instant?1:Math.min(1,elapsed+dt*1.15)
    for(const {mesh,variations} of changeable){
      variations.forEach((v,i)=>{
        if(!v)return
        tmp.copy(colors[season][v.variant]).multiplyScalar(v.strength)
        mesh.setColorAt(i,tmp.lerp(v.prior,1-elapsed))
      })
      mesh.instanceColor.needsUpdate=true
    }
  })
  summitWoods(env,root,summits)
  groundCover(env,root,hillside)
  // 迎客松。粗枝截面沿空间曲线收细，末端分层铺展松针。
  const needle=new Batch(root,new T.PlaneGeometry(1,1),pine,true)
  const branches=surface(env,'knotted_pine_bark',.68,.76,true)
  branches.color.set(0x614636)
  function bough(pts,start,end,n=15,sides=8){
    const curve=new T.CatmullRomCurve3(pts)
    const g=new T.TubeGeometry(curve,n,1,sides,false)
    const pos=g.attributes.position,q=V()
    for(let i=0;i<=n;i++){
      const p=curve.getPointAt(i/n)
      for(let j=0;j<=sides;j++){
        const k=i*(sides+1)+j
        const r=lerp(start,end,i/n)*(.9+random()*.225)
        q.fromBufferAttribute(pos,k).sub(p).multiplyScalar(r).add(p)
        pos.setXYZ(k,q.x,q.y,q.z)
      }
    }
    g.computeVertexNormals()
    return meshOf(root,g,branches,true)
  }
  function tuft(p,r){
    for(let i=0;i<(env.small?32:52);i++){
      const a=random()*TAU,b=random()*.77+.217
      const q=p.clone().add(V(r*b*Math.sin(a),r*(.5-b)*.31,r*b*Math.cos(a)*.83))
      const c=C(0x223b29).lerp(C(0x707e42),random()).multiplyScalar(.8+.48*b)
      needle.add(q,V(.62+random()*.35,.52+random()*.42,1).multiplyScalar(r*.96),c,new T.Euler((random()-.5)*1.86,a,(random()-.5)*1.72,'YXZ'))
    }
  }
  function pineTree(origin,scale,sign){
    const p=(x,y,z)=>V(x*sign,y,z).multiplyScalar(scale).add(origin)
    const line=(a,b,c,d,e=.15,f=.046)=>bough([a,b,c,d],e*scale,f*scale,10)
    bough([p(0,0,0),p(.11,1.18,-.037),p(.34,2.24,.31),p(-.44,3.36,-.11),p(-.26,4.36,-.6),p(-1.23,5.73,-.86),p(-.87,6.52,-.72),p(-1.36,7.4,-.61),p(-2.69,7.82,-.16)],.455*scale,.107*scale,32,12)
    for(const [sx,sy,sz,x,y,z] of [[.28,2.21,.25,-2.36,3.16,.7],[-.33,3.56,-.22,1.83,5.13,.38],[-.28,4.34,-.62,-3.15,4.91,-1.48],[-1.1,5.81,-.81,-2.56,6.37,-.67],[-1.21,7.2,-.6,.26,8.71,-.1],[-2.43,7.71,-.13,-4.53,7.16,-.13]]){
      const src=p(sx,sy,sz),tip=p(x,y,z)
      line(src,p((sx+x)*.5,sy+.32,sz-.23),p(x*.91,y-.52,z+.04),tip,.137,.046)
      for(let i=0;i<6;i++){
        const a=i*2.54,q=tip.clone().addScaledVector(V(Math.sin(a)*(.43+random()),random()*.45,Math.cos(a)*1.15),scale)
        const start=src.clone().lerp(tip,.87)
        line(start,start.clone().lerp(q,.61).add(V(0,-.23*scale,.13*scale)),q.clone().add(V(0,-.204*scale,0)),q,.046,.011)
        tuft(q,(.48+random()*.466)*scale)
      }
    }
  }
  pineTree(V(11.97,5.68,10.96),1.23,1)
  pineTree(V(-17.41,3.41,-12.89),.66,-1)
  pineTree(V(-8.46,-8.59,-7.26),.46,1)
  needle.flush()
  // 镜头近处的芒草，叶尖受风。
  const pos=[],idx=[],rgb=[],uv=[]
  for(const {p,n,h} of grass)for(let j=0;j<n;j++){
    const a=random()*TAU,c=Math.cos(a),s=Math.sin(a),r=h*(.36+random())
    const k=pos.length/3
    const col=C(0x596038).lerp(C(0xc39146),random())
    for(let i=0;i<3;i++){
      const width=i===2?0:.023, elevation=i===2?r:.006
      const len=i===2?r*.76:.114
      pos.push(p.x+c*len+s*width*(i?-1:1),p.y+elevation,p.z+s*len-c*width*(i?-1:1))
      const w=i===2?1.42:.84
      rgb.push(col.r*w,col.g*w,col.b*w)
      uv.push(i*.5,i===2?1:0)
    }
    idx.push(k,k+1,k+2)
  }
  const straw=attachUniforms(matte(0xffffff,{side:T.DoubleSide,vertexColors:true}),'grass',shader=>{
    shader.uniforms.gust=sky.t
    shader.vertexShader='uniform float gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=uv.y*.077*sin(gust*1.91+position.z*2.+position.x);
    `)
  })
  meshOf(root,geometry(pos,idx,rgb,uv),straw)
}

