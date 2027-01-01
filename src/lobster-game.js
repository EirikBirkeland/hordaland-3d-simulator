import * as T from '../vendor/three/three.module.js'

// A single resident in Vågen. Other Homarus instances share the unaltered model.
export function resident(life,ground){
 const spot=ground.denSpots?.[0]
 return spot&&life.items.find(a=>a.id==='lobster'&&a.den?.spot===spot)
}

function canvas(w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d')
}
function texture(ctx){
 const tex=new T.CanvasTexture(ctx.canvas)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

// A woven repeat in millimetres. A blue lobster is about 3.6 mm long.
function silk(){
 const c=canvas(256,256)
 c.fillStyle='#ce1827';c.fillRect(0,0,256,256)
 c.lineWidth=2;c.strokeStyle='rgba(255,175,134,.13)'
 for(let i=-256;i<256;i+=5){
  c.beginPath();c.moveTo(i,256);c.lineTo(i+256,0);c.stroke()
 }
 function motif(x,y){
  c.save();c.translate(x,y);c.rotate(.35)
  c.fillStyle=c.strokeStyle='#133e75';c.lineWidth=3;c.lineCap='round'
  const oval=(x,y,a,b,r=0)=>{c.beginPath();c.ellipse(x,y,a,b,r,0,Math.PI*2);c.fill()}
  oval(0,-4,7,12)
  for(let i=0;i<4;i++)oval(0,8+i*4,6-i*.7,1.8)
  for(const s of [-1,1]){
   c.save();c.scale(s,1)
   c.beginPath();c.moveTo(4,-8);c.lineTo(15,-13);c.lineTo(19,-21)
   for(let i=0;i<3;i++){c.moveTo(5,-4+5*i);c.lineTo(12,5*i);c.lineTo(14,5*i+5)}
   c.stroke()
   c.lineWidth=1.7;c.beginPath();c.moveTo(2,-12);c.quadraticCurveTo(3,-26,10,-31);c.stroke()
   oval(18,-22,5,9,.43);oval(13,-22,2,6,-.23);oval(4,25,3.8,6,-.68)
   c.restore()
  }
  c.restore()
 }
 for(const [x,y] of [[64,64],[192,192]])motif(x,y)
 const tex=texture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}

function tie(){
 const xyz=[],uv=[],tri=[],col=[]
 // Loft across a slightly creased silk blade and over the curved shell.
 function surface(rows,n,at){
  const start=xyz.length/3
  rows.forEach((row,j)=>{
   for(let k=0;k<=n;k++){
    const [x,y,z,u,v,shade]=at(row,k/n)
    col.push(shade,shade,shade)
    xyz.push(x*.001,y*.001,z*.001);uv.push(u/16,v/16)
    const b=start+j*(n+1)+k
    if(j&&k)tri.push(b-n-2,b-n-1,b,b-n-2,b,b-1)
   }
  })
 }
 surface([78,84],36,(x,t)=>{
  const a=t*Math.PI*2
  return [x+4*Math.sin(a)**2,53+33*Math.cos(a),30.8*Math.sin(a),t*192,x-5,.39+.28*Math.cos(a)**2]
 })
 surface([[81,87,4],[72,86,4.1],[63,87,5],[51,89,6],[34,90,7],[17,90,8.3],[6,89,9.1],[-3,87,.15]],10,([x,y,w],t)=>{
  const z=w*(2*t-1)
  return [x,y-z*z/57+.48*Math.cos(3*z/w),z,z+4,x,(.71+.23*Math.cos(3*z/w))*(x>=72?.56:1)]
 })
 surface([[86,85,4.2],[84,88,7],[81,90,6.7],[76,91,5.1],[74,88,4.7],[74,85,4]],10,([x,y,w],t)=>{
  const z=w*(2*t-1)
  return [x,y-z*z/19,z,z+4,x,(.9-.33*(z/w)**2)*(y<89?.56:1.25)]
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.setIndex(tri);geo.computeVertexNormals()
 const map=silk()
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.68,vertexColors:true,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.94}))
 // The underwater renderer lights animals in its own shader. Preserve the
 // fold shadows in the ambient fabric contribution under a shelter too.
 mesh.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;')
 }
 mesh.name='Red silk tie';mesh.matrixAutoUpdate=false
 return mesh
}

