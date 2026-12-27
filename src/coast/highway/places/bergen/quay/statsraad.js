// Skur 7 berth at Bradbenken. Local x runs aft, along the quay.
export function statsraad({g}){
  const ship=g.local(942,0,45797,.0702).near(1200)
  const detail=ship.near(420)
  const ivory=0xf4f1e4, tar=0x292e30, spar=0xbb8545, teak=0x956337
  const line=(a,b)=>detail.rod(a,b,.048,tar,3)

  // Length, half beam and sheer. The stem rakes forward over the waterline.
  const stations=[[-42.3,.1,5.9],[-36,2.7,5.4],[-26,5.2,4.8],
    [-14,6.3,4.4],[15,6.3,4.4],[29,5.6,4.8],[38,3.9,5.2],[42.3,.4,5.4]]
  const section=([x,w,y],side)=>[
    [x*.91,-.8,w*side*.82],[x*.95,.58,w*side*.96],
    [x*.995,y-.47,w*side],[x,y,w*side]]
  for(const side of [-1,1]){
    for(let i=1;i<stations.length;i++){
      const a=section(stations[i-1],side),b=section(stations[i],side)
      for(let j=0;j<3;j++){
        const color=[0x73332b,ivory,tar][j]
        if(side>0)ship.quad(a[j],b[j],b[j+1],a[j+1],color)
        else ship.quad(b[j],a[j],a[j+1],b[j+1],color)
      }
      detail.rod(a[3],b[3],.09,teak,4)
      if(side>0){
        const left=section(stations[i-1],-1),right=section(stations[i],-1)
        ship.quad(left[3],a[3],b[3],right[3],0xbd905b)
        if(i===1)ship.quad(left[0],a[0],a[3],left[3],ivory)
        if(i===stations.length-1)ship.quad(b[0],right[0],right[3],b[3],ivory)
      }
    }
    for(let x=-14;x<=14;x+=2)
      detail.box(x,3.1,side*6.27,.43,.41,.13,tar)
    for(const x of [-6,15]){
      ship.box(x,6,side*4.9,7,1.2,1.9,ivory)
      detail.box(x,6.65,side*4.9,6.7,.18,1.8,0xc7bba5)
      for(const dx of [-2.5,2.5])
        detail.rod([x+dx,4.4,side*3.5],[x+dx,7.3,side*5.4],.13,ivory,4)
    }
  }
  ship.box(13,5.6,0,10,2.7,6,ivory)
  ship.box(15,7.5,0,5,1.15,5,0x364751)
  ship.box(15,8.2,0,5.7,.32,5.7,ivory)
  ship.box(-7,5,0,11,1.35,5,ivory)
  ship.rod([-38,5,0],[-56,9.5,0],.28,spar)
  line([-56,9.5,0],[-41,2.8,0])

  // A barque carries square yards on the fore and main masts only.
  for(const [x,h] of [[-21,46],[2,48],[24,36]]){
    ship.rod([x,4.2,0],[x,25,0],.43,spar)
    ship.rod([x,25,0],[x,h,0],.23,spar)
    ship.box(x,22,0,2.4,.42,3.4,tar)
    for(const side of [-1,1]){
      for(const dx of [-2,1,4])line([x+dx,4.7,side*5.6],[x,22,side*1.3])
      line([x,22,side*1.3],[x,h-3,0])
      line([x+7,4.7,side*5],[x,h-6,0])
    }
    if(x===24)continue
    for(const [drop,r] of [[30,13],[24,11.5],[19,11],[13,9],[8,7],[4,5.5]]){
      const y=h-drop
      ship.rod([x-.48,y,-r],[x-.48,y,r],.19,tar,5)
      ship.rod([x-.52,y+.29,-r*.94],[x-.52,y+.29,r*.94],.32,0xe1d8bc,5)
      for(const side of [-1,1])line([x-.48,y,r*side],[x,y+drop*.65,0])
    }
  }
  for(const [a,b] of [[[-56,9.5,0],[-21,44,0]],[[-52,8.6,0],[-21,34,0]],
    [[-46,7,0],[-21,23,0]],[[-21,46,0],[2,48,0]],[[2,48,0],[24,36,0]],
    [[-21,22,0],[2,44,0]],[[2,22,0],[24,35,0]],[[24,36,0],[40,5.3,0]]])line(a,b)
  ship.rod([24,10,0],[40,11,0],.2,spar)
  ship.rod([24,22,0],[36,27,0],.19,spar)
  line([36,27,0],[24,35,0])
  line([-30,4.8,-4],[ -33,1.7,-9])
  line([32,4.9,-5],[43,1.7,-9])

  // Norwegian ensign on the mizzen gaff.
  const flag=detail.local(36,27,0,-.35)
  flag.box(2.2,-1.6,0,4.4,3.2,.05,0xb62437)
  for(const [width,depth,color] of [[.8,.07,ivory],[.4,.11,0x172d50]]){
    flag.box(1.6,-1.6,0,width,3.2,depth,color)
    flag.box(2.2,-1.6,0,4.4,width,depth+.01,color)
  }
}
