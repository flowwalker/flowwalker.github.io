import{BufferAttribute as Si,Box3 as In,FrontSide as vn}from"./three.module.min.js";var Le=Math.pow(2,-24),zt=Symbol("SKIP_GENERATION");import{BufferAttribute as Vn}from"./three.module.min.js";function zn(n){return n.index?n.index.count:n.attributes.position.count}function G(n){return zn(n)/3}function Un(n,e=ArrayBuffer){return n>65535?new Uint32Array(new e(4*n)):new Uint16Array(new e(2*n))}function Ce(n,e){if(!n.index){let t=n.attributes.position.count,i=e.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,o=Un(t,i);n.setIndex(new Vn(o,1));for(let a=0;a<t;a++)o[a]=a}}function ue(n,e){let t=G(n),i=e||n.drawRange,o=i.start/3,a=(i.start+i.count)/3,s=Math.max(0,o),c=Math.min(t,a)-s;return[{offset:Math.floor(s),count:Math.floor(c)}]}function pe(n,e){if(!n.groups||!n.groups.length)return ue(n,e);let t=[],i=new Set,o=e||n.drawRange,a=o.start/3,s=(o.start+o.count)/3;for(let r of n.groups){let p=r.start/3,f=(r.start+r.count)/3;i.add(Math.max(a,p)),i.add(Math.min(s,f))}let c=Array.from(i.values()).sort((r,p)=>r-p);for(let r=0;r<c.length-1;r++){let p=c[r],f=c[r+1];t.push({offset:Math.floor(p),count:Math.floor(f-p)})}return t}function Re(n,e){let t=G(n),i=pe(n,e).sort((s,c)=>s.offset-c.offset),o=i[i.length-1];o.count=Math.min(t-o.offset,o.count);let a=0;return i.forEach(({count:s})=>a+=s),t!==a}function Ut(n,e,t,i,o){let a=1/0,s=1/0,c=1/0,r=-1/0,p=-1/0,f=-1/0,u=1/0,l=1/0,m=1/0,b=-1/0,S=-1/0,w=-1/0;for(let g=e*6,h=(e+t)*6;g<h;g+=6){let x=n[g+0],y=n[g+1],d=x-y,A=x+y;d<a&&(a=d),A>r&&(r=A),x<u&&(u=x),x>b&&(b=x);let T=n[g+2],_=n[g+3],P=T-_,v=T+_;P<s&&(s=P),v>p&&(p=v),T<l&&(l=T),T>S&&(S=T);let E=n[g+4],B=n[g+5],I=E-B,D=E+B;I<c&&(c=I),D>f&&(f=D),E<m&&(m=E),E>w&&(w=E)}i[0]=a,i[1]=s,i[2]=c,i[3]=r,i[4]=p,i[5]=f,o[0]=u,o[1]=l,o[2]=m,o[3]=b,o[4]=S,o[5]=w}function Ve(n,e=null,t=null,i=null){let o=n.attributes.position,a=n.index?n.index.array:null,s=G(n),c=o.normalized,r;e===null?r=new Float32Array(s*6):r=e,t=t||0,i=i||s;let p=o.array,f=o.offset||0,u=3;o.isInterleavedBufferAttribute&&(u=o.data.stride);let l=["getX","getY","getZ"];for(let m=t;m<t+i;m++){let b=m*3,S=m*6,w=b+0,g=b+1,h=b+2;a&&(w=a[w],g=a[g],h=a[h]),c||(w=w*u+f,g=g*u+f,h=h*u+f);for(let x=0;x<3;x++){let y,d,A;c?(y=o[l[x]](w),d=o[l[x]](g),A=o[l[x]](h)):(y=p[w+x],d=p[g+x],A=p[h+x]);let T=y;d<T&&(T=d),A<T&&(T=A);let _=y;d>_&&(_=d),A>_&&(_=A);let P=(_-T)/2,v=x*2;r[S+v+0]=T+P,r[S+v+1]=P+(Math.abs(T)+P)*Le}}return r}function L(n,e,t){return t.min.x=e[n],t.min.y=e[n+1],t.min.z=e[n+2],t.max.x=e[n+3],t.max.y=e[n+4],t.max.z=e[n+5],t}function me(n){let e=-1,t=-1/0;for(let i=0;i<3;i++){let o=n[i+3]-n[i];o>t&&(t=o,e=i)}return e}function de(n,e){e.set(n)}function xe(n,e,t){let i,o;for(let a=0;a<3;a++){let s=a+3;i=n[a],o=e[a],t[a]=i<o?i:o,i=n[s],o=e[s],t[s]=i>o?i:o}}function St(n,e,t){for(let i=0;i<3;i++){let o=e[n+2*i],a=e[n+2*i+1],s=o-a,c=o+a;s<t[i]&&(t[i]=s),c>t[i+3]&&(t[i+3]=c)}}function pt(n){let e=n[3]-n[0],t=n[4]-n[1],i=n[5]-n[2];return 2*(e*t+t*i+i*e)}var J=32,Hn=(n,e)=>n.candidate-e.candidate,nt=new Array(J).fill().map(()=>({count:0,bounds:new Float32Array(6),rightCacheBounds:new Float32Array(6),leftCacheBounds:new Float32Array(6),candidate:0})),Ot=new Float32Array(6);function Oe(n,e,t,i,o,a){let s=-1,c=0;if(a===0)s=me(e),s!==-1&&(c=(e[s]+e[s+3])/2);else if(a===1)s=me(n),s!==-1&&(c=kn(t,i,o,s));else if(a===2){let r=pt(n),p=1.25*o,f=i*6,u=(i+o)*6;for(let l=0;l<3;l++){let m=e[l],w=(e[l+3]-m)/J;if(o<J/4){let g=[...nt];g.length=o;let h=0;for(let y=f;y<u;y+=6,h++){let d=g[h];d.candidate=t[y+2*l],d.count=0;let{bounds:A,leftCacheBounds:T,rightCacheBounds:_}=d;for(let P=0;P<3;P++)_[P]=1/0,_[P+3]=-1/0,T[P]=1/0,T[P+3]=-1/0,A[P]=1/0,A[P+3]=-1/0;St(y,t,A)}g.sort(Hn);let x=o;for(let y=0;y<x;y++){let d=g[y];for(;y+1<x&&g[y+1].candidate===d.candidate;)g.splice(y+1,1),x--}for(let y=f;y<u;y+=6){let d=t[y+2*l];for(let A=0;A<x;A++){let T=g[A];d>=T.candidate?St(y,t,T.rightCacheBounds):(St(y,t,T.leftCacheBounds),T.count++)}}for(let y=0;y<x;y++){let d=g[y],A=d.count,T=o-d.count,_=d.leftCacheBounds,P=d.rightCacheBounds,v=0;A!==0&&(v=pt(_)/r);let E=0;T!==0&&(E=pt(P)/r);let B=1+1.25*(v*A+E*T);B<p&&(s=l,p=B,c=d.candidate)}}else{for(let x=0;x<J;x++){let y=nt[x];y.count=0,y.candidate=m+w+x*w;let d=y.bounds;for(let A=0;A<3;A++)d[A]=1/0,d[A+3]=-1/0}for(let x=f;x<u;x+=6){let A=~~((t[x+2*l]-m)/w);A>=J&&(A=J-1);let T=nt[A];T.count++,St(x,t,T.bounds)}let g=nt[J-1];de(g.bounds,g.rightCacheBounds);for(let x=J-2;x>=0;x--){let y=nt[x],d=nt[x+1];xe(y.bounds,d.rightCacheBounds,y.rightCacheBounds)}let h=0;for(let x=0;x<J-1;x++){let y=nt[x],d=y.count,A=y.bounds,_=nt[x+1].rightCacheBounds;d!==0&&(h===0?de(A,Ot):xe(A,Ot,Ot)),h+=d;let P=0,v=0;h!==0&&(P=pt(Ot)/r);let E=o-h;E!==0&&(v=pt(_)/r);let B=1+1.25*(P*h+v*E);B<p&&(s=l,p=B,c=y.candidate)}}}}else console.warn(`MeshBVH: Invalid build strategy value ${a} used.`);return{axis:s,pos:c}}function kn(n,e,t,i){let o=0;for(let a=e,s=e+t;a<s;a++)o+=n[a*6+i*2];return o/t}var mt=class{constructor(){this.boundingData=new Float32Array(6)}};function He(n,e,t,i,o,a){let s=i,c=i+o-1,r=a.pos,p=a.axis*2;for(;;){for(;s<=c&&t[s*6+p]<r;)s++;for(;s<=c&&t[c*6+p]>=r;)c--;if(s<c){for(let f=0;f<3;f++){let u=e[s*3+f];e[s*3+f]=e[c*3+f],e[c*3+f]=u}for(let f=0;f<6;f++){let u=t[s*6+f];t[s*6+f]=t[c*6+f],t[c*6+f]=u}s++,c--}else return s}}function ke(n,e,t,i,o,a){let s=i,c=i+o-1,r=a.pos,p=a.axis*2;for(;;){for(;s<=c&&t[s*6+p]<r;)s++;for(;s<=c&&t[c*6+p]>=r;)c--;if(s<c){let f=n[s];n[s]=n[c],n[c]=f;for(let u=0;u<6;u++){let l=t[s*6+u];t[s*6+u]=t[c*6+u],t[c*6+u]=l}s++,c--}else return s}}function R(n,e){return e[n+15]===65535}function z(n,e){return e[n+6]}function U(n,e){return e[n+14]}function O(n){return n+8}function H(n,e){return e[n+6]}function Ht(n,e){return e[n+7]}var qe,Pt,kt,Ge,qn=Math.pow(2,32);function qt(n){return"count"in n?1:1+qt(n.left)+qt(n.right)}function Xe(n,e,t){return qe=new Float32Array(t),Pt=new Uint32Array(t),kt=new Uint16Array(t),Ge=new Uint8Array(t),ye(n,e)}function ye(n,e){let t=n/4,i=n/2,o="count"in e,a=e.boundingData;for(let s=0;s<6;s++)qe[t+s]=a[s];if(o)if(e.buffer){let s=e.buffer;Ge.set(new Uint8Array(s),n);for(let c=n,r=n+s.byteLength;c<r;c+=32){let p=c/2;R(p,kt)||(Pt[c/4+6]+=t)}return n+s.byteLength}else{let s=e.offset,c=e.count;return Pt[t+6]=s,kt[i+14]=c,kt[i+15]=65535,n+32}else{let s=e.left,c=e.right,r=e.splitAxis,p;if(p=ye(n+32,s),p/4>qn)throw new Error("MeshBVH: Cannot store child pointer greater than 32 bits.");return Pt[t+6]=p/4,p=ye(p,c),Pt[t+7]=r,p}}function Gn(n,e){let t=(n.index?n.index.count:n.attributes.position.count)/3,i=t>2**16,o=i?4:2,a=e?new SharedArrayBuffer(t*o):new ArrayBuffer(t*o),s=i?new Uint32Array(a):new Uint16Array(a);for(let c=0,r=s.length;c<r;c++)s[c]=c;return s}function Xn(n,e,t,i,o){let{maxDepth:a,verbose:s,maxLeafTris:c,strategy:r,onProgress:p,indirect:f}=o,u=n._indirectBuffer,l=n.geometry,m=l.index?l.index.array:null,b=f?ke:He,S=G(l),w=new Float32Array(6),g=!1,h=new mt;return Ut(e,t,i,h.boundingData,w),y(h,t,i,w),h;function x(d){p&&p(d/S)}function y(d,A,T,_=null,P=0){if(!g&&P>=a&&(g=!0,s&&(console.warn(`MeshBVH: Max depth of ${a} reached when generating BVH. Consider increasing maxDepth.`),console.warn(l))),T<=c||P>=a)return x(A+T),d.offset=A,d.count=T,d;let v=Oe(d.boundingData,_,e,A,T,r);if(v.axis===-1)return x(A+T),d.offset=A,d.count=T,d;let E=b(u,m,e,A,T,v);if(E===A||E===A+T)x(A+T),d.offset=A,d.count=T;else{d.splitAxis=v.axis;let B=new mt,I=A,D=E-A;d.left=B,Ut(e,I,D,B.boundingData,w),y(B,I,D,w,P+1);let N=new mt,M=E,Y=T-D;d.right=N,Ut(e,M,Y,N.boundingData,w),y(N,M,Y,w,P+1)}return d}}function Ye(n,e){let t=n.geometry;e.indirect&&(n._indirectBuffer=Gn(t,e.useSharedArrayBuffer),Re(t,e.range)&&!e.verbose&&console.warn('MeshBVH: Provided geometry contains groups or a range that do not fully span the vertex contents while using the "indirect" option. BVH may incorrectly report intersections on unrendered portions of the geometry.')),n._indirectBuffer||Ce(t,e);let i=e.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,o=ue(t,e.range),a=Ve(t,null,o[0].offset,o[0].count),s=e.indirect?o:pe(t,e.range);n._roots=s.map(c=>{let r=Xn(n,a,c.offset,c.count,e),p=qt(r),f=new i(32*p);return Xe(0,r,f),f})}import{Vector3 as it,Matrix4 as $e,Line3 as je}from"./three.module.min.js";import{Vector3 as Yn}from"./three.module.min.js";var X=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(e,t){let i=1/0,o=-1/0;for(let a=0,s=e.length;a<s;a++){let r=e[a][t];i=r<i?r:i,o=r>o?r:o}this.min=i,this.max=o}setFromPoints(e,t){let i=1/0,o=-1/0;for(let a=0,s=t.length;a<s;a++){let c=t[a],r=e.dot(c);i=r<i?r:i,o=r>o?r:o}this.min=i,this.max=o}isSeparated(e){return this.min>e.max||e.min>this.max}};X.prototype.setFromBox=(function(){let n=new Yn;return function(t,i){let o=i.min,a=i.max,s=1/0,c=-1/0;for(let r=0;r<=1;r++)for(let p=0;p<=1;p++)for(let f=0;f<=1;f++){n.x=o.x*r+a.x*(1-r),n.y=o.y*p+a.y*(1-p),n.z=o.z*f+a.z*(1-f);let u=t.dot(n);s=Math.min(u,s),c=Math.max(u,c)}this.min=s,this.max=c}})();var ts=(function(){let n=new X;return function(t,i){let o=t.points,a=t.satAxes,s=t.satBounds,c=i.points,r=i.satAxes,p=i.satBounds;for(let f=0;f<3;f++){let u=s[f],l=a[f];if(n.setFromPoints(l,c),u.isSeparated(n))return!1}for(let f=0;f<3;f++){let u=p[f],l=r[f];if(n.setFromPoints(l,o),u.isSeparated(n))return!1}}})();import{Triangle as jn,Vector3 as W,Vector2 as Ke,Line3 as dt,Plane as Jn}from"./three.module.min.js";import{Vector3 as ct,Vector2 as Zn,Plane as Kn,Line3 as Wn}from"./three.module.min.js";var $n=(function(){let n=new ct,e=new ct,t=new ct;return function(o,a,s){let c=o.start,r=n,p=a.start,f=e;t.subVectors(c,p),n.subVectors(o.end,o.start),e.subVectors(a.end,a.start);let u=t.dot(f),l=f.dot(r),m=f.dot(f),b=t.dot(r),w=r.dot(r)*m-l*l,g,h;w!==0?g=(u*l-b*m)/w:g=0,h=(u+g*l)/m,s.x=g,s.y=h}})(),_t=(function(){let n=new Zn,e=new ct,t=new ct;return function(o,a,s,c){$n(o,a,n);let r=n.x,p=n.y;if(r>=0&&r<=1&&p>=0&&p<=1){o.at(r,s),a.at(p,c);return}else if(r>=0&&r<=1){p<0?a.at(0,c):a.at(1,c),o.closestPointToPoint(c,!0,s);return}else if(p>=0&&p<=1){r<0?o.at(0,s):o.at(1,s),a.closestPointToPoint(s,!0,c);return}else{let f;r<0?f=o.start:f=o.end;let u;p<0?u=a.start:u=a.end;let l=e,m=t;if(o.closestPointToPoint(u,!0,e),a.closestPointToPoint(f,!0,t),l.distanceToSquared(u)<=m.distanceToSquared(f)){s.copy(l),c.copy(u);return}else{s.copy(f),c.copy(m);return}}}})(),Ze=(function(){let n=new ct,e=new ct,t=new Kn,i=new Wn;return function(a,s){let{radius:c,center:r}=a,{a:p,b:f,c:u}=s;if(i.start=p,i.end=f,i.closestPointToPoint(r,!0,n).distanceTo(r)<=c||(i.start=p,i.end=u,i.closestPointToPoint(r,!0,n).distanceTo(r)<=c)||(i.start=f,i.end=u,i.closestPointToPoint(r,!0,n).distanceTo(r)<=c))return!0;let S=s.getPlane(t);if(Math.abs(S.distanceToPoint(r))<=c){let g=S.projectPoint(r,e);if(s.containsPoint(g))return!0}return!1}})();var Qn=["x","y","z"],Q=1e-15,We=Q*Q;function Z(n){return Math.abs(n)<Q}var k=class extends jn{constructor(...e){super(...e),this.isExtendedTriangle=!0,this.satAxes=new Array(4).fill().map(()=>new W),this.satBounds=new Array(4).fill().map(()=>new X),this.points=[this.a,this.b,this.c],this.plane=new Jn,this.isDegenerateIntoSegment=!1,this.isDegenerateIntoPoint=!1,this.degenerateSegment=new dt,this.needsUpdate=!0}intersectsSphere(e){return Ze(e,this)}update(){let e=this.a,t=this.b,i=this.c,o=this.points,a=this.satAxes,s=this.satBounds,c=a[0],r=s[0];this.getNormal(c),r.setFromPoints(c,o);let p=a[1],f=s[1];p.subVectors(e,t),f.setFromPoints(p,o);let u=a[2],l=s[2];u.subVectors(t,i),l.setFromPoints(u,o);let m=a[3],b=s[3];m.subVectors(i,e),b.setFromPoints(m,o);let S=p.length(),w=u.length(),g=m.length();this.isDegenerateIntoPoint=!1,this.isDegenerateIntoSegment=!1,S<Q?w<Q||g<Q?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(e),this.degenerateSegment.end.copy(i)):w<Q?g<Q?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(t),this.degenerateSegment.end.copy(e)):g<Q&&(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(i),this.degenerateSegment.end.copy(t)),this.plane.setFromNormalAndCoplanarPoint(c,e),this.needsUpdate=!1}};k.prototype.closestPointToSegment=(function(){let n=new W,e=new W,t=new dt;return function(o,a=null,s=null){let{start:c,end:r}=o,p=this.points,f,u=1/0;for(let l=0;l<3;l++){let m=(l+1)%3;t.start.copy(p[l]),t.end.copy(p[m]),_t(t,o,n,e),f=n.distanceToSquared(e),f<u&&(u=f,a&&a.copy(n),s&&s.copy(e))}return this.closestPointToPoint(c,n),f=c.distanceToSquared(n),f<u&&(u=f,a&&a.copy(n),s&&s.copy(c)),this.closestPointToPoint(r,n),f=r.distanceToSquared(n),f<u&&(u=f,a&&a.copy(n),s&&s.copy(r)),Math.sqrt(u)}})();k.prototype.intersectsTriangle=(function(){let n=new k,e=new X,t=new X,i=new W,o=new W,a=new W,s=new W,c=new dt,r=new dt,p=new W,f=new Ke,u=new Ke;function l(x,y,d,A){let T=i;!x.isDegenerateIntoPoint&&!x.isDegenerateIntoSegment?T.copy(x.plane.normal):T.copy(y.plane.normal);let _=x.satBounds,P=x.satAxes;for(let B=1;B<4;B++){let I=_[B],D=P[B];if(e.setFromPoints(D,y.points),I.isSeparated(e)||(s.copy(T).cross(D),e.setFromPoints(s,x.points),t.setFromPoints(s,y.points),e.isSeparated(t)))return!1}let v=y.satBounds,E=y.satAxes;for(let B=1;B<4;B++){let I=v[B],D=E[B];if(e.setFromPoints(D,x.points),I.isSeparated(e)||(s.crossVectors(T,D),e.setFromPoints(s,x.points),t.setFromPoints(s,y.points),e.isSeparated(t)))return!1}return d&&(A||console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."),d.start.set(0,0,0),d.end.set(0,0,0)),!0}function m(x,y,d,A,T,_,P,v,E,B,I){let D=P/(P-v);B.x=A+(T-A)*D,I.start.subVectors(y,x).multiplyScalar(D).add(x),D=P/(P-E),B.y=A+(_-A)*D,I.end.subVectors(d,x).multiplyScalar(D).add(x)}function b(x,y,d,A,T,_,P,v,E,B,I){if(T>0)m(x.c,x.a,x.b,A,y,d,E,P,v,B,I);else if(_>0)m(x.b,x.a,x.c,d,y,A,v,P,E,B,I);else if(v*E>0||P!=0)m(x.a,x.b,x.c,y,d,A,P,v,E,B,I);else if(v!=0)m(x.b,x.a,x.c,d,y,A,v,P,E,B,I);else if(E!=0)m(x.c,x.a,x.b,A,y,d,E,P,v,B,I);else return!0;return!1}function S(x,y,d,A){let T=y.degenerateSegment,_=x.plane.distanceToPoint(T.start),P=x.plane.distanceToPoint(T.end);return Z(_)?Z(P)?l(x,y,d,A):(d&&(d.start.copy(T.start),d.end.copy(T.start)),x.containsPoint(T.start)):Z(P)?(d&&(d.start.copy(T.end),d.end.copy(T.end)),x.containsPoint(T.end)):x.plane.intersectLine(T,i)!=null?(d&&(d.start.copy(i),d.end.copy(i)),x.containsPoint(i)):!1}function w(x,y,d){let A=y.a;return Z(x.plane.distanceToPoint(A))&&x.containsPoint(A)?(d&&(d.start.copy(A),d.end.copy(A)),!0):!1}function g(x,y,d){let A=x.degenerateSegment,T=y.a;return A.closestPointToPoint(T,!0,i),T.distanceToSquared(i)<We?(d&&(d.start.copy(T),d.end.copy(T)),!0):!1}function h(x,y,d,A){if(x.isDegenerateIntoSegment)if(y.isDegenerateIntoSegment){let T=x.degenerateSegment,_=y.degenerateSegment,P=o,v=a;T.delta(P),_.delta(v);let E=i.subVectors(_.start,T.start),B=P.x*v.y-P.y*v.x;if(Z(B))return!1;let I=(E.x*v.y-E.y*v.x)/B,D=-(P.x*E.y-P.y*E.x)/B;if(I<0||I>1||D<0||D>1)return!1;let N=T.start.z+P.z*I,M=_.start.z+v.z*D;return Z(N-M)?(d&&(d.start.copy(T.start).addScaledVector(P,I),d.end.copy(T.start).addScaledVector(P,I)),!0):!1}else return y.isDegenerateIntoPoint?g(x,y,d):S(y,x,d,A);else{if(x.isDegenerateIntoPoint)return y.isDegenerateIntoPoint?y.a.distanceToSquared(x.a)<We?(d&&(d.start.copy(x.a),d.end.copy(x.a)),!0):!1:y.isDegenerateIntoSegment?g(y,x,d):w(y,x,d);if(y.isDegenerateIntoPoint)return w(x,y,d);if(y.isDegenerateIntoSegment)return S(x,y,d,A)}}return function(y,d=null,A=!1){this.needsUpdate&&this.update(),y.isExtendedTriangle?y.needsUpdate&&y.update():(n.copy(y),n.update(),y=n);let T=h(this,y,d,A);if(T!==void 0)return T;let _=this.plane,P=y.plane,v=P.distanceToPoint(this.a),E=P.distanceToPoint(this.b),B=P.distanceToPoint(this.c);Z(v)&&(v=0),Z(E)&&(E=0),Z(B)&&(B=0);let I=v*E,D=v*B;if(I>0&&D>0)return!1;let N=_.distanceToPoint(y.a),M=_.distanceToPoint(y.b),Y=_.distanceToPoint(y.c);Z(N)&&(N=0),Z(M)&&(M=0),Z(Y)&&(Y=0);let tt=N*M,et=N*Y;if(tt>0&&et>0)return!1;o.copy(_.normal),a.copy(P.normal);let ce=o.cross(a),ae=0,le=Math.abs(ce.x),Me=Math.abs(ce.y);Me>le&&(le=Me,ae=1),Math.abs(ce.z)>le&&(ae=2);let ut=Qn[ae],Nn=this.a[ut],Fn=this.b[ut],Mn=this.c[ut],Ln=y.a[ut],Cn=y.b[ut],Rn=y.c[ut];if(b(this,Nn,Fn,Mn,I,D,v,E,B,f,c))return l(this,y,d,A);if(b(y,Ln,Cn,Rn,tt,et,N,M,Y,u,r))return l(this,y,d,A);if(f.y<f.x){let fe=f.y;f.y=f.x,f.x=fe,p.copy(c.start),c.start.copy(c.end),c.end.copy(p)}if(u.y<u.x){let fe=u.y;u.y=u.x,u.x=fe,p.copy(r.start),r.start.copy(r.end),r.end.copy(p)}return f.y<u.x||u.y<f.x?!1:(d&&(u.x>f.x?d.start.copy(r.start):d.start.copy(c.start),u.y<f.y?d.end.copy(r.end):d.end.copy(c.end)),!0)}})();k.prototype.distanceToPoint=(function(){let n=new W;return function(t){return this.closestPointToPoint(t,n),t.distanceTo(n)}})();k.prototype.distanceToTriangle=(function(){let n=new W,e=new W,t=["a","b","c"],i=new dt,o=new dt;return function(s,c=null,r=null){let p=c||r?i:null;if(this.intersectsTriangle(s,p))return(c||r)&&(c&&p.getCenter(c),r&&p.getCenter(r)),0;let f=1/0;for(let u=0;u<3;u++){let l,m=t[u],b=s[m];this.closestPointToPoint(b,n),l=b.distanceToSquared(n),l<f&&(f=l,c&&c.copy(n),r&&r.copy(b));let S=this[m];s.closestPointToPoint(S,n),l=S.distanceToSquared(n),l<f&&(f=l,c&&c.copy(S),r&&r.copy(n))}for(let u=0;u<3;u++){let l=t[u],m=t[(u+1)%3];i.set(this[l],this[m]);for(let b=0;b<3;b++){let S=t[b],w=t[(b+1)%3];o.set(s[S],s[w]),_t(i,o,n,e);let g=n.distanceToSquared(e);g<f&&(f=g,c&&c.copy(n),r&&r.copy(e))}}return Math.sqrt(f)}})();var V=class{constructor(e,t,i){this.isOrientedBox=!0,this.min=new it,this.max=new it,this.matrix=new $e,this.invMatrix=new $e,this.points=new Array(8).fill().map(()=>new it),this.satAxes=new Array(3).fill().map(()=>new it),this.satBounds=new Array(3).fill().map(()=>new X),this.alignedSatBounds=new Array(3).fill().map(()=>new X),this.needsUpdate=!1,e&&this.min.copy(e),t&&this.max.copy(t),i&&this.matrix.copy(i)}set(e,t,i){this.min.copy(e),this.max.copy(t),this.matrix.copy(i),this.needsUpdate=!0}copy(e){this.min.copy(e.min),this.max.copy(e.max),this.matrix.copy(e.matrix),this.needsUpdate=!0}};V.prototype.update=(function(){return function(){let e=this.matrix,t=this.min,i=this.max,o=this.points;for(let p=0;p<=1;p++)for(let f=0;f<=1;f++)for(let u=0;u<=1;u++){let l=1*p|2*f|4*u,m=o[l];m.x=p?i.x:t.x,m.y=f?i.y:t.y,m.z=u?i.z:t.z,m.applyMatrix4(e)}let a=this.satBounds,s=this.satAxes,c=o[0];for(let p=0;p<3;p++){let f=s[p],u=a[p],l=1<<p,m=o[l];f.subVectors(c,m),u.setFromPoints(f,o)}let r=this.alignedSatBounds;r[0].setFromPointsField(o,"x"),r[1].setFromPointsField(o,"y"),r[2].setFromPointsField(o,"z"),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1}})();V.prototype.intersectsBox=(function(){let n=new X;return function(t){this.needsUpdate&&this.update();let i=t.min,o=t.max,a=this.satBounds,s=this.satAxes,c=this.alignedSatBounds;if(n.min=i.x,n.max=o.x,c[0].isSeparated(n)||(n.min=i.y,n.max=o.y,c[1].isSeparated(n))||(n.min=i.z,n.max=o.z,c[2].isSeparated(n)))return!1;for(let r=0;r<3;r++){let p=s[r],f=a[r];if(n.setFromBox(p,t),f.isSeparated(n))return!1}return!0}})();V.prototype.intersectsTriangle=(function(){let n=new k,e=new Array(3),t=new X,i=new X,o=new it;return function(s){this.needsUpdate&&this.update(),s.isExtendedTriangle?s.needsUpdate&&s.update():(n.copy(s),n.update(),s=n);let c=this.satBounds,r=this.satAxes;e[0]=s.a,e[1]=s.b,e[2]=s.c;for(let l=0;l<3;l++){let m=c[l],b=r[l];if(t.setFromPoints(b,e),m.isSeparated(t))return!1}let p=s.satBounds,f=s.satAxes,u=this.points;for(let l=0;l<3;l++){let m=p[l],b=f[l];if(t.setFromPoints(b,u),m.isSeparated(t))return!1}for(let l=0;l<3;l++){let m=r[l];for(let b=0;b<4;b++){let S=f[b];if(o.crossVectors(m,S),t.setFromPoints(o,e),i.setFromPoints(o,u),t.isSeparated(i))return!1}}return!0}})();V.prototype.closestPointToPoint=(function(){return function(e,t){return this.needsUpdate&&this.update(),t.copy(e).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),t}})();V.prototype.distanceToPoint=(function(){let n=new it;return function(t){return this.closestPointToPoint(t,n),t.distanceTo(n)}})();V.prototype.distanceToBox=(function(){let n=["x","y","z"],e=new Array(12).fill().map(()=>new je),t=new Array(12).fill().map(()=>new je),i=new it,o=new it;return function(s,c=0,r=null,p=null){if(this.needsUpdate&&this.update(),this.intersectsBox(s))return(r||p)&&(s.getCenter(o),this.closestPointToPoint(o,i),s.closestPointToPoint(i,o),r&&r.copy(i),p&&p.copy(o)),0;let f=c*c,u=s.min,l=s.max,m=this.points,b=1/0;for(let w=0;w<8;w++){let g=m[w];o.copy(g).clamp(u,l);let h=g.distanceToSquared(o);if(h<b&&(b=h,r&&r.copy(g),p&&p.copy(o),h<f))return Math.sqrt(h)}let S=0;for(let w=0;w<3;w++)for(let g=0;g<=1;g++)for(let h=0;h<=1;h++){let x=(w+1)%3,y=(w+2)%3,d=g<<x|h<<y,A=1<<w|g<<x|h<<y,T=m[d],_=m[A];e[S].set(T,_);let v=n[w],E=n[x],B=n[y],I=t[S],D=I.start,N=I.end;D[v]=u[v],D[E]=g?u[E]:l[E],D[B]=h?u[B]:l[E],N[v]=l[v],N[E]=g?u[E]:l[E],N[B]=h?u[B]:l[E],S++}for(let w=0;w<=1;w++)for(let g=0;g<=1;g++)for(let h=0;h<=1;h++){o.x=w?l.x:u.x,o.y=g?l.y:u.y,o.z=h?l.z:u.z,this.closestPointToPoint(o,i);let x=o.distanceToSquared(i);if(x<b&&(b=x,r&&r.copy(i),p&&p.copy(o),x<f))return Math.sqrt(x)}for(let w=0;w<12;w++){let g=e[w];for(let h=0;h<12;h++){let x=t[h];_t(g,x,i,o);let y=i.distanceToSquared(o);if(y<b&&(b=y,r&&r.copy(i),p&&p.copy(o),y<f))return Math.sqrt(y)}}return Math.sqrt(b)}})();var st=class{constructor(e){this._getNewPrimitive=e,this._primitives=[]}getPrimitive(){let e=this._primitives;return e.length===0?this._getNewPrimitive():e.pop()}releasePrimitive(e){this._primitives.push(e)}};var he=class extends st{constructor(){super(()=>new k)}},q=new he;import{Box3 as ei}from"./three.module.min.js";var Te=class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let e=[],t=null;this.setBuffer=i=>{t&&e.push(t),t=i,this.float32Array=new Float32Array(i),this.uint16Array=new Uint16Array(i),this.uint32Array=new Uint32Array(i)},this.clearBuffer=()=>{t=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,e.length!==0&&this.setBuffer(e.pop())}}},F=new Te;var ot,yt,xt=[],Xt=new st(()=>new ei);function Je(n,e,t,i,o,a){ot=Xt.getPrimitive(),yt=Xt.getPrimitive(),xt.push(ot,yt),F.setBuffer(n._roots[e]);let s=Ae(0,n.geometry,t,i,o,a);F.clearBuffer(),Xt.releasePrimitive(ot),Xt.releasePrimitive(yt),xt.pop(),xt.pop();let c=xt.length;return c>0&&(yt=xt[c-1],ot=xt[c-2]),s}function Ae(n,e,t,i,o=null,a=0,s=0){let{float32Array:c,uint16Array:r,uint32Array:p}=F,f=n*2;if(R(f,r)){let l=z(n,p),m=U(f,r);return L(n,c,ot),i(l,m,!1,s,a+n,ot)}else{let v=function(B){let{uint16Array:I,uint32Array:D}=F,N=B*2;for(;!R(N,I);)B=O(B),N=B*2;return z(B,D)},E=function(B){let{uint16Array:I,uint32Array:D}=F,N=B*2;for(;!R(N,I);)B=H(B,D),N=B*2;return z(B,D)+U(N,I)},l=O(n),m=H(n,p),b=l,S=m,w,g,h,x;if(o&&(h=ot,x=yt,L(b,c,h),L(S,c,x),w=o(h),g=o(x),g<w)){b=m,S=l;let B=w;w=g,g=B,h=x}h||(h=ot,L(b,c,h));let y=R(b*2,r),d=t(h,y,w,s+1,a+b),A;if(d===2){let B=v(b),D=E(b)-B;A=i(B,D,!0,s+1,a+b,h)}else A=d&&Ae(b,e,t,i,o,a,s+1);if(A)return!0;x=yt,L(S,c,x);let T=R(S*2,r),_=t(x,T,g,s+1,a+S),P;if(_===2){let B=v(S),D=E(S)-B;P=i(B,D,!0,s+1,a+S,x)}else P=_&&Ae(S,e,t,i,o,a,s+1);return!!P}}import{Vector3 as Qe}from"./three.module.min.js";var It=new Qe,we=new Qe;function tn(n,e,t={},i=0,o=1/0){let a=i*i,s=o*o,c=1/0,r=null;if(n.shapecast({boundsTraverseOrder:f=>(It.copy(e).clamp(f.min,f.max),It.distanceToSquared(e)),intersectsBounds:(f,u,l)=>l<c&&l<s,intersectsTriangle:(f,u)=>{f.closestPointToPoint(e,It);let l=e.distanceToSquared(It);return l<c&&(we.copy(It),c=l,r=u),l<a}}),c===1/0)return null;let p=Math.sqrt(c);return t.point?t.point.copy(we):t.point=we.clone(),t.distance=p,t.faceIndex=r,t}import{Vector3 as j,Vector2 as Nt,Triangle as Et,DoubleSide as ni,BackSide as ii,REVISION as on}from"./three.module.min.js";var Yt=parseInt(on)>=169,si=parseInt(on)<=161,at=new j,lt=new j,ft=new j,Zt=new Nt,Kt=new Nt,Wt=new Nt,en=new j,nn=new j,sn=new j,Dt=new j;function oi(n,e,t,i,o,a,s,c){let r;if(a===ii?r=n.intersectTriangle(i,t,e,!0,o):r=n.intersectTriangle(e,t,i,a!==ni,o),r===null)return null;let p=n.origin.distanceTo(o);return p<s||p>c?null:{distance:p,point:o.clone()}}function ri(n,e,t,i,o,a,s,c,r,p,f){at.fromBufferAttribute(e,a),lt.fromBufferAttribute(e,s),ft.fromBufferAttribute(e,c);let u=oi(n,at,lt,ft,Dt,r,p,f);if(u){if(i){Zt.fromBufferAttribute(i,a),Kt.fromBufferAttribute(i,s),Wt.fromBufferAttribute(i,c),u.uv=new Nt;let m=Et.getInterpolation(Dt,at,lt,ft,Zt,Kt,Wt,u.uv);Yt||(u.uv=m)}if(o){Zt.fromBufferAttribute(o,a),Kt.fromBufferAttribute(o,s),Wt.fromBufferAttribute(o,c),u.uv1=new Nt;let m=Et.getInterpolation(Dt,at,lt,ft,Zt,Kt,Wt,u.uv1);Yt||(u.uv1=m),si&&(u.uv2=u.uv1)}if(t){en.fromBufferAttribute(t,a),nn.fromBufferAttribute(t,s),sn.fromBufferAttribute(t,c),u.normal=new j;let m=Et.getInterpolation(Dt,at,lt,ft,en,nn,sn,u.normal);u.normal.dot(n.direction)>0&&u.normal.multiplyScalar(-1),Yt||(u.normal=m)}let l={a,b:s,c,normal:new j,materialIndex:0};if(Et.getNormal(at,lt,ft,l.normal),u.face=l,u.faceIndex=a,Yt){let m=new j;Et.getBarycoord(Dt,at,lt,ft,m),u.barycoord=m}}return u}function ht(n,e,t,i,o,a,s){let c=i*3,r=c+0,p=c+1,f=c+2,u=n.index;n.index&&(r=u.getX(r),p=u.getX(p),f=u.getX(f));let{position:l,normal:m,uv:b,uv1:S}=n.attributes,w=ri(t,l,m,b,S,r,p,f,e,a,s);return w?(w.faceIndex=i,o&&o.push(w),w):null}import{Vector2 as Es,Vector3 as Ds,Triangle as Ns}from"./three.module.min.js";function C(n,e,t,i){let o=n.a,a=n.b,s=n.c,c=e,r=e+1,p=e+2;t&&(c=t.getX(c),r=t.getX(r),p=t.getX(p)),o.x=i.getX(c),o.y=i.getY(c),o.z=i.getZ(c),a.x=i.getX(r),a.y=i.getY(r),a.z=i.getZ(r),s.x=i.getX(p),s.y=i.getY(p),s.z=i.getZ(p)}function rn(n,e,t,i,o,a,s,c){let{geometry:r,_indirectBuffer:p}=n;for(let f=i,u=i+o;f<u;f++)ht(r,e,t,f,a,s,c)}function cn(n,e,t,i,o,a,s){let{geometry:c,_indirectBuffer:r}=n,p=1/0,f=null;for(let u=i,l=i+o;u<l;u++){let m;m=ht(c,e,t,u,null,a,s),m&&m.distance<p&&(f=m,p=m.distance)}return f}function an(n,e,t,i,o,a,s){let{geometry:c}=t,{index:r}=c,p=c.attributes.position;for(let f=n,u=e+n;f<u;f++){let l;if(l=f,C(s,l*3,r,p),s.needsUpdate=!0,i(s,l,o,a))return!0}return!1}function ln(n,e=null){e&&Array.isArray(e)&&(e=new Set(e));let t=n.geometry,i=t.index?t.index.array:null,o=t.attributes.position,a,s,c,r,p=0,f=n._roots;for(let l=0,m=f.length;l<m;l++)a=f[l],s=new Uint32Array(a),c=new Uint16Array(a),r=new Float32Array(a),u(0,p),p+=a.byteLength;function u(l,m,b=!1){let S=l*2;if(c[S+15]===65535){let g=s[l+6],h=c[S+14],x=1/0,y=1/0,d=1/0,A=-1/0,T=-1/0,_=-1/0;for(let P=3*g,v=3*(g+h);P<v;P++){let E=i[P],B=o.getX(E),I=o.getY(E),D=o.getZ(E);B<x&&(x=B),B>A&&(A=B),I<y&&(y=I),I>T&&(T=I),D<d&&(d=D),D>_&&(_=D)}return r[l+0]!==x||r[l+1]!==y||r[l+2]!==d||r[l+3]!==A||r[l+4]!==T||r[l+5]!==_?(r[l+0]=x,r[l+1]=y,r[l+2]=d,r[l+3]=A,r[l+4]=T,r[l+5]=_,!0):!1}else{let g=l+8,h=s[l+6],x=g+m,y=h+m,d=b,A=!1,T=!1;e?d||(A=e.has(x),T=e.has(y),d=!A&&!T):(A=!0,T=!0);let _=d||A,P=d||T,v=!1;_&&(v=u(g,m,d));let E=!1;P&&(E=u(h,m,d));let B=v||E;if(B)for(let I=0;I<3;I++){let D=g+I,N=h+I,M=r[D],Y=r[D+3],tt=r[N],et=r[N+3];r[l+I]=M<tt?M:tt,r[l+I+3]=Y>et?Y:et}return B}}}function K(n,e,t,i,o){let a,s,c,r,p,f,u=1/t.direction.x,l=1/t.direction.y,m=1/t.direction.z,b=t.origin.x,S=t.origin.y,w=t.origin.z,g=e[n],h=e[n+3],x=e[n+1],y=e[n+3+1],d=e[n+2],A=e[n+3+2];return u>=0?(a=(g-b)*u,s=(h-b)*u):(a=(h-b)*u,s=(g-b)*u),l>=0?(c=(x-S)*l,r=(y-S)*l):(c=(y-S)*l,r=(x-S)*l),a>r||c>s||((c>a||isNaN(a))&&(a=c),(r<s||isNaN(s))&&(s=r),m>=0?(p=(d-w)*m,f=(A-w)*m):(p=(A-w)*m,f=(d-w)*m),a>f||p>s)?!1:((p>a||a!==a)&&(a=p),(f<s||s!==s)&&(s=f),a<=o&&s>=i)}function fn(n,e,t,i,o,a,s,c){let{geometry:r,_indirectBuffer:p}=n;for(let f=i,u=i+o;f<u;f++){let l=p?p[f]:f;ht(r,e,t,l,a,s,c)}}function un(n,e,t,i,o,a,s){let{geometry:c,_indirectBuffer:r}=n,p=1/0,f=null;for(let u=i,l=i+o;u<l;u++){let m;m=ht(c,e,t,r?r[u]:u,null,a,s),m&&m.distance<p&&(f=m,p=m.distance)}return f}function pn(n,e,t,i,o,a,s){let{geometry:c}=t,{index:r}=c,p=c.attributes.position;for(let f=n,u=e+n;f<u;f++){let l;if(l=t.resolveTriangleIndex(f),C(s,l*3,r,p),s.needsUpdate=!0,i(s,l,o,a))return!0}return!1}function mn(n,e,t,i,o,a,s){F.setBuffer(n._roots[e]),be(0,n,t,i,o,a,s),F.clearBuffer()}function be(n,e,t,i,o,a,s){let{float32Array:c,uint16Array:r,uint32Array:p}=F,f=n*2;if(R(f,r)){let l=z(n,p),m=U(f,r);rn(e,t,i,l,m,o,a,s)}else{let l=O(n);K(l,c,i,a,s)&&be(l,e,t,i,o,a,s);let m=H(n,p);K(m,c,i,a,s)&&be(m,e,t,i,o,a,s)}}var ci=["x","y","z"];function dn(n,e,t,i,o,a){F.setBuffer(n._roots[e]);let s=Be(0,n,t,i,o,a);return F.clearBuffer(),s}function Be(n,e,t,i,o,a){let{float32Array:s,uint16Array:c,uint32Array:r}=F,p=n*2;if(R(p,c)){let u=z(n,r),l=U(p,c);return cn(e,t,i,u,l,o,a)}else{let u=Ht(n,r),l=ci[u],b=i.direction[l]>=0,S,w;b?(S=O(n),w=H(n,r)):(S=H(n,r),w=O(n));let h=K(S,s,i,o,a)?Be(S,e,t,i,o,a):null;if(h){let d=h.point[l];if(b?d<=s[w+u]:d>=s[w+u+3])return h}let y=K(w,s,i,o,a)?Be(w,e,t,i,o,a):null;return h&&y?h.distance<=y.distance?h:y:h||y||null}}import{Box3 as ai,Matrix4 as li}from"./three.module.min.js";var $t=new ai,Tt=new k,At=new k,Ft=new li,xn=new V,jt=new V;function yn(n,e,t,i){F.setBuffer(n._roots[e]);let o=Se(0,n,t,i);return F.clearBuffer(),o}function Se(n,e,t,i,o=null){let{float32Array:a,uint16Array:s,uint32Array:c}=F,r=n*2;if(o===null&&(t.boundingBox||t.computeBoundingBox(),xn.set(t.boundingBox.min,t.boundingBox.max,i),o=xn),R(r,s)){let f=e.geometry,u=f.index,l=f.attributes.position,m=t.index,b=t.attributes.position,S=z(n,c),w=U(r,s);if(Ft.copy(i).invert(),t.boundsTree)return L(n,a,jt),jt.matrix.copy(Ft),jt.needsUpdate=!0,t.boundsTree.shapecast({intersectsBounds:h=>jt.intersectsBox(h),intersectsTriangle:h=>{h.a.applyMatrix4(i),h.b.applyMatrix4(i),h.c.applyMatrix4(i),h.needsUpdate=!0;for(let x=S*3,y=(w+S)*3;x<y;x+=3)if(C(At,x,u,l),At.needsUpdate=!0,h.intersectsTriangle(At))return!0;return!1}});{let g=G(t);for(let h=S*3,x=(w+S)*3;h<x;h+=3){C(Tt,h,u,l),Tt.a.applyMatrix4(Ft),Tt.b.applyMatrix4(Ft),Tt.c.applyMatrix4(Ft),Tt.needsUpdate=!0;for(let y=0,d=g*3;y<d;y+=3)if(C(At,y,m,b),At.needsUpdate=!0,Tt.intersectsTriangle(At))return!0}}}else{let f=n+8,u=c[n+6];return L(f,a,$t),!!(o.intersectsBox($t)&&Se(f,e,t,i,o)||(L(u,a,$t),o.intersectsBox($t)&&Se(u,e,t,i,o)))}}import{Matrix4 as fi,Vector3 as Qt}from"./three.module.min.js";var Jt=new fi,Pe=new V,Mt=new V,ui=new Qt,pi=new Qt,mi=new Qt,di=new Qt;function hn(n,e,t,i={},o={},a=0,s=1/0){e.boundingBox||e.computeBoundingBox(),Pe.set(e.boundingBox.min,e.boundingBox.max,t),Pe.needsUpdate=!0;let c=n.geometry,r=c.attributes.position,p=c.index,f=e.attributes.position,u=e.index,l=q.getPrimitive(),m=q.getPrimitive(),b=ui,S=pi,w=null,g=null;o&&(w=mi,g=di);let h=1/0,x=null,y=null;return Jt.copy(t).invert(),Mt.matrix.copy(Jt),n.shapecast({boundsTraverseOrder:d=>Pe.distanceToBox(d),intersectsBounds:(d,A,T)=>T<h&&T<s?(A&&(Mt.min.copy(d.min),Mt.max.copy(d.max),Mt.needsUpdate=!0),!0):!1,intersectsRange:(d,A)=>{if(e.boundsTree)return e.boundsTree.shapecast({boundsTraverseOrder:_=>Mt.distanceToBox(_),intersectsBounds:(_,P,v)=>v<h&&v<s,intersectsRange:(_,P)=>{for(let v=_,E=_+P;v<E;v++){C(m,3*v,u,f),m.a.applyMatrix4(t),m.b.applyMatrix4(t),m.c.applyMatrix4(t),m.needsUpdate=!0;for(let B=d,I=d+A;B<I;B++){C(l,3*B,p,r),l.needsUpdate=!0;let D=l.distanceToTriangle(m,b,w);if(D<h&&(S.copy(b),g&&g.copy(w),h=D,x=B,y=v),D<a)return!0}}}});{let T=G(e);for(let _=0,P=T;_<P;_++){C(m,3*_,u,f),m.a.applyMatrix4(t),m.b.applyMatrix4(t),m.c.applyMatrix4(t),m.needsUpdate=!0;for(let v=d,E=d+A;v<E;v++){C(l,3*v,p,r),l.needsUpdate=!0;let B=l.distanceToTriangle(m,b,w);if(B<h&&(S.copy(b),g&&g.copy(w),h=B,x=v,y=_),B<a)return!0}}}}}),q.releasePrimitive(l),q.releasePrimitive(m),h===1/0?null:(i.point?i.point.copy(S):i.point=S.clone(),i.distance=h,i.faceIndex=x,o&&(o.point?o.point.copy(g):o.point=g.clone(),o.point.applyMatrix4(Jt),S.applyMatrix4(Jt),o.distance=S.sub(o.point).length(),o.faceIndex=y),i)}function Tn(n,e=null){e&&Array.isArray(e)&&(e=new Set(e));let t=n.geometry,i=t.index?t.index.array:null,o=t.attributes.position,a,s,c,r,p=0,f=n._roots;for(let l=0,m=f.length;l<m;l++)a=f[l],s=new Uint32Array(a),c=new Uint16Array(a),r=new Float32Array(a),u(0,p),p+=a.byteLength;function u(l,m,b=!1){let S=l*2;if(c[S+15]===65535){let g=s[l+6],h=c[S+14],x=1/0,y=1/0,d=1/0,A=-1/0,T=-1/0,_=-1/0;for(let P=g,v=g+h;P<v;P++){let E=3*n.resolveTriangleIndex(P);for(let B=0;B<3;B++){let I=E+B;I=i?i[I]:I;let D=o.getX(I),N=o.getY(I),M=o.getZ(I);D<x&&(x=D),D>A&&(A=D),N<y&&(y=N),N>T&&(T=N),M<d&&(d=M),M>_&&(_=M)}}return r[l+0]!==x||r[l+1]!==y||r[l+2]!==d||r[l+3]!==A||r[l+4]!==T||r[l+5]!==_?(r[l+0]=x,r[l+1]=y,r[l+2]=d,r[l+3]=A,r[l+4]=T,r[l+5]=_,!0):!1}else{let g=l+8,h=s[l+6],x=g+m,y=h+m,d=b,A=!1,T=!1;e?d||(A=e.has(x),T=e.has(y),d=!A&&!T):(A=!0,T=!0);let _=d||A,P=d||T,v=!1;_&&(v=u(g,m,d));let E=!1;P&&(E=u(h,m,d));let B=v||E;if(B)for(let I=0;I<3;I++){let D=g+I,N=h+I,M=r[D],Y=r[D+3],tt=r[N],et=r[N+3];r[l+I]=M<tt?M:tt,r[l+I+3]=Y>et?Y:et}return B}}}function An(n,e,t,i,o,a,s){F.setBuffer(n._roots[e]),ve(0,n,t,i,o,a,s),F.clearBuffer()}function ve(n,e,t,i,o,a,s){let{float32Array:c,uint16Array:r,uint32Array:p}=F,f=n*2;if(R(f,r)){let l=z(n,p),m=U(f,r);fn(e,t,i,l,m,o,a,s)}else{let l=O(n);K(l,c,i,a,s)&&ve(l,e,t,i,o,a,s);let m=H(n,p);K(m,c,i,a,s)&&ve(m,e,t,i,o,a,s)}}var xi=["x","y","z"];function gn(n,e,t,i,o,a){F.setBuffer(n._roots[e]);let s=_e(0,n,t,i,o,a);return F.clearBuffer(),s}function _e(n,e,t,i,o,a){let{float32Array:s,uint16Array:c,uint32Array:r}=F,p=n*2;if(R(p,c)){let u=z(n,r),l=U(p,c);return un(e,t,i,u,l,o,a)}else{let u=Ht(n,r),l=xi[u],b=i.direction[l]>=0,S,w;b?(S=O(n),w=H(n,r)):(S=H(n,r),w=O(n));let h=K(S,s,i,o,a)?_e(S,e,t,i,o,a):null;if(h){let d=h.point[l];if(b?d<=s[w+u]:d>=s[w+u+3])return h}let y=K(w,s,i,o,a)?_e(w,e,t,i,o,a):null;return h&&y?h.distance<=y.distance?h:y:h||y||null}}import{Box3 as yi,Matrix4 as hi}from"./three.module.min.js";var te=new yi,gt=new k,wt=new k,Lt=new hi,wn=new V,ee=new V;function bn(n,e,t,i){F.setBuffer(n._roots[e]);let o=Ie(0,n,t,i);return F.clearBuffer(),o}function Ie(n,e,t,i,o=null){let{float32Array:a,uint16Array:s,uint32Array:c}=F,r=n*2;if(o===null&&(t.boundingBox||t.computeBoundingBox(),wn.set(t.boundingBox.min,t.boundingBox.max,i),o=wn),R(r,s)){let f=e.geometry,u=f.index,l=f.attributes.position,m=t.index,b=t.attributes.position,S=z(n,c),w=U(r,s);if(Lt.copy(i).invert(),t.boundsTree)return L(n,a,ee),ee.matrix.copy(Lt),ee.needsUpdate=!0,t.boundsTree.shapecast({intersectsBounds:h=>ee.intersectsBox(h),intersectsTriangle:h=>{h.a.applyMatrix4(i),h.b.applyMatrix4(i),h.c.applyMatrix4(i),h.needsUpdate=!0;for(let x=S,y=w+S;x<y;x++)if(C(wt,3*e.resolveTriangleIndex(x),u,l),wt.needsUpdate=!0,h.intersectsTriangle(wt))return!0;return!1}});{let g=G(t);for(let h=S,x=w+S;h<x;h++){let y=e.resolveTriangleIndex(h);C(gt,3*y,u,l),gt.a.applyMatrix4(Lt),gt.b.applyMatrix4(Lt),gt.c.applyMatrix4(Lt),gt.needsUpdate=!0;for(let d=0,A=g*3;d<A;d+=3)if(C(wt,d,m,b),wt.needsUpdate=!0,gt.intersectsTriangle(wt))return!0}}}else{let f=n+8,u=c[n+6];return L(f,a,te),!!(o.intersectsBox(te)&&Ie(f,e,t,i,o)||(L(u,a,te),o.intersectsBox(te)&&Ie(u,e,t,i,o)))}}import{Matrix4 as Ti,Vector3 as ie}from"./three.module.min.js";var ne=new Ti,Ee=new V,Ct=new V,Ai=new ie,gi=new ie,wi=new ie,bi=new ie;function Bn(n,e,t,i={},o={},a=0,s=1/0){e.boundingBox||e.computeBoundingBox(),Ee.set(e.boundingBox.min,e.boundingBox.max,t),Ee.needsUpdate=!0;let c=n.geometry,r=c.attributes.position,p=c.index,f=e.attributes.position,u=e.index,l=q.getPrimitive(),m=q.getPrimitive(),b=Ai,S=gi,w=null,g=null;o&&(w=wi,g=bi);let h=1/0,x=null,y=null;return ne.copy(t).invert(),Ct.matrix.copy(ne),n.shapecast({boundsTraverseOrder:d=>Ee.distanceToBox(d),intersectsBounds:(d,A,T)=>T<h&&T<s?(A&&(Ct.min.copy(d.min),Ct.max.copy(d.max),Ct.needsUpdate=!0),!0):!1,intersectsRange:(d,A)=>{if(e.boundsTree){let T=e.boundsTree;return T.shapecast({boundsTraverseOrder:_=>Ct.distanceToBox(_),intersectsBounds:(_,P,v)=>v<h&&v<s,intersectsRange:(_,P)=>{for(let v=_,E=_+P;v<E;v++){let B=T.resolveTriangleIndex(v);C(m,3*B,u,f),m.a.applyMatrix4(t),m.b.applyMatrix4(t),m.c.applyMatrix4(t),m.needsUpdate=!0;for(let I=d,D=d+A;I<D;I++){let N=n.resolveTriangleIndex(I);C(l,3*N,p,r),l.needsUpdate=!0;let M=l.distanceToTriangle(m,b,w);if(M<h&&(S.copy(b),g&&g.copy(w),h=M,x=I,y=v),M<a)return!0}}}})}else{let T=G(e);for(let _=0,P=T;_<P;_++){C(m,3*_,u,f),m.a.applyMatrix4(t),m.b.applyMatrix4(t),m.c.applyMatrix4(t),m.needsUpdate=!0;for(let v=d,E=d+A;v<E;v++){let B=n.resolveTriangleIndex(v);C(l,3*B,p,r),l.needsUpdate=!0;let I=l.distanceToTriangle(m,b,w);if(I<h&&(S.copy(b),g&&g.copy(w),h=I,x=v,y=_),I<a)return!0}}}}}),q.releasePrimitive(l),q.releasePrimitive(m),h===1/0?null:(i.point?i.point.copy(S):i.point=S.clone(),i.distance=h,i.faceIndex=x,o&&(o.point?o.point.copy(g):o.point=g.clone(),o.point.applyMatrix4(ne),S.applyMatrix4(ne),o.distance=S.sub(o.point).length(),o.faceIndex=y),i)}function Sn(){return typeof SharedArrayBuffer<"u"}import{Box3 as Vt,Matrix4 as Bi}from"./three.module.min.js";var Rt=new F.constructor,se=new F.constructor,rt=new st(()=>new Vt),bt=new Vt,Bt=new Vt,De=new Vt,Ne=new Vt,Fe=!1;function Pn(n,e,t,i){if(Fe)throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");Fe=!0;let o=n._roots,a=e._roots,s,c=0,r=0,p=new Bi().copy(t).invert();for(let f=0,u=o.length;f<u;f++){Rt.setBuffer(o[f]),r=0;let l=rt.getPrimitive();L(0,Rt.float32Array,l),l.applyMatrix4(p);for(let m=0,b=a.length;m<b&&(se.setBuffer(a[m]),s=$(0,0,t,p,i,c,r,0,0,l),se.clearBuffer(),r+=a[m].length,!s);m++);if(rt.releasePrimitive(l),Rt.clearBuffer(),c+=o[f].length,s)break}return Fe=!1,s}function $(n,e,t,i,o,a=0,s=0,c=0,r=0,p=null,f=!1){let u,l;f?(u=se,l=Rt):(u=Rt,l=se);let m=u.float32Array,b=u.uint32Array,S=u.uint16Array,w=l.float32Array,g=l.uint32Array,h=l.uint16Array,x=n*2,y=e*2,d=R(x,S),A=R(y,h),T=!1;if(A&&d)f?T=o(z(e,g),U(e*2,h),z(n,b),U(n*2,S),r,s+e,c,a+n):T=o(z(n,b),U(n*2,S),z(e,g),U(e*2,h),c,a+n,r,s+e);else if(A){let _=rt.getPrimitive();L(e,w,_),_.applyMatrix4(t);let P=O(n),v=H(n,b);L(P,m,bt),L(v,m,Bt);let E=_.intersectsBox(bt),B=_.intersectsBox(Bt);T=E&&$(e,P,i,t,o,s,a,r,c+1,_,!f)||B&&$(e,v,i,t,o,s,a,r,c+1,_,!f),rt.releasePrimitive(_)}else{let _=O(e),P=H(e,g);L(_,w,De),L(P,w,Ne);let v=p.intersectsBox(De),E=p.intersectsBox(Ne);if(v&&E)T=$(n,_,t,i,o,a,s,c,r+1,p,f)||$(n,P,t,i,o,a,s,c,r+1,p,f);else if(v)if(d)T=$(n,_,t,i,o,a,s,c,r+1,p,f);else{let B=rt.getPrimitive();B.copy(De).applyMatrix4(t);let I=O(n),D=H(n,b);L(I,m,bt),L(D,m,Bt);let N=B.intersectsBox(bt),M=B.intersectsBox(Bt);T=N&&$(_,I,i,t,o,s,a,r,c+1,B,!f)||M&&$(_,D,i,t,o,s,a,r,c+1,B,!f),rt.releasePrimitive(B)}else if(E)if(d)T=$(n,P,t,i,o,a,s,c,r+1,p,f);else{let B=rt.getPrimitive();B.copy(Ne).applyMatrix4(t);let I=O(n),D=H(n,b);L(I,m,bt),L(D,m,Bt);let N=B.intersectsBox(bt),M=B.intersectsBox(Bt);T=N&&$(P,I,i,t,o,s,a,r,c+1,B,!f)||M&&$(P,D,i,t,o,s,a,r,c+1,B,!f),rt.releasePrimitive(B)}}return T}var oe=new V,_n=new In,Pi={strategy:0,maxDepth:40,maxLeafTris:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0,range:null},re=class n{static serialize(e,t={}){t={cloneBuffers:!0,...t};let i=e.geometry,o=e._roots,a=e._indirectBuffer,s=i.getIndex(),c;return t.cloneBuffers?c={roots:o.map(r=>r.slice()),index:s?s.array.slice():null,indirectBuffer:a?a.slice():null}:c={roots:o,index:s?s.array:null,indirectBuffer:a},c}static deserialize(e,t,i={}){i={setIndex:!0,indirect:!!e.indirectBuffer,...i};let{index:o,roots:a,indirectBuffer:s}=e,c=new n(t,{...i,[zt]:!0});if(c._roots=a,c._indirectBuffer=s||null,i.setIndex){let r=t.getIndex();if(r===null){let p=new Si(e.index,1,!1);t.setIndex(p)}else r.array!==o&&(r.array.set(o),r.needsUpdate=!0)}return c}get indirect(){return!!this._indirectBuffer}constructor(e,t={}){if(e.isBufferGeometry){if(e.index&&e.index.isInterleavedBufferAttribute)throw new Error("MeshBVH: InterleavedBufferAttribute is not supported for the index attribute.")}else throw new Error("MeshBVH: Only BufferGeometries are supported.");if(t=Object.assign({...Pi,[zt]:!1},t),t.useSharedArrayBuffer&&!Sn())throw new Error("MeshBVH: SharedArrayBuffer is not available.");this.geometry=e,this._roots=null,this._indirectBuffer=null,t[zt]||(Ye(this,t),!e.boundingBox&&t.setBoundingBox&&(e.boundingBox=this.getBoundingBox(new In))),this.resolveTriangleIndex=t.indirect?i=>this._indirectBuffer[i]:i=>i}refit(e=null){return(this.indirect?Tn:ln)(this,e)}traverse(e,t=0){let i=this._roots[t],o=new Uint32Array(i),a=new Uint16Array(i);s(0);function s(c,r=0){let p=c*2,f=a[p+15]===65535;if(f){let u=o[c+6],l=a[p+14];e(r,f,new Float32Array(i,c*4,6),u,l)}else{let u=c+32/4,l=o[c+6],m=o[c+7];e(r,f,new Float32Array(i,c*4,6),m)||(s(u,r+1),s(l,r+1))}}}raycast(e,t=vn,i=0,o=1/0){let a=this._roots,s=this.geometry,c=[],r=t.isMaterial,p=Array.isArray(t),f=s.groups,u=r?t.side:t,l=this.indirect?An:mn;for(let m=0,b=a.length;m<b;m++){let S=p?t[f[m].materialIndex].side:u,w=c.length;if(l(this,m,S,e,c,i,o),p){let g=f[m].materialIndex;for(let h=w,x=c.length;h<x;h++)c[h].face.materialIndex=g}}return c}raycastFirst(e,t=vn,i=0,o=1/0){let a=this._roots,s=this.geometry,c=t.isMaterial,r=Array.isArray(t),p=null,f=s.groups,u=c?t.side:t,l=this.indirect?gn:dn;for(let m=0,b=a.length;m<b;m++){let S=r?t[f[m].materialIndex].side:u,w=l(this,m,S,e,i,o);w!=null&&(p==null||w.distance<p.distance)&&(p=w,r&&(w.face.materialIndex=f[m].materialIndex))}return p}intersectsGeometry(e,t){let i=!1,o=this._roots,a=this.indirect?bn:yn;for(let s=0,c=o.length;s<c&&(i=a(this,s,e,t),!i);s++);return i}shapecast(e){let t=q.getPrimitive(),i=this.indirect?pn:an,{boundsTraverseOrder:o,intersectsBounds:a,intersectsRange:s,intersectsTriangle:c}=e;if(s&&c){let u=s;s=(l,m,b,S,w)=>u(l,m,b,S,w)?!0:i(l,m,this,c,b,S,t)}else s||(c?s=(u,l,m,b)=>i(u,l,this,c,m,b,t):s=(u,l,m)=>m);let r=!1,p=0,f=this._roots;for(let u=0,l=f.length;u<l;u++){let m=f[u];if(r=Je(this,u,a,s,o,p),r)break;p+=m.byteLength}return q.releasePrimitive(t),r}bvhcast(e,t,i){let{intersectsRanges:o,intersectsTriangles:a}=i,s=q.getPrimitive(),c=this.geometry.index,r=this.geometry.attributes.position,p=this.indirect?b=>{let S=this.resolveTriangleIndex(b);C(s,S*3,c,r)}:b=>{C(s,b*3,c,r)},f=q.getPrimitive(),u=e.geometry.index,l=e.geometry.attributes.position,m=e.indirect?b=>{let S=e.resolveTriangleIndex(b);C(f,S*3,u,l)}:b=>{C(f,b*3,u,l)};if(a){let b=(S,w,g,h,x,y,d,A)=>{for(let T=g,_=g+h;T<_;T++){m(T),f.a.applyMatrix4(t),f.b.applyMatrix4(t),f.c.applyMatrix4(t),f.needsUpdate=!0;for(let P=S,v=S+w;P<v;P++)if(p(P),s.needsUpdate=!0,a(s,f,P,T,x,y,d,A))return!0}return!1};if(o){let S=o;o=function(w,g,h,x,y,d,A,T){return S(w,g,h,x,y,d,A,T)?!0:b(w,g,h,x,y,d,A,T)}}else o=b}return Pn(this,e,t,o)}intersectsBox(e,t){return oe.set(e.min,e.max,t),oe.needsUpdate=!0,this.shapecast({intersectsBounds:i=>oe.intersectsBox(i),intersectsTriangle:i=>oe.intersectsTriangle(i)})}intersectsSphere(e){return this.shapecast({intersectsBounds:t=>e.intersectsBox(t),intersectsTriangle:t=>t.intersectsSphere(e)})}closestPointToGeometry(e,t,i={},o={},a=0,s=1/0){return(this.indirect?Bn:hn)(this,e,t,i,o,a,s)}closestPointToPoint(e,t={},i=0,o=1/0){return tn(this,e,t,i,o)}getBoundingBox(e){return e.makeEmpty(),this._roots.forEach(i=>{L(0,new Float32Array(i),_n),e.union(_n)}),e}};var En=`

// A stack of uint32 indices can can store the indices for
// a perfectly balanced tree with a depth up to 31. Lower stack
// depth gets higher performance.
//
// However not all trees are balanced. Best value to set this to
// is the trees max depth.
#ifndef BVH_STACK_DEPTH
#define BVH_STACK_DEPTH 60
#endif

#ifndef INFINITY
#define INFINITY 1e20
#endif

// Utilities
uvec4 uTexelFetch1D( usampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

ivec4 iTexelFetch1D( isampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 texelFetch1D( sampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 textureSampleBarycoord( sampler2D tex, vec3 barycoord, uvec3 faceIndices ) {

	return
		barycoord.x * texelFetch1D( tex, faceIndices.x ) +
		barycoord.y * texelFetch1D( tex, faceIndices.y ) +
		barycoord.z * texelFetch1D( tex, faceIndices.z );

}

void ndcToCameraRay(
	vec2 coord, mat4 cameraWorld, mat4 invProjectionMatrix,
	out vec3 rayOrigin, out vec3 rayDirection
) {

	// get camera look direction and near plane for camera clipping
	vec4 lookDirection = cameraWorld * vec4( 0.0, 0.0, - 1.0, 0.0 );
	vec4 nearVector = invProjectionMatrix * vec4( 0.0, 0.0, - 1.0, 1.0 );
	float near = abs( nearVector.z / nearVector.w );

	// get the camera direction and position from camera matrices
	vec4 origin = cameraWorld * vec4( 0.0, 0.0, 0.0, 1.0 );
	vec4 direction = invProjectionMatrix * vec4( coord, 0.5, 1.0 );
	direction /= direction.w;
	direction = cameraWorld * direction - origin;

	// slide the origin along the ray until it sits at the near clip plane position
	origin.xyz += direction.xyz * near / dot( direction, lookDirection );

	rayOrigin = origin.xyz;
	rayDirection = direction.xyz;

}
`;var Dn=`

#ifndef TRI_INTERSECT_EPSILON
#define TRI_INTERSECT_EPSILON 1e-5
#endif

// Raycasting
bool intersectsBounds( vec3 rayOrigin, vec3 rayDirection, vec3 boundsMin, vec3 boundsMax, out float dist ) {

	// https://www.reddit.com/r/opengl/comments/8ntzz5/fast_glsl_ray_box_intersection/
	// https://tavianator.com/2011/ray_box.html
	vec3 invDir = 1.0 / rayDirection;

	// find intersection distances for each plane
	vec3 tMinPlane = invDir * ( boundsMin - rayOrigin );
	vec3 tMaxPlane = invDir * ( boundsMax - rayOrigin );

	// get the min and max distances from each intersection
	vec3 tMinHit = min( tMaxPlane, tMinPlane );
	vec3 tMaxHit = max( tMaxPlane, tMinPlane );

	// get the furthest hit distance
	vec2 t = max( tMinHit.xx, tMinHit.yz );
	float t0 = max( t.x, t.y );

	// get the minimum hit distance
	t = min( tMaxHit.xx, tMaxHit.yz );
	float t1 = min( t.x, t.y );

	// set distance to 0.0 if the ray starts inside the box
	dist = max( t0, 0.0 );

	return t1 >= dist;

}

bool intersectsTriangle(
	vec3 rayOrigin, vec3 rayDirection, vec3 a, vec3 b, vec3 c,
	out vec3 barycoord, out vec3 norm, out float dist, out float side
) {

	// https://stackoverflow.com/questions/42740765/intersection-between-line-and-triangle-in-3d
	vec3 edge1 = b - a;
	vec3 edge2 = c - a;
	norm = cross( edge1, edge2 );

	float det = - dot( rayDirection, norm );
	float invdet = 1.0 / det;

	vec3 AO = rayOrigin - a;
	vec3 DAO = cross( AO, rayDirection );

	vec4 uvt;
	uvt.x = dot( edge2, DAO ) * invdet;
	uvt.y = - dot( edge1, DAO ) * invdet;
	uvt.z = dot( AO, norm ) * invdet;
	uvt.w = 1.0 - uvt.x - uvt.y;

	// set the hit information
	barycoord = uvt.wxy; // arranged in A, B, C order
	dist = uvt.z;
	side = sign( det );
	norm = side * normalize( norm );

	// add an epsilon to avoid misses between triangles
	uvt += vec4( TRI_INTERSECT_EPSILON );

	return all( greaterThanEqual( uvt, vec4( 0.0 ) ) );

}

bool intersectTriangles(
	// geometry info and triangle range
	sampler2D positionAttr, usampler2D indexAttr, uint offset, uint count,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// outputs
	inout float minDistance, inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	bool found = false;
	vec3 localBarycoord, localNormal;
	float localDist, localSide;
	for ( uint i = offset, l = offset + count; i < l; i ++ ) {

		uvec3 indices = uTexelFetch1D( indexAttr, i ).xyz;
		vec3 a = texelFetch1D( positionAttr, indices.x ).rgb;
		vec3 b = texelFetch1D( positionAttr, indices.y ).rgb;
		vec3 c = texelFetch1D( positionAttr, indices.z ).rgb;

		if (
			intersectsTriangle( rayOrigin, rayDirection, a, b, c, localBarycoord, localNormal, localDist, localSide )
			&& localDist < minDistance
		) {

			found = true;
			minDistance = localDist;

			faceIndices = uvec4( indices.xyz, i );
			faceNormal = localNormal;

			side = localSide;
			barycoord = localBarycoord;
			dist = localDist;

		}

	}

	return found;

}

bool intersectsBVHNodeBounds( vec3 rayOrigin, vec3 rayDirection, sampler2D bvhBounds, uint currNodeIndex, out float dist ) {

	uint cni2 = currNodeIndex * 2u;
	vec3 boundsMin = texelFetch1D( bvhBounds, cni2 ).xyz;
	vec3 boundsMax = texelFetch1D( bvhBounds, cni2 + 1u ).xyz;
	return intersectsBounds( rayOrigin, rayDirection, boundsMin, boundsMax, dist );

}

// use a macro to hide the fact that we need to expand the struct into separate fields
#define	bvhIntersectFirstHit(		bvh,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)	_bvhIntersectFirstHit(		bvh.position, bvh.index, bvh.bvhBounds, bvh.bvhContents,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)

bool _bvhIntersectFirstHit(
	// bvh info
	sampler2D bvh_position, usampler2D bvh_index, sampler2D bvh_bvhBounds, usampler2D bvh_bvhContents,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// output variables split into separate variables due to output precision
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	// stack needs to be twice as long as the deepest tree we expect because
	// we push both the left and right child onto the stack every traversal
	int ptr = 0;
	uint stack[ BVH_STACK_DEPTH ];
	stack[ 0 ] = 0u;

	float triangleDistance = INFINITY;
	bool found = false;
	while ( ptr > - 1 && ptr < BVH_STACK_DEPTH ) {

		uint currNodeIndex = stack[ ptr ];
		ptr --;

		// check if we intersect the current bounds
		float boundsHitDistance;
		if (
			! intersectsBVHNodeBounds( rayOrigin, rayDirection, bvh_bvhBounds, currNodeIndex, boundsHitDistance )
			|| boundsHitDistance > triangleDistance
		) {

			continue;

		}

		uvec2 boundsInfo = uTexelFetch1D( bvh_bvhContents, currNodeIndex ).xy;
		bool isLeaf = bool( boundsInfo.x & 0xffff0000u );

		if ( isLeaf ) {

			uint count = boundsInfo.x & 0x0000ffffu;
			uint offset = boundsInfo.y;

			found = intersectTriangles(
				bvh_position, bvh_index, offset, count,
				rayOrigin, rayDirection, triangleDistance,
				faceIndices, faceNormal, barycoord, side, dist
			) || found;

		} else {

			uint leftIndex = currNodeIndex + 1u;
			uint splitAxis = boundsInfo.x & 0x0000ffffu;
			uint rightIndex = boundsInfo.y;

			bool leftToRight = rayDirection[ splitAxis ] >= 0.0;
			uint c1 = leftToRight ? leftIndex : rightIndex;
			uint c2 = leftToRight ? rightIndex : leftIndex;

			// set c2 in the stack so we traverse it later. We need to keep track of a pointer in
			// the stack while we traverse. The second pointer added is the one that will be
			// traversed first
			ptr ++;
			stack[ ptr ] = c2;

			ptr ++;
			stack[ ptr ] = c1;

		}

	}

	return found;

}
`;var gr=`
	${En}
	${Dn}
`;export{re as MeshBVH};
