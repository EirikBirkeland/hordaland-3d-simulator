import * as T from '../../../vendor/three/three.module.js'

const {cos,sin,PI,hypot}=Math

// Grow a patch from a large shell, packing the smaller animals against
// earlier arrivals. Keep all of the bases on the same flat facet.
function settle(rand){
 const shells=[{x:0,z:0,r:.023+.008*rand()}]
 const count=6+Math.floor(rand()*3)
 for(let i=1;i<count;i++){
  const r=(.012+.013*rand())*(i>3?.63:1)
  for(let k=0;k<14;k++){
   const parent=shells[Math.floor(rand()*shells.length)]
   const angle=rand()*2*PI,d=(parent.r+r)*(.82+.07*rand())
   const x=parent.x+d*cos(angle),z=parent.z+d*sin(angle)
   if(hypot(x,z)+r>.087)continue
   if(shells.some(s=>hypot(x-s.x,z-s.z)<.78*(s.r+r)))continue
   shells.push({x,z,r})
   break
  }
 }
 return shells
}

// Deep-water acorn barnacles after Chirona hameri. A patch fits in one
// local buffer. A live animal costs 136 triangles, an empty shell 108.
function colony(shells,rand){
 const positions=[],colors=[],indices=[]
 const ivory=new T.Color(0xf2e6ce),stain=new T.Color(0xafa698)
 const chalk=new T.Color(0xfff4db),base=new T.Color(0x736958)
 const gold=new T.Color(0xe3b150),band=new T.Color(0x72513b),dark=new T.Color(0x251e20)
 const vacant=Math.floor(rand()*shells.length)
 const drift=rand()*PI*2
 for(const [s,{x,z,r}] of shells.entries()){
  const empty=s===vacant||(s>1&&rand()<.16)
  const angle=rand()*PI*2,c=cos(angle),t=sin(angle)
  const h=1.1+27*r+.62*rand(),mouth=.66+.12*rand()
  const lean=2.8+2.4*rand()
  const dx=.14*cos(drift)+lean*x,dz=.14*sin(drift)+lean*z
  const shell=ivory.clone().lerp(stain,rand()*.67)
  function vertex(u,y,v,color,light=1){
   const rise=y>0?y*(.7+.3*y):0
   positions.push(x+r*(u*c-v*t+dx*rise),r*h*y,z+r*(u*t+v*c+dz*rise))
   colors.push(color.r*light,color.g*light,color.b*light)
   return positions.length/3-1
  }

  const foot=[],wall=[],rim=[],lip=[],well=[]
  // The six plates meet in slightly darker grooves. The mouth leans
  // away from the crowded centre and wears down unevenly when vacant.
  for(let i=0;i<12;i++){
   const a=i*PI/6,u=cos(a),v=sin(a)
   const panel=i%2===1
   const ridge=(panel?1:.94)+.05*(rand()-.5)
   const tone=(panel?.93:.51)+.08*rand()
   const high=.96+(panel?.075:0)+u*.06+.055*rand()-(empty?.19*rand():0)
   const edge=mouth*ridge
   foot.push(vertex(u*ridge,-.23,.96*v*ridge,base,.68*tone))
   wall.push(vertex(u*ridge*.91,.24+.13*rand(),v*ridge*.85,shell,(.6+.32*rand())*tone))
   rim.push(vertex(u*edge,high,.89*v*edge,shell,tone))
   lip.push(vertex(.79*u*edge,high-.045,.66*v*edge,chalk,tone))
   well.push(vertex(.77*u*mouth,empty?.18:.71,.62*v*mouth,empty?dark:stain,.55))
  }
  function join(outer,inner){
   for(let i=0;i<12;i++){
    const j=(i+1)%12
    indices.push(outer[i],inner[i],inner[j],outer[i],inner[j],outer[j])
   }
  }
  join(foot,wall)
  join(wall,rim)
  join(rim,lip)
  join(lip,well)
  if(empty){
   const bed=vertex(0,.12,0,dark,.28)
   for(let i=0;i<12;i++)indices.push(well[i],bed,well[(i+1)%12])
   continue
  }

  // Two raised opercular valves. A deep zigzag seam separates them,
  // with a small beak at one end and bands across the yellow margins.
  const gap=.025+.095*rand(),seam=[well[0]]
  const profile=[0,.87,1.16,.91,.98,.85]
  for(let i=1;i<6;i++)
   seam.push(vertex(.76*mouth*cos(i*PI/6),profile[i]-.12,0,dark))
  seam.push(well[6])
  for(const side of [-1,1]){
   const start=indices.length
   const edge=[well[0]]
   for(let i=1;i<6;i++){
    const a=i*PI/6
    edge.push(vertex(.76*mouth*cos(a),profile[i],side*gap*sin(a),i%2?gold:band))
   }
   edge.push(well[6])
   for(let i=0;i<6;i++){
    const a=well[(12+side*i)%12],b=well[(12+side*(i+1))%12]
    if(i>0)indices.push(a,edge[i],b,edge[i],seam[i],edge[i+1])
    if(i<5)indices.push(b,edge[i],edge[i+1],edge[i+1],seam[i],seam[i+1])
   }
   if(side<0)for(let j=start;j<indices.length;j+=3){
    const a=indices[j]
    indices[j]=indices[j+1]
    indices[j+1]=a
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

export function barnacles({site,rand,select,emit}){
 const patches={wall:7,sill:6,arch:5}[site.id]
 if(!patches)return
 const exposed=({n,p,shade,inradius=.09})=>
  inradius>=.09&&p.y<=-13&&n.y>-.55&&n.y<.94&&shade>.52
 const route=(site.route||[]).map(v=>new T.Vector3(...v))
 const offset=new T.Vector3()
 const facing=a=>exposed(a)&&route.some(p=>
  p.distanceToSquared(a.p)<25&&offset.subVectors(p,a.p).dot(a.n)>.5)
 const chosen=select(Math.ceil(patches/2),facing,.12)
 chosen.push(...select(patches-chosen.length,exposed,.12))
 for(const anchor of chosen)emit(anchor,colony(settle(rand),rand))
}

export function acornPatch(rand){
 return colony(settle(rand),rand)
}
