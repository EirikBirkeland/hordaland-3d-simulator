// Nedre Ulsetskogen. Approximate terraces inside the loop of residential
// streets, leaving the wooded bank along Åsaneveien intact.
// Centre, bearing of the ridge in Frame coordinates, number of units.
const rows=[
  [644,38608,-.28,6],[705,38610,-.18,6],[778,38613,-.26,5],
  [609,38662,-.97,5],[654,38657,-.47,5],[710,38664,-.37,6],
  [781,38677,-.6,4],[846,38699,-.88,3],
  [642,38727,-1.1,6],[691,38721,-1.08,5],[738,38729,-.85,5],
  [868,38758,-1.49,5],[819,38780,1.41,5],[770,38783,1.4,5],
  [665,38798,-1.06,6],[714,38794,-1.24,6],
  [705,38867,-1.12,5],[751,38856,1.03,6],[803,38844,1.08,5],
  [849,38870,.94,4],[786,38914,.37,3]
]
const pitch=7.4
const homes=[]
for(const [x,z,yaw,count] of rows){
  for(let i=0;i<count;i++){
    const step=(i-(count-1)/2)*pitch
    homes.push([x+step*Math.cos(yaw),z-step*Math.sin(yaw),yaw,i])
  }
}

export function clear(x,z){
  if(x<570||x>900||z<38540||z>38945)return false
  for(const [cx,cz] of homes){
    if((cx-x)**2+(cz-z)**2<110)return true
  }
  return false
}

const siding=[0xdce0d9,0xb39877,0x9b5546,0x677779,0xe6dfcc]
export function build({g,height}){
  const estate=g.near(1050)
  for(const [x,z,yaw,i] of homes){
    const base=height(x,z)
    const f=estate.local(x,base,z,yaw)
    const wall=siding[(Math.floor(z/60)+i%2)%siding.length]
    // Individually stepped plinths follow the hillside.
    f.box(0,-1.7,0,pitch,4.4,9,0x8b8982)
    f.box(0,3.15,0,pitch,5.3,9,wall)
    const roof=z<38700?0x6e4940:0x41464a
    for(const side of [-1,1]){
      const a=side*3.7
      f.tri([a,5.8,side*4.5],[a,5.8,-side*4.5],[a,7.55,0],wall)
      f.quad([-a,7.55,0],[a,7.55,0],[a,5.64,-side*4.91],[-a,5.64,-side*4.91],roof)
      const face=f.near(620).local(0,0,side*4.53,side===1?0:Math.PI)
      for(const y of [1.3,4]){
        face.quad([-2.8,y,0],[.4,y,0],[.4,y+1.3,0],[-2.8,y+1.3,0],0x3e525b)
        face.quad([1.4,y,0],[2.7,y,0],[2.7,y+1.3,0],[1.4,y+1.3,0],0x536873)
      }
    }
    if(i%2===0)f.box(2.65,7.61,.6,.72,1.35,.78,0x514b45)
  }
}
