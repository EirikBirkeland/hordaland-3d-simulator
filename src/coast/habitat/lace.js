import * as T from '../../../vendor/three/three.module.js'

// Hornwrack first spreads as a crust. Opposing growing margins rise from
// that same mat, forming the two faces of a thin, repeatedly forked frond.
function hornwrack(rand,mature){
 const positions=[],colours=[],indices=[]
 const bone=new T.Color(0xe6dabe),umber=new T.Color(0x826245)
 const straw=new T.Color(0xc19f64).lerp(new T.Color(0xc9c8b5),rand())
 const pigment=new T.Color()
 const phase=rand()*2*Math.PI
 function vertex(x,y,z,c,k){
  const id=positions.length/3
  positions.push(x,y,z)
  colours.push(c.r*k,c.g*k,c.b*k)
  return id
 }

 // Scalloped advancing margin. Stagger the two rows of shallow pits
 // to suggest the texture of the much smaller boxes in a living mat.
 const radius=(mature?.029:.017)+rand()*.014
 const count=20
 const center=vertex(0,.002,0,umber,.88)
 const rings=[[],[],[],[]]
 for(let j=0;j<count;j++){
  const a=phase+2*Math.PI*j/count
  const r=radius*(.87+.15*Math.sin(3*a)+.11*Math.sin(5*a+phase)+rand()*.15)
  const x=r*Math.cos(a),z=.77*r*Math.sin(a)
  const h=.002+rand()*.0016
  rings[0].push(vertex(x*.39-z*.1,h,z*.39+x*.08,straw,.94))
  rings[1].push(vertex(x*.73,h+.0006,z*.73,bone,.85))
  rings[2].push(vertex(x,h*.57,z,bone,.8+.2*rand()))
  rings[3].push(vertex(x*.96,-.003,z*.96,umber,.64))
 }
 for(let j=0;j<count;j++){
  const next=(j+1)%count
  indices.push(center,rings[0][next],rings[0][j])
  for(let k=0;k<3;k++){
   const a=rings[k][j],b=rings[k][next],c=rings[k+1][j],d=rings[k+1][next]
   if(k===2){indices.push(a,b,d,a,d,c);continue}
   const mean=i=>.25*(positions[3*a+i]+positions[3*b+i]+positions[3*c+i]+positions[3*d+i])
   const e=vertex(mean(0),mean(1)-.0013,mean(2),straw,(j+k)%2?.39:.59)
   indices.push(a,b,e,b,d,e,d,c,e,c,a,e)
  }
 }

 function frond(azimuth,pitch,height,extraFork){
  const cs=Math.cos(azimuth),sn=Math.sin(azimuth)
  const rise=Math.cos(pitch),lean=Math.sin(pitch)
  const twist=rand()*1.4-.7,bow=rand()*.29-.145
  const base=radius*(.1+.36*rand())
  function sheet(x,y,curl,colour,k){
   const v=base+lean*y+rise*curl
   return vertex(cs*x+sn*v,rise*y-lean*curl,sn*x-cs*v,colour,k)
  }
  // Each child inherits exactly half the parent's end row. The open
  // cleft between the halves widens as the branches curl apart.
  function grow(edge,x,y,angle,length,width,level,split){
   const dx=Math.sin(angle),dy=Math.cos(angle)
   let prev=edge
   for(let i=1;i<=4;i++){
    const t=i*.25,end=i===4&&!split
    const w=width*(.48+.52*t)*(end?.88:1)
    const row=[]
    for(let j=0;j<=4;j++){
     const u=j*.5-1
     const arc=end?w*.84*(1-Math.sqrt(1-u*u)):0
     const s=t*length-arc
     const lateral=u*w*(1+.09*Math.sin(7*t+azimuth+u))
     const yy=y+s*dy-lateral*dx,xx=x+s*dx+lateral*dy
     const curl=bow*yy*yy/height+twist*xx*yy/height+w*(.34*u*u-.14)
     const age=Math.min(1,yy/height)
     pigment.copy(umber).lerp(straw,Math.min(1,age*1.65))
     pigment.lerp(bone,end?.87:.31*u*u+.17*age)
     row.push(sheet(xx,yy,curl,pigment,(.69+.26*rand())*(1+.12*((i+j)%2))))
    }
    if(prev.length===3){
     for(let j=0;j<2;j++){
      const a=prev[j],b=prev[j+1],m=j*2
      indices.push(a,b,row[m+1],a,row[m+1],row[m],b,row[m+2],row[m+1])
     }
    }else{
     for(let j=0;j<4;j++)indices.push(prev[j],prev[j+1],row[j],row[j],prev[j+1],row[j+1])
    }
    prev=row
   }
   if(!split)return
   for(const side of [-1,1]){
    const again=level===0&&extraFork===side
    const len=height*((level===1?.27:again?.29:.49)+.1*rand())
    const root=side===-1?prev.slice(0,3):prev.slice(2)
    grow(root,x+length*dx+side*width*dy*.5,y+length*dy-side*width*dx*.5,
     angle+side*(.24+.26*rand()),len,Math.min(len*.26,width*(1+.34*rand())),level+1,again)
   }
  }
  const half=height*(.079+.031*rand())
  const root=[-1,0,1].map(u=>sheet(.45*u*half,.001,0,umber,.76))
  grow(root,0,.001,.44*rand()-.22,height*(.39+.1*rand()),half,0,true)
 }
 if(mature){
  const n=5+Math.floor(rand()*3),height=.094+.061*rand()
  for(let i=0;i<n;i++){
   const pitch=i===0?.12:.31+.47*rand()
   frond(phase+i*2.4+rand()*.45,pitch,height*(.73+.27*rand()),i<2?(rand()<.5?1:-1):0)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

export function lace({site,rand,select,emit,clear}){
 // 220 triangles per mat and 30 per ribbon segment, at most 7,890 per wall.
 const adults={arch:5,wall:7,sill:6}[site.id]
 if(!adults)return
 const probe=new T.Vector3()
 const exposed=a=>a.n.y>-.32&&a.shade>.43&&a.p.y< -5&&(a.inradius??1)>.055
 const colonies=select(adults,a=>exposed(a)&&clear(probe.copy(a.p).addScaledVector(a.n,.11),.094),.2)
 for(const a of colonies)emit(a,hornwrack(rand,true))
 // Keep young colonies near established stands on the same outcrop.
 const mats=select(adults-2,a=>exposed(a)&&colonies.some(c=>a.p.distanceToSquared(c.p)<3.24&&a.n.dot(c.n)>.44),.055)
 for(const a of mats)emit(a,hornwrack(rand,false))
}
