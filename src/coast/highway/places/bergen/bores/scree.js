import {concrete} from '../../../../village/finishes.js'

const gneiss=[0x656562,0x807e75,0x747671,0x6a6b63,0x86877e,0x575b59]

export function scree({p,half,height,k},side){
 const g=p.near(210)
 const grain=g.finish(concrete,[1.6,.24,0],[-.16,1.1,.22])
 let seed=(Math.round(p.x*7+p.z*13)+side*137+Math.imul(k,71))>>>0
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const ground=(u,z)=>{
  const q=p.local(side*(half+u),0,z)
  return height(q.x,q.z)-p.y
 }
 // Tuck the toe below the cut, omitting exposed drops beside a valley road.
 const low=Math.min(ground(1.38,-.7),ground(2.96,-1.8),ground(2.96,1))
 if(low< -3)return
 const base=Math.min(-.3,low-.22)
 const crest=Math.min(6.18,Math.max(2.3,ground(2.8,1.6)+1.5+random()))
 const rows=Math.ceil((crest-base)/.59)
 const inside=half+1.33
 // Lean the courses into the ridge. The tail of each stone runs back into
 // the fill, with fractured faces and a green ledge where water settles.
 for(let i=0;i<rows;i++){
  const y=base+(crest-base)*i/rows,top=base+(crest-base)*(i+1)/rows
  const width=1.64-.46*i/rows
  const split=width*(.35+.3*random())
  const cuts=i%3===2?[0,width]:[0,split,width]
  for(let j=1;j<cuts.length;j++){
   const l=side*(inside+cuts[j-1]),r=side*(inside+cuts[j])
   const a=Math.min(l,r),b=Math.max(l,r)
   const stone=grain(gneiss[Math.floor(random()*gneiss.length)])
   const moss=i===rows-1||random()<.36
   const ledge=moss?grain(random()<.5?0x606839:0x727848):stone
   const front=x=>-.46-.57*(Math.abs(x)-inside)+.32*i/rows-.17*random()
   const left=front(a),right=front(b)
   const rim=[[a,y,left],[a,top,left+.09],[b,top,right+.09],[b,y,right]]
   const face=rim.map(([x,h,z])=>[
    x+(x===a?1:-1)*(.025+.075*random()),
    h+(h===y?1:-1)*(.025+.075*random()),z-.12-.16*random()
   ])
   const back=rim.map(([x,h])=>[x,h,1.45])
   g.tri(face[0],face[1],face[2],stone,[.6,1,.88])
   g.tri(face[2],face[3],face[0],stone,[.88,.72,.6])
   for(let m=0;m<4;m++){
    const n=(m+1)%4
    g.quad(face[m],rim[m],rim[n],face[n],m===1?ledge:stone,[.88,.42,.42,.88])
    if(m!==3)g.quad(rim[m],back[m],back[n],rim[n],m===1?ledge:stone,[.68,.5,.5,.68])
   }
   g.quad(back[3],back[2],back[1],back[0],stone)
  }
 }
}
