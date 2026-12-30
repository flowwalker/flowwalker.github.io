import * as T from '../lib/three.module.min.js'
import {V,C,TAU,lerp,seed,grid,meshOf,stones,surface,noise} from './base.mjs'
import {river} from './terrain.mjs'

// 在接近水潭时从倒影机位绘制一次简化分辨率的场景，斜裁面截去水底。
// 投影方法见 Three.js Water 与 Lengyel 的 Oblique View Frustum。
function reflectedView(env,water,uniforms){
  const {scene,camera,renderer,small}=env
  const size=small?288:512
  const target=new T.WebGLRenderTarget(size,Math.round(size*.625))
  target.texture.colorSpace=T.SRGBColorSpace
  const ghost=new T.PerspectiveCamera(),line=V(),clip=new T.Vector4(),far=new T.Vector4(),plane=new T.Plane()
  const normal=V(0,1,0),base=V(-13.26,river.bottom,-6.7)
  uniforms.mirrorMap.value=target.texture
  const lastCamera=V(),clipSpace=new T.Matrix4(),frustum=new T.Frustum()
  const surfaceBounds=new T.Box3(V(-19.12,river.bottom-.29,-12.2),V(-7.11,river.bottom+.34,-1.13))
  let elapsed=1
  env.ticks.push(({dt,camera})=>{
    elapsed+=dt
    const enabled=camera.position.distanceToSquared(base)<18**2&&camera.position.y>river.bottom+.12&&
      frustum.setFromProjectionMatrix(clipSpace.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsBox(surfaceBounds)
    uniforms.mirrorOn.value=enabled?1:0
    if(!enabled||elapsed<.045&&lastCamera.distanceToSquared(camera.position)<.002)return
    lastCamera.copy(camera.position)
    elapsed=0
    ghost.position.copy(camera.position)
    ghost.position.y=2*river.bottom-camera.position.y
    camera.getWorldDirection(line).reflect(normal).add(ghost.position)
    ghost.up.copy(camera.up).applyQuaternion(camera.quaternion).reflect(normal)
    ghost.lookAt(line)
    ghost.updateMatrixWorld()
    ghost.projectionMatrix.copy(camera.projectionMatrix)
    const m=ghost.projectionMatrix.elements
    uniforms.mirrorVP.value.multiplyMatrices(ghost.projectionMatrix,ghost.matrixWorldInverse)
    plane.setFromNormalAndCoplanarPoint(normal,base).applyMatrix4(ghost.matrixWorldInverse)
    clip.set(...plane.normal.toArray(),plane.constant)
    far.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
    clip.multiplyScalar(2/clip.dot(far))
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1-.002;m[14]=clip.w
    ghost.projectionMatrixInverse.copy(ghost.projectionMatrix).invert()
    const prev=renderer.getRenderTarget()
    water.visible=false
    try{
      renderer.setRenderTarget(target)
      renderer.render(scene,ghost)
    }finally{
      renderer.setRenderTarget(prev)
      water.visible=true
    }
  })
}
const lighting=`
  uniform sampler2D weather;
  uniform float t,day,dusk,night;
  uniform vec3 sun,moon,haze;
  varying vec2 tex;
  varying vec3 point;
  vec3 waterLight(){
    return vec3(1.,1.019,1.03)*day+vec3(.977,.911,.884)*dusk+vec3(.351,.507,.722)*night;
  }
  vec3 vapourHaze(vec3 c){
    return mix(c,haze,smoothstep(12.,124.,length(cameraPosition-point))*.77);
  }`

// 水幕采用抛体轨迹。纵向参数是水滴的飞行时间，因此同一条白沫越往下速度越快。
function curtain(env,root,{x,y,z,bottom,width,vx=0,speed,offset,core=false}){
  const drop=y-bottom
  const flight=(Math.sqrt(1.68**2+2*9.81*drop)-1.68)/9.81
  const side=width/2
  const ripples=Math.min(1,width*.91)
  const g=grid(env.small?29:68,34,(u,v)=>{
    const seconds=v*flight,q=(u-.5)*width
    const s=noise(offset+u*18,.346)
    const bulge=(noise(u*6,7+offset)-.47)*.28*v*ripples
    const taper=(1-.096*Math.sin(v*Math.PI*1.426))*(1+.094*v*v)
    return {p:V(x+q*taper+vx*seconds+bulge,y-1.68*seconds-4.905*seconds*seconds,
      z+seconds*(speed+.165*s*ripples)+ripples*(.074*Math.sin(13*u+offset)+.088*v*Math.sin(24*u)))}
  })
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:core,transparent:true,forceSinglePass:true,
    uniforms:{...env.sky.uniforms,offset:{value:offset},flight:{value:flight},width:{value:width}},
    vertexShader:`
      uniform float t,flight,width,offset;
      uniform sampler2D weather;
      varying vec2 tex;
      varying vec3 point;
      void main(){
        tex=uv;
        point=position;
        float d=uv.y*flight-t+offset;
        float churn=texture2D(weather,vec2(uv.x*width*.51,d*.81)).g-.5;
        float scale=clamp(width,.22,1.);
        point.x+=scale*uv.y*(.046*sin(t*6.+uv.x*13.+uv.y*9.)+.126*churn);
        point.z+=scale*(churn*(.142+.262*uv.y)+.038*sin(d*21.+uv.x*9.));
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:lighting+`
      uniform float offset,flight,width;
      void main(){
        float d=tex.y*flight-t+offset;
        float f=tex.x*width;
        vec4 broad=texture2D(weather,vec2(f*.37+sin(d*5.)*.011,d*.319));
        vec4 tiny=texture2D(weather,vec2(f*.73+broad.g*.031,d*.642));
        vec4 thread=texture2D(weather,vec2(f*1.212+tiny.g*.073,d*.321));
        vec4 stripe=texture2D(weather,vec2(f*.451+tex.y*.036,d*.036));
        float edge=min(tex.x,1.-tex.x);
        float fray=smoothstep(.0,.123,edge+.119*(broad.g-.5)+.137*(tiny.g-.5));
        float breaks=smoothstep(.287,.624,stripe.g*.41+thread.g*.24+tiny.b*.35);
        float sheets=smoothstep(.204,.53,stripe.b*.44+broad.g*.31+tiny.g*.17+thread.r*.08);
        float beading=smoothstep(.32,.82,thread.g+.264*(thread.r-.51));
        float froth=clamp(.398*sheets+.162*tiny.g+.319*beading+.141*breaks+tex.y*.219,0.,1.);
        vec3 clear=vec3(.133,.341,.368);
        vec3 bright=vec3(.854,.913,.954);
        vec3 c=mix(clear,bright,froth);
        c+=.068*day*thread.r;
        c*=.716+.313*stripe.g+.135*broad.g+.131*thread.g;
        c*=1.-.163*smoothstep(.712,1.,tex.y)*(1.-beading);
        float alpha=fray*(.221+.72*sheets)*(.674+.293*beading)*(.778+.242*breaks);
        alpha*=smoothstep(.0,.132,edge+stripe.b-.386+tex.y*.048);
        if(width>2.)alpha=mix(alpha,.928,fray*smoothstep(.612,.95,tex.y));
        if(alpha<.022)discard;
        gl_FragColor=vec4(vapourHaze(c*waterLight()),alpha);
      }`
  })
  const m=meshOf(root,g,mat,false,false);m.renderOrder=core?2:3
  return {x:x+vx*flight,y:bottom,z:z+speed*flight,side}
}
function basin(env,root,riverbank){
  const {bottom}=river
  const surfaceUniforms={
    ...env.sky.uniforms,channel:{value:riverbank?1:0},
    mirrorOn:{value:0},mirrorMap:{value:null},mirrorVP:{value:new T.Matrix4()}
  }
  const g=riverbank?grid(24,34,(u,v)=>{
    const x=river.x+Math.sin(v*7.1)*.28*(1-v)+(u-.5)*(3.89+.314*Math.sin(v*16))
    return {p:V(x,river.y+.146*(1-v)+.156,river.z-14.18*(1-v)+.158)}
  }):grid(91,34,(u,v)=>{
    const a=TAU*u,r=5.74*v*(1+.048*Math.sin(a*7)+.022*Math.sin(a*15))
    return {p:V(-13.27+Math.cos(a)*r,bottom,-6.49+Math.sin(a)*r*.94)}
  })
  const material=new T.ShaderMaterial({
    uniforms:surfaceUniforms,side:T.DoubleSide,
    vertexShader:`
      uniform float t,channel;
      uniform sampler2D weather;
      varying vec3 point;
      varying vec2 tex;
      void main(){
        point=position;
        tex=uv;
        vec2 flow=point.xz*.232-vec2(t*.013,t*(.047+.174*channel));
        float waves=texture2D(weather,flow).g-.5;
        float r=distance(point.xz,vec2(-13.2,-7.52));
        point.y+=.056*waves+.036*sin(r*10.-t*6.)*exp(-.32*r)*(1.-channel);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:lighting+`
      uniform float channel,mirrorOn;
      uniform mat4 mirrorVP;
      uniform sampler2D mirrorMap;
      void main(){
        vec2 u=point.xz;
        vec2 velocity=vec2(t*.014,t*(.077+channel*.27));
        vec4 a=texture2D(weather,u*vec2(.29,.17)-velocity);
        vec4 b=texture2D(weather,u*.349+vec2(velocity.y,-velocity.x)-vec2(0.,channel*t*.29)+a.bg*.052);
        vec4 c=texture2D(weather,u*.912-velocity*1.67+b.bg*.093);
        vec2 whirl=u-vec2(-13.21,-7.62);
        float r=length(whirl*vec2(.63,1.1));
        float ripple=sin(13.*r-t*7.65+b.g*3.)*exp(-.41*r)*(1.-channel);
        vec2 duv=(a.ag+b.ga+.412*c.bg-1.206)*vec2(.32,.53)+normalize(whirl+.001)*ripple*.121;
        vec3 n=normalize(vec3(duv.x,1.,duv.y));
        vec3 look=normalize(cameraPosition-point);
        float fresnel=.061+.78*pow(1.-max(.0,dot(look,n)),3.);
        vec3 view=reflect(-look,n);
        vec3 source=mix(sun,moon,night);
        float highlight=pow(max(dot(source,view),.0),150.);
        vec3 ref=mix(haze,waterLight(),.43);
        if(mirrorOn>.5){
          vec4 clip=mirrorVP*vec4(point,1.);
          vec2 xy=clip.xy/clip.w*.5+.5+duv*.185;
          vec3 mirror=texture2D(mirrorMap,clamp(xy,vec2(.001),vec2(.999))).rgb;
          ref=pow(max(mirror,vec3(0.)),vec3(.4545));
        }
        float shore=channel>.5?abs(tex.x-.5)*2.:tex.y;
        vec3 tint=mix(vec3(.028,.245,.249),vec3(.18,.435,.434),.47*a.b+.51*b.g+.292*shore);
        vec3 water=mix(tint*waterLight(),ref,fresnel+.19);
        float jet=1.-smoothstep(.21,1.826,r+a.g*.729+b.g*.374-.398);
        float foam=clamp(jet*(.735+.46*b.g)+max(.0,ripple)*.51+smoothstep(.841,.989,shore)*.63+channel*(.573*a.g+.21*b.g+.287*smoothstep(.84,1.,tex.y)),0.,1.);
        float edgeFoam=1.-smoothstep(.025,.176,(1.-shore));
        float white=smoothstep(.38,.87,foam+b.g*.43+a.g*.361+c.r*.185-.461+.264*edgeFoam);
        if(channel<.5){
          float rings=cos(r*14.-t*5.21+4.6*(b.g-a.g));
          white+=.48*smoothstep(.81,1.23,rings*.48+b.g*.74+c.g*.416)*exp(-.38*r);
        }
        white=clamp(white,0.,1.);
        water=mix(water,vec3(.829,.938,.96)*waterLight(),white);
        water+=highlight*vec3(1.,.869,.53)*.68;
        gl_FragColor=vec4(vapourHaze(water),1.);
      }`
  })
  const surface=meshOf(root,g,material,false,false)
  surface.userData.solid=true
  surface.name=riverbank?'山溪':'回潭'
  if(!riverbank)reflectedView(env,surface,surfaceUniforms)
}
function spray(env,root,origin){
  const r=seed(98134)
  const n=env.small?644:1680,pos=[],rates=[]
  for(let i=0;i<n;i++){
    const a=r()*TAU,s=.16+r()*2.75
    pos.push(Math.cos(a)*s,1.24+r()*4.27,Math.sin(a)*s)
    rates.push(r(),r(),(r()-.5)*3.18)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('arc',new T.Float32BufferAttribute(rates,3))
  const droplets=new T.Points(geo,new T.ShaderMaterial({
    uniforms:env.sky.uniforms,
    vertexShader:`
      attribute vec3 arc;
      uniform float t;
      varying float strength;
      void main(){
        float life=position.y/4.905;
        float f=fract(t/life+arc.x);
        float sec=life*f;
        vec3 p=position*sec+vec3(arc.z,-4.905*sec*sec,arc.y*.681);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((13.+26.*arc.y)/max(1.,-mv.z),1.24,8.);
        strength=.8*sin(f*3.14159);
      }`,
    fragmentShader:`
      varying float strength;
      uniform float night;
      void main(){
        float alpha=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(mix(vec3(.87,.95,.99),vec3(.29,.44,.62),night),strength*alpha);
      }`,depthWrite:false,transparent:true
  }))
  droplets.position.set(origin.x,origin.y+.037,origin.z)
  droplets.renderOrder=5;root.add(droplets)
  const mist=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    uniforms:env.sky.uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float t;
      varying vec2 tex;
      varying float alive;
      void main(){
        vec3 c=instanceMatrix[3].xyz;
        float age=fract(t*.451+c.z);
        c.y+=age*2.91;
        c.x+=sin(c.z*43.+t*1.3)*age*1.165;
        vec4 m=modelViewMatrix*vec4(c,1.);
        m.xy+=position.xy*(1.245+age*2.56);
        gl_Position=projectionMatrix*m;
        tex=uv;
        alive=sin(age*3.14159)*.401;
      }`,
    fragmentShader:`
      varying vec2 tex;
      varying float alive;
      uniform float t,night;
      uniform sampler2D weather;
      void main(){
        float d=length(tex-.5);
        float opacity=texture2D(weather,tex*.44+vec2(.0,-t*.171)).b;
        gl_FragColor=vec4(mix(vec3(.925,.98,1.),vec3(.293,.43,.556),night),alive*opacity*(1.-smoothstep(.071,.491,d)));
      }`
  }),env.small?29:45)
  for(let i=0;i<mist.count;i++)mist.setMatrixAt(i,new T.Matrix4().makeTranslation(origin.x+(r()-.5)*3.75,origin.y-.23,origin.z+.18+r()*1.61))
  mist.renderOrder=6;root.add(mist)
}
export function buildWater(env){
  const water=new T.Group();water.name='飞泉 · 上溪、跌水与回潭';env.scene.add(water)
  const stonesAtBank=stones(water,surface(env,'mossy_rock',.389,.84,true))
  const r=seed(5579)
  // 宽窄和初速度不同的水舌越过石唇，落入同一个冲击区。
  const jet=curtain(env,water,{...river,y:river.y+.163,width:3.97,speed:1.827,offset:1,core:true})
  for(let i=0;i<8;i++){
    const delta=i/7*3.69-1.86
    curtain(env,water,{...river,y:river.y+.146,x:river.x+delta,z:river.z+.071,
       width:.261+r()*.676,vx:(r()-.5)*.478,speed:1.849+r()*.961,offset:3.53*i+2.7})
  }
  for(let i=0;i<(env.small?5:12);i++){
    const nearEdge=(i%2?1:-1)*(1.18+r()*.824)
    curtain(env,water,{...river,y:river.y+.136,x:river.x+nearEdge,z:river.z+.041,
      width:.092+r()*.143,vx:nearEdge*.15+(r()-.5)*.51,speed:1.84+r()*1.05,offset:1.12*i+8.11})
  }
  for(let i=0;i<32;i++){
    const bank=i%2===0?1:-1
    const loc=V(river.x+bank*(1.95+r()*.44),river.y+.02,river.z-(i>>1)*.893)
    stonesAtBank.add(loc,V(.34+r()*.51,.25+r()*.62,.63+r()*.51),0x7a8573,r()*TAU)
  }
  // 溪床露出的碎石打断直线水口，石尖上方留出向下的白沫。
  for(let i=0;i<29;i++){
    const x=river.x+(r()-.5)*4.3
    const z=river.z-.05-3.71*r()**2
    const radius=.074+r()**2*.233
    stonesAtBank.add(V(x,river.y+.041,z),V(radius*1.27,radius,radius*1.56),0x586052,r()*TAU)
  }
  stonesAtBank.flush()
  basin(env,water,true)
  basin(env,water,false)
  spray(env,water,jet)
}

