import * as T from '../../../vendor/three/three.module.js'
import {deck,random} from './common.js'

const {cos,sin,PI}=Math, tau=2*PI
const iron=0x554e42, scale=0x745740, edge=0x977354, pit=0x433d34
const rust=0x835637, patina=0x697562, wire=0x665445

// Interpretations of the two foredeck machines. The winch is set 14 cm
// aft of the original drawing station to clear the broken mast footing.
export function windlass(w){
 const rnd=random(1934)
 for(const cargo of [false,true]){
  const x=cargo?8.24:2.24, y=deck(x)+.493
  const bearing=cargo?.355:.478, wheel=cargo?.51:0
  const out=cargo?1:.844
  const at=(dx,dy,z)=>[x+dx,y+dy,z]
  const axle=(dx,dy,z,h,r,c,detail=false,n=12)=>
   w.tube(at(dx,dy,z-h/2),at(dx,dy,z+h/2),r,c,detail,n)
  // Turn castings around the transverse shaft. Each profile follows the
  // section outwards, around the lip, then back in to meet the axle.
  function cast(z,profile,c,n=16,side=1){
   const points=profile.map(([u,r])=>new T.Vector2(r,u*side))
   if(side<0)points.reverse()
   const g=new T.LatheGeometry(points,n)
   g.rotateX(PI/2).translate(x,y,z)
   w.add(g,c)
  }
  function radial(dx,z,r,a,size,c,fine){
   w.box(at(dx+r*cos(a),r*sin(a),z),size,c,fine,[0,0,a])
  }

  // Sunk bedplate, dark oil sump and inclined cast standards.
  w.box(at(.101,-.484,0),[.87,.154,1.28],pit)
  w.box(at(.101,-.402,0),[.89,.038,1.32],scale)
  w.box(at(.085,-.382,0),[.69,.018,1.09],pit)
  axle(0,0,0,out*2+.024,.055,iron)
  axle(.396,0,0,1.165,.038,iron)
  for(const s of [-1,1]){
   const z=s*bearing
   w.box(at(.085,-.359,z),[.793,.06,.133],iron)
   for(const dir of [-1,1]){
    w.box(at(.111*dir,-.171,z),[.086,.456,.085],scale,false,[0,0,dir*.576])
    w.tube(at(.274*dir,-.337,z),at(.274*dir,-.308,z),.027,edge,true,6)
   }
   axle(0,0,z,.149,.104,scale)
   w.box(at(0,.084,z),[.226,.05,.125],iron)
   w.box(at(.396,-.162,z),[.112,.378,.095],scale)
   axle(.396,0,z,.119,.074,iron)
   for(const dx of [-.079,.079]){
    w.tube(at(dx,.103,z),at(dx,.136,z),.019,edge,true,6)
   }

   // Flaring warping heads, with a narrow waist and thicker rolled rims.
   cast(s*out,[[-.228,.05],[-.228,.159],[-.204,.163],[-.177,.124],
      [-.101,.111],[-.048,.124],[-.027,.175],[0,.175],[-.017,.05]],rust,14,s)
   axle(0,0,s*out,.049,.079,scale,true,8)
   axle(0,0,s*(out+.025),.024,.045,edge,true,6)
  }

  // Open six-spoke reduction wheel and mating pinion. Some tooth crowns
  // are missing, others have broken back to the root.
  cast(wheel,[[-.044,.232],[-.044,.286],[.044,.286],[.044,.232],[-.044,.232]],rust,24)
  axle(0,0,wheel,.127,.101,edge)
  for(let k=0;k<6;k++)
   radial(0,wheel,.165,k*tau/6+.13,[.174,.047,.061],scale,false)
  axle(.396,0,wheel,.094,.086,scale)
  for(const [dx,n,r] of [[0,30,.286],[.396,10,.086]]){
   for(let i=0;i<n;i++){
    if(rnd()<.085)continue
    const length=.03-rnd()**5*.014
    radial(dx,wheel,r+length*.5-.008,(i+(dx?.5:0))*tau/n,
           [length,.024,.078],rnd()>.68?edge:scale,true)
   }
  }

  if(!cargo){
   // Paired pocket wheels. The cable has paid out, exposing the recesses.
   for(const s of [-1,1]){
    const z=.255*s
    cast(z,[[-.141,.05],[-.141,.216],[-.11,.23],[-.067,.177],
            [.067,.177],[.11,.23],[.141,.216],[.141,.05]],iron)
    for(let i=0;i<8;i++)
     radial(0,z,.188,i*PI/4+.27*s,[.043,.052,.16],edge,true)
   }
  }else{
   // Cable drum with an uneven last layer of wire. Slight interpenetration
   // at the minor radius keeps each turn bedded in the underlying layer.
   cast(0,[[-.268,.05],[-.268,.27],[-.237,.27],[-.22,.179],
           [.22,.179],[.237,.27],[.268,.27],[.268,.05]],scale,20)
   const path=[]
   for(let k=0;k<=16*16;k++){
    const t=k/256,a=k*tau/16,r=.183+.004*sin(a*2+t*11)
    path.push(new T.Vector3(...at(r*cos(a),r*sin(a),-.197+.396*t)))
   }
   w.add(new T.TubeGeometry(new T.CatmullRomCurve3(path),256,.013,5,false),wire,true)
   // Band brake opposite the main gear.
   axle(0,0,-.509,.116,.223,pit,false,18)
   axle(0,0,-.51,.076,.238,patina,false,18)
   w.tube(at(.219,.016,-.51),at(.365,-.34,-.51),.034,scale)
  }

  // Screw-down brake, thrust collar and verdigris on the control wheel.
  const z=cargo?-.51:-.262
  w.tube(at(.397,-.39,z),at(.397,.36,z),.027,rust)
  w.tube(at(.397,-.088,z),at(.397,.121,z),.059,iron)
  w.tube(at(.397,.315,z),at(.397,.374,z),.041,scale,true,8)
  const ring=new T.TorusGeometry(.144,.013,5,18)
  w.add(ring.rotateX(PI/2).translate(x+.397,y+.34,z),patina,true)
  for(let i=0;i<4;i++){
   const a=i*PI/2+.33
   w.tube(at(.397,.34,z),at(.397+.144*cos(a),.34,z+.144*sin(a)),.009,patina,true,5)
  }
 }
}
