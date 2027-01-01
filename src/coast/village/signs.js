import * as T from '../../../vendor/three/three.module.js'

// A single print sheet serves all the signs, including the opposite speed
// limits at the approach to Duesund. All dimensions outside the atlas are m.
const white='#eeeede', blue='#12528b', ink='#191e20', yellow='#efc236'
function printedSigns(coast) {
  const size=1024, canvas=typeof OffscreenCanvas!=='undefined' ? new OffscreenCanvas(size,size) :
    typeof document!=='undefined' ? document.createElement('canvas') : null
  if (!canvas) return null
  canvas.width=canvas.height=size
  const c=canvas.getContext('2d')
  if (!c) return null
  const xyz=[],uv=[],index=[]
  function print(x,y,z,yaw,w,h,left,top,pw,ph,paint) {
    c.save()
    c.translate(left,top)
    // Normalised sign panel is 100 units tall.
    c.scale(pw*h/(100*w),ph/100)
    paint(100*w/h)
    c.restore()
    const b=xyz.length/3, cs=Math.cos(yaw), sn=Math.sin(yaw)
    for (const [u,t] of [[0,1],[1,1],[1,0],[0,0]]) {
      const dx=(u-.5)*w
      xyz.push(x+dx*cs+.024*sn, y+(.5-t)*h, z-dx*sn+.024*cs)
      uv.push((left+pw*u)/size,1-(top+ph*t)/size)
    }
    index.push(b,b+1,b+2,b,b+2,b+3)
  }
  function label(text,mid,width,height,tint) {
    c.fillStyle=tint
    c.font='bold '+height+'px Arial, sans-serif'
    c.textAlign='center'
    c.textBaseline='alphabetic'
    c.fillText(text,mid,50+.34*height,width)
  }
  function ferry(x) {
    c.fillStyle=ink
    c.beginPath()
    c.moveTo(x-29,53); c.lineTo(x+29,53)
    c.lineTo(x+20,65); c.lineTo(x-21,65)
    c.fill()
    c.fillRect(x-17,36,35,17)
    c.fillRect(x-5,27,12,9)
    c.fillRect(x-28,69,56,4)
    c.fillStyle=white
    for (let i=-1;i<2;i++) c.fillRect(x+10*i-3,40,6,6)
  }
  function panel(x,y,z,yaw,w,h,row,text,field,colour) {
    print(x,y,z,yaw,w,h,16,12+row*183,992,156,W=>{
      c.fillStyle=field
      c.fillRect(-2,-2,W+4,104)
      c.lineJoin='round'
      c.strokeStyle=colour
      c.lineWidth=4
      c.strokeRect(5,5,W-10,90)
      if (row===0) {
        c.fillStyle=white
        c.fillRect(14,14,72,72)
        ferry(50)
        label(text,(W+80)/2,W-116,56,colour)
      } else if (row===1) {
        // Fylkesveg route plaque followed by ferry and destination.
        c.fillStyle=ink
        c.fillRect(37,37,9,42)
        c.beginPath()
        c.moveTo(22,46); c.lineTo(41.5,19); c.lineTo(61,46); c.fill()
        c.fillStyle=white
        c.fillRect(75,21,98,58)
        c.strokeRect(75,21,98,58)
        label('570',124,85,48,ink)
        ferry(220)
        label(text,(W+244)/2,W-290,53,ink)
      } else label(text,W/2,W-40,56,colour)
    })
  }
  function speed(x,y,z,yaw,text) {
    print(x,y,z,yaw,.345,.201,text==='50'?20:520,758,462,252,
      W=>label(text,W/2,W-4,123,ink))
  }
  function finish() {
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const material=new T.MeshLambertMaterial({map,alphaTest:.4,polygonOffset:true,
      polygonOffsetFactor:-1,polygonOffsetUnits:-2})
    const mesh=new T.Mesh(geo,material)
    mesh.name='Fv570 · sign faces'
    coast.add(mesh)
  }
  return {panel,speed,finish}
}

export function signs(v) {
  const print=printedSigns(v.ctx.coast)
  function sign(x,z,yaw,w,h,rise,style,text,field=blue,colour=white) {
    const sn=Math.sin(yaw),cs=Math.cos(yaw)
    const legs=w>1.6 ? [-w*.30,w*.30] : [0]
    const ground=u=>v.height(x+u*cs-.075*sn,z-u*sn-.075*cs)
    const y=Math.max(v.roadY(x,z),...legs.map(ground))+rise
    const frame=v.g.local(x,y,z,yaw), near=frame.near(90)
    for(const u of legs) {
      const low=ground(u)-y
      frame.rod([u,low-.22,-.075],[u,h*.4,-.075],.035,0x8c979c,8)
      near.rod([u,low-.16,-.075],[u,low+.07,-.075],.089,0x888983,8)
      for(const t of [-.27,.27]) near.box(u,t*h,-.083,.096,.043,.095,0x717b7d)
      v.ctx.blocks.push({x:x+u*cs-.075*sn,z:z-u*sn-.075*cs,w:.095,d:.095,yaw,
        bottom:y+low-.12,top:y+h*.4})
    }
    frame.box(0,0,0,w,h,.037,print ? 0x9aa3a3 : parseInt(field.slice(1),16))
    for(const t of [-.27,.27]) near.box(0,t*h,-.03,w*.92,.025,.027,0x757f81)
    print?.panel(x,y,z,yaw,w-.009,h-.009,style,text,field,colour)
  }
  // Locations are inferred from mapped lane directions, speed changes,
  // street names and the ferry route. Positive local Z faces the driver.
  sign(330.04,130.31,-.18,2.15,.56,2.04,0,'Duesund')
  sign(196.88,15.09,-2.20,3.16,.55,1.91,1,'Masfjordnes',yellow,ink)
  sign(175.3,-437.5,.63,2.04,.50,1.89,2,'Klenevågen')
  sign(151.7,-91.9,-1.52,1.33,.24,2.02,3,'Duesundøyna',white,ink)
  // NVDB 82622975–82622987, paired 50/60 signs on the same posts.
  for(const [x,z] of [[234.22,38.85],[240.21,31.63]]){
    const ground=Math.max(v.roadY(x,z),v.height(x,z)),y=ground+1.88
    const frame=v.g.local(x,y,z,1)
    frame.rod([0,-2.12,0],[0,-.22,0],.035,0x8c979c,8)
    frame.rod([0,0,-.018],[0,0,.018],.30,0xb42c2d,32)
    for(const [yaw,text] of [[1,'60'],[1+Math.PI,'50']]){
      const side=v.g.local(x,y,z,yaw)
      side.rod([0,0,.018],[0,0,.021],.229,0xedece0,32)
      print?.speed(x,y,z,yaw,text)
    }
    v.ctx.blocks.push({x,z,w:.095,d:.095,yaw:1,bottom:ground-.12,top:y+.30})
  }
  print?.finish()
}
