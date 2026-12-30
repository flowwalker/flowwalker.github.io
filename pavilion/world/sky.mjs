import * as T from '../lib/three.module.min.js'
import {cloudField,cloudColour} from './clouds.mjs'
import { V,C,TAU,seed,noiseMap,smoothstep,lerp,meshOf,grid } from './base.mjs'

// 天空由相机的每一条视线求色，天体方向也供太阳光、山雾与水面共享。
const domeFragment=`
  varying vec3 ray;
  uniform sampler2D weather;
  uniform float t,day,dusk,night;
  uniform vec3 sun,moon,haze;
  vec4 vapour(vec2 p) {
    vec4 a=texture2D(weather,p*.31);
    vec4 b=texture2D(weather,p*.78+a.b*.14+vec2(t*.00062,0.));
    vec4 c=texture2D(weather,p*2.6+b.gb*.062-vec2(t*.00088,0.));
    return .52*a+.31*b+.17*c;
  }
  float speckle(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  void main(){
    vec3 d=normalize(ray);
    float alt=max(d.y,0.);
    float distanceSun=length(d-sun), distanceMoon=length(d-moon);
    float rim=exp(-3.35*distanceSun);
    vec3 zenith=day*vec3(.144,.417,.708)+dusk*vec3(.057,.146,.373)+night*vec3(.011,.024,.086);
    vec3 horizon=day*vec3(.925,.942,.978)+dusk*vec3(.99,.697,.547)+night*vec3(.125,.224,.367);
    vec3 col=mix(horizon,zenith,1.-exp(-pow(alt*4.7,.83)));
    col+=day*vec3(.46,.413,.32)*exp(-distanceSun*3.);
    col+=dusk*(vec3(.843,.279,.007)*rim+vec3(.24,.187,.04)*exp(-13.*distanceSun));
    col+=vec3(.24,.32,.47)*night*exp(-distanceMoon*4.8);
    // 星河，近地平处消隐
    vec2 galaxy=vec2(atan(d.x,-d.z)*.43+alt*.78+t*.00024,asin(clamp(d.y,-1.,1.))*1.35);
    vec4 nebula=vapour(galaxy*2.58);
    float band=abs(dot(d,normalize(vec3(.68,.648,.34)))+(nebula.b-.48)*.29);
    col+=night*vec3(.191,.206,.314)*exp(-band*7.5)*smoothstep(.27,.74,nebula.b)*smoothstep(.04,.38,alt);
    // 太阳和月轮都是角距离的函数，固定光源方向，允许掠过云层。
    float disc=1.-smoothstep(.0128,.0145,distanceSun);
    col=mix(col,vec3(1.65,1.41,1.03),disc*smoothstep(-.047,.002,sun.y));
    col+=vec3(.5,.38,.12)*exp(-distanceSun*38.)*(1.-night);
    vec2 moonUV=(d.xy-moon.xy)*11.;
    float lunar=1.-smoothstep(.019,.0202,distanceMoon);
    col=mix(col,vec3(.853,.916,1.)*(.81+.32*texture2D(weather,moonUV).b),lunar*night);
    col+=vec3(.27,.32,.45)*night*exp(-distanceMoon*29.);
    // 高层卷云与下层积云沿两个方向缓慢推移。
    vec2 q=d.xz/(.068+alt);
    vec2 p=q*vec2(.331,.488)+vec2(.00157*t,.00044*t);
    vec4 low=vapour(p+vec2(.9,-.36));
    vec4 high=vapour(p*vec2(.62,1.83)+vec2(-.0026*t,1.8));
    float blanket=smoothstep(.55,.704,high.b)*.48;
    float cl=smoothstep(.476,.646,low.b+high.g*.056-.017);
    float relief=clamp(.3+low.a*.42+(low.b-.47)*2.36,0.,1.);
    vec3 bright=day*vec3(1.052,1.043,1.023)+dusk*mix(vec3(.941,.77,.715),vec3(1.33,.837,.412),rim*1.9)+night*vec3(.174,.24,.394);
    vec3 dim=day*vec3(.632,.769,.875)+dusk*vec3(.389,.399,.578)+night*vec3(.06,.086,.177);
    vec3 cloud=mix(bright,dim,clamp(relief-.41+low.a*.43,0.,1.));
    cloud+=dusk*vec3(.77,.337,.095)*rim*(.52+low.a);
    cloud+=night*vec3(.27,.304,.415)*exp(-distanceMoon*3.9);
    float opacity=max(blanket,.87*cl)*smoothstep(.007,.1,alt)*(1.-.92*exp(-distanceSun*17.))*(1.-.87*exp(-distanceMoon*16.));
    col=mix(col,cloud,opacity);
    col=mix(haze,col,smoothstep(-.12,.024,d.y));
    col+=(speckle(gl_FragCoord.xy)-.5)/256.;
    gl_FragColor=vec4(col,1.);
  }`
