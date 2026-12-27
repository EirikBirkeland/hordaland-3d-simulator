import * as T from '../../../vendor/three/three.module.js'
import {villageMaterial} from './finishes.js'

function larger(array){
  const next=new array.constructor(2*array.length)
  next.set(array)
  return next
}

// Keep CPU staging memory bounded even on the ferry apron where a single
// batch can contain tens of thousands of individual fittings.
export class Cell {
  constructor(range,shadow){
    this.range=range
    this.shadow=shadow
    this.count=this.used=0
    this.pos=new Float32Array(3*512)
    this.norm=new Int8Array(3*512)
    this.rgb=new Uint16Array((shadow?4:3)*512)
    this.uv=new Float32Array(2*512)
    this.facing=new Uint8Array(512)
    this.indices=new Uint32Array(3*512)
    this.tint=new T.Color()
  }
  vertex(p,n,factor=1,alpha=1){
    const i=this.count++, j=i*3
    if(j===this.pos.length){
      this.pos=larger(this.pos)
      this.norm=larger(this.norm)
      this.rgb=larger(this.rgb)
      this.uv=larger(this.uv)
      this.facing=larger(this.facing)
    }
    this.pos[j]=p.x
    this.pos[j+1]=p.y
    this.pos[j+2]=p.z
    const k=this.shadow?i*4:j, c=this.tint, scale=65535*factor
    this.rgb[k]=Math.min(65535,Math.round(c.r*scale))
    this.rgb[k+1]=Math.min(65535,Math.round(c.g*scale))
    this.rgb[k+2]=Math.min(65535,Math.round(c.b*scale))
    if(this.shadow){
      this.rgb[k+3]=Math.round(T.MathUtils.clamp(alpha,0,1)*65535)
      return
    }
    this.norm[j]=Math.round(n.x*127)
    this.norm[j+1]=Math.round(n.y*127)
    this.norm[j+2]=Math.round(n.z*127)
    const finish=this.finish
    if(finish){
      this.facing[i]=finish.layer
      if(finish.u){
        this.uv[2*i]=finish.u(p)
        this.uv[2*i+1]=finish.v(p)
        return
      }
    }
    // Dominant-axis projection for surfaces without a board direction.
    const side=Math.abs(n.y)<.64
    this.uv[2*i]=.5*(side&&Math.abs(n.x)>Math.abs(n.z)?p.z:p.x)
    this.uv[2*i+1]=.5*(side?p.y:p.z)
  }
  triangle(a,b,c){
    if(this.used===this.indices.length)this.indices=larger(this.indices)
    this.indices[this.used++]=a
    this.indices[this.used++]=b
    this.indices[this.used++]=c
  }
  rectangle(a,b,c,d){
    this.triangle(a,b,c)
    this.triangle(a,c,d)
  }
  geometry(){
    const geom=new T.BufferGeometry()
    const attr=(name,array,size,normalized=false)=>{
      geom.setAttribute(name,new T.BufferAttribute(array.slice(0,size*this.count),size,normalized))
    }
    attr('position',this.pos,3)
    attr('color',this.rgb,this.shadow?4:3,true)
    attr('uv',this.uv,2)
    if(!this.shadow){
      attr('normal',this.norm,3,true)
      attr('facing',this.facing,1)
    }
    const indices=this.indices.subarray(0,this.used)
    geom.setIndex(new T.BufferAttribute(this.count>65535?indices.slice():new Uint16Array(indices),1))
    geom.computeBoundingBox()
    geom.computeBoundingSphere()
    return geom
  }
}

