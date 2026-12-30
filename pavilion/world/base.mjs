import * as T from '../lib/three.module.min.js'
import {veil} from './clouds.mjs'
import { GLTFLoader } from '../lib/GLTFLoader.mjs'
import { MeshoptDecoder } from '../lib/meshopt.mjs'

export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const C=c=>new T.Color(c)
export const TAU=Math.PI*2
export const {lerp,clamp,smoothstep,degToRad:radians}=T.MathUtils
export const mixPoint=(a,b,k)=>a.clone().lerp(b,k)
export const seed=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
export function hash(x,z){
  let i=Math.imul(x,2246822519)^Math.imul(z,3266489917)
  i=Math.imul(i^(i>>>16),0x7feb352d)
  i=Math.imul(i^(i>>>15),0x846ca68b)
  return ((i^(i>>>16))>>>0)/4294967296
}
export function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z)
  const tx=smoothstep(x-i,0,1),tz=smoothstep(z-j,0,1)
  return lerp(lerp(hash(i,j),hash(i+1,j),tx),lerp(hash(i,j+1),hash(i+1,j+1),tx),tz)
}
export function fbm(x,z,n=5){
  let a=.5, y=0
  for(let i=0;i<n;i++){
    y+=a*noise(x,z)
    const r=x*1.69-z*1.15+11.6
    z=x*1.15+z*1.69-27.9;x=r;a*=.51
  }
  return y
}
// 四个通道分别提供无缝噪声、细浪、云团和云团斜率。纯数据，没有预制背景。
export function noiseMap(){
  const n=256, pixels=new Uint8Array(n*n*4),cloud=new Float32Array(n*n)
  const index=(x,y)=>(y&255)*n+(x&255)
  const sample=(x,y,s)=>{
    const a=x/s,b=y/s,i=Math.floor(a),j=Math.floor(b)
    const u=smoothstep(a-i,0,1),v=smoothstep(b-j,0,1)
    const h=(a,b)=>hash(a%(n/s),b%(n/s))
    return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)
  }
  for (let j=0;j<n;j++) for (let i=0;i<n;i++){
    const k=index(i,j), w=sample(i,j,8)*.51+sample(i,j,4)*.28+sample(i,j,2)*.15+hash(i,j)*.06
    cloud[k]=sample(i,j,32)*.46+sample(i,j,16)*.28+w*.26
    pixels[k*4]=hash(i,j)*255
    pixels[k*4+1]=w*255
    pixels[k*4+2]=cloud[k]*255
  }
  for (let j=0;j<n;j++) for (let i=0;i<n;i++){
    const slope=cloud[index(i+1,j-2)]-cloud[index(i-1,j+2)]
    pixels[index(i,j)*4+3]=clamp(128+slope*570,0,255)
  }
  const tex=new T.DataTexture(pixels,n,n,T.RGBAFormat)
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const textures=new T.TextureLoader()
export async function loadArt(){
  const maps={},models={}
  const scans=['granite','ledge','moss','fern','brush']
  const patterns=['rock_face_03','mossy_rock','dark_wood','granite_tile_04','knotted_pine_bark','aerial_grass_rock']
  const names=['ash','pine',...patterns.flatMap(n=>[n,n+'_arm',n+'_nor_gl']),...scans.flatMap(n=>[n,n+'_n'])]
  const uri=s=>new URL('../'+s,import.meta.url).href
  await Promise.all([
    ...names.map(async name=>{
      const map=await textures.loadAsync(uri('textures/'+name+'.webp'))
      if(!/(_n|_nor_gl|_arm)$/.test(name))map.colorSpace=T.SRGBColorSpace
      if(scans.includes(name.replace(/_n$/,'')))map.flipY=false
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4
      maps[name]=map
    }),
    ...['pavilion','study','trees','soot',...scans].map(async name=>{
      const asset=await loader.loadAsync(uri('models/'+name+'.glb'))
      models[name]=asset.scene
      asset.scene.updateMatrixWorld(true)
    })
  ])
  return {models,maps}
}
export function meshOf(parent,geometry,material,cast=false,receive=true) {
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=cast
  mesh.receiveShadow=receive
  parent.add(mesh)
  return mesh
}
export function geometry(pos,triangles,colors,uvs){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if (triangles) g.setIndex(triangles)
  if (colors?.length) g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if (uvs?.length) g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  g.computeVertexNormals()
  return g
}
export function grid(cols,rows,emit){
  const positions=[],indices=[],rgb=[],uvs=[]
  for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){
    const k=positions.length/3
    const {p,c,uv}=emit(j/cols,i/rows,j,i)
    p.toArray(positions,k*3)
    if(c)c.toArray(rgb,k*3)
    uvs.push(...(uv || [j/cols,i/rows]))
    if (i<rows && j<cols) indices.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)
  }
  return geometry(positions,indices,rgb,uvs)
}
export const matte=(hex,options={})=>new T.MeshLambertMaterial({color:hex,...options})
const up=V(0,1,0)
const tmp=new T.Object3D()
export class Batch{
  constructor(parent,g,m,cast=true,receive=true){
    Object.assign(this,{parent,g,m,cast,receive,items:[]})
  }
  add(p,scale,color,rotation=0){
    tmp.position.copy(p)
    if(typeof scale==='number')tmp.scale.setScalar(scale)
    else tmp.scale.copy(scale)
    if(rotation?.isQuaternion)tmp.quaternion.copy(rotation)
    else if(rotation?.isEuler)tmp.rotation.copy(rotation)
    else tmp.rotation.set(0,rotation,0)
    tmp.updateMatrix()
    this.items.push([tmp.matrix.clone(),color?.isColor?color.clone():C(color??0xffffff)])
  }
  link(a,b,r,colour,d=r){
    const delta=b.clone().sub(a)
    const scale=V(r,delta.length()+.005,d)
    this.add(mixPoint(a,b,.5),scale,colour,new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
  }
  // 按地块剔除镜头外的树和岩石。保留原序号，以便切换季节时仍能找到对应树冠。
  patches(size=42){
    const triangles=(this.g.index?.count||this.g.attributes.position.count)*this.items.length/3
    const bins=new Map()
    this.items.forEach(([matrix],i)=>{
      const e=matrix.elements
      const id=triangles<35000?0:Math.round(e[12]/size)*1024+Math.round(e[14]/size)
      if(!bins.has(id))bins.set(id,[])
      bins.get(id).push(i)
    })
    const all=this.items
    const groups=[]
    for(const ids of bins.values()){
      this.items=ids.map(i=>all[i])
      groups.push({mesh:this.flush(),ids})
    }
    return groups
  }
  flush(){
    if(!this.items.length)return null
    const mesh=new T.InstancedMesh(this.g,this.m,this.items.length)
    this.items.forEach(([mat,col],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,col)})
    mesh.receiveShadow=this.receive
    mesh.castShadow=this.cast
    mesh.computeBoundingSphere()
    this.parent.add(mesh)
    this.items.length=0
    return mesh
  }
}
export const cubes=(root,mat=matte(0xffffff),cast=true)=>new Batch(root,new T.BoxGeometry(),mat,cast)
export const rods=(root,mat=matte(0xffffff),cast=true,n=7)=>new Batch(root,new T.CylinderGeometry(1,1,1,n),mat,cast)
export const stones=(root,mat,cast=true)=>new Batch(root,new T.DodecahedronGeometry(1,0),mat,cast)
export function path(root,material,points,radius,segments=18,sides=6){
  return meshOf(root,new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,radius,sides,false),material)
}
export function pointLight(root,position,power,range,colour=0xffa140){
  const lamp=new T.PointLight(colour,power,range,1.7)
  lamp.position.copy(position);root.add(lamp);return lamp
}
export function attachUniforms(material,key,fn){
  material.onBeforeCompile=fn
  material.customProgramCacheKey=()=>key
  return material
}
// 在物体的三组投影上混合天然材质。坡度、海拔与积雪共用同一套世界坐标。
export function surface(env,kind,repeat=1,strength=.82,snow=true,vertexColors=false,grainDirection=0){
  const {art,sky}=env
  const mat=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,vertexColors,roughness:.94})
  mat.userData.texture=kind
  return attachUniforms(mat,'surface-v4-'+(kind==='rock_face_03'||kind==='knotted_pine_bark'),shader=>{
    const us=shader.uniforms
    us.uPattern={value:art.maps[kind]}
    us.uRelief={value:art.maps[kind+'_nor_gl']}
    us.uArm={value:art.maps[kind+'_arm']}
    us.uScale={value:repeat}
    us.uStrata={value:kind==='rock_face_03'?1:0}
    us.uWood={value:kind==='dark_wood'?1:0}
    us.uDirection={value:grainDirection}
    us.uStrength={value:strength}
    us.uFrost=snow?sky.snow:{value:0}
    shader.vertexShader='varying vec3 vStone;varying vec3 vSlope;\n'+shader.vertexShader.replace('#include <project_vertex>', `
      vec4 place=vec4(transformed,1.);
      #ifdef USE_INSTANCING
       place=instanceMatrix*place;
      #endif
      vStone=(modelMatrix*place).xyz;
      vSlope=inverseTransformDirection(transformedNormal,viewMatrix);
      #include <project_vertex>
    `)
    shader.fragmentShader='varying vec3 vStone;varying vec3 vSlope;uniform sampler2D uPattern,uRelief,uArm;uniform float uScale,uStrength,uFrost,uStrata,uWood,uDirection;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 surfaceDir=normalize(vSlope);
      vec3 w=pow(abs(surfaceDir),vec3(5.));
      w/=max(.0001,w.x+w.y+w.z);
      vec3 p=vStone*uScale;
      p.y*=mix(1.,.59,uStrata);
      p.x*=mix(1.,.71,uWood);
      p.y+=.0046*uWood*sin(p.x*7.87+sin(p.z*4.31));
      // 柱材沿竖向走纹，地板木纹和板条的长边一致。
      if(uDirection>1.5)p.xz=p.zx;
      else if(uDirection>.5)p=vec3(p.y,p.x+p.z,p.y);
      vec3 orm=texture2D(uArm,p.zy).rgb*w.x+texture2D(uArm,p.xz).rgb*w.y+texture2D(uArm,p.xy).rgb*w.z;
      vec3 grain=texture2D(uPattern,p.zy).rgb*w.x+texture2D(uPattern,p.xz).rgb*w.y+texture2D(uPattern,p.xy).rgb*w.z;
      vec3 materialColor=grain*3.61+.047;
      float fibre=dot(grain,vec3(.42,.42,.16));
      vec3 timber=vec3(clamp(.11+8.5*fibre,.147,1.89))*vec3(1.12,.972,.78);
      vec3 pattern=mix(materialColor,timber,uWood);
      diffuseColor.rgb*=mix(vec3(1.),pattern,mix(uStrength,.87,uWood));
      diffuseColor.rgb*=mix(.34,1.,orm.r);
      diffuseColor.rgb*=1.+.26*uWood;
      float cover=smoothstep(.34,.86,surfaceDir.y+grain.r*.42);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.91,1.),uFrost*cover*.93);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(orm.g*.78+.145-uWood*.15,.33,.975);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 ax=texture2D(uRelief,p.zy).rg*2.-1.;
      vec2 ay=texture2D(uRelief,p.xz).rg*2.-1.;
      vec2 az=texture2D(uRelief,p.xy).rg*2.-1.;
      vec3 bump=vec3(0.,ax.y,ax.x)*w.x+vec3(ay.x,0.,ay.y)*w.y+vec3(az,0.)*w.z;
      normal=normalize(normal+mat3(viewMatrix)*bump*(.78+uStrata*.59)*faceDirection);
    `)
    if(kind==='rock_face_03'||kind==='knotted_pine_bark')veil(shader,sky,'vStone')
  })
}


// gltfpack 把顶点量化到整数并在节点矩阵上做逆变换。复用几何前先还原成米。
export function flatten(object){
  const g=object.geometry.clone()
  const a=g.attributes.position
  const xyz=new Float32Array(a.count*3)
  for(let i=0;i<a.count;i++){
    xyz[i*3]=a.getX(i);xyz[i*3+1]=a.getY(i);xyz[i*3+2]=a.getZ(i)
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.applyMatrix4(object.matrixWorld)
  g.computeBoundingSphere()
  return g
}
