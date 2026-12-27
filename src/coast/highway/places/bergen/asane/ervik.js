// Ervikveien above Selvikveien. Simplified OSM footprints, with estimated
// cladding and roof colours. Each ridge runs along the local X axis.
const houses=[
  [1243,40934,.46,11,8,0xe9e5d8,0x774739],
  [1222,40947,-.78,16,9,0xb1ada1,0x45484a],
  [1210,40962,-.68,14,9,0xf0ebdc,0x55534f],
  [1250,40963,.96,11,9,0x91483b,0x343c41],
  [1207,40986,-.8,13,9,0xdcd7c6,0x814b39],
  [1195,41026,-1.03,18,10,0x74807e,0x394245],
  [1214,41022,-.89,14,10,0xeae6d9,0x814334],
  [1225,41035,.59,11,8,0xd6c098,0x494a48],
  [1246,41025,.77,10,8,0xe7dfcf,0x424749]
]

export function build({g,height}){
  const group=g.near(1050)
  for(const [x,z,yaw,w,d,wall,roof] of houses){
    const f=group.local(x,height(x,z),z,yaw)
    const eave=w>11?5.9:4.4
    const rise=d*.28
    f.box(0,-1.7,0,w-.12,4.6,d-.12,0x918e86)
    f.box(0,(eave+.6)/2,0,w,eave-.6,d,wall)
    for(const s of [-1,1]){
      const end=s*w/2, edge=s*d/2
      f.tri([end,eave,edge],[end,eave,-edge],[end,eave+rise,0],wall)
      const a=end+s*.34
      f.quad([-a,eave+rise,0],[a,eave+rise,0],[a,eave-.26,-edge-s*.46],[-a,eave-.26,-edge-s*.46],roof)
      const face=f.near(620).local(0,0,edge,s===1?0:Math.PI)
      for(const u of [-w*.32,0,w*.32]){
        for(let y=eave-1.45;y>1;y-=2.55){
          face.box(u,y,.045,2.05,1.46,.11,0xf4f1e5)
          face.quad([u-.92,y-.63,.11],[u+.92,y-.63,.11],[u+.92,y+.63,.11],[u-.92,y+.63,.11],0x415460)
        }
      }
      f.near(620).box(end+s*.05,eave-.83,0,.12,1.42,1.8,0x405159)
    }
    f.near(620).box(w*.23,eave+rise,.45,.72,1.9,.75,0x545252)
  }
}
