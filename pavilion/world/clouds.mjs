// 云海与山岩共用一份流场。晨光、云底暗部和浪峰的位置随山风一起变化。
export const cloudField=`
  uniform float t;
  uniform sampler2D weather;
  float cloudAt(vec2 world,out vec4 field,out vec4 puff,out vec2 uv){
    uv=world*.004+vec2(t*.00057,t*.00038);
    field=texture2D(weather,uv);
    puff=texture2D(weather,uv*3.9+field.bg*.081-vec2(t*.001,0.));
    return -14.2+(field.b-.5)*18.+(puff.b-.5)*7.+smoothstep(40.,242.,length(world))*14.;
  }`

export const cloudColour=cloudField+`
  uniform float day,dusk,night;
  uniform vec3 sun,haze;
  vec3 cloudTint(vec3 p,vec4 field,vec4 puff,vec2 uv){
    vec4 detail=texture2D(weather,uv*13.51+vec2(0.,t*.00053));
    float volume=field.b*.58+puff.b*.307+detail.g*.113;
    vec3 d=p-cameraPosition;
    float dist=length(d);
    float sunward=pow(max(dot(normalize(d),sun),0.),5.);
    vec3 light=day*vec3(.988,.977,.947)+dusk*vec3(.966,.833,.776)+night*vec3(.241,.294,.43);
    vec3 shadow=day*vec3(.553,.716,.805)+dusk*vec3(.432,.498,.663)+night*vec3(.072,.133,.233);
    float l=smoothstep(.24,.84,volume+.12*(field.a+puff.a-1.)+.087*detail.a);
    vec3 color=mix(shadow,light,l)+vec3(.332,.123,.036)*dusk*sunward;
    return mix(color,haze,smoothstep(75.,360.,dist));
  }`

// 在云面上方形成有厚度的消隐带，掩去网格交界处的硬切线。
export function veil(shader,sky,position){
  for(const name of ['t','weather','day','dusk','night','sun','haze'])shader.uniforms[name]=sky[name]
  shader.fragmentShader=cloudColour+'\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
    #include <fog_fragment>
    vec3 cliff=${position};
    float rangeToAxis=length(cliff.xz);
    if(rangeToAxis>20.&&cliff.y<23.){
      vec4 cell, tuft;
      vec2 wind;
      float base=cloudAt(cliff.xz,cell,tuft,wind);
      vec4 whorl=texture2D(weather,wind*5.42+cliff.y*.022+cell.gb*.075);
      float height=cliff.y-base+(whorl.b-.49)*6.9;
      float extent=11.+7.4*tuft.b+4.3*cell.b;
      float mist=(1.-smoothstep(1.4,extent,height))*smoothstep(20.,38.,rangeToAxis);
      vec3 light=cloudTint(cliff,cell,tuft,wind);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(max(light,vec3(.0)),vec3(2.2)),mist);
    }`)
}
