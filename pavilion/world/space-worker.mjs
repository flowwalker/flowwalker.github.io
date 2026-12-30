import {MeshBVH} from '../lib/terrain-bvh.mjs'
import {buildIndex} from './collision.mjs'

self.onmessage=({data})=>{
  const tree=MeshBVH.serialize(buildIndex(data),{cloneBuffers:false})
  const transfers=[data.positions.buffer,data.faces.buffer,...tree.roots]
  self.postMessage({...data,tree},transfers)
}