const vector=()=>new T.Vector3()
const up=vector().set(0,1,0)
const corners=Array.from({length:8},vector)
const normal=vector(),edge=vector(),span=vector(),center=vector()
const axis=vector(),tangent=vector(),bitangent=vector()
const rotate=new T.Matrix4(),euler=new T.Euler()
const boxFaces=[[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]]
function face(cell,a,b,c,d,shade=1,tones){
  // Cross the diagonals for a stable average on gently twisting road slabs.
  normal.crossVectors(edge.subVectors(c,a),span.subVectors(d||a,b))
  if(normal.lengthSq()<1e-22)return
  normal.normalize()
  const i=cell.count
  cell.vertex(a,normal,tones?.[0]??shade)
  cell.vertex(b,normal,tones?.[1]??shade)
  cell.vertex(c,normal,tones?.[2]??shade)
  if(d){
    cell.vertex(d,normal,tones?.[3]??shade)
    cell.rectangle(i,i+1,i+2,i+3)
  }else cell.triangle(i,i+1,i+2)
}

export class Frame {
  constructor(select,x=0,y=0,z=0,yaw=0,range=Infinity){
    this.select=select
    this.x=x; this.y=y; this.z=z; this.yaw=yaw
    this.c=Math.cos(yaw); this.s=Math.sin(yaw)
    this.range=range
  }
  point(p,x,y,z){
    return p.set(this.x+x*this.c+z*this.s,this.y+y,this.z-x*this.s+z*this.c)
  }
  local(x,y,z,yaw=0){
    this.point(center,x,y,z)
    return new Frame(this.select,center.x,center.y,center.z,this.yaw+yaw,this.range)
  }
  near(distance){
    return new Frame(this.select,this.x,this.y,this.z,this.yaw,Math.min(this.range,distance))
  }
  // Each axis gives the local metres per repeat and an optional phase.
  // Bake the transform once so every board follows the actual wall yaw.
  finish(layer,u,v){
    const axis=([x,y,z,phase=0])=>{
      const length=x*x+y*y+z*z
      const a=(this.c*x+this.s*z)/length,b=y/length,c=(this.c*z-this.s*x)/length
      const offset=phase-a*this.x-b*this.y-c*this.z
      return p=>a*p.x+b*p.y+c*p.z+offset
    }
    const along=axis(u),down=axis(v)
    return color=>({color,layer,u:along,v:down})
  }
  tri(a,b,c,color,tones){
    this.point(corners[0],...a)
    this.point(corners[1],...b)
    this.point(corners[2],...c)
    face(this.select(corners[0],this.range,color),corners[0],corners[1],corners[2],null,1,tones)
  }
  // Optional linear brightness at each corner, interpolated by the GPU.
  quad(a,b,c,d,color,tones){
    this.point(corners[0],...a)
    this.point(corners[1],...b)
    this.point(corners[2],...c)
    this.point(corners[3],...d)
    face(this.select(corners[0],this.range,color),corners[0],corners[1],corners[2],corners[3],1,tones)
  }
  box(x,y,z,w,h,d,color,yaw=0,rx=0,rz=0){
    this.point(center,x,y,z)
    const cell=this.select(center,this.range,color)
    rotate.makeRotationFromEuler(euler.set(rx,this.yaw+yaw,rz,'YXZ'))
    for(let i=0;i<8;i++){
      corners[i].set((i&1 ? .5 : -.5)*w,(i&2 ? .5 : -.5)*h,(i&4 ? .5 : -.5)*d)
        .applyMatrix4(rotate).add(center)
    }
    for(let i=0;i<6;i++){
      const f=boxFaces[i]
      face(cell,corners[f[0]],corners[f[1]],corners[f[2]],corners[f[3]],i===4 ? .83 : i===5 ? 1 : .975)
    }
  }
  rod(a,b,radius,color,sides=6){
    const start=this.point(corners[0],...a),end=this.point(corners[1],...b)
    axis.subVectors(end,start)
    if(axis.lengthSq()<1e-14||radius<=0)return
    axis.normalize()
    if(Math.abs(axis.y)>.92)tangent.set(0,0,1)
    else tangent.copy(up)
    tangent.cross(axis).normalize()
    bitangent.crossVectors(axis,tangent)
    const cell=this.select(center.lerpVectors(start,end,.5),this.range,color)
    const base=cell.count
    sides=Math.max(3,Math.round(sides))
    const down=span.copy(axis).negate()
    for(let j=0;j<sides;j++){
      const theta=j*2*Math.PI/sides
      normal.copy(tangent).multiplyScalar(Math.cos(theta)).addScaledVector(bitangent,Math.sin(theta))
      const p=corners[2].copy(start).addScaledVector(normal,radius)
      const q=corners[3].copy(end).addScaledVector(normal,radius)
      cell.vertex(p,normal)
      cell.vertex(q,normal)
      cell.vertex(p,down)
      cell.vertex(q,axis)
      const i=base+4*j,k=j+1===sides?base:i+4
      cell.rectangle(i,k,k+1,i+1)
      if(j>0&&j<sides-1){
        cell.triangle(base+2,k+2,i+2)
        cell.triangle(base+3,i+3,k+3)
      }
    }
  }
  disc(x,y,z,rx,rz,color){
    this.point(center,x,y,z)
    const cell=this.select(center,this.range,color), base=cell.count
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6
      cell.vertex(this.point(corners[0],x+rx*Math.cos(t),y,z-rz*Math.sin(t)),up)
      if(i>=2)cell.triangle(base,base+i-1,base+i)
    }
  }
  // Follow the actual bank, including its SW–NE triangle diagonal. A
  // horizontal shadow under a stepped foundation would stick out in air.
  footing(terrain,w,d){
    if(!terrain.grid)return
    const cell=this.select(this,this.range,0x111718,true)
    const {step:unit,xmin,zmin}=terrain.grid
    const width=Math.min(2.25,.4*Math.min(w,d))
    const a=Math.abs(this.c),b=Math.abs(this.s)
    const rx=.5*(a*w+b*d)+width,rz=.5*(a*d+b*w)+width
    const x0=xmin+unit*Math.floor((this.x-rx-xmin)/unit)
    const z0=zmin+unit*Math.floor((this.z-rz-zmin)/unit)
    const cols=Math.ceil((this.x+rx-x0)/unit)+1
    const rows=Math.ceil((this.z+rz-z0)/unit)+1
    const vertices=new Map()
    const vertex=(i,j)=>{
      const key=j*cols+i
      if(vertices.has(key))return vertices.get(key)
      const x=x0+i*unit,z=z0+j*unit,dx=x-this.x,dz=z-this.z
      const u=Math.abs(this.c*dx-this.s*dz)-w/2
      const v=Math.abs(this.s*dx+this.c*dz)-d/2
      const index=cell.count
      cell.vertex(center.set(x,terrain.height(x,z),z),up,1,.56)
      cell.uv[2*index]=u/width
      cell.uv[2*index+1]=v/width
      vertices.set(key,index)
      return index
    }
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const x=x0+(i+.5)*unit-this.x,z=z0+(j+.5)*unit-this.z
      const edge=Math.max(Math.abs(this.c*x-this.s*z)-w/2,Math.abs(this.s*x+this.c*z)-d/2)
      if(edge<-.8*unit||edge>width+.8*unit)continue
      cell.rectangle(vertex(i,j+1),vertex(i+1,j+1),vertex(i+1,j),vertex(i,j))
    }
  }
  // Optional local slopes allow parked vehicles to sit on inclined tarmac.
  shadow(x,y,z,w,d,opacity=.3,yaw=0,dx=0,dz=0){
    this.point(center,x,y,z)
    const cell=this.select(center,this.range,0x0b1219,true), base=cell.count
    const c=Math.cos(this.yaw+yaw),s=Math.sin(this.yaw+yaw)
    const feather=Math.min(.34,.19*w,.19*d)
    for(let i=0;i<8;i++){
      const inset=i>=4?feather:0
      const u=(i&1?1:-1)*(w*.5-inset), f=(i&2?1:-1)*(d*.5-inset)
      cell.vertex(corners[0].set(center.x+c*u+s*f,center.y+dx*u+dz*f,center.z-s*u+c*f),up,1,i>=4?opacity:0)
    }
    cell.rectangle(base+4,base+6,base+7,base+5)
    for(let i=0;i<4;i++){
      const j=i^(i===1||i===2?2:1)
      cell.rectangle(base+i,base+j,base+j+4,base+i+4)
    }
  }
}

