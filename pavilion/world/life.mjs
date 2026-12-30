import * as T from '../lib/three.module.min.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.mjs'
import {V,C,TAU,seed,lerp,matte,attachUniforms,geometry,grid} from './base.mjs'

function crane(){
  const pieces=[]
  function add(g,hex,wing=false){
    const q=g.index?g.toNonIndexed():g
    const c=C(hex)
    q.deleteAttribute('uv')
    const n=q.attributes.position.count,colors=new Float32Array(n*3)
    for(let i=0;i<n;i++)c.toArray(colors,i*3)
    q.setAttribute('color',new T.BufferAttribute(colors,3))
    q.setAttribute('flight',new T.BufferAttribute(new Float32Array(n).fill(wing?1:0),1))
    pieces.push(q)
  }
  const ivory=0xfff9ec,ink=0x1a212b
  const oval=(p,scale,c)=>add(new T.SphereGeometry(1,12,7).scale(...scale).translate(...p),c)
  oval([0,0,0],[.137,.126,.369],ivory)
  oval([0,.044,-.217],[.11,.089,.222],ink)
  const neck=[V(0,0,.211),V(0,.053,.423),V(0,.147,.654),V(0,.148,.781)]
  add(new T.TubeGeometry(new T.CatmullRomCurve3(neck),8,.041,8),ink)
  oval([0,.149,.778],[.061,.055,.11],ivory)
  oval([0,.194,.793],[.054,.018,.071],0xc1251b)
  add(new T.ConeGeometry(.029,.235,7).rotateX(Math.PI/2).translate(0,.14,.971),0x867147)
  for(let sign of [-1,1]){
    const leg=[V(.056*sign,-.048,-.196),V(.047*sign,-.068,-.518),V(.057*sign,-.044,-.87)]
    add(new T.TubeGeometry(new T.CatmullRomCurve3(leg),6,.016,5),ink)
    const wing=grid(10,5,(s,t)=>{
      const a=.103+.767*s
      const width=.211+.236*Math.sin(s*Math.PI)
      return {p:V(sign*a,.029+.117*Math.sin(s*Math.PI)+.067*Math.sin(t*Math.PI),.23-.22*s*s-width*t)}
    })
    add(wing,ivory,true)
    for(let j=0;j<14;j++){
      const a=j/13,dist=.193+a*.619
      const start=.103-.163*a*a
      const len=.333+.11*Math.sin(a*Math.PI)+.105*a
      const feather=grid(3,6,(u,v)=>{
        const breadth=.048*Math.sin(.13+v*2.945)
        const x=dist+a*a*v*.318+(u-.5)*breadth*2
        return {p:V(x*sign,.044+.111*Math.sin(a*Math.PI)-.104*v*v-.051*a*v+.014*Math.sin(u*Math.PI),
          start-v*len+.04*(.5-u))}
      })
      add(feather,j<4?0xe1e1dd:j>9?ink:0x363941,true)
    }
  }
  return mergeGeometries(pieces)
}
export function buildLife(env){
  const {scene,sky,ticks,small}=env,random=seed(422)
  const material=attachUniforms(matte(0xffffff,{vertexColors:true,side:T.DoubleSide}),'wings',shader=>{
    shader.uniforms.now=sky.t
    shader.vertexShader='attribute float flight;uniform float now;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float phase=float(gl_InstanceID)*1.382;
      float s=abs(position.x);
      float beat=now*(8.76+.319*sin(phase))+phase-s*1.184;
      float exertion=smoothstep(-.35,.46,sin(now*1.163+phase));
      float angle=flight*(.104+.117*sin(now*1.52)+sin(beat)*(.773*exertion+.062));
      float c=cos(angle),b=sign(position.x)*sin(angle);
      mat2 flap=mat2(c,b,-b,c);
      objectNormal.xy=flap*objectNormal.xy;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.xy=flap*transformed.xy;
      transformed.y+=flight*s*s*(.097+.14*cos(beat)*exertion);
    `)
  })
  const birds=new T.InstancedMesh(crane(),material,small?6:9)
  birds.name='白鹤 · 滑翔与振翅'
  birds.frustumCulled=false
  scene.add(birds)
  const pose=new T.Object3D(),target=V()
  function fly(p,time,i){
    const j=i<4?i:i-4
    if(i<4){
      const a=time*.191+3.08-j*.098
      const x=-5.35+(18.63+j*1.418)*Math.cos(a),z=-21.14+(15.4+.671*j)*Math.sin(a)
      const rise=3.74*Math.exp(-((x-7)**2+(z+5)**2)/57)
      return p.set(x,11.64+rise+1.7*Math.sin(2*a)+.531*j+.513*Math.sin(time*1.28+i),z)
    }
    const a=-.128*time+1.42+j*.102
    return p.set(-18.14+(21.38-j*.81)*Math.cos(a),16.45+Math.cos(a*3)*2.73+Math.sin(j*7.3),-43.33+(18.61+.513*j)*Math.sin(a))
  }
  ticks.push(({time})=>{
    for(let i=0;i<birds.count;i++){
      const k=time+11.53
      fly(pose.position,k,i);fly(target,k+.07,i)
      pose.lookAt(target)
      pose.rotateZ((i<4?-.18:.14)+.082*Math.sin(time*1.7+i))
      pose.scale.setScalar(i<4?.85+(i%3)*.065:.92)
      pose.updateMatrix()
      birds.setMatrixAt(i,pose.matrix)
    }
    birds.instanceMatrix.needsUpdate=true
  })
  // 叶片和雪花使用同一个受风的粒子场。近树落叶会越过栈道，夜间林下有点点流萤。
  const n=small?319:740,phases=[],origins=[]
  const leaf=grid(2,4,(u,v)=>({p:V((u-.5)*Math.sin(v*Math.PI)*.075,v*.131,.032*Math.sin(u*Math.PI))}))
  const leafMat=attachUniforms(matte(0xffffff,{side:T.DoubleSide}),'season-leaves',shader=>{
    shader.uniforms.now=sky.t
    shader.uniforms.frost=sky.snow
    shader.vertexShader='uniform float now,frost;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      float i=float(gl_InstanceID);
      float t=now*(.56+.48*fract(i*.78439));
      float h=mod(instanceMatrix[3].y-t,17.);
      float angle=i+t*2.14;
      float f=sin(angle),c=cos(angle);
      transformed.xy=mat2(c,f,-f,c)*transformed.xy;
      transformed*=mix(1.,.74,frost);
      vec3 q=instanceMatrix[3].xyz;
      q.y=h-2.5;
      q.x+=sin(i*2.765+t*.82)*1.12+h*.14;
      q.z+=cos(i+t*.7);
      vec4 mvPosition=modelViewMatrix*vec4(transformed+q,1.);
      gl_Position=projectionMatrix*mvPosition;
    `)
  })
  const leaves=new T.InstancedMesh(leaf,leafMat,n)
  const fireGeo=new T.BufferGeometry()
  for(let i=0;i<n;i++){
    const p=V(random()*41-23,random()*17,random()*47-24)
    leaves.setMatrixAt(i,new T.Matrix4().makeTranslation(...p.toArray()))
    leaves.setColorAt(i,C(0xffffff).multiplyScalar(.74+random()*.59))
    if(i<168){
      origins.push(p.x,2.5+random()*7.52,p.z);phases.push(random()*TAU)
    }
  }
  leaves.frustumCulled=false
  scene.add(leaves)
  fireGeo.setAttribute('position',new T.Float32BufferAttribute(origins,3))
  fireGeo.setAttribute('phase',new T.Float32BufferAttribute(phases,1))
  const fireflies=new T.Points(fireGeo,new T.ShaderMaterial({
    uniforms:sky.uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute float phase;
      varying float v;
      uniform float t,night,dusk;
      void main(){
        vec3 p=position+vec3(sin(phase+t*.451),sin(phase*3.+t*.815)*.44,cos(phase-t*.403));
        vec4 a=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*a;
        gl_PointSize=clamp(112./max(2.,-a.z),2.,16.);
        v=(.299*dusk+night)*smoothstep(-.63,.871,sin(t*2.13+phase*7.43));
      }`,
    fragmentShader:`
      varying float v;
      void main(){
        float f=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.973,1.,.557,v*(exp(-f*8.)+.45*(1.-smoothstep(.03,.15,f))));
      }`
  }))
  scene.add(fireflies)
  const palette={spring:0xffdcdb,summer:0xbfcb63,autumn:0xeb7828,winter:0xf6f8ff}
  ticks.push(({season})=>{
    leafMat.color.set(palette[season])
    leaves.count=Math.ceil(n*({winter:1,autumn:.184,spring:.244,summer:.077}[season]))
    fireflies.visible=season!=='winter'&&sky.day.value<.9
  })
}
