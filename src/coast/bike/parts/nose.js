// Half-sections in millimetres, mirrored about the intake centre vane.
const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const offset=([x,y,f],dx,dy,df)=>[x+dx,y+dy,f+df]
const blend=(a,b,t)=>a.map((v,i)=>between(v,b[i],t))

export function nose({paint,batch}){
 const {red,scarlet,white,carbon,black,iron,alloy,rubber,gold}=paint
 const coat=batch('gloss'),trim=batch('matte'),lens=batch('glass'),light=batch('lit'),metal=batch('metal')
 const screen=batch('smoke')
 for(const side of [-1,1]){
  const p=([x,y,f])=>[side*x*.001,y*.001,f*.001]
  const skin=(m,c,...rows)=>m.surface(rows.map(row=>row.map(p)),c)
  const wrap=(m,c,...rows)=>m.surface(rows.map(row=>row.map(p)),c,true)
  const pin=(m,c,a,b,r,end=r,n=8)=>m.rod(p(a),p(b),r*.001,c,end*.001,n)
  const rail=(m,c,line,r)=>line.slice(1).forEach((v,i)=>pin(m,c,line[i],v,r,r,6))
  function fan(m,c,loop,centre){
   loop.forEach((v,i)=>m.tri(p(v),p(loop[(i+1)%loop.length]),p(centre),c))
  }
  function fastener(at,axis,r){
   const depth=t=>offset(at,...axis.map(v=>v*t))
   pin(trim,rubber,depth(-4),depth(2),r,r*.92,10)
   pin(metal,alloy,depth(2),depth(3.5),r*.72,r*.63,10)
   pin(trim,black,depth(3.5),depth(3.9),r*.34,r*.34,6)
  }

  // Sweep a centre prow back into two high shoulders. Keep the last
  // station of the jaw shared with the side panel above the radiator.
  const brow=[[0,926,1004],[37,924,1000],[56,914,994],[64,900,990],[76,886,986],
   [93,895,979],[119,910,962],[154,934,930],[182,955,891],[205,966,843],[218,967,796]]
  const sill=[[0,834,966],[30,843,964],[42,852,962],[49,864,961],[72,865,960],
   [90,842,948],[116,842,931],[151,862,900],[181,895,867],[205,933,825],[218,957,793]]
  const crown=[[0,958,965],[38,954,960],[65,945,957],[82,936,954],[100,930,950],
   [129,944,930],[158,965,898],[190,985,855],[211,992,794],[224,982,717],[228,956,631]]
  const flange=[[0,980,901],[40,979,895],[72,980,879],[96,984,852],[123,990,824],
   [156,1001,773],[171,1008,698],[181,1006,652],[185,1004,619],[190,981,547],[179,969,490]]
  const seal=[[0,988,881],[41,987,875],[71,992,853],[95,999,823],[119,1003,793],
   [137,1009,740],[146,1014,685],[151,1020,639],[154,1024,606],[158,1034,558],[160,1044,524]]
  const ridge=blend(brow,crown,.32).map((v,i)=>i===brow.length-1?v:offset(v,v[0]*.012,4,5))
  skin(coat,red,brow,ridge)
  skin(coat,red,ridge,crown)

  // Inlaid colours share vertices with their neighbours. The ivory spear
  // and its gold keyline come to a point just above each projector.
  const widths=[0,0,.03,.09,.145,.18,.177,.15,.118,.072,.008]
  const stripe=t=>flange.map((v,i)=>between(v,crown[i],.16+t*widths[i]))
  const base=stripe(0),goldEdge=stripe(.13),ivory=stripe(1),border=stripe(1.22)
  skin(coat,red,crown,border)
  skin(coat,carbon,border.slice(1),ivory.slice(1))
  skin(coat,white,ivory.slice(1),goldEdge.slice(1))
  skin(metal,gold,goldEdge.slice(1),base.slice(1))
  skin(coat,red,base,flange,seal)

  const lip=[[0,812,953],[30,817,952],[45,824,949],[61,832,944],[76,834,937],
   [91,817,928],[121,813,912],[156,830,887],[186,862,850],[207,895,805],[222,917,757]]
  const jaw=[[0,800,850],[30,801,850],[46,801,849],[66,800,848],[88,799,844],
   [103,797,835],[137,796,819],[171,810,789],[193,827,768],[205,845,746],[216,870,660]]
  skin(coat,red,sill,lip)
  const lining=jaw.map(([x,y,f])=>[x*.88,y-19,f-158])
  skin(trim,carbon,jaw,lining)
  const outer=[brow.at(-1),crown.at(-1),flange.at(-1),seal.at(-1)]
  const mid=[sill.at(-1),[233,934,628],[213,926,469],[194,940,439]]
  const low=[lip.at(-1),[230,899,621],[221,878,436],[211,886,411]]
  const seam=[jaw.at(-1),[221,855,585],[223,825,439],[222,820,420]]
  skin(coat,red,outer,mid,low,seam)
  // Cockpit liner wraps around the lamp bowls and folds around the forks.
  const edge=[outer,mid,low,seam].map(row=>row.at(-1))
  const facing=[[150,1030,536],[169,931,464],[180,873,439],[174,815,445]]
  skin(trim,black,edge,facing)
  skin(trim,carbon,facing,[seal[8],[175,909,586],[167,865,570],lining.at(-1)])
  const inner=seal.map(([x,y,f])=>[x*.94,y-14,f-2])
  skin(trim,black,seal,inner)
  const shroud=lining.map(([x,y,f],i)=>[x*.96,y+119-i*3,680-i*8])
  skin(trim,rubber,lining,shroud)
  skin(trim,carbon,shroud,inner)

  // Split ram-air duct. The grille follows the rake of the throat while
  // the inlet lip stands well forward of the mesh.
  const duct=[...brow.slice(0,4),...sill.slice(0,4).reverse()]
  const grilleZ=y=>932+.3*(y-880)
  const throat=duct.map(([x,y])=>{
   const h=880+.82*(y-880)
   return [x*.83,h,grilleZ(h)]
  })
  const bevel=blend(duct,throat,.17)
  skin(coat,carbon,duct,bevel)
  skin(trim,rubber,bevel,throat)
  // The plane through the centre of the throat closes both ducts.
  for(let i=1;i<throat.length-1;i++)trim.tri(p(throat[0]),p(throat[i]),p(throat[i+1]),0x05080c)
  for(let col=0;col<5;col++){
   const x=9.5+9*col
   for(let row=-3;row<=3;row++){
    const y=880+6*Math.sqrt(3)*(row+.5*(col%2))
    if(y<847+x*.35||y>913-Math.max(0,x-26)*.65||x>41&&y<876)continue
    const hex=r=>Array.from({length:6},(_,i)=>{
     const a=i*Math.PI/3,h=y+r*Math.sin(a)
     return [x+r*Math.cos(a),h,grilleZ(h)+3]
    })
    wrap(trim,0x38424b,hex(6),hex(4.9))
   }
  }
  const divider=[brow[0],sill[0]],spine=[[4,923,1003],[7,836,966]]
  skin(coat,carbon,divider,spine)
  skin(trim,black,spine,[[3,915,940],[4,844,923]])
  skin(coat,red,[brow[3],sill[3]],[brow[4],sill[4]])

  // The chin splitter curls up into the two brake cooling scoops.
  const ledge=blend(lip,jaw,.17)
  const under=ledge.map((v,i)=>i===ledge.length-1?between(v,jaw[i],.07):offset(v,0,-5,-3))
  const floor=blend(lip,jaw,.78)
  skin(coat,scarlet,lip,ledge)
  skin(coat,carbon,ledge,under)
  skin(trim,carbon,under.slice(0,5),floor.slice(0,5))
  skin(coat,scarlet,under.slice(9),floor.slice(9))
  skin(coat,scarlet,floor,jaw)
  const scoop=[under.slice(4,10),floor.slice(4,10)]
  const pocket=scoop.map((row,k)=>row.map((v,i)=>
   offset(between(v,scoop[1-k][i],.14),-5-i*2,-11,-20)))
  for(let k=0;k<2;k++)skin(trim,carbon,scoop[k],pocket[k])
  for(const i of [0,5])skin(trim,black,scoop.map(row=>row[i]),pocket.map(row=>row[i]))
  skin(trim,0x080c11,...pocket)
  for(const i of [1,2,3,4]){
   const top=between(scoop[0][i],pocket[0][i],.16)
   const foot=between(scoop[1][i],pocket[1][i],.16)
   skin(trim,carbon,[top,foot],pocket.map(row=>row[i]))
   skin(metal,iron,[top,foot],[offset(top,2,0,0),offset(foot,2,0,0)])
  }

  // Lamp coordinates follow the curvature of the aperture. Slide along
  // the swept brow by station, then down towards the bottom of the lens.
  const top=brow.slice(4),bottom=sill.slice(4)
  const lampLine=(t,d)=>blend(top,bottom,t).map((v,i)=>offset(v,-d*i*.105,0,-d))
  const lampAt=(s,t,d)=>{
   const line=lampLine(t,d),i=Math.min(Math.floor(s),line.length-2)
   return between(line[i],line[i+1],s-i)
  }
  const upper=lampLine(.07,12),lower=lampLine(.94,12)
  skin(trim,rubber,top,upper)
  skin(coat,0x080f1b,upper,lower)
  skin(metal,iron,lower,bottom)
  for(const i of [0,6])skin(trim,carbon,[top[i],bottom[i]],[upper[i],lower[i]])

  // One continuous bent light guide, from the short inner fang to the
  // knife point at the temple. The two phosphor layers share their seam.
  const outside=[[1.86,.86],[1,.91],[.06,.84],[.04,.17],[1,.09],[2,.09],[3,.09],[4,.09],[5,.11],[5.94,.16]]
  const inside=[[1.86,.84],[1.1,.76],[.46,.61],[.39,.39],[1,.297],[2,.266],[3,.263],[4,.26],[5,.32],[5.94,.21]]
  const guide=(f,d)=>blend(outside,inside,f).map(([s,t])=>lampAt(s,t,d))
  const bandA=guide(0,4),bandB=guide(1,4)
  skin(lens,0x406384,guide(0,11),bandA)
  skin(light,0xeeffff,bandA,guide(.71,3))
  skin(light,0x8bd9ff,guide(.71,3),bandB)
  skin(lens,0x244e6f,bandB,guide(1,11))
  for(const i of [0,bandA.length-1])
   skin(lens,0x457198,[bandA[i],bandB[i]],[guide(0,11)[i],guide(1,11)[i]])

  // Two different focal lengths per side. Chamfered metal surrounds a
  // recessed blue reflector, bright iris and convex projector element.
  function projector(station,t,rake,r,colour){
   const origin=lampAt(station,t,0)
   const ring=(scale,d)=>Array.from({length:20},(_,i)=>{
    const a=i*Math.PI/10,x=.83*r*scale*Math.cos(a),y=r*scale*Math.sin(a)
    return offset(origin,x,y,d-rake*x+.4*y)
   })
   wrap(trim,rubber,ring(1.1,-18),ring(1.1,-6),ring(1,-3))
   wrap(metal,alloy,ring(1,-3),ring(.94,-2),ring(.86,-3))
   wrap(trim,black,ring(.86,-3),ring(.78,-6))
   wrap(lens,0x264766,ring(.78,-6),ring(.68,-3),ring(.62,-2))
   wrap(light,0x75c5fb,ring(.62,-2),ring(.51,-2))
   wrap(lens,0x477ca9,ring(.51,-2),ring(.43,0))
   wrap(light,colour,ring(.43,0),ring(.34,1.4))
   fan(light,0xf7ffff,ring(.34,1.4),offset(origin,0,0,2.7))
  }
  projector(2,.59,1.04,17.7,0xd3f6ff)
  projector(3,.585,1.41,14.8,0x9bcfff)
  // Dark heat sinks and polished edges visible in the narrow outboard tip.
  for(const s of [3.9,4.18,4.46,4.74]){
   const vane=d=>[lampAt(s,.42,d),lampAt(s-.15,.84,d)]
   skin(trim,carbon,vane(11),vane(4))
   skin(metal,iron,vane(4),[lampAt(s+.055,.42,4),lampAt(s-.095,.84,4)])
  }

  // One transparent sheet across the bike, with extra crown height in
  // the middle and a black frit band where it meets the painted flange.
  const height=[0,5,13,26,43,66,88,101,111,119,121]
  const bow=[0,4,15,28,44,57,65,65,63,52,40]
  const canopy=seal.slice(1).map(([x,y,f],i)=>Array.from({length:17},(_,j)=>{
   const u=j/16,q=1-u*u
   return [x*u,y+height[i+1]*q*(1+.42*u*u),f+bow[i+1]*q]
  }))
  const tint=0x142234
  if(side===1)skin(screen,tint,...canopy.map(row=>[
   ...row.slice(1).reverse().map(([x,y,f])=>[-x,y,f]),...row
  ]))
  for(let i=0;i<16;i++)screen.tri(p(seal[0]),p(canopy[0][i]),p(canopy[0][i+1]),tint)
  const frit=canopy.map(row=>offset(row[15],0,.6,.5))
  skin(trim,rubber,seal.slice(1),frit)
  rail(trim,black,seal,3.1)
  rail(trim,rubber,canopy.at(-1),2.6)
  for(const i of [2,4,6,8,10]){
   const a=between(seal[i],flange[i],.39)
   fastener(a,[.055*i,.82,.48],i===10?7:6)
  }

  // Two hollow carbon foils. The asymmetric sections give the leading
  // edges a rolled radius and thin trailing edges even at a grazing view.
  function foil(leading,trailing,thickness){
   const chord=(t,y)=>blend(leading,trailing,t).map(v=>offset(v,0,thickness*y,0))
   const nose=chord(0,0),tail=chord(1,0)
   const top=[nose,chord(.04,.32),chord(.2,.52),chord(.48,.5),chord(.8,.27),tail]
   const bottom=[nose,chord(.05,-.27),chord(.24,-.48),chord(.67,-.21),tail]
   skin(coat,carbon,...top)
   skin(trim,carbon,...bottom)
   for(const i of [0,leading.length-1]){
    const profile=[...top,...bottom.slice(1,-1).reverse()].map(row=>row[i])
    fan(trim,black,profile,chord(.42,0)[i])
   }
   return top.map(row=>row.at(-1))
  }
  const main=foil(
   [[207,921,798],[242,918,791],[276,907,776],[309,896,746],[325,891,713]],
   [[213,946,589],[246,942,581],[279,934,571],[304,928,566],[316,923,567]],13)
  const secondary=foil(
   [[195,863,749],[234,853,743],[269,846,733],[293,841,714],[307,839,694]],
   [[211,895,609],[242,885,604],[267,878,598],[289,872,592],[299,868,589]],9)
  const endplate=t=>blend(main,secondary,t).map(v=>offset(v,2*Math.sin(Math.PI*t),0,0))
  const back=main.map(v=>offset(v,-5,0,0))
  const foot=secondary.map(v=>offset(v,-5,0,0))
  skin(trim,carbon,back,foot)
  skin(coat,red,main,endplate(.16))
  skin(metal,gold,endplate(.16),endplate(.21))
  skin(coat,carbon,endplate(.21),endplate(.62),secondary)
  skin(coat,red,back,main)
  skin(trim,carbon,foot,secondary)
  for(const i of [0,5])skin(trim,black,[back[i],foot[i]],[main[i],secondary[i]])
  // Bonded backing plate on the cheek and two countersunk mounting bolts.
  const mount=[[216,912,765],[231,921,701],[236,928,632],[232,937,585]]
  const baseplate=mount.map(v=>offset(v,-2,-46,-3))
  const flangeEdge=[...mount,...baseplate.slice().reverse()]
  skin(trim,carbon,mount,baseplate)
  wrap(trim,black,flangeEdge,flangeEdge.map(v=>offset(v,-12,0,0)))
  for(const i of [1,2])fastener(offset(mount[i],-1,-21,-1),[1,0,.05],6.2)

  // Mirror stalks with a split section, a faired hinge and an inset
  // silvered face. The amber signal follows the outer shell round the tip.
  const footpad=[170,1001,696],joint=[197,1031,671],tip=[313,1076,611]
  pin(trim,rubber,footpad,joint,23,15,10)
  pin(trim,carbon,joint,tip,10,7,10)
  pin(trim,carbon,offset(joint,-1,-9,-4),offset(tip,11,-12,-4),6,4,8)
  pin(metal,iron,offset(joint,1,6,7),offset(tip,0,4,4),3,2)
  fastener(offset(joint,0,0,-12),[0,0,-1],7)
  pin(trim,black,tip,[331,1082,607],14,18)
  const outline=[[-68,-13],[-66,7],[-46,24],[-11,34],[29,37],[60,34],
   [71,25],[68,1],[55,-18],[28,-29],[-24,-32],[-55,-26]]
  const reflect=(u,v,d)=>[377+u,1091+v,591+u*.26+v*.21+d]
  const rim=(s,d)=>outline.map(([u,v])=>reflect(s*u,s*v,d))
  wrap(trim,rubber,rim(.84,4),rim(.88,-1),rim(.96,-2),rim(1,3))
  wrap(coat,carbon,rim(1,3),rim(.98,19),rim(.89,34))
  wrap(coat,red,rim(.89,34),rim(.64,46),rim(.31,51))
  fan(lens,0x7593a6,rim(.84,4),reflect(0,0,3.6))
  fan(coat,red,rim(.31,51),reflect(0,0,52))
  const signal=[reflect(-39,-4,50),reflect(10,2,54),reflect(42,8,48),reflect(62,14,36)]
  const bar=(m,c,h,d)=>skin(m,c,...[-h,h].map(y=>signal.map(v=>offset(v,0,y,d))))
  for(const h of [-6,6])skin(trim,rubber,signal.map(v=>offset(v,0,h,-9)),signal.map(v=>offset(v,0,h,0)))
  bar(trim,rubber,6,0)
  bar(coat,0xe37623,4,1.2)
  bar(light,0xffc65d,1.6,2.4)
 }
}
