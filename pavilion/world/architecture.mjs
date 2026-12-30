import * as T from '../lib/three.module.min.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.mjs'
import {V,C,seed,TAU,lerp,smoothstep,grid,matte,meshOf,pointLight,surface,cubes,rods,flatten,path,attachUniforms} from './base.mjs'
import {stair,sideAt,lodge,bridgeAt,peaks,observatory} from './terrain.mjs'
import {decorate,mountScroll} from './studio.mjs'
import {planks,boardwalk} from './trail.mjs'
const {sin,cos,PI,abs}=Math
const sides=[-1,1]
const anchor=(x,y,z)=>V(x,y,z).add(lodge)

export function buildArchitecture(env){
  const {scene,sky,art,anchors,ticks}=env
  const ground=new T.Group()
  ground.name='山门 · 栈道与云桥'
  ground.userData.solid=true
  scene.add(ground)
  const wood=surface(env,'dark_wood',.54,.55,false)
  const step=surface(env,'granite_tile_04',.56,.82,true)
  const bath=surface(env,'mossy_rock',.5,.72,true)
  const bronze=new T.MeshStandardMaterial({color:0xffffff,roughness:.46,metalness:.26})
  const beams=cubes(ground,wood),rail=rods(ground,wood,true,12),metal=rods(ground,bronze,true,12),blocks=cubes(ground,step)
  const stones=cubes(ground,bath)
  const random=seed(1467)
  const lamp=new T.MeshBasicMaterial({color:0xffc372,side:T.DoubleSide})
  const bulbs=cubes(ground,lamp,false)
  const glowPositions=[]
  const randomBoard=()=>C(0xa77145).multiplyScalar(.8+random()*.52)
  function post(p,height=.87){
    const q=p.clone().add(V(0,height,0))
    rail.link(p.clone().add(V(0,-.271,0)),q,.095,randomBoard())
    for(let j=0;j<2;j++){
      const loc=q.clone().add(V(0,-.061-j*.174,0))
      metal.link(loc,loc.clone().add(V(0,.06,0)),.103,0xb18b51)
    }
    metal.add(q,V(.11,.054,.11),0xcc9856)
    return q
  }
  function lantern(p,r=1){
    const at=y=>p.clone().add(V(0,y*r,0))
    const tile=0x343844
    stones.add(at(.105),V(.554,.307,.554).multiplyScalar(r),0xab9074)
    beams.add(at(.314),V(.474,.128,.474).multiplyScalar(r),0x794733)
    bulbs.add(at(.637),V(.349,.552,.349).multiplyScalar(r),0xffe6be)
    for(let x of sides)for(let z of sides){
      beams.add(at(.63).add(V(x*.176*r,0,z*.176*r)),V(.041,.63,.041).multiplyScalar(r),0x713b1f)
    }
    for(let y of [.51,.761])beams.add(at(y),V(.389,.023,.389).multiplyScalar(r),0x734529)
    for(let i=0;i<=3;i++)beams.add(at(.93+.073*i),V(.572-i*.124,.08,.572-i*.124).multiplyScalar(r),tile)
    metal.add(at(1.228),V(.056,.091,.056).multiplyScalar(r),0xb99054)
    glowPositions.push([at(.64),1.82*r])
  }
  let lastPosts=[]
  const N=38
  for(let i=0;i<=N;i++){
    const t=i/N,p=stair(t),s=sideAt(t)
    const y=-Math.atan2(s.z,s.x)
    const a=stair(Math.min(1,(i+1)/N)),b=stair(Math.max(0,(i-1)/N))
    const length=a.distanceTo(b)/(i===0||i===N?1:2)
    const bottom=p.clone().add(V(0,-.31,0))
    stones.add(bottom,V(2.736,.534,length+.211),0x968779,y)
    const cap=p.clone().add(V(0,-.069,0))
    const w=2.57+random()*.15,cut=.27+.44*random()
    let offset=-w*.5
    for(const width of i%3===0?[w]:[w*cut,w*(1-cut)]){
      blocks.add(cap.clone().addScaledVector(s,offset+width*.5),V(width-.011,.137,length+.145),C(0xb6a187).multiplyScalar(.77+random()*.419),y)
      offset+=width
    }
    if(i%3===0||i===N)for(let sign of sides){
      const origin=p.clone().addScaledVector(s,sign*1.24)
      const q=post(origin,.905)
      if(lastPosts[sign])for(let h of [.13,.557]){
        rail.link(lastPosts[sign].clone().add(V(0,-h,0)),q.clone().add(V(0,-h,0)),h>.3?.043:.067,0x955b34)
      }
      lastPosts[sign]=q
    }
    if([7,15,22,31,36].includes(i)){
      const sign=[7,22,36].includes(i)?1:-1
      lantern(p.clone().addScaledVector(s,1.711*sign).add(V(0,-.041,0)),i>29?.82:1.06)
    }
  }
  // 山门石坪。供散步者转身、停驻，也给空中机位留一个能降落的起点。
  stones.add(V(.43,-.482,26.66),V(5.768,1.722,3.14),0x6f6a61)
  for(let i=-2;i<=2;i++)for(let j=0;j<4;j++)
    blocks.add(V(.43+i*1.11,.394,25.51+.742*j),V(1.103,.126,.74),0xab9982)
  for(const side of sides){
    const corner=post(V(.43+side*2.64,.46,27.991),1.06)
    const front=post(V(.43+side*2.64,.46,25.182),1.04)
    const end=post(V(.43+side*1.17,.46,25.182),1.04)
    for(let h of [.12,.559]){
      rail.link(corner.clone().sub(V(0,h,0)),front.clone().sub(V(0,h,0)),.062,0x935537)
      rail.link(front.clone().sub(V(0,h,0)),end.clone().sub(V(0,h,0)),.062,0x935537)
    }
    lantern(V(.43+side*2.27,.46,25.68),1.12)
  }
  for(const height of [.476,.936])rail.link(V(-2.21,.46+height,27.99),V(3.07,.46+height,27.99),.062,0x935537)
  for(const [start,end] of [[-3.75,-1.18],[1.18,3.75]]){
    const a=anchor(start,-.421,4.295), b=anchor(end,-.421,4.295)
    blocks.add(a.clone().lerp(b,.5),V(end-start,.781,.434),0x999080)
  }
  lastPosts=[]
  const side=V(.797,0,-.604)
  for(let i=0;i<=55;i++){
    const t=i/55, p=bridgeAt(t)
    const axis=bridgeAt(t+.001).sub(bridgeAt(t-.001)).normalize()
    beams.add(p,V(1.65+random()*.157,.115,.307),randomBoard(),
      new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,side.clone().cross(axis).normalize(),axis.negate())))
    for(let k of sides){
      // 靠绘馆这侧留出下桥的开口，人能从此转到临瀑栈道。
      if(k===-1&&i>50)continue
      const q=p.clone().addScaledVector(side,k*.756)
      if(i%5===0)post(q,1.045)
      if(i%2===0)rail.link(q,q.clone().add(V(0,.944,0)),.018,0x765339)
      if(i)for(let h of [-.076,.481,.942]){
        rail.link(q.clone().add(V(0,h,0)),lastPosts[k].clone().add(V(0,h,0)),h===.481?.016:.038,0x835539)
      }
      lastPosts[k]=q
    }
  }
  blocks.add(V(-9.747,3.242,-14.326),V(2.258,.238,3.56),0x92836f,-.143)
  // 临瀑栈道。桥板和扶手直接取漫游路线的样点。
  lastPosts=[]
  for(let n=0;n<planks.length;n++){
    const p=planks[n],t=n/(planks.length-1)
    const tangent=boardwalk.getTangentAt(t),side=V(-tangent.z,0,tangent.x).normalize()
    const rot=Math.atan2(-side.z,side.x)
    const width=n===planks.length-1||n%13===0?2.11:1.96
    const len=boardwalk.getLength()/(planks.length-1)
    beams.add(p.clone().add(V(0,-.074,0)),V(width,.149,len+.045),randomBoard(),rot)
    if(n%4&&n!==planks.length-1)continue
    for(const sign of sides){
      const b=p.clone().addScaledVector(side,.887*sign)
      if(n%8===0 || n===planks.length-1){
        const foot=b.clone();foot.y=-13.8
        rail.link(foot,b,.127,0x654029)
        if(sign===1&&n%16===0)lantern(b.clone().addScaledVector(side,.12),.53)
      }
      const next=post(b,.921)
      if(lastPosts[sign])for(let h of [.08,.52,1.173]){
        rail.link(lastPosts[sign].clone().add(V(0,-h,0)),next.clone().add(V(0,-h,0)),h>1?.129:.047,0x874824)
      }
      lastPosts[sign]=next
    }
  }
  for(const x of [-5.13,5.13]){
    let last
    for(let j=0;j<8;j++){
      const p=anchor(x,-.72,-4.15+j*1.19)
      if(x<0&&abs(p.z)<1.02){last=null;continue}
      const tip=post(p,.88)
      if(last)for(const y of [-.114,-.45]){
        rail.link(last.clone().add(V(0,y,0)),tip.clone().add(V(0,y,0)),.048,0xa25e2e)
      }
      last=tip
    }
  }
  // 从亭侧跨上吊桥的四级踏步。
  for(let i=0;i<4;i++)blocks.add(anchor(-4.267-i*.349,-.181-i*.176,.093),V(.535,.326,2.23),0x9c8972)
  lantern(anchor(-5.43,-.627,1.46),.838)
  lantern(anchor(-5.38,-.68,-1.45),.82)
  lantern(V(-8.92,3.31,-15.94),.85)
  lantern(V(-10.46,3.32,-12.98),.86)
  for(const b of [blocks,stones,rail,metal,beams,bulbs])b.flush()
  const pavilionRoot=new T.Group()
  pavilionRoot.name='听风亭 · 亭身与陈设'
  pavilionRoot.userData.solid=true
  pavilionRoot.position.copy(lodge)
  scene.add(pavilionRoot)
  const materials=new Map()
  function stoneWood(name,original){
    if(materials.has(name))return materials.get(name)
    const timber=['rosewood','redwood','rail','board','pinewood','beam'].includes(name)
    const stone=name.startsWith('stone')||name==='silverstone'
    let m
    if(timber||stone){
      const axis=name==='redwood'?1:['board','pinewood'].includes(name)?2:0
      m=surface(env,stone?'granite_tile_04':'dark_wood',stone?.61:axis===1?.83:1.04,stone?.65:.39,false,false,axis)
      m.color.copy(original.color).multiplyScalar(1.41)
    }else if(name==='light') m=lamp
    else if(name==='tile'||name==='ridge'){
      m=surface(env,'granite_tile_04',.87,.21,true)
      m.color.copy(original.color)
    }else{
      m=original.clone()
      m.side=T.DoubleSide
      m.metalness*=.71
      if(name==='gold'||name==='bronze'||name==='orbit')m.color.multiplyScalar(1.29)
    }
    materials.set(name,m)
    return m
  }
  function furniture(asset,parent){
    const byName={}
    asset.traverse(item=>{
      if(!item.isMesh)return
      const name=item.material.name
      const m=stoneWood(name,item.material)
      const result=meshOf(parent,flatten(item),m,m!==lamp,true)
      result.name=name
      byName[name]=result
    })
    return byName
  }
  const house=furniture(art.models.pavilion,pavilionRoot)
  const study=furniture(art.models.study,pavilionRoot)
  const soot=new T.Group()
  soot.position.set(1.286,1.067,-1.115)
  soot.rotation.y=-.18
  pavilionRoot.add(soot);furniture(art.models.soot,soot)
  mountScroll(env,pavilionRoot,study,soot)
  if(env.canvas)decorate(env,pavilionRoot,{house,study,soot})
  for(let i of sides)for(let j of sides)glowPositions.push([anchor(i*3.947,3.287,j*3.947),2.823])
  glowPositions.push([anchor(-1.81,2.649,-1.747),1.12])
  const lights=[
    pointLight(scene,anchor(-1.4,2.41,-1.34),1.03,5.72),
    pointLight(scene,anchor(1.84,3.11,2.74),1.33,8.87),
    pointLight(scene,stair(22/38).addScaledVector(sideAt(22/38),1.662).add(V(0,.957,0)),1.22,5.8)
  ]
  const houses=outposts(env,lamp,glowPositions)
  const spark=lampLight(env,glowPositions)
  ticks.push(({time})=>{
    const intensity=.136+.52*sky.dusk.value+.91*sky.night.value
    lights.forEach((v,i)=>v.intensity=(i===0?2.65:i===1?8.43:4.82)*intensity*(1+.051*sin(time*3+i)*sin(time*6)))
    lamp.color.setRGB(1.26,.51+.114*intensity,.088+.12*intensity)
    spark.value=intensity
  })
  Object.assign(anchors,{
    study:anchor(0,1.98,1.52), gallery:V(-17.59,5.79,-17.38), library:V(peaks[2].x,peaks[2].y+7.85,peaks[2].z),
    stars:observatory.clone().add(V(0,3.85,0)), peaks:bridgeAt(.53).add(V(0,.77,0)),falls:V(-13.28,-.86,-8.64),
    lamp:anchor(-1.81,2.649,-1.747), books:anchor(-1.375,1.27,-1.343),scroll:anchor(-.337,1.061,-1.56),
    tea:anchor(.577,1.177,-1.244),sphere:anchor(1.337,1.588,-1.81),chime:anchor(1.207,2.59,-1.6),
    cat:anchor(1.255,1.218,-1.043)
  })
  peaks.forEach(({x,y,z},i)=>{anchors['peak'+i]=V(x,y+3.72,z)})
  return {house,study,soot,houses}
}
function lampLight(env,points){
  const rect=new T.PlaneGeometry()
  const factor={value:.66}
  const mat=new T.ShaderMaterial({
    uniforms:{brightness:factor},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 q;
      void main(){
        q=uv-.5;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        p.xy+=position.xy*instanceMatrix[0][0];
        p.z+=instanceMatrix[0][0]*.145;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float brightness;
      varying vec2 q;
      void main(){
        float a=length(q);
        float fog=exp(-a*9.4)*1.37+exp(-a*33.)*1.12;
        gl_FragColor=vec4(1.,.516,.087,brightness*fog*(1.-smoothstep(.35,.5,a)));
      }`
  })
  const lights=new T.InstancedMesh(rect,mat,points.length),matrix=new T.Matrix4()
  points.forEach(([p,size],i)=>{matrix.makeScale(size,size,size).setPosition(p);lights.setMatrixAt(i,matrix)})
  lights.frustumCulled=false
  env.scene.add(lights)
  return factor
}


function outposts(env,lamp,glows){
  const {scene,ticks}=env
  const parent=new T.Group()
  parent.name='浮光绘馆 · 藏书阁 · 五峰手札'
  parent.userData.solid=true
  scene.add(parent)
  const blocks=cubes(parent,matte(0xffffff)),windows=cubes(parent,lamp,false)
  const poles=rods(parent,matte(0xffffff)),roofs=[]
  const umber=0x64311f,copper=0xb87332,slate=0x303d4e
  function roof(p,w,d,h){
    const deconstruct=(a,b)=>p.clone().add(V(a[0],a[1],a[2]).multiplyScalar(b))
    for(let side=0;side<4;side++){
      const points=grid(16,6,(u,v)=>{
        const s=2*u-1,e=.052+.948*v
        const crest=side%2===1?(w-d)*.51:0
        const x=side%2===0?s*(w*e+(w-d)*.51*(1.-v)):w*e+crest*(1-v)
        const z=side%2===0?d*e:s*(d*e)
        const height=h*(Math.pow(1.-v,1.82)+.265*Math.abs(s)**3*v**3)
        const q=deconstruct([x,.0,z],side<2?1:-1)
        q.y+=height
        return {p:q}
      })
      roofs.push(points)
    }
    for(let i of sides)for(let j of sides){
      let a=p.clone().add(V((w-d)*.51*i,h,0))
      for(let k=1;k<=5;k++){
        const v=k/5
        const b=p.clone().add(V((w*v+(w-d)*.51*(1-v))*i,h*(Math.pow(1.-v,1.82)+.281*v**3)+.053,j*d*v))
        poles.link(a,b,.084,0x53626b);a=b
      }
      poles.link(a,a.clone().add(V(.107*i,.227,.114*j)),.066,copper)
    }
    blocks.add(p.clone().add(V(0,.035,0)),V(w*1.82,.162,d*1.82),0x583223)
    blocks.add(p.clone().add(V(0,-.116,0)),V(w*1.735,.209,d*1.735),0x7a4227)
    if(w>d)poles.link(p.clone().add(V(-(w-d)*.51,h,0)),p.clone().add(V((w-d)*.51,h,0)),.084,slate)
  }
  function hall(base,w,d,h,layers=1,open=false){
    let p=base.clone()
    for(let k=0;k<layers;k++){
      const local=(x,y,z)=>p.clone().add(V(x,y,z))
      blocks.add(local(0,.108,0),V(2*w,.225,2*d),0x696863)
      if(!open){
        blocks.add(local(0,h*.457,0),V(1.61*w,h*.88,1.61*d),0xa56035)
        for(const s of sides){
          windows.add(local(0,h*.535,s*.832*d),V(1.51*w,h*.421,.083),0xffd59c)
          windows.add(local(s*.823*w,h*.535,0),V(.084,h*.42,d*1.49),0xfdbb58)
          for(let i=-3;i<=3;i++){
            blocks.add(local(i*w*.244,h*.473,s*d*.856),V(.076,h*.894,.105),umber)
            blocks.add(local(s*w*.859,h*.47,i*d*.247),V(.101,h*.88,.071),umber)
          }
          blocks.add(local(0,h*.495,s*d*.868),V(w*1.65,.056,.108),umber)
          blocks.add(local(s*w*.87,h*.495,0),V(.122,.055,d*1.61),umber)
        }
      }
      for(let i of sides)for(let j of sides){
        poles.link(local(w*.895*i,0,d*.889*j),local(w*.895*i,h,d*.889*j),.129,0x9c3920)
        if(j>0){
          windows.add(local(w*i,h*.67,d),V(.23,.483,.23),0xffb866)
          glows.push([local(w*i,h*.68,d),2.47])
        }
      }
      roof(local(0,h,0),w*1.24,d*1.24,h*.629)
      p=local(0,h+.146,0)
      w*=.816;d*=.816;h*=.892
    }
    poles.link(p,p.clone().add(V(0,h*.978,0)),.084,copper)
    for(let k=0;k<3;k++)poles.add(p.clone().add(V(0,h*(.618+k*.114),0)),V(.163,.053,.163),copper)
  }
  hall(V(-17.87,3.428,-17.67),2.432,1.841,2.42,2)
  hall(V(-17.42,3.345,-13.85),1.583,1.232,1.88)
  hall(V(-10.49,3.361,-19.856),1.664,1.42,2.36)
  hall(V(-20.13,4.628,-23.94),2.238,2.021,2.25,3)
  hall(observatory,2.94,2.94,4.92,1,true)
  for(const [i,{x,y,z}] of peaks.entries()){
    const p=V(x,y,z)
    if(i===0)hall(p,2.52,2.52,2.238,3)
    if(i===1){
      hall(p.clone().add(V(-1.87,0,0)),2.5,2.1,3.02)
      const wheel=new T.Group();wheel.position.set(x+1.9,y+2.3,z+1.86);parent.add(wheel)
      const mat=matte(0x8d4b2a)
      meshOf(wheel,new T.TorusGeometry(2.33,.193,6,36),mat)
      const spokes=cubes(wheel)
      for(let k=0;k<8;k++){
        const a=k*PI/8
        spokes.add(V(),V(.142,4.83,.132),copper,new T.Euler(0,0,a))
      }
      spokes.flush();ticks.push(({time})=>wheel.rotation.z=time*.24)
    }
    if(i===2)hall(p,2.881,2.881,2.451,5)
    if(i===3){
      blocks.add(p.clone().add(V(0,.32,0)),V(6.7,.66,6.7),0x817a6d)
      skyGlobe(p.clone().add(V(0,3.396,0)),2.67)
    }
    if(i===4){
      hall(p,2.76,2.38,2.625,2)
      hall(p.clone().add(V(-3.6,0,3.14)),1.62,1.31,2.11)
    }
  }
  function skyGlobe(c,size){
    const metal=matte(copper)
    const g=new T.Group();g.position.copy(c);parent.add(g)
    for(let i=0;i<4;i++){
      const ring=meshOf(g,new T.TorusGeometry(size*(1-i*.08),size*.029,6,36),metal)
      ring.rotation.set(i*.65,i*.62,i*.85)
    }
    meshOf(g,new T.SphereGeometry(size*.244,14,10),lamp)
    ticks.push(({time})=>{g.rotation.y=time*.156;g.rotation.z=.576+sin(time*.2)*.14})
  }
  skyGlobe(observatory.clone().add(V(0,2.19,0)),1.76)
  const roofMat=attachUniforms(matte(0x394f63,{side:T.DoubleSide}),'row-of-tiles',shader=>{
    shader.vertexShader='varying vec2 tileUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tileUv=uv;')
    shader.fragmentShader='varying vec2 tileUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float wave=pow(max(.0,cos(tileUv.x*144.)),4.);
      diffuseColor.rgb*=.75+.48*wave+.13*cos(tileUv.y*58.);
    `)
  })
  meshOf(parent,mergeGeometries(roofs),roofMat,true)
  for(const batch of [blocks,poles,windows])batch.flush()
  return parent
}
