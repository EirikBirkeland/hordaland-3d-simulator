import {wood,tiles,zinc,concrete,glass} from '../../../village/finishes.js'

const sides=[-1,1],ivory=0xe8e4d5,stone=0xb4b1a5,slate=0x43474b
const iron=0x434647,flashing=0x686e6e

// The mapped civic footprint is at the 1925 Austgulen school and teacher's
// dwelling. Retain its two-storey shell and bay positions from houses.js.
// The roof form, joinery and porch are period estimates.
export function build({g,buildings,height}){
 for(const b of buildings){
  const school=b.id===920044051
  if(!school&&b.id!==920044006)continue
  const frame=g.local(b.x,b.y,b.z,b.yaw)
  if(school)schoolRoof(frame,b.w,b.d)
  const mid=frame.near(180)
  for(let i=0;i<4;i++){
   const end=i%2,L=end?b.d:b.w
   const wall=mid.local(0,0,0,i*Math.PI/2).local(0,0,(end?b.w:b.d)/2)
   const bays=Math.floor(L/2.6)
   if(!end)rainwater(wall,L,school?6.42:2.78,height,school)
   if(i===2)continue
   for(let j=0;j<bays;j++){
    const bay=wall.local(L*((j+.5)/bays-.5),0,0)
    if(!i&&j===Math.floor(bays/2))entrance(bay,school)
    else if(school)sash(bay,1.58,.68,1.88,(i+j)%3)
    else cabinTrim(bay)
    if(school)sash(bay,1.45,3.99,1.68,(i+j+1)%3)
   }
   if(school){
    for(const x of sides)wall.box(x*(L/2-.08),3.19,.037,.18,6.38,.115,stone)
    wall.box(0,3.18,.043,L,.103,.144,0xcac6b7)
    wall.box(0,3.09,.038,L,.066,.09,0x928e82)
   }
  }
 }
}

function schoolRoof(g,w,d){
 const mid=g.near(180),close=g.near(80)
 // The original flat cap remains as the cornice underneath the rafters.
 const slope=.56,run=d/2+.48,top=6.68+slope*d/2
 const edge=top-run*slope,angle=Math.atan(slope),span=run/Math.cos(angle)
 for(const s of sides){
  const roof=g.finish(tiles,[3.68,0,0],[0,-3.91*Math.sin(angle),s*3.91*Math.cos(angle)])
  g.box(0,(top+edge)/2+.078,s*run/2,w+.88,.17,span,roof(slate),0,s*angle)
  mid.box(0,edge-.061,s*(run-.095),w+.83,.19,.12,0xbcb9ad)
  for(const t of sides){
   mid.box(t*(w/2+.46),(top+edge)/2+.024,s*run/2,.104,.247,span+.09,ivory,0,s*angle)
   close.box(t*(w/2+.456),(top+edge)/2+.152,s*run/2,.132,.042,span+.1,flashing,0,s*angle)
  }
  const end=g.local(s*w/2,6.655,0,s*Math.PI/2)
  const plank=end.finish(wood,[2.8,0,0],[0,3.1,0])
  end.tri([-d/2,0,0],[d/2,0,0],[0,top-6.655,0],plank(stone),[.97,.97,.69])
  const louvre=end.near(180)
  louvre.box(0,1.14,.041,.83,.99,.119,ivory)
  louvre.box(0,1.14,.111,.64,.81,.051,iron)
  for(let i=0;i<8;i++)louvre.box(0,.79+.1*i,.145,.645,.058,.103,0xb7b5aa,0,.46)
  louvre.box(0,.64,.105,.935,.059,.209,flashing,0,.12)
 }
 g.rod([-w/2-.49,top+.161,0],[w/2+.49,top+.161,0],.107,slate,10)
 for(let u=-w/2;u<w/2;u+=.38)close.rod([u,top+.161,0],[u+.032,top+.161,0],.116,0x57595a,10)
 const flue=g.local(-w*.226,top,.74)
 flue.box(0,.016,0,.66,1.48,.65,{layer:concrete,color:0x716859})
 flue.box(0,.76,0,.79,.107,.76,iron)
 const rim=flue.near(180)
 rim.box(0,-.74*slope+.19,0,.89,.074,.99,flashing,0,angle)
 rim.box(0,.878,0,.55,.145,.53,0x282c2c)
 rim.box(0,.97,0,.77,.066,.72,flashing)
}

// Deep reveals and pairs of three-light casements. The projecting sills
// and head mouldings cast a different shadow on each row of windows.
function sash(g,width,bottom,h,tone){
 const a=width/2,f=g.local(0,bottom,0),fine=f.near(80)
 const pane=glass([0x283940,0x394a52,0x303b3e][tone])
 f.box(0,h/2,.079,2.02,h+.16,.115,0x66645a)
 f.quad([-a,0,.151],[a,0,.151],[a,h,.151],[-a,h,.151],pane,[.58,.67,1.27,1.11])
 for(const s of sides){
  f.box(s*(a+.09),h/2,.144,.185,h+.12,.122,ivory)
  fine.box(s*(a-.015),h/2,.167,.038,h,.051,0xaca89c)
 }
 f.box(0,h/2,.184,.079,h,.082,ivory)
 for(let i=1;i<=2;i++)f.box(0,h*i/3,.177,width,.042,.056,0xd5d2c6)
 f.box(0,h+.037,.14,2.035,.122,.14,ivory)
 f.box(0,-.028,.136,2.054,.104,.168,ivory)
 fine.box(0,-.018,.219,2.083,.036,.2,flashing,0,.16)
 fine.box(0,h+.131,.139,2.117,.071,.228,0xc6c2b4)
}

