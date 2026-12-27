// Measured plan geometry, interpreted architecture. The local indices match
// plan.js. Colours, roof pitches, unmapped storeys and thresholds are scenic.
const chalk=0xe0ded2, bone=0xeeeadd, coal=0x42494b, slate=0x53585b
const clay=0x994e3c, tile=0x855040, red=0x923f34, iron=0x743b31
const finishes=[
  [chalk,bone,slate], [0xd5d0be,bone,clay], [red,chalk,coal],
  [0xb88a50,bone,slate], [0xe1dfd3,0xd0c9b8,tile], [0x839191,bone,coal],
  [0x624d40,0xd7cfbb,slate], [0x564b43,0x37393a,coal],
  [0x86817a,0x494b4b,coal], [0x45494a,0x2e3031,0x515656],
  [0x827263,0x423f39,0x383e40], [0xcec9bd,0x4a4944,slate],
]
// Related homes and garages share paint schemes. A dark timber group sits
// above the ferry road. The older farms have lighter limewashed trim.
const finish={
  46:10,47:0,48:2,49:0,51:5,54:2,55:5,57:0,62:4,63:1,65:4,66:5,69:3,
  70:3,71:0,72:1,76:5,77:4,78:6,79:0,81:1,83:0,84:4,85:5,86:4,87:2,
  88:6,89:8,90:11,95:7,96:0,97:10,98:11,99:6,100:7,101:9,102:10,
  103:8,104:6,105:2,106:7,107:8,108:11,
  135:0,138:1,143:5,145:3,146:2,150:1,151:6,153:4
}
// Front normal toward the channel, floor, eave height, wall colour.
const naust={
  58:[.45,.895,1.95,3.8,iron], 61:[.91,-.41,2.2,3.35,chalk],
  67:[.71,.69,1.26,3.55,red], 68:[.978,.215,1.26,3.1,0xbcaa86],
  80:[.71,.71,2.7,3.85,0x883a2d], 82:[-.68,-.73,1.38,3.25,0x9d4834],
  91:[.75,.66,1.6,4.6,0x804336],
  141:[-.965,.26,1.51,3.35,red],142:[-.67,.74,1.68,3.25,iron],
}
// The OSM farm track here is only a centre line. Clear the modelled
// shoulders and eaves. Set the northern naust slightly down the bank
// to keep its rear wall clear of the steep rock behind the slip.
const offset={142:[-1.6,2.4],58:[-.15,1.75],59:[.78,-1],71:[1.3,-2],73:[-.72,1]}

function dimensions(id,kind,d,tags){
  const style=finish[id]??2
  const [wall,trim,roof]=finishes[style]
  if(kind==='boathouse'){
    const [, ,y,h,paint]=naust[id]
    return {wall:paint,trim:chalk,roof:id===68?tile:coal,y,h,rise:Math.min(2.5,d*.32),levels:1}
  }
  if(kind==='house'||kind==='farm'||kind==='cabin'){
    const modern=style>=7
    const levels=Number(tags['building:levels'])||([55,57,63,79,84,87,90,96,108].includes(id)?2:1)
    const h=(levels===2?5.45:2.85)+.1*(id%4)
    const pitch=modern ? .19+.018*(id%3) : .29+.025*(id%3)
    const rise=Math.min(3.45,d*pitch)
    return {wall,trim,roof,h,rise,levels,modern}
  }
  const h=({garage:2.75,garages:2.8,shed:2.75,barn:4.1,warehouse:5.8,industrial:7,service:2.25})[kind]
  if(kind==='warehouse'||kind==='industrial'||kind==='service'){
    const service=kind==='service'
    return {wall:service?0x778078:id===56?0x9da5a6:0xb8bcb8,trim:service?0x57635f:slate,
      roof:0x62696d,h,levels:1,rise:d*.09}
  }
  return {wall:kind==='barn'&&id%2?iron:wall,trim,roof,h,levels:1,rise:Math.min(2.4,d*.32)}
}