// Draw the symbols ourselves so the script works offline on any system.
const marks=[
 'M3 17 Q14 4 25 17 Q14 30 3 17 M14 13 V21 M4 8 H20',
 'M6 27 L12 6 L19 6 L24 12 H15 L21 27 M6 19 H20',
 'M4 8 L14 15 L24 8 M14 15 V27 M7 24 H21 M14 4 V7',
 'M6 27 V8 H22 V16 H12 V22 H23 M6 13 H2',
 'M3 20 Q14 32 25 20 H3 M14 20 V4 L23 14 H14',
 'M4 6 Q25 6 14 17 Q3 28 24 28 M4 17 H24 M22 5 V9',
 'M6 27 L14 4 L22 27 Z M11 18 H18 M4 9 L7 12',
 'M5 6 V22 Q14 32 23 22 V6 M14 5 V23 M10 11 H18',
 'M2 25 H26 L17 17 H7 Z M11 17 V6 L20 11 M4 12 H7',
 'M5 26 Q5 5 15 5 Q26 5 21 14 Q16 22 11 14 M15 19 V27 H23'
].map(d=>new Path2D(d))
function speak(c){
 c.clearRect(0,0,512,160)
 c.fillStyle='rgba(1,29,34,.91)';c.strokeStyle='#87c8bc';c.lineWidth=2
 c.beginPath();c.roundRect(4,4,504,130,31);c.fill();c.stroke()
 c.beginPath();c.moveTo(225,130);c.lineTo(249,157);c.lineTo(271,130);c.fill()
 c.fillStyle='#95f2d7';c.font='600 29px sans-serif';c.textAlign='center'
 c.fillText('Jordan Peterson',256,45)
 c.strokeStyle='#fff6d8';c.lineWidth=2.2;c.lineCap=c.lineJoin='round'
 const n=5+Math.floor(Math.random()*4)
 for(let i=0;i<n;i++){
  c.save();c.translate(256+(i-n/2)*54,59);c.scale(1.85,1.85)
  c.stroke(marks[Math.floor(Math.random()*marks.length)]);c.restore()
 }
}

export function lobsterGame(scene,animal){
 const cloth=tie(), c=canvas(512,160)
 const label=new T.Sprite(new T.SpriteMaterial({map:texture(c),depthWrite:false,toneMapped:false}))
 label.center.set(.5,0);label.name='Lobster speech'
 const projected=new T.Vector3()
 let line=-1
 cloth.visible=label.visible=false
 scene.add(cloth,label)
 return {
  update(camera,t,viewportHeight=innerHeight){
   const d=camera.position.distanceTo(animal.pos)
   cloth.visible=!!animal.level&&!animal.dead&&!animal.absent&&d<6
   label.visible=cloth.visible&&d<2.4&&camera.position.y<0
   if(!cloth.visible)return
   cloth.matrix.copy(animal.mat);cloth.matrixWorldNeedsUpdate=true
   if(!label.visible)return
   const turn=Math.floor(t/4.5)
   if(turn!==line){speak(c);label.material.map.needsUpdate=true;line=turn}
   const w=Math.min(.49,d*.39)
   label.position.set(.067,.125,0).applyMatrix4(animal.mat)
   const depth=-projected.copy(label.position).applyMatrix4(camera.matrixWorldInverse).z
   const span=w*camera.projectionMatrix.elements[5]/depth
   projected.copy(label.position).project(camera)
   label.visible=span>0&&projected.y+span*160/512<1-150/viewportHeight&&Math.abs(projected.x)+span/(2*camera.aspect)<1
   label.scale.set(w,w*160/512,1)
  },
  dispose(){
   scene.remove(cloth,label)
   cloth.geometry.dispose()
   for(const item of [cloth,label]){item.material.map.dispose();item.material.dispose()}
  }
 }
}