function cabinTrim(g){
 for(const s of sides)g.box(s*.66,1.55,.069,.105,1.461,.127,ivory)
 g.box(0,2.264,.077,1.52,.099,.157,ivory)
 g.box(0,.81,.088,1.53,.085,.171,ivory)
 g.near(80).box(0,.856,.108,1.541,.027,.217,flashing,0,.144)
}

function entrance(g,school){
 // Both north-facing doors meet an uphill verge. The old ground-level
 // steps are buried. Set the new landings just above the high corner.
 const floor=school?.45:.337,width=school?2.31:1.77,depth=school?1.54:1.16
 const close=g.near(80),door=school?0x574536:0x654933
 const threshold=g.local(0,floor,0)
 const rock={layer:concrete,color:0x96938a}
 g.box(0,floor-.25,depth/2,width-.055,.465,depth-.04,rock)
 g.box(0,floor-.039,depth/2,width,.078,depth,0xc0beb1)
 threshold.box(0,1,.116,1.135,2,.112,door)
 threshold.box(0,.027,.152,1.236,.054,.297,0x585856)
 threshold.box(0,1.991,.116,1.381,.12,.166,ivory)
 threshold.box(0,1.435,.18,.863,.824,.034,glass(0x26363c))
 threshold.box(0,1.435,.208,.056,.826,.041,door)
 threshold.box(0,1.435,.21,.871,.05,.036,door)
 for(const s of sides){
  threshold.box(s*.619,1,.122,.118,1.987,.172,ivory)
  threshold.box(s*.223,.528,.184,.382,.72,.042,0x493730)
  threshold.box(s*.223,.528,.205,.32,.651,.04,door)
  const x=s*(school?.937:.763),z=depth-.227
  g.box(x,(floor+2.52)/2,z,.134,2.52-floor,.134,ivory)
  g.box(x,2.431,z,.194,.114,.191,0xcac5b4)
  g.box(x,floor+.128,z,.164,.24,.168,0xaea998)
  g.box(x,2.273,z-.215,.102,.607,.091,ivory,0,-Math.PI/4)
  if(!school)continue
  g.box(x,2.494,z/2,.148,.15,z+.164,ivory)
  const pitch=.585,angle=Math.atan(pitch)
  const cap=g.finish(zinc,[0,0,3.08],[s*2,-2*pitch,0])
  g.box(s*.623,2.925,.811,1.45,.113,1.722,cap(slate),0,0,-s*angle)
  g.box(s*.623,2.886,1.681,1.495,.158,.07,ivory,0,0,-s*angle)
 }
 close.rod([-.491,floor+.963,.18],[-.491,floor+.963,.274],.026,0xb49a60,8)
 close.rod([-.491,floor+.963,.264],[-.358,floor+.963,.264],.019,0xb49a60,8)
 if(school){
  g.box(0,2.506,1.34,2.238,.151,.158,ivory)
  g.tri([-1.18,2.56,1.397],[1.18,2.56,1.397],[0,3.252,1.397],g.finish(wood,[2.8,0,0],[0,2,0])(stone))
  g.box(0,2.871,1.425,.089,.645,.114,ivory)
  g.rod([0,3.326,0],[0,3.326,1.71],.061,iron,8)
 }else{
  g.box(0,2.49,.984,1.773,.174,.168,ivory)
  g.box(0,2.59,.548,1.854,.082,1.167,slate,0,.047)
 }
}

function rainwater(g,w,h,height,school){
 const depth=school?.496:.34,pipe=school?.159:.114
 const y=h-(school?.09:.12),close=g.near(80)
 if(school)g.rod([-w/2-.4,y,depth],[w/2+.4,y,depth],.091,iron,10)
 for(const s of sides){
  const x=s*(w/2-.171),out=g.local(x,0,pipe)
  const base=height(out.x,out.z)-out.y+.19
  const p=[x,y-.20,depth],q=[x,y-.44,pipe],r=[x,base,pipe]
  g.rod([x,y,depth],p,.067,iron,8)
  g.rod(p,q,.056,iron,8)
  g.rod(q,r,.053,flashing,8)
  g.rod(r,[x,base-.102,pipe+.156],.056,iron,8)
  for(let i=base+.31;i<y-.46;i+=1.87){
   close.rod([x,i,pipe],[x,i+.038,pipe],.064,iron,8)
   close.box(x,i+.019,pipe/2,.045,.054,pipe,iron)
  }
 }
}
