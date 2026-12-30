import * as T from '../lib/three.module.min.js'
import {veil} from './clouds.mjs'
import {V,C,seed,TAU,attachUniforms,lerp,smoothstep,fbm,noise,grid,meshOf,matte,surface,stones} from './base.mjs'

export const lodge=V(8,6.4,0)
export const peaks=[
  {x:-82,z:-105,y:11.1,w:10.3,style:'tower'},
  {x:-55,z:-123,y:15.7,w:9.7,style:'mill'},
  {x:-19,z:-98,y:10.4,w:8.1,style:'temple'},
  {x:23,z:-121,y:16.6,w:10.4,style:'sphere'},
  {x:56,z:-103,y:10.2,w:8.9,style:'court'}
]
export const observatory=V(31,14.45,-32)
export const river={x:-13.25,y:3.46,z:-10.38,bottom:-8.44}
export const bridgeEnds=[V(2.47,5.723,.18),V(-8.98,3.32,-14.91)]
export const bridgeAt=t=>bridgeEnds[0].clone().lerp(bridgeEnds[1],t).add(V(0,-Math.sin(Math.PI*t)*2.34,0))
export function stair(t){
  const a=smoothstep(t,.305,.938)
  return V(.43+7.57*a-.78*Math.sin(t*TAU*1.77)*Math.sin(t*Math.PI),.46+5.94*t,25-20.81*t)
}
export function sideAt(t){
  const axis=stair(Math.min(1,t+.001)).sub(stair(Math.max(0,t-.001))).normalize()
  return V(-axis.z,0,axis.x).normalize()
}
const {sin,cos,pow,abs,max,min,exp}=Math
function farLand(env){
  const {scene,small}=env
  // 多层山脉皆有横截面，转身后依然连续。近乎竖直的棱线把地貌切开。
  const n=small?184:276
  const cols=[C(0x24424d),C(0x586872),C(0x7d8b8b),C(0x909597)]
  const g=grid(n,n,(u,v)=>{
    const x=598*(u-.5),z=598*(v-.5),r=Math.hypot(x*.96,z)
    const t=smoothstep(r,63,131)
    const hx=x+13*fbm(x*.027,z*.027),hz=z+12*fbm(x*.03,6+z*.03)
    const ridge=1-abs(2*fbm(hx*.019,hz*.023)-1)
    const spire=pow(noise(hx*.048,hz*.038),1.6)
    const fall=smoothstep(r,210,300)
    let height=(fbm(hx*.0093,hz*.014)*56+pow(ridge,2.6)*18+spire*13+fbm(hx*.14,hz*.083)*13-33)
    height=(height*.76+6+fall*16)*t-34*(1-t)
    height+=t*(9*Math.sin(x*.052-6.35)+5*Math.cos(z*.061))
    const clearing=(1-smoothstep(abs(x+12),85,118))*smoothstep(-z,46,71)*(1-smoothstep(-z,131,171))
    height=lerp(height,Math.min(height,-18+spire*9),clearing)
    height-=smoothstep(-z,117,201)*(1-smoothstep(abs(x-18),14,52))*19.9
    const c=cols[0].clone().lerp(cols[1],smoothstep(height,1,26))
    c.lerp(cols[2],fall).multiplyScalar(.85+spire*.34)
    height+=t*(fbm(x*.38,z*.43,3)-.46)*3.38
    return {p:V(x,height,z),c}
  })
  const hills=meshOf(scene,g,matte(0xffffff,{vertexColors:true,side:T.DoubleSide}),false,false)
  hills.name='群山 · 外岭'
  hills.userData.solid=true
  attachUniforms(hills.material,'cloud-valley',shader=>{
    shader.vertexShader='varying vec3 vMountain;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMountain=position;')
    shader.fragmentShader='varying vec3 vMountain;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      vec3 soil=gl_FragColor.rgb;
      #include <fog_fragment>
      float peak=smoothstep(6.,38.,vMountain.y);
      float nearer=1.-smoothstep(159.,321.,length(vMountain-cameraPosition));
      float moss=texture2D(weather,vMountain.xz*.0141+vMountain.y*.00153).g;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,soil*(.68+.51*moss),peak*(.109+.181*nearer));
      gl_FragColor.rgb+=vec3(.064,.036,.019)*dusk*nearer*peak*pow(max(0.,dot(normalize(vMountain-cameraPosition),sun)),7.);
    `)
    veil(shader,env.sky,'vMountain')
  })
  // 雾后天际线，低对比色保留最远处的轮廓。
  for(let band=0;band<3;band++){
    const ring=grid(small?508:997,6,(t,v)=>{
      const a=t*TAU,r=251+band*94+v*47
      const x=cos(a),z=sin(a)
      const h=fbm(12*x+91*band,12*z)*.167+fbm(x*61,z*84)*.052+fbm(x*197,z*206)*.012
      const height=r*((h+.011+band*.021)*sin(v*Math.PI)-.065)
      return {p:V(x*r,height,z*r)}
    })
    const material=new T.MeshBasicMaterial({fog:false,side:T.DoubleSide})
    meshOf(scene,ring,material,false,false)
    const shadow=C(0x495771)
    env.ticks.push(()=>{
      material.color.copy(scene.fog.color).lerp(shadow,.33-.073*band).multiplyScalar(.9+.082*band)
    })
  }
}
export function buildLand(env){
  const {scene,small}=env
  farLand(env)
  const random=seed(33419)
  const land=new T.Group(); land.name='危崖、松径与溪谷'; scene.add(land)
  land.userData.solid=true
  const rock=surface(env,'rock_face_03',.135,.82,true,true)
  const moss=surface(env,'mossy_rock',.207,.78,true,false)
  const loam=surface(env,'aerial_grass_rock',.294,.89,true,true)
  const hazy=matte(0xffffff,{vertexColors:true,side:T.DoubleSide})
  const closeStones=stones(land,moss),broken=stones(land,matte(0xffffff),false)
  const trees=[],grass=[],faces=[],summits=[]
  const plant=(type,p,size,tint=1,lean=0)=>trees.push({type,p,size,tint,lean,yaw:random()*TAU})
  const tuft=(p,n=5,h=.33)=>grass.push({p,n,h})
  const pebble=(p,w,h,d,c=0x817968,batch=closeStones)=>{
    const colour=C(c).multiplyScalar(.73+random()*.6)
    batch.add(p,V(w,h,d),colour,new T.Euler(random()*.49-.21,random()*TAU,random()*.46-.23))
  }
  function crag(x,y,z,rx,rz,opts={}){
    const {near=false,far=false,barren=false,bushes=0,rough=.15,spire=0,trees=0,cut=false}=opts
    const n=near?94:far?39:51,rows=near?38:far?22:27,id=random()*61
    const down=y+33
    if(!spire)faces.push({x,y,z,rx,rz,cut,near})
    function at(a,v){
      const dx=cos(a),dz=sin(a)
      const top=min(1,v*rows/3),drop=max(0,(v*rows-3)/(rows-3))
      const d=pow(drop,1.19),amp=rough+sin(drop*3.5)*.19
      const w=fbm(dx*3.8+id+drop*.82,dz*3.8+drop*.65,4)
      const split=noise(dx*13+id+drop*1.7,dz*13-drop)
      let r=(.004+.965*top)*(1.+(w-.45)*amp*2.19+(.53-split)*amp*1.17)
      r+=d*.36+pow(d,2)*1.3
      r+=sin(d*28+dx*4)*drop*.077
      const fracture=noise(21*dx+id+4.1*drop,dz*21-id+3.6*drop)-.49
      const fracture2=fbm(4.7*dx+4.7,dz*3.1+id+drop*4,4)-.49
      r+=.097*top*fracture+sin(d*7.8)*.27*fracture2
      if(spire)r=(.003+.309*top+d*.85+.59*Math.sqrt(d))*r*(1.24+fracture2*.87+fracture*.27)
      if(!near&&!spire)r*=.72+.44*d**.36
      const drift=spire?.53:.137
      const ox=dx*rx*r+sin(drop*5.1+id)*rx*drop*drift
      let oz=dz*rz*r
      if(cut&&abs(ox-.78)<3.35)oz=min(oz,7.31+d*2.)
      let h=y-.056*top-down*d+pow(top,3)*(.36*(w-.56)+sin(a*11)*rough*.215)
      h+=min(1,d*9)*(split-.66)*1.91
      if(spire)h+=spire*(1.-.26*top-1.45*d+.37*(w-.5)*top+.22*fracture*top)+rx*fracture2*.91*top
      else if(!near)h+=top**4*(fracture2*5.5+fracture*1.73-1.)-.77*drop
      else h+=Math.max(0,top-.7)*fracture*.33+fracture2*drop*3.5
      if(near&&z===0){
        const dx=x+ox-bridgeEnds[0].x,dz=oz-bridgeEnds[0].z
        const t=(-.605*dx-.797*dz)/18.946
        const gap=(1-smoothstep(abs(.797*dx-.605*dz),1.22,2.28))*smoothstep(t,-.069,.0)
        h=lerp(h,min(h,bridgeAt(t).y-.397),gap)
      }
      return V(x+ox,h,z+oz)
    }
    const deep=C(0x313f51),light=C(0xabb2af),green=C(0x4a6053)
    const g=grid(n,rows,(u,v,j,i)=>{
      const p=at(-u*TAU,v)
      const cliff=fbm(p.x*.35+p.y*.038,p.z*.47+p.y*.033,4)
      const c=deep.clone().lerp(light,smoothstep(cliff,.28,.77))
      const mask=fbm(p.x*.55,p.z*.63,3)*smoothstep(p.y,y-13,y)
      c.lerp(green,i<=3?.72:mask>.56?.66:mask*.28)
      if(far)c.lerp(C(0x526885),.39).multiplyScalar(.86+noise(p.x*1.24+p.y*.236,p.z*1.47)*.285)
      c.multiplyScalar((.52+.5*smoothstep(p.y,-14,y))*(far?.67:1))
      return {p,c}
    })
    const obj=meshOf(land,g,rock,near,!far)
    obj.name=opts.name||'石峰'
    // 种树时在已经生成的三角面上插值。曲面上的解析坐标与低细分网格可相差数米。
    function onFace(a,v){
      const col=(1-a/TAU)*n,row=v*rows
      const i=Math.min(n-1,Math.floor(col)),j=Math.min(rows-1,Math.floor(row))
      const dx=col-i,dy=row-j,o=j*(n+1)+i
      const vertex=id=>V().fromBufferAttribute(g.attributes.position,id)
      const p=dx+dy<=1
        ?vertex(o).multiplyScalar(1-dx-dy).addScaledVector(vertex(o+1),dx).addScaledVector(vertex(o+n+1),dy)
        :vertex(o+n+2).multiplyScalar(dx+dy-1).addScaledVector(vertex(o+1),1-dy).addScaledVector(vertex(o+n+1),1-dx)
      p.y-=.045
      return p
    }
    if(far&&!barren||!near&&z<-86){
      const detail=seed(Math.floor(Math.abs(x*45371+z*23)))
      const nPoints=far&&Math.hypot(x,z)>68?13:37
      for(let i=0;i<nPoints;i++){
        const angle=TAU*detail(),row=(.92+detail()*.999)*3/rows
        const pt=onFace(angle,row)
        if(pt.y<-6||(!far&&pt.distanceTo(V(x,y,z))<3.18))continue
        if(!far&&pt.z>z&&abs(pt.x-x)<4.41)continue
        const size=.83+2.37*detail()**1.84
        pt.y-=size*.12
        summits.push({p:pt,size,lean:detail()*.32-.16,angle})
      }
    }
    for(let i=0;i<Math.max(bushes,trees);i++){
      const a=random()*TAU, row=(.655+random()*.308)*3/rows, p=near?at(a,row):onFace(a,row)
      if(cut&&p.z>z-4 && abs(p.x+13.25)<2.79)continue
      if(i<bushes){
        pebble(p,.26+random()*.76,.21+random()*.55,.44+random()*.63,0x726f62,near?closeStones:broken)
        if(i%2===0)plant('bush',p,.46+random()*.84)
        tuft(p,8)
      }
      if(i<trees)plant(i%4?'cedar':'grove',p,1.34+random()*2.6,.8+random()*.26)
    }
    const num=near?86:far?15:33
    if(far){
      for(let i=0;i<14;i++){
        const a=random()*TAU,row=.106+random()*.345
        const p=at(a,row)
        if(p.y<-6)continue
        if(i%4===0&&Math.abs(x)+Math.abs(z)<99)plant('cedar',onFace(a,row),2.33+random()*2.83,.67)
      }
    }
    for(let j=0;j<num;j++){
      const a=random()*TAU,section=3/rows+random()*.56
      const p=at(a,section)
      if(cut&&p.z>z-2&&abs(p.x+13.25)<3.05)continue
      const r=rx*(.022+random()*.095)
      if(!far)pebble(p,r,r*(.74+random()*2.17),r*.92,random()<.84?0x656761:0x827569,closeStones)
      if(!barren&&j%4===0&&p.y>-11){
        const stem=(near?p.clone():onFace(a,section)).addScaledVector(V(cos(a),0,sin(a)),r*.43)
        if(j%8===0&&!far&&p.y>-7)plant(near?'bush':'cedar',stem,1.15+r,.76,.24)
        if(!far&&j%8===0)plant('grove',stem,1.47+r*1.44,.78,.21)
      }
    }
    return obj
  }
  // 半径之外的乱峰避免穿入五峰航线。
  for(let j=0;j<62;j++){
    const a=random()*TAU,r=48+random()*87
    const x=cos(a)*r,z=sin(a)*r
    const h=4+random()*25
    if(z<-18 && abs(x+11)<96&&r<158)continue
    const s=random()*8+3.8
    crag(x,h*.45-7,z,s*1.49,s*1.18,{far:true,rough:.42,spire:h*.56})
  }
  for(const [x,h,z,w,s] of [[-39,1,-13,6,14],[-33,2,-40,10.5,13],[-50,7,-25,6.6,8],[-6,-6,-30,5,7],[5,-3,-53,6.4,9],[23,2,-43,6.1,8],[38,-1,-11,8,10],[-29,-6,4,7.6,7],[-22,3,14,5.6,10],[-27,-3,-59,6,16],[14,-7,-22,5.6,8],[-20,-8,18,6.3,3]]){
    crag(x,h,z,w*1.26,w*1.03,{far:true,spire:s,rough:.38,trees:small?5:10})
  }
  for(const p of peaks)crag(p.x,p.y,p.z,p.w,p.w*.9,{rough:.149,trees:8,name:p.style})
  crag(observatory.x,observatory.y,observatory.z,6.81,7.4,{trees:8,rough:.14,name:'观星台'})
  crag(8,5.76,0,6.67,6.66,{near:true,rough:.138,name:'听风亭'})
  crag(-14,3.453,-18,7.42,7.53,{near:true,cut:true,rough:.123,trees:12,bushes:25,name:'绘馆'})
  crag(-19,4.75,-24,5.59,5.9,{rough:.2,trees:11,name:'松泉'})
  crag(-13.49,-8.96,-6.71,7.47,6.92,{near:true,rough:.119,name:'飞瀑下潭'})
  crag(17.31,4.42,9.59,5.36,8.5,{near:true,rough:.23,spire:4.81,name:'苍松岭'})
  // 山门下的岩脊随石阶曲线变化，沿路留下可行走的净宽。
  function hillside(u,v){
    const q=stair(v),s=sideAt(v),w=u*2-1
    const offset=w<0?-pow(-w,1.21)*7.2:pow(w,1.12)*14
    const p=q.clone().addScaledVector(s,offset)
    const lump=fbm(p.x*.34,p.z*.39)
    const r=smoothstep(abs(offset),1.07,4.6)
    p.y+=-.367+r*(offset<0?-pow(abs(offset)*.397,2.76):1.62)+r*(lump-.4)*4.6
    if(offset>9.1)p.y-=(offset-9.1)**2*1.48
    return {p,c:C(0x4c493e).lerp(C(0x89905e),lump)}
  }
  const slope=grid(44,113,hillside)
  meshOf(land,slope,loam,true)
  for(let i=0;i<125;i++){
    const t=random()*.955, p=stair(t),side=sideAt(t),sign=i%2?1:-1
    const offset=(1.5+random()*(sign>0?3.8:1.39))*sign
    p.addScaledVector(side,offset)
    p.y+=sign>0?(offset-1.4)*.47-.34:-.48
    const r=.18+random()*.65
    pebble(p,r*(sign>0?1.24:.88),r*(sign>0?1.61:1.23),r*1.27,random()<.5?0x77705e:0x645f56)
    if(i%5===1&&t<.89)plant('bush',p,.54+random()*.87,1.1)
    if(t>.29)tuft(p.clone().add(V(0,r*.32,0)),9,.29+random()*.23)
  }
  for(let i=0;i<75;i++){
    const a=random()*TAU,p=V(8+cos(a)*5.63,5.54,sin(a)*5.89)
    if(p.z>3.06&&abs(p.x-8)<1.84 || p.x<4.1&&abs(p.z)<1.34)continue
    pebble(p,.38+random()*.62,.34+random()*.57,.47+random()*.45,0x777665)
    tuft(p.clone().add(V(0,.43,0)),10,.28)
    if(i%4===0)plant('bush',p,.74+random()*.78)
  }
  for(let i=0;i<66;i++){
    const a=(i+.22)*TAU/66
    if((sin(a)>.84&&cos(a)<.16)||(sin(a)<-.57&&abs(cos(a))<.47))continue
    const p=V(-13.28+cos(a)*5.63,-8.64+random()*.27,-6.61+sin(a)*4.94)
    const r=.44+random()*.884
    pebble(p,r,r*.873,r*1.1)
    if(i%6===0)plant('bush',p,1.41)
    tuft(p,11,.54)
  }
  for(const [x,h,z,size,kind,lean] of [
    [13.7,5.69,-1.4,6.2,'maple',-.14],[12.8,5.77,3.23,3.3,'maple',-.17],
    [3.53,5.67,3.49,2.3,'maple',.21],[4.11,5.73,-4.01,4.32,'fir',.12],
    [10.95,5.72,-4.97,4.15,'fir',-.14],[11.16,6,10.86,4.3,'maple',-.2],
    [8.84,5.12,13.19,4.6,'maple',-.33],[5.46,3.5,16.6,2.61,'maple',-.17],
    [1.58,3.4,10.46,2.47,'maple',.23],[-19.2,3.41,-14.6,5.72,'maple',-.17],
    [-9.29,3.43,-18.2,4.91,'maple',-.2],[-16.32,3.41,-12.48,3.78,'fir',.16],
    [-9.53,3.34,-12.4,3,'fir',-.21],[-19.7,-8.65,-5.8,4.9,'maple',.31],
    [-17.82,-8.4,-3.32,2.83,'fir',.16],[-8.15,-8.68,-4.21,2.94,'maple',-.2],
    [-15.16,3.28,-23.19,5.11,'fir',.02],[16.5,7.,6.,6.9,'fir',.12]
  ])plant(kind,V(x,h,z),size,1,lean)
  closeStones.flush();broken.flush()
  return {trees,grass,faces,hillside,summits}
}