// Clip only faces that enter the water. The second mesh renders with the
// same submerged lighting as the seabed without duplicating the buildings.
function submerged(cell,dst){
  const p=cell.pos, idx=cell.indices, rgb=cell.rgb
  for(let i=0;i<cell.used;i+=3){
    if(p[3*idx[i]+1]>=0&&p[3*idx[i+1]+1]>=0&&p[3*idx[i+2]+1]>=0)continue
    let n=0
    for(let j=0;j<3;j++){
      const a=3*idx[i+j],b=3*idx[i+(j+1)%3],ya=p[a+1],yb=p[b+1]
      if(ya<=0)corners[n++].fromArray(p,a)
      if(ya*yb<0)corners[n++].fromArray(p,a).lerp(center.fromArray(p,b),ya/(ya-yb)).setY(0)
    }
    const k=3*idx[i]
    dst.tint.setRGB(rgb[k]/65535,rgb[k+1]/65535,rgb[k+2]/65535)
    face(dst,corners[0],corners[1],corners[2],n===4?corners[3]:null)
  }
}

export function batch(ctx){
  const cells=new Map(),visible=[],palette=new Map()
  let seed=34975
  function select(p,range,color,shadow=false){
    const size=range<=32?12:range<=90?56:range<=210?100:300
    const key=Math.floor(p.x/size)+','+Math.floor(p.z/size)+','+range+(shadow?'s':'')
    let cell=cells.get(key)
    if(!cell)cells.set(key,cell=new Cell(range,shadow))
    cell.finish=color?.layer?color:null
    if(cell.finish)color=cell.finish.color
    let tint=palette.get(color)
    if(!tint)palette.set(color,tint=new T.Color(color))
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    cell.tint.copy(tint).multiplyScalar(.982+.036*seed/4294967296)
    return cell
  }
  function finish(){
    const solid=villageMaterial()
    const shadow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide,forceSinglePass:true})
    // Interpolate signed distances to the wall planes, then soften the
    // corners per pixel. No subdivisions of the terrain grid are needed.
    // Ordinary contact patches have zero margins and retain their opacity.
    shadow.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 vMargin;\n'+shader.vertexShader
        .replace('#include <uv_vertex>','vMargin=uv;')
      shader.fragmentShader='varying vec2 vMargin;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.a*=pow2(max(0.,1.-length(max(vMargin,vec2(0.)))));
        `)
    }
    const under=new Cell(180,false)
    function add(parent,geometry,material,range,name){
      const mesh=new T.Mesh(geometry,material)
      mesh.name=name
      mesh.matrixAutoUpdate=false
      if(material===solid){
        mesh.receiveShadow=true
        // The close fittings are usually narrower than a shadow texel.
        mesh.castShadow=range>90
      }
      parent.add(mesh)
      if(Number.isFinite(range))visible.push({mesh,range})
    }
    for(const [key,cell] of cells){
      cells.delete(key)
      if(!cell.used)continue
      const geometry=cell.geometry()
      if(!cell.shadow&&geometry.boundingBox.min.y<0&&ctx.subsea&&ctx.water?.material)submerged(cell,under)
      add(ctx.coast,geometry,cell.shadow?shadow:solid,cell.range,'Duesund '+key)
    }
    if(under.used)add(ctx.subsea,under.geometry(),ctx.water.material(0),180,'Duesund · submerged piles')
    palette.clear()
  }
  function update({camera,near}){
    const quality=near==='low' ? .58 : near==='medium' ? .8 : 1
    for(const {mesh,range} of visible){
      mesh.visible=camera.userData?.fullRange||mesh.geometry.boundingBox.distanceToPoint(camera.position)<=range*quality
    }
  }
  return {g:new Frame(select),finish,update}
}
