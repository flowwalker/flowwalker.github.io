import * as T from '../lib/three.module.min.js'
import {MeshBVH} from '../lib/terrain-bvh.mjs'
import {V} from './base.mjs'

// 从可见网格生成一次空间索引。兼容合批的桥板、栏杆和复用的崖壁。
// 复制索引而不重排渲染几何，保留模型的材质分组、实例顺序与阴影。
export function solids({scene},terrain){
  const parts=[]
  let vertices=0,indices=0
  function add(g,matrix,count=1,instances=null){
    const n=g.attributes.position.count
    vertices+=n*count
    indices+=(g.index?.count||n)*count
    parts.push({g,matrix,count,instances})
  }
  scene.updateMatrixWorld(true)
  scene.traverse(m=>{
    if(!m.isMesh||m.material?.transparent)return
    let solid=m.material?.userData.solid
    for(let p=m;p&&solid==null;p=p.parent)solid=p.userData.solid
    if(!solid)return
    add(m.geometry,m.matrixWorld,m.count||1,m.isInstancedMesh?m:null)
  })
  const stem=new T.CylinderGeometry(.37,1,1,6)
  const builder=new T.Object3D()
  for(const {p,size,type,lean} of terrain.trees){
    if(type==='bush'||size<1.9)continue
    const h=size*.687
    builder.rotation.z=lean
    builder.scale.set(size*.028,h,size*.028)
    builder.position.set(0,h/2,0).applyQuaternion(builder.quaternion).add(p)
    builder.updateMatrix()
    add(stem,builder.matrix.clone())
  }
  const positions=new Float32Array(vertices*3),faces=new Uint32Array(indices)
  const v=V(),inst=new T.Matrix4(),world=new T.Matrix4()
  let start=0,index=0
  for(const {g,matrix,count,instances} of parts){
    const attr=g.attributes.position
    for(let j=0;j<count;j++){
      if(instances){
        instances.getMatrixAt(j,inst)
        world.multiplyMatrices(matrix,inst)
      }else world.copy(matrix)
      for(let i=0;i<attr.count;i++)
        v.fromBufferAttribute(attr,i).applyMatrix4(world).toArray(positions,(start+i)*3)
      if(g.index){
        for(const a of g.index.array)faces[index++]=start+a
      }else for(let i=0;i<attr.count;i++)faces[index++]=start+i
      start+=attr.count
    }
  }
  return {positions,faces}
}
export function buildIndex({positions,faces},data){
  const surface=new T.BufferGeometry()
  surface.setAttribute('position',new T.BufferAttribute(positions,3))
  surface.setIndex(new T.BufferAttribute(faces,1))
  return data?MeshBVH.deserialize(data,surface,{setIndex:false}):new MeshBVH(surface,{maxLeafTris:15,maxDepth:67})
}
export function solidWorld(env,terrain){
  return navigatorFor(buildIndex(solids(env,terrain)))
}
export async function prepareSpace(env,terrain){
  const geom=solids(env,terrain)
  if(typeof Worker!=='undefined'){
    let worker
    try{
      // 三角形划分在单独的线程里完成，山门可以先显现。
      worker=new Worker(new URL('space-worker.mjs',import.meta.url),{type:'module'})
      const data=await new Promise((resolve,reject)=>{
        worker.onmessage=event=>resolve(event.data)
        worker.onerror=reject
        worker.postMessage(geom,[geom.positions.buffer,geom.faces.buffer])
      })
      return navigatorFor(buildIndex(data,data.tree))
    }catch{
      return solidWorld(env,terrain)
    }finally{worker?.terminate()}
  }
  return navigatorFor(buildIndex(geom))
}
function navigatorFor(bvh){
  const ray=new T.Ray(),down=V(0,-1,0)
  function ground(x,y,z,reach){
    ray.origin.set(x,y,z)
    ray.direction.copy(down)
    const h=bvh.raycastFirst(ray,T.DoubleSide,0,reach)
    if(h&&Math.abs(h.face.normal.y)>.48)return h.point.y
    return -Infinity
  }
  const axis=new T.Line3(),bounds=new T.Box3(),push=V(),bodyPoint=V(),wallPoint=V()
  let radius,hit
  const collide={
    intersectsBounds:box=>box.intersectsBox(bounds),
    intersectsTriangle:tri=>{
      const len=tri.closestPointToSegment(axis,wallPoint,bodyPoint)
      if(len>=radius||len<.000001)return false
      push.subVectors(bodyPoint,wallPoint).multiplyScalar((radius-len)/len)
      axis.start.add(push)
      axis.end.add(push)
      hit=true
    }
  }
  // 以胶囊体近似人的体积。步行时给足尖预留一级台阶的高度，飞行时保护镜头。
  function resolve(eye,flight=false){
    radius=flight?.206:.228
    const lower=flight?0:-1.033
    const upper=flight?.003:-.132
    hit=false
    axis.start.set(eye.x,eye.y+lower,eye.z)
    axis.end.set(eye.x,eye.y+upper,eye.z)
    for(let j=0;j<2;j++){
      bounds.makeEmpty().expandByPoint(axis.start).expandByPoint(axis.end).expandByScalar(radius)
      bvh.shapecast(collide)
      if(!hit)break
    }
    eye.copy(axis.start)
    eye.y-=lower
    return hit
  }
  function visible(a,b,margin=.23){
    const d=ray.direction.subVectors(b,a).length()
    if(d<=margin+.12)return true
    ray.origin.copy(a)
    ray.direction.normalize()
    return !bvh.raycastFirst(ray,T.DoubleSide,.061,d-margin)
  }
  return {ground,resolve,visible,triangleCount:bvh.geometry.index.count/3}
}
