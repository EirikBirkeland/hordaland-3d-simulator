import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {submerged} from './crags.js'
import {outcropSurface} from './outcrop.js'

// Centres, half lengths and strike angles on the mapped outcrops. The
// individual joints are illustrative. Keep the stream, wading flat, slip
// and both deeper channels free, including the gap behind the outer rock.
const sites=[
 // Grunnevikholmen, from the west point round to the channel.
 [-518,-225,7,.49],[-514,-216,9,.49],[-509,-203,8,.46],[-497,-202,7,.22],
 [-481,-204,7,.34],[-469,-208,10,.52],[-454,-211,9,.35],[-442,-216,7,.6],
 [-431,-222,5,.7],[-428,-232,6,1.05],[-430,-241,5,.43],[-428,-251,7,.29],
 [-442,-261,7,.6],[-462,-263,8,.35],[-480,-265,7,.2],[-490,-257,8,.7],
 [-501,-244,8,.46],[-510,-235,6,.48],
 // The low, bare reef in front. Cuts run between the narrow ribs.
 [-475,-176,6,.49],[-464,-180,10,.42],[-452,-180,8,.41],[-446,-187,7,.51],
 [-433,-193,5,.63],[-453,-193,9,.43],[-464,-191,5,.53],[-443,-204,6,.69],
 [-431,-208,4,.8],[-410,-201,6,1.13],[-414,-213,5,.35],[-412,-221,7,.76],
 // The western skerries, promontory and broken lip of the bay.
 [-609,-302,6,.48],[-575,-286,7,.45],[-566,-291,6,.32],[-620,-330,7,.18],
 [-607,-326,8,.4],[-592,-311,7,.77],[-582,-306,9,.29],[-566,-306,8,.28],
 [-548,-306,9,.4],[-535,-311,6,.76],[-526,-325,9,.37],[-508,-337,8,.86],
 [-505,-351,8,.6],[-507,-364,5,.93],[-492,-380,7,.42],[-480,-386,7,.38],
 [-467,-406,6,.78],[-464,-416,6,.68],
 // The steeper eastern bank and the near point below the road.
 [-414,-402,7,1.03],[-408,-391,6,1.2],[-407,-376,9,1.04],[-402,-360,8,1.1],
 [-396,-346,7,.97],[-394,-319,6,.7],[-386,-306,8,1.2],[-382,-281,7,.79],
 [-358,-240,7,.88],[-353,-232,7,.57],[-333,-212,7,1.16],[-329,-202,8,1.04],
 [-330,-189,7,.95],[-326,-178,7,.61],[-322,-165,8,1.03],[-326,-145,8,.8]
]
// Narrow reefs on the eastern lip and small splinters near the waterline.
// These follow the lobes between the deeper troughs in the elevation grid.
const toes=[
 [-512,-200,3.2,.29],[-497,-201,3.5,.43],[-490,-203,2,.22],
 [-480,-202,3.2,.24],[-471,-205,3.4,.45],[-447,-211,3.5,.35],
 [-506,-237,3.4,.39],[-523,-224,3,.4],[-521,-217,3.8,.64],
 [-478,-175,3,.46],[-464,-176,3.2,.31],[-451,-177,3.8,.5],
 [-442,-182,3.4,.58],[-436,-188,2.4,.75],[-428,-192,3.3,.67],
 [-440,-201,3.8,.55],[-447,-202,2.9,.52],
 [-432,-207,3.4,.59],[-425,-210,3,.7],[-419,-210,3.8,.27],
 [-420,-216,5.4,.41],[-425,-220,3.2,.42],[-427,-215,4,.28],
 [-411,-208,3,.68],[-414,-203,3.2,.81],[-414,-198,2.7,.42],
 [-409,-196,2.9,.4],[-405,-203,3.6,.45],[-407,-215,3,.72],
 [-414,-224,2.8,.42],[-400,-209,2.7,1.2],[-423,-230,2.8,.41],
 [-424,-237,3.4,.91],[-425,-248,3.3,.79],[-433,-255,3,.25]
]
const {abs,cos,sin,min,max,PI}=Math
const {smoothstep,clamp}=T.MathUtils
const granite=new T.Color(0x969692),pink=new T.Color(0xad9686),quartz=new T.Color(0xd2cebc)
const mica=new T.Color(0x48444a),salt=new T.Color(0x37382f),moss=new T.Color(0x656337)