const cloudFragment=cloudColour+`
  varying vec3 p;
  void main(){
    vec2 uv;
    vec4 field,puff;
    cloudAt(p.xz,field,puff,uv);
    gl_FragColor=vec4(cloudTint(p,field,puff,uv),1.);
  }`
const mistFragment=`
  uniform sampler2D weather;
  uniform float t,day,dusk,night;
  uniform vec3 sun,haze;
  varying vec2 tex;
  varying vec3 point;
  void main(){
    vec2 xy=tex*2.-1.;
    float height=1.-dot(xy,xy);
    vec2 uv=point.xy*.0073+point.z*.0131+vec2(t*.0028,0.)+xy*.23;
    vec4 a=texture2D(weather,uv);
    vec4 b=texture2D(weather,uv*2.92+a.b*.09-vec2(t*.0031,0.));
    float l=a.b*.64+b.b*.36;
    float alpha=smoothstep(.0,.82,height)*smoothstep(.167,.6,l+.13*height-.135);
    vec3 d=point-cameraPosition;
    float rim=pow(max(dot(normalize(d),sun),0.),6.);
    vec3 col=day*vec3(.868,.932,.971)+dusk*vec3(.808,.765,.81)+night*vec3(.154,.224,.358);
    col+=dusk*rim*vec3(.31,.13,.036);
    col*=.8+.36*l+.064*(b.a-.43);
    gl_FragColor=vec4(mix(col,haze,smoothstep(75.,210.,length(d))),alpha*.67*smoothstep(.5,14.,length(d)));
  }`
