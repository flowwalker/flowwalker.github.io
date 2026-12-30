import * as T from '../lib/three.module.min.js'
import {V,C,TAU,Batch,seed,flatten,attachUniforms} from './base.mjs'
import {river,stair,sideAt} from './terrain.mjs'

// 岩面、苔石、蕨与灌丛来自 Poly Haven CC0 扫描件，实例化前恢复原始 UV 和局部原点。
export function buildScans(env,terrain){
  const {scene,art,sky,small}=env
  const root=new T.Group();root.name='实测岩面与林下植被'
  scene.add(root)
  const rand=seed(1522)
  function scanned(name,normalScale,cast=true){
    const leaf=['fern','brush'].includes(name)
    const mat=new T.MeshStandardMaterial({
      side:T.DoubleSide,normalMap:art.maps[name+'_n'],normalScale:new T.Vector2(normalScale,normalScale),
      map:art.maps[name],roughness:leaf?.69:.879
    })
    mat.userData.solid=!leaf
    mat.userData.texture=name
    attachUniforms(mat,'scan-'+String(leaf),shader=>{
      shader.uniforms.frost=sky.snow
      shader.uniforms.clockWind=sky.t
      shader.vertexShader='uniform float clockWind;varying vec3 faceSlope;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        faceSlope=inverseTransformDirection(transformedNormal,viewMatrix);
        ${leaf?'transformed.x+=position.y*position.y*.121*sin(clockWind*2.1+instanceMatrix[3].x);':''}
      `)
      shader.fragmentShader='uniform float frost;varying vec3 faceSlope;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.81,.93),frost*smoothstep(.27,.86,faceSlope.y)*.94);
      `)
    })
    const list=[]
    art.models[name].traverse(m=>{
      if(!m.isMesh)return
      const g=flatten(m)
      g.computeBoundingBox()
      const b=g.boundingBox,origin=b.getCenter(V())
      if(leaf)origin.y=0
      g.translate(-origin.x,-origin.y,-origin.z)
      list.push(new Batch(root,g,mat,cast))
    })
    return list
  }
  const [granite]=scanned('granite',.93)
  const [ledge]=scanned('ledge',1.26)
  const moss=scanned('moss',1.09),fern=scanned('fern',.79,false),plants=scanned('brush',.87,false)
  const pigment=()=>C(0xdee9ff).multiplyScalar(.77+rand()*.53)
  const yaw=(a,pitch=0,roll=0)=>new T.Euler(pitch,a,roll,'YXZ')
  const addMoss=(p,w,h,d)=>{
    const j=Math.floor(rand()*moss.length)
    if(p.x<-16.18&&p.x>-19.75&&p.z<-1.21&&p.z>-5.82)p.y-=1.27
    moss[j].add(p,V(w,h,d),pigment(),yaw(rand()*TAU,(rand()-.5)*.58,(rand()-.5)*.47))
  }
  for(const {x,y,z,rx,rz,near,cut} of terrain.faces){
    // 三层错开的断面遮住崖顶边缘。瀑布正面留出水槽、桥端留出通路。
    const count=near?10:7
    for(let i=0;i<count;i++){
      const a=TAU*i/count,dx=Math.sin(a),dz=Math.cos(a)
      const height=4.55+rand()*9.1
      const width=rx*(.83+rand()*.275)
      const c=V(x+dx*rx*.859,y-height*.493-.62,z+dz*rz*.86)
      if(cut&&Math.abs(c.x-river.x)<2.97&&dz>0)continue
      if(y<0&&dz<-.4)continue
      if(near&&i%2===0){
        granite.add(c,V(width/20.22*1.41,height/7.18,.53+rand()*.39),pigment(),yaw(a,.11,(rand()-.5)*.223))
      }else{
        ledge.add(c,V(width/2.77,height/2.41,.84+rand()*.84),pigment(),yaw(a,(rand()-.5)*.387,(rand()-.5)*.39))
      }
      if(!near)continue
      const r=.49+rand()*.84
      addMoss(V(x+dx*rx*.97,y-r*.68,z+dz*rz*.97),r*.797,r*1.28,r*.68)
    }
  }
  for(let side of [-1,1]){
    for(let i=0;i<6;i++){
      const base=V(river.x+side*(2.85+rand()*1.738),-.85-rand()*4.52,river.z-.53+rand()*.968)
      ledge.add(base,V(.93+rand()*.64,3.14+rand()*.81,.73+rand()*.64),pigment(),yaw(-side*.227,.12,rand()*.23-.12))
      addMoss(V(river.x+side*(1.89+rand()*1.937),3.29,river.z-.94+rand()*.87),.73,.67,.71)
    }
  }
  for(let j=0;j<37;j++){
    const a=j*TAU/37
    if(Math.sin(a)<-.58&&Math.abs(Math.cos(a))<.57)continue
    const r=.51+rand()*.675
    addMoss(V(-13.26+5.38*Math.cos(a),-8.45+rand()*.36,-6.46+4.89*Math.sin(a)),r,r*.955,r*.711)
  }
  for(let j=0;j<62;j++){
    const t=rand()*.975
    const sign=j%2?1:-1
    const q=stair(t).addScaledVector(sideAt(t),sign*(1.907+rand()*(sign===1?2.36:.71)))
    const r=.35+rand()*.565
    q.y+=(sign===1?rand()*.711:-.53)
    addMoss(q,r,r*1.21,r*.878)
  }
  // 迎客松后方的岩壁
  granite.add(V(15.59,3.177,9.7),V(.746,1.4,1.14),pigment(),yaw(-1.21,.32,-.34))
  for(let j=0;j<terrain.grass.length;j++){
    const {p}=terrain.grass[j]
    const q=p.clone();q.y+=rand()*.21-.06
    const k=Math.floor(rand()*4)
    if(q.x<-16.18&&q.x>-19.75&&q.z<-1.21&&q.z>-5.82)q.y-=1.2
    if(j%3===0)fern[k].add(q,.82+rand()*.92,0xaaa569,yaw(rand()*TAU))
    if(j%5===0&&!small)plants[k].add(q,1.16+rand()*1.34,0xcf955a,yaw(rand()*TAU))
  }
  for(const b of [granite,ledge,...moss,...fern,...plants])b.patches(22)
}