function contact(geometry,height){
 const p=geometry.attributes.position.array
 // Bake a contact shadow onto faces disappearing under their neighbours.
 const rgb=geometry.attributes.color.array
 for(let i=0;i<p.length;i+=3){
  const fade=1-.56*smoothstep(height(p[i],p[i+2])-p[i+1],0,.43)
  rgb[i]*=fade;rgb[i+1]*=fade;rgb[i+2]*=fade
 }
}

export function skerries(ctx,field){
 const p=[],rgb=[],idx=[],tint=new T.Color(),ground=field.height
 // Carve a long polished back, a broken shoulder and a steep plucked
 // face. Smaller flakes lose most of the longitudinal mineral seams.
 function slab(rand,x,z,yaw,a,b,rise,light){
  const y=ground(x,z)
  if(y<-.58||y>4.5||!field.isClear(x,z,min(b,1.7)))return
  const c=cos(yaw),s=sin(yaw),phase=2*PI*rand(),skew=rand()-.5
  const fracture=.53*rand()-.31,cut=.26+.5*rand(),dip=.25*rand()-.13
  const crown=.37+.36*rand(),tongue=.06+.49*rand()
  const major=a>4,chip=a<1.6
  const along=chip?[-1,-.63,-.23,.46,.86,1]:
   [-1,-.91,-.66,-.47,fracture-.09,fracture-.033,fracture,fracture+.028,
    fracture+.11,.41,.67,.84,.95,1]
  // [cross-section, height, shadow, mineral]. The inner joint cuts
  // through dark mica next to a sliver of pale quartz.
  const profile=chip?[[-1,0],[-.62,.76],[.18,1],[.77,.84],[1,0]]:
   [[-1,0],[-.92,.23],[-.67,.55],[-.33,.78],...(major?
    [[-.22,.79],[-.16,.81-tongue,.34,-.95],[-.12,.89,1,.69]]:[]),
    [.09,.94],[crown-.19,1],[crown,.96],[crown+.11,.81],[.91,.42],[1,0]]
  const n=profile.length,reach=max(.15,min(b*.63,1.55))
  const base=p.length/3
  for(const u of along){
   const split=u===fracture?cut:u===.67?.39*max(0,cos(phase)):0
   const roll=sin(5*u+phase),jitter=rand()-.5
   const width=(1-.57*u**4)*(.97+.12*roll+.23*jitter-.4*split)
   const bevel=(1-.48*u**4)*(.89+.15*cos(3*u+phase)+dip*u+.14*jitter)
   const vein=.54+.44*sin(5*u+phase)
   for(const [w,level,shade=1,seam=0] of profile){
    const v=w+(1-w*w)*(.11*cos(4*u+phase)+.12*jitter)
    const V=b*(v*width+.105*roll+.06*jitter)
    const U=a*u+skew*V+.06*b*sin(3*V/b+phase)
    const X=x+c*U+s*V,Z=z-s*U+c*V,h=ground(X,Z)
    const edge=abs(u)===1||abs(w)===1
    // Fair the top across the 2 m survey triangles, then bury the rim.
    // Diminish the relief into the sea and where turf takes over.
    const mean=.25*(ground(X-reach,Z)+ground(X+reach,Z)+ground(X,Z-reach)+ground(X,Z+reach))
    const fair=clamp((mean-h)*.65,-rise*.31,rise*.49)
    const wear=smoothstep(h,-1.07,.24)*(1-smoothstep(h,3.15,5.1))
    const crack=split*(.69+.29*cos(4*v+phase))
    const lift=rise*(level*bevel+.046*sin(5*v+u*3+phase)+.061*(rand()-.5)-crack)
    let Y=edge?h-min(1.24,.34*b+.12):h+wear*(lift+fair)-.078*(1-wear)
    if(abs(Y)<.0005)Y=0
    const dry=smoothstep(Y+.12*sin(4*U+phase)+.09*cos(8*V),.14,.84)
    const grain=.47+.34*sin(3*V+phase)+.17*cos(2*U+V)
    tint.lerpColors(granite,pink,.72*grain)
      .lerp(seam>0?quartz:mica,abs(seam)*vein)
      .lerp(salt,1-dry)
      .lerp(moss,.57*smoothstep(Y,1.2,2.4)*smoothstep(grain,.65,.96))
    const ao=(.36+.64*smoothstep(Y-h,-.07,min(.42,rise*.75)))*(1-.91*crack)
    tint.multiplyScalar(light*shade*ao*(.86+.22*rand()+.11*roll))
    const i=p.length/3
    p.push(X,Y,Z)
    rgb.push(tint.r,tint.g,tint.b)
    if(i>=base+n&&(i-base)%n)idx.push(i-n-1,i-n,i-1,i-1,i-n,i)
   }
  }
 }
 for(const [x,z,a,yaw] of sites){
  const rand=random(31757*x+857*z),b=a*(.29+.22*rand())
  const rise=.54+.094*a*rand(),light=.79+.44*rand()
  const theta=yaw+(rand()<.35?PI:0),c=cos(theta),s=sin(theta)
  slab(rand,x,z,theta,a,b,rise,light)
  // Parallel splinters share the same tilt. Loose fragments gather on
  // the lee side, rotated and scattered by wave action.
  const end=rand()-.5
  for(let i=0;i<8;i++){
   const small=i>=2
   const u=a*(small?end+.82*(rand()-.5):rand()-.5),v=b*(i===1?-1:1)*(.8+rand()*(small?1.24:.47))
   const r=small?.22+1.25*rand()**1.7:a*(.44+.35*rand())
   const angle=theta+(rand()-.5)*(small?1.32:.22)
   slab(rand,x+u*c+v*s,z-u*s+v*c,angle,r,r*(.23+.39*rand()),
    small?r*(.26+.43*rand()):rise*(.46+.54*rand()),light*(.78+.38*rand()))
  }
 }
 for(const [x,z,a,yaw] of toes){
  const rand=random(1081*x+9137*z)
  slab(rand,x,z,yaw,a,a*(.31+.2*rand()),.34+.42*rand(),.74+.2*rand())
  for(let j=0;j<6;j++){
   const offset=a*(rand()-.5)*2.1,b=a*(rand()-.5)*1.37
   const X=x+cos(yaw)*offset+sin(yaw)*b,Z=z-sin(yaw)*offset+cos(yaw)*b
   const r=.2+1.2*rand()
   slab(rand,X,Z,yaw+rand()-.5,r,r*(.33+.37*rand()),.48*r,.62+.46*rand())
  }
 }
 if(!idx.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 outcropSurface(field,g)
 contact(g,field.outcropHeight)
 const ledges=new T.Mesh(g,field.stone)
 ledges.name='Grunnevika · glacial slabs'
 ledges.castShadow=ledges.receiveShadow=true
 ctx.coast.add(ledges)
 const wet=submerged(g)
 if(!wet)return
 wet.computeBoundingBox()
 const reef=new T.Mesh(wet,ctx.water.material(0))
 reef.name='Grunnevika · submerged slabs'
 reef.userData.submergedOnly=true
 ctx.subsea.add(reef)
 return {update({camera}){
  reef.visible=camera.userData?.fullRange||wet.boundingBox.distanceToPoint(camera.position)<120
 }}
}