const u=value=>({value})
const raw=c=>C(c).convertLinearToSRGB()
export function buildSky({scene,camera,renderer,small}){
  const random=seed(722)
  const uniforms={
    weather:u(noiseMap()),t:u(0),day:u(0),dusk:u(1),night:u(0),sun:u(V()),moon:u(V()),
    haze:u(raw(0xb9abb0)),snow:u(0)
  }
  const shader=(vertexShader,fragmentShader,options={})=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,...options})
  const dome=meshOf(scene,new T.SphereGeometry(860,43,24),shader(`
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,domeFragment,{side:T.BackSide,depthWrite:false}),false,false)
  dome.renderOrder=9
  const starfield=new T.BufferGeometry(),stars=[],brightness=[]
  for(let i=0;i<4700;i++){
    const a=random()*TAU,y=random(),r=Math.sqrt(1-y*y)
    stars.push(740*r*Math.cos(a),740*y,740*r*Math.sin(a))
    brightness.push(Math.pow(random(),3.9))
  }
  starfield.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  starfield.setAttribute('spark',new T.Float32BufferAttribute(brightness,1))
  const stellar=new T.Points(starfield,shader(`
    uniform float night,t;
    attribute float spark;
    varying float v;
    void main(){
      v=night*smoothstep(13.,170.,position.y)*(.47+.55*spark)*(.77+.23*sin(position.x+t*2.2));
      gl_PointSize=.93+spark*2.81;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,`
    varying float v;
    void main(){
      float m=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(.88,.942,1.,m*v);
    }`,{transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  stellar.frustumCulled=false
  stellar.renderOrder=-8
  scene.add(stellar)
  // 起伏云海本身是一张可变形的三维网格，低处的雾团在山壁前后穿行。
  const cloudLayer=meshOf(scene,new T.PlaneGeometry(650,650,small?88:148,small?88:148).rotateX(-Math.PI/2),
    shader(cloudField+`
      varying vec3 p;
      void main(){
        p=position;
        vec2 uv;
        vec4 field,puff;
        p.y=cloudAt(p.xz,field,puff,uv);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,cloudFragment,{side:T.DoubleSide}),false,false)
  cloudLayer.frustumCulled=false
  cloudLayer.renderOrder=8
  const vapour=shader(`
    uniform float t;
    varying vec2 tex;
    varying vec3 point;
    void main(){
      tex=uv;
      vec3 center=instanceMatrix[3].xyz;
      center.x+=sin(t*.036+center.z)*4.;
      center.y+=.74*sin(t*.067+center.x);
      vec2 extent=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
      vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
      point=center+right*position.x*extent.x+vec3(0.,extent.y*position.y,0.);
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`,mistFragment,{depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true})
  const mist=new T.InstancedMesh(new T.PlaneGeometry(1,1),vapour,small?96:154)
  const mat=new T.Matrix4()
  for(let i=0;i<mist.count;i++){
    const distance=31+Math.pow(random(),1.45)*150,a=random()*TAU,h=random()
    const w=distance*.38+random()*32
    mat.makeScale(w,6+random()*10+distance*.056,1)
    mat.setPosition(Math.cos(a)*distance,-11+distance*.073+h*9,Math.sin(a)*distance)
    mist.setMatrixAt(i,mat)
  }
  mist.frustumCulled=false;mist.renderOrder=-6
  scene.add(mist)
  const ambient=new T.HemisphereLight(0xffedcf,0xd2b87a,1.8)
  const light=new T.DirectionalLight(0xffd48b,3.3)
  const target=light.target
  scene.add(ambient,light,target)
  scene.fog=new T.FogExp2(0xc9b3a8,.0104)
  light.castShadow=true
  light.shadow.mapSize.setScalar(small?1024:2048)
  light.shadow.bias=-.0002
  light.shadow.normalBias=.028
  light.shadow.radius=2.25
  Object.assign(light.shadow.camera,{left:-21,right:21,bottom:-21,top:21,near:1,far:115})
  light.shadow.camera.updateProjectionMatrix()
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  let lastShadow=-10
  const gradients=[
    [uniforms.haze.value,raw(0xc4d6e5),raw(0xb4aec2),raw(0x324568)],
    [ambient.color,C(0xfff8ed),C(0xffe2d3),C(0x98b9e9)],
    [ambient.groundColor,C(0xc6cdd2),C(0x988994),C(0x404467)],
    [light.color,C(0xfff0d6),C(0xffb165),C(0xa4cfff)]
  ]
  function update(hour,time,season,delta,instant){
    const a=(hour-6)*TAU/24
    const sun=uniforms.sun.value.set(.59*Math.sin(a)-.008*Math.cos(a),.846*Math.sin(a),Math.cos(a)).normalize()
    const moon=uniforms.moon.value.set(.47*Math.cos(a)-.74*Math.sin(a),-.355*Math.sin(a)-.03,Math.cos(a)+.49*Math.sin(a)).normalize()
    const night=1-smoothstep(sun.y,-.197,.014),day=smoothstep(sun.y,.054,.413),dusk=1-night-day
    uniforms.day.value=day;uniforms.night.value=night;uniforms.dusk.value=dusk;uniforms.t.value=time
    uniforms.snow.value=lerp(uniforms.snow.value,season==='winter'?1:0,instant?1:1-Math.exp(-3*delta))
    dome.position.copy(camera.position)
    stellar.position.copy(camera.position)
    stellar.visible=night>.01
    for(const [color,noon,twilight,midnight] of gradients){
      color.setRGB(
        noon.r*day+twilight.r*dusk+midnight.r*night,
        noon.g*day+twilight.g*dusk+midnight.g*night,
        noon.b*day+twilight.b*dusk+midnight.b*night)
    }
    scene.fog.color.copy(uniforms.haze.value).convertSRGBToLinear()
    const valleyFog=(1-smoothstep(camera.position.y,-10.5,-3.5))*smoothstep(Math.hypot(camera.position.x+13.25,camera.position.z+7.1),7.,23.)
    scene.fog.density=.0082+night*.0027+.036*valleyFog
    ambient.intensity=2.23*day+1.96*dusk+1.27*night
    light.intensity=2.96*day+4.38*dusk+1.08*night
    target.position.set(3.2,4,.4)
    light.position.copy(sun).lerp(moon,night)
    light.position.y=Math.max(.145,light.position.y)
    light.position.normalize().multiplyScalar(55).add(target.position)
    if(Math.abs(lastShadow-hour)>.008){
      renderer.shadowMap.needsUpdate=true
      lastShadow=hour
    }
  }
  return {...uniforms,uniforms,update}
}

