import * as T from '../lib/three.module.min.js'
import {V} from './base.mjs'

// 栈道的三维轮廓只用于铺板和扶手。人的移动由输入与实际几何碰撞决定。
const downhill=[
  [-9.73,3.4,-12.66],[-8.94,3.37,-10.74],[-7.65,1.66,-7.77],[-7.,.03,-4.85],
  [-7.61,-1.531,-2.26],[-9.43,-3.581,-.45],[-11.35,-4.82,.79],[-14.74,-6.35,.61],
  [-16.53,-7.24,-.28],[-17.21,-8.29,-2.71],[-17.53,-8.28,-4.64]
].map(p=>V(...p))
export const boardwalk=new T.CatmullRomCurve3(downhill)
const N=83
export const planks=Array.from({length:N+1},(_,i)=>boardwalk.getPointAt(i/N))
