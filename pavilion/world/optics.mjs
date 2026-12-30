import * as T from '../lib/three.module.min.js'
import {V,C,clamp} from './base.mjs'

// 深度只来自本帧的三维物体。小半径遮蔽压实器物和柱脚，主光以太阳的投影为准。
const vertexShader=`
varying vec2 q;
void main(){
  q=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`
const screenShader=`
  uniform sampler2D frame,depth,halo;
  uniform vec2 pixel,fov,source;
  uniform float nearZ,farZ,dusk,day,night,sourceGain;
  varying vec2 q;
  float distanceAt(vec2 uv){
    float z=texture2D(depth,uv).r;
    return nearZ*farZ/(farZ+z*(nearZ-farZ));
  }
  vec3 viewAt(vec2 uv){
    float l=distanceAt(uv);
    return vec3((uv*2.-1.)*fov,-1.)*l;
  }
  float hash(vec2 pt){return fract(52.982*fract(dot(pt,vec2(.06711056,.00583715))));}
  float contact(vec3 p,float rotation){
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 n=normalize(cross(dx,dy));
    float l=-p.z;
    if(l>86.)return 1.;
    float r=clamp(.106+l*.021,.1,1.525);
    vec2 reach=clamp(.5*r/l/fov,pixel*5.,pixel*43.);
    vec2 line=vec2(cos(rotation),sin(rotation));
    mat2 roll=mat2(-.7374,.6755,-.6755,-.7374);
    float ao=0.;
    const int samples=AO_SAMPLES;
    for(int i=0;i<samples;i++){
      line=roll*line;
      float t=(float(i)+.48)/float(samples);
      vec3 v=viewAt(q+reach*line*(.063+.944*t*t))-p;
      float len=length(v);
      float height=dot(n,v)/(len+.0001);
      ao+=max(.0,height-.129)*smoothstep(.0002,.004,len)*(1.-smoothstep(r*.38,r*1.52,len));
    }
    return mix(clamp(1.-ao*(2.73/float(samples)),.429,1.),1.,smoothstep(32.,86.,l));
  }
  float sunbeam(){
    if(sourceGain<.012)return 0.;
    vec2 ray=source-q;
    float lit=.0;
    float phase=hash(gl_FragCoord.xy);
    for(int i=0;i<12;i++){
      float t=(float(i)+phase)/12.;
      float z=distanceAt(q+ray*t*.948);
      lit+=smoothstep(132.,505.,z)*(1.-.75*t);
    }
    float radius=length(ray*vec2(pixel.y/pixel.x,1.));
    return lit*.132*exp(-radius*4.5)*sourceGain;
  }
  vec3 film(vec3 x){
    // 轻微高光压缩，避免把灯罩与水花都截成纯白。
    vec3 low=x*(1.035+.055*dusk);
    vec3 k=max(low-.644,vec3(0.));
    return low-k+.405*(1.-exp(-k/.405));
  }
  void main(){
    vec3 p=viewAt(q);
    float grain=hash(gl_FragCoord.xy)-.5;
    vec3 rgb=texture2D(frame,q).rgb;
    float shade=contact(p,grain*6.28);
    rgb*=mix(vec3(shade),vec3(1.),.15);
    vec3 bleed=texture2D(halo,q).rgb;
    rgb+=bleed*vec3(.307,.258,.211);
    float light=sunbeam();
    rgb+=vec3(.41,.201,.072)*light;
    rgb+=vec3(.075,.009,.0)*exp(-length((q-source)*vec2(pixel.y/pixel.x,1.))*15.)*sourceGain;
    float l=dot(rgb,vec3(.2126,.7152,.0722));
    float darks=(1.-smoothstep(.021,.54,l));
    vec3 balance=vec3(.82,.935,1.14)*dusk+vec3(.939,1.,1.05)*day+vec3(.85,.98,1.115)*night;
    rgb*=mix(vec3(1.),balance,darks*.67);
    rgb=film(rgb);
    rgb=pow(max(rgb,vec3(0.)),vec3(1.112));
    rgb=pow(rgb,vec3(.45455));
    rgb=vec3(.018,.025,.039)+rgb*vec3(.997,.991,.975);
    float vignette=length((q-.5)*vec2(.98,1.06));
    rgb*=1.-smoothstep(.33,.799,vignette)*.189;
    rgb+=grain*.011;
    gl_FragColor=vec4(rgb,1.);
  }`