// Combine near-orthogonal edges in a common orientation, weighting long
// walls more than small recesses. Work in the building frame from here.
function fit(points){
  let a=0,b=0,area=0
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1], [u,v]=points[i],dx=u-x,dz=v-z
    const t=4*Math.atan2(-dz,dx),weight=dx*dx+dz*dz
    a+=weight*Math.cos(t)
    b+=weight*Math.sin(t)
    area+=x*v-z*u
  }
  const yaw=Math.atan2(b,a)/4, c=Math.cos(yaw),s=Math.sin(yaw)
  const u=points.map(([x,z])=>c*x-s*z), f=points.map(([x,z])=>s*x+c*z)
  const u0=Math.min(...u),u1=Math.max(...u),f0=Math.min(...f),f1=Math.max(...f)
  const x=(c*(u1+u0)+s*(f1+f0))/2, z=(c*(f1+f0)-s*(u1+u0))/2
  const w=u1-u0,d=f1-f0
  // Retain the footprint envelope for simple huts. Pull in the walls on
  // L-shaped plans so that the resulting shell has similar floor area.
  const k=Math.min(1,Math.max(.84,Math.sqrt(Math.abs(area)/(2*w*d))))
  return {x,z,w:w*k,d:d*k,yaw}
}

function faceRoad(roads,x,z,s,c){
  let nearest=Infinity,projection=0
  for(const {points} of roads){
    for(let i=1;i<points.length;i++){
      const [u,v]=points[i-1], dx=points[i][0]-u,dz=points[i][1]-v
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
      const rx=u+dx*t-x,rz=v+dz*t-z
      if(rx*rx+rz*rz<nearest){
        nearest=rx*rx+rz*rz
        projection=rx*s+rz*c
      }
    }
  }
  return projection
}

export function survey(v){
  v.sites=[]
  for(let id=0;id<v.source.length;id++){
    const kind=v.source[id]?.tags.building
    // The ferry office has its own mesh. The eastern naust is split into
    // four adjoining units in plan.js, sharing a continuous exterior.
    if(!kind||id===50||id===109||(id>=92&&id<=94))continue
    const points=id===91?[
      v.source[94].points[2],v.source[93].points[4],v.source[93].points[3],
      v.source[94].points[3],v.source[94].points[2]
    ]:v.source[id].points
    let {x,z,w,d,yaw}=fit(points)
    if(offset[id]){
      x+=offset[id][0]
      z+=offset[id][1]
    }
    const boat=naust[id]
    const across=boat?Math.abs(boat[0]*Math.cos(yaw)-boat[1]*Math.sin(yaw))>.7071:d>w
    if(across){
      const span=w
      w=d
      d=span
      yaw+=Math.PI/2
    }
    const s=Math.sin(yaw),c=Math.cos(yaw)
    const at=(u,f)=>v.height(x+u*c+f*s,z-u*s+f*c)
    const para=dimensions(id,kind,d,v.source[id].tags)
    let front
    if(boat)front=boat[0]*s+boat[1]*c
    else if(para.modern!==undefined)front=at(0,-d*.66)-at(0,d*.66)+c*.45
    else front=faceRoad(v.roads,x,z,s,c)
    if(front<0)yaw+=Math.PI

    // Sample each wall at <=2 m intervals. Let uphill corners recede into
    // the slope while keeping the downhill concrete plinth to scale.
    const levels=[at(0,0)]
    for(const sign of [-.5,.5]){
      const n=Math.ceil(w/2), m=Math.ceil(d/2)
      for(let i=0;i<n;i++)levels.push(at(w*(i/n-.5),sign*d))
      for(let i=0;i<m;i++)levels.push(at(sign*w,d*(i/m-.5)))
    }
    levels.push(at(w/2,d/2))
    levels.sort((a,b)=>a-b)
    const low=levels[0],high=levels[levels.length-1]
    const y=para.y??Math.max(.6,levels[Math.floor(.8*levels.length)]+.28,high-para.h*.45)
    v.sites.push({id,x,y,z,w,d,yaw,kind,low,high,...para})
    v.ctx.blocks.push({x,z,w,d,yaw,bottom:Math.min(y,low)-.3,top:y+para.h+para.rise+.2})
  }
}
