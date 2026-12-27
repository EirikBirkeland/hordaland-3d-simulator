import * as T from '../../../../vendor/three/three.module.js'

const {sin,cos,abs,min}=Math
const {smoothstep,lerp}=T.MathUtils

// Down the section from the polished crown, around the projecting lip,
// then along the plucked face. Heights are fractions of the local drop,
// offsets are metres east of the toe. The third value shades recesses.
const section=[
 [0,10.3],[.012,9.4],[.022,8.52],[.029,7.56],[.033,6.78],
 [.038,5.93],[.046,5.09],[.056,4.26],[.068,3.34],[.082,2.48],
 [.094,1.69],[.101,1.08],[.108,.46],[.118,-.13],[.131,-.54],
 [.145,-.75],[.164,-.8],[.187,-.74],[.196,-.61,.84],
 [.202,-.32,.68],[.214,.44,.54],[.231,1.34,.42],
 [.242,1.75,.34],[.255,1.86,.37],[.267,1.68,.5],[.28,1.47,.69],
 [.301,1.36,.78],[.333,1.33,.85],[.369,1.37,.92],[.408,1.44],
 [.449,1.45],[.467,1.51,.8],[.473,1.55],[.48,1.52],[.487,1.45],
 [.509,1.36],[.542,1.31],[.584,1.23],[.623,1.15],[.67,1.05],
 [.712,.89],[.744,.8],[.753,.76,.75],[.766,.94,.46],[.778,.98,.6],
 [.792,.72,.91],[.816,.55],[.862,.38],[.91,.32,.89],[.957,.22,.72],[1,0,.4]
]

// Split the west face into unequal panels with extra samples at each
// joint. The same scratches turn over the lip and down the undercut.
function panels(rand){
 const columns=[]
 const cuts=[-10.25,-6.58,-1.57,4.45,10.25]
 for(let k=0;k<4;k++){
  const a=cuts[k],b=cuts[k+1],count=[14,15,16,16][k]
  const phase=6.28*rand()
  if(k)columns.push([a,.93,phase],[a+.1,.22,phase])
  else columns.push([a,0,phase])
  for(let i=1;i<count;i++)
   columns.push([lerp(a,b,(i+.32*(rand()-.5))/count),0,phase])
  if(k<3)columns.push([b-.095,.16,phase])
 }
 columns.push([cuts[4],0,0])
 return columns
}

// Smooth the abraded rock but keep separate normals on opposing walls
// of a crack. Every pair of faces in a fan must agree within 52 degrees.
function splitEdges(p,rgb,indices){
 const fans=Array.from({length:p.length/3},()=>[])
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(let k=0;k<indices.length;k+=3){
  a.fromArray(p,indices[k]*3)
  b.fromArray(p,indices[k+1]*3)
  c.fromArray(p,indices[k+2]*3)
  const n=T.Triangle.getNormal(a,b,c,new T.Vector3())
  for(let j=k;j<k+3;j++){
   const i=indices[j],groups=fans[i]
   let group=groups.find(f=>f.faces.every(v=>v.dot(n)>.62))
   if(!group){
    group={index:i,faces:[]}
    if(groups.length){
     group.index=p.length/3
     p.push(p[3*i],p[3*i+1],p[3*i+2])
     rgb.push(rgb[3*i],rgb[3*i+1],rgb[3*i+2])
    }
    groups.push(group)
   }
   group.faces.push(n)
   indices[j]=group.index
  }
 }
}

export function drop({site,rand,add,ao}){
 const g=new T.BufferGeometry(),p=[],rgb=[],indices=[]
 const columns=panels(rand),stride=columns.length
 const granite=new T.Color(0x777471),slate=new T.Color(0x525560)
 const quartz=new T.Color(0xbdb6a4),oxide=new T.Color(0x975940)
 const c=new T.Color()
 for(let j=0;j<section.length;j++){
  const [t,offset,light=1]=section[j]
  for(let i=0;i<stride;i++){
   const [u,cut,phase]=columns[i]
   const edge=1-(u/10.25)**2
   const z=-5.55+u+edge*(1.52*t-.53+.25*sin(5*t+.3*u))
   // At this break in the chart the bed falls 21 m in just 8 m.
   // Seat all four boundaries below it, including the two ends.
   const back=-34.1+.145*(z+5.7),foot=-44.4+.16*(z+5.7)
   const top=site.floor(back,z)-1.6,bottom=site.floor(foot,z)-2.8
   const width=smoothstep(min(u+10.25,10.25-u),0,3.75+.48*cos(t*7+u*.21))
   const exposure=width*smoothstep(t,0,.11)*(1-smoothstep(t,.78,1))
   const dip=.13*u+.45*cos(.62*u)+.12*sin(2.66*u+phase)
   const y=lerp(top,bottom,t)+exposure*(dip+.42*sin(8*t+.65*u))
   const joint=cut*(.71+.28*cos(11*t+phase))
   const flute=.15*cos(2.76*u+phase+1.6*t)+.05*sin(7.7*u-2*t)
   const roll=.34*cos(.84*u+3*t)+.28*sin(5*t+phase)
   const lip=(1-smoothstep(t,.16,.27))*(.27+.49*sin(.56*u))
   const crest=foot+offset+exposure*(flute+roll+lip+.83*joint+.045*(rand()-.5))
   const x=lerp(lerp(back,foot,t),crest,width)

   const mica=.49+.29*sin(.67*u+phase)+.2*cos(3.5*u+7*t)
   const iron=smoothstep(sin(1.51*u+4*t)+.6*cos(11*t-phase),.91,1.54)
   const vein=smoothstep(.009-abs(t-.4765),0,.005)
   c.copy(granite).lerp(slate,mica).lerp(oxide,.42*iron)
    .lerp(quartz,vein*(.5+.33*cos(u+phase)))
    .multiplyScalar(light*(1-.78*joint)*(.98+.46*flute+.11*(rand()-.5)))
   p.push(x,y,z)
   rgb.push(c.r,c.g,c.b)
   if(i&&j){
    const d=i+stride*j,left=d-1,b=d-stride,a=b-1
    indices.push(a,left,b,b,left,d)
   }
   if(j===section.length-3&&i%4===0)ao.shade(x,z,1.65,.54)
  }
 }
 splitEdges(p,rgb,indices)
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 add(g)
}