const blurShader=`
  uniform sampler2D frame;
  uniform vec2 delta;
  uniform float isolate;
  varying vec2 q;
  vec3 sampleAt(vec2 p){
    vec3 c=texture2D(frame,p).rgb;
    return max(vec3(0.),min(c,vec3(4.))-vec3(.584*isolate));
  }
  void main(){
    vec3 sum=sampleAt(q)*.227027;
    sum+=(sampleAt(q+delta*1.384615)+sampleAt(q-delta*1.384615))*.316216;
    sum+=(sampleAt(q+delta*3.230769)+sampleAt(q-delta*3.230769))*.07027;
    gl_FragColor=vec4(sum,1.);
  }`
const val=value=>({value})
export function setupOptics(env){
  const {renderer,scene,camera,small,sky}=env
  const half=renderer.extensions.has('EXT_color_buffer_float')&&!small
  // 标准材质在离屏缓冲中输出线性颜色。自写的天空、水汽按同一色域合成。
  const touched=new Set()
  scene.traverse(o=>{
    const m=o.material
    if(!m?.isShaderMaterial||touched.has(m))return
    touched.add(m)
    m.fragmentShader=m.fragmentShader.replace(/}\s*$/, 'gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(.0)),vec3(2.2));\n}')
  })
  const type=half?T.HalfFloatType:T.UnsignedByteType
  const input=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:small?0:2})
  const a=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
  const b=a.clone()
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const diffuse={frame:val(null),delta:val(new T.Vector2()),isolate:val(1)}
  const blur=new T.ShaderMaterial({uniforms:diffuse,vertexShader,fragmentShader:blurShader,depthTest:false,depthWrite:false})
  const us={...sky.uniforms,frame:val(input.texture),depth:val(input.depthTexture),halo:val(b.texture),
    pixel:val(new T.Vector2()),fov:val(new T.Vector2()),source:val(new T.Vector2()),
    nearZ:val(camera.near),farZ:val(camera.far),sourceGain:val(0)}
  const final=new T.ShaderMaterial({uniforms:us,vertexShader,fragmentShader:screenShader,
    defines:{AO_SAMPLES:small?6:12},depthWrite:false,depthTest:false})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),blur)
  quad.frustumCulled=false
  const sun=V(),dir=V()
  function draw(){
    const w=renderer.domElement.width,h=renderer.domElement.height
    if(w!==input.width||h!==input.height){
      input.setSize(w,h)
      a.setSize(Math.ceil(w/5),Math.ceil(h/5))
      b.setSize(a.width,a.height)
      us.pixel.value.set(1/w,1/h)
    }
    const k=Math.tan(camera.fov*Math.PI/360)
    us.fov.value.set(k*camera.aspect,k)
    sun.copy(sky.sun.value).multiplyScalar(362).add(camera.position).project(camera)
    us.source.value.set((1+sun.x)*.5,(1+sun.y)*.5)
    const facing=camera.getWorldDirection(dir).dot(sky.sun.value)
    us.sourceGain.value=(sky.dusk.value+.42*sky.day.value)*clamp(3*(facing-.56),0,1)*clamp(sky.sun.value.y*13+.25,0,1)
    renderer.setRenderTarget(input)
    renderer.render(scene,camera)
    const metrics={triangles:renderer.info.render.triangles,calls:renderer.info.render.calls}
    quad.material=blur
    diffuse.frame.value=input.texture
    diffuse.isolate.value=1
    diffuse.delta.value.set(1.94/a.width,0)
    renderer.setRenderTarget(a)
    renderer.render(quad,ortho)
    diffuse.frame.value=a.texture
    diffuse.isolate.value=0
    diffuse.delta.value.set(0,2.22/a.height)
    renderer.setRenderTarget(b)
    renderer.render(quad,ortho)
    renderer.setRenderTarget(null)
    quad.material=final
    renderer.render(quad,ortho)
    return metrics
  }
  return draw
}
