import {concrete,glass} from '../../../../village/finishes.js'

// Quay corners from work/osm-5900.json. Elevations follow the seven
// shop fronts in work/bergen/vaagen.js, with a common pavement datum.
// x,z to x,z, depth, bays, eaves above sea level, rise, wall, trim, oriel
const shops=[
 [1191.7,45933.6,1202,45943.9,27,5,18.29,7.55,0xe9e2d5,0x646562,1],
 [1202,45943.9,1217.3,45959,25,7,20.78,3.84,0xd9cebd,0x575353,1],
 [1217.3,45959,1224.9,45966.5,28,4,19.37,5.90,0x724535,0x42322b,0],
 [1224.9,45966.5,1234.3,45975.7,24,5,19.13,8.20,0xdfd3c1,0x704836,2],
 [1242.7,45984.6,1255.6,45997.7,21,6,19.92,5.62,0x8e5841,0xd8c4a4,2],
 [1255.6,45997.7,1266.7,46009.1,27,6,19.83,6.24,0x8f5743,0xd1c1a5,2],
 [1266.7,46009.1,1275.9,46018.5,25,5,20.18,6.76,0x734732,0xc3b396,0]
]
const stone=0xb8aa94,slate=0x47494d,iron=0x353331
const panes=[glass(0x455863),glass(0x394950),glass(0x596773)]

function panel(f,x,y,z,w,h,c){
 const l=x-w/2,r=x+w/2
 f.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],c)
}

function elevation(f,w,h,n,trim,wall,style){
 const m=f.near(340),fine=f.near(90),pitch=w/n,step=(h-4.27)/4
 m.box(0,4.14,.1,w,.28,.38,stone)
 m.box(0,h-.15,.08,w,.24,.33,trim)
 for(let i=0;i<n;i++){
  const x=(i+.5)*pitch-w/2
  const bay=style===1&&(i===1||i===n-2)
  for(let j=0;j<4;j++){
   const y=4.27+j*step+.36
   const out=(bay&&(j===1||j===2))||(style===2&&j===2&&i===2)
   const z=out?.8:0,a=Math.min(1.62,pitch*.6),b=step-.87
   if(out){
    m.box(x,y-.36+step/2,.38,a+.45,step,.84,wall)
    m.box(x,y-.29,.44,a+.59,.18,.98,stone)
   }
   panel(m,x,y-.1,z+.045,a+.2,b+.2,trim)
   panel(m,x,y,z+.074,a,b,panes[(i+j*2)%3])
   panel(fine,x,y,z+.09,.076,b,trim)
   panel(fine,x,y+b*.66,z+.094,a,.082,trim)
   panel(fine,x,y-.14,z+.09,a+.36,.14,stone)
  }
 }
 // Shop arches use a single fan of reflected glazing above each transom.
 const count=Math.max(3,Math.floor(w/3.07)),span=w/count
 panel(m,0,-.45,.025,w,4.42,0x827971)
 for(let i=0;i<count;i++){
  const x=(i+.5)*span-w/2,r=span*.39
  panel(m,x,.06,.06,2*r,2.54,iron)
  panel(m,x,.23,.083,2*r-.22,2.17,panes[i%3])
  panel(fine,x,.06,.1,.11,2.52,iron)
  for(let j=0;j<6;j++){
   const point=(k,s)=>[x+Math.cos(k*Math.PI/6)*r*s,2.6+Math.sin(k*Math.PI/6)*s,.075]
   m.tri([x,2.6,.075],point(j,1),point(j+1,1),panes[i%3])
   m.quad(point(j,1),point(j,1.15),point(j+1,1.15),point(j+1,1),stone)
  }
 }
}

export function merchant({g}){
 const ground=2.43
 shops.forEach(([x,z,X,Z,d,n,top,rise,color,trim,style],id)=>{
  const w=Math.hypot(X-x,Z-z),a=w/2,h=top-ground,peak=h+rise
  const b=g.local((x+X)/2,ground,(z+Z)/2,-Math.atan2(Z-z,X-x))
  const wall={layer:concrete,color},m=b.near(340)
  b.box(0,h/2-1,-d/2,w,h+2,d,wall)
  b.tri([-a,h,0],[a,h,0],[0,peak,0],wall)
  b.tri([a,h,-d],[-a,h,-d],[0,peak,-d],wall)
  for(const s of [-1,1]){
   const length=Math.hypot(a,rise),angle=-s*Math.atan2(rise,a)
   b.box(s*a/2,h+rise/2,-d/2,length+.25,.2,d+.33,slate,0,0,angle)
   m.box(s*a/2,h+rise/2,.19,length+.3,.31,.32,trim,0,0,angle)
   m.box(s*(a-.14),h/2,.14,.12,h,.13,iron)
   if((s<0&&(id===0||id===4))||(s>0&&(id===3||id===6))){
    elevation(b.local(s*a,0,-d/2,s*Math.PI/2),d,h,Math.round(d/3),trim,wall,0)
   }
  }
  elevation(b,w,h,n,trim,wall,style)
  for(const k of [-1,0,1]){
   const u=w*k*.158,v=rise*(k?.26:.41)
   panel(m,u,h+.23,.04,1.26,v+.16,trim)
   panel(m,u,h+.31,.07,1.06,v,panes[0])
  }
  m.box(0,peak+.37,.15,.14,.91,.15,iron)
  m.box(0,peak+.9,.15,.26,.23,.26,0xc99c58)
 })
}
