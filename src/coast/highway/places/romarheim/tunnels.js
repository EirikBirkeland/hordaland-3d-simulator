import * as T from '../../../../../vendor/three/three.module.js'
import {concrete} from '../../../village/finishes.js'

// The road renderer supplies the tube, road lighting, portal frame and ridge.
// Local finishes follow the archival Masfjordtunnelen and Nipetunnelen
// photos on Wikimedia Commons. Fitting positions are representative.
const sides=[-1,1]
function nameplate(ctx,p,wide){
 const w=2.06,h=1.45
 for(const x of [-.59,.59]){
  p.rod([x,-5,.11],[x,.62,.11],.049,0x8d9392)
  for(const y of [-.46,.46])p.box(x,y,.063,.14,.093,.12,0x565e5e)
 }
 p.box(0,0,0,w,h,.055,0x828b8c)
 const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(512,360):
  typeof document!=='undefined'?document.createElement('canvas'):null
 if(!canvas)return
 canvas.width=512;canvas.height=360
 const c=canvas.getContext('2d')
 if(!c)return
 c.fillStyle='#064980'
 c.fillRect(0,0,512,360)
 c.strokeStyle=c.fillStyle='#fffeec'
 c.lineWidth=9
 c.strokeRect(11,11,490,338)
 c.textAlign='center'
 c.font='bold 74px Arial,sans-serif'
 c.fillText(wide?'Masfjord-':'Nipe-',256,109)
 c.fillText('tunnelen',256,198)
 c.font='bold 68px Arial,sans-serif'
 c.fillText(wide?'4,1 km':'1 km',256,304)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 const pos=p.local(0,0,-.032)
 sign.position.set(pos.x,pos.y,pos.z)
 sign.rotation.y=p.yaw+Math.PI
 sign.name=wide?'Masfjordtunnelen':'Nipetunnelen'
 ctx.coast.add(sign)
}

function mouth(p,half,wide,height){
 const cast=p.finish(concrete,[2.1,.3,0],[0,1.8,.2])
 const edge=half+1.38
 const detail=p.near(140)
 // Suspended high-contrast clearance gauge, clear of the arch and road.
 const L=half+.22
 p.box(0,4.67,-.49,2*L,.198,.12,0x282824)
 const n=wide?19:15,d=2*L/n
 for(let i=0;i<n;i+=2)p.box(-L+d*(i+.5),4.67,-.49,d,.20,.123,0xf4c738)
 for(const s of sides){
  const x=s*(L-.12)
  p.rod([x,4.72,-.49],[x,5.73,-.49],.018,0x4c5251)
  p.rod([x,5.73,-.49],[x,5.73,0],.034,0x7c8180)
  detail.box(x,5.73,-.024,.19,.29,.07,0x505757)
  detail.box(x,4.78,-.49,.118,.052,.145,0x7d807e)
 }
 // Cast collar with a recessed joint and the shadow of a projecting rim.
 const arc=(i,r,z)=>{
  const a=i*Math.PI/20
  return [(half+.58+r)*Math.cos(a),2.15+(3.35+r)*Math.sin(a),z]
 }
 const bands=[[.17,-.012],[.225,-.012],[.245,-.117],[.47,-.117],[.51,-.003]]
 for(let i=0;i<20;i++){
  for(let j=0;j<4;j++){
   const a=bands[j],b=bands[j+1]
   p.quad(arc(i,...a),arc(i+1,...a),arc(i+1,...b),arc(i,...b),
    cast([0x494b49,0x6e706c,i%3?0xb4b5af:0xaaa9a1,0x858680][j]))
  }
  detail.quad(arc(i,.245,-.119),arc(i+.026,.245,-.119),
   arc(i+.026,.47,-.119),arc(i,.47,-.119),0x74756f)
 }

 // Dry masonry around Nipe, larger fractured ledges at Masfjord.
 let seed=wide?4100:1000
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const stone=[0x70716a,0x7a7b72,0x615e56,0x858478,0x646561,0x797870]
 function blocks(left,right,base,limit){
  let y=base
  while(y<limit-.01){
   const top=Math.min(limit,y+(wide?.82:.49)+.32*noise())
   let x=left
   while(x<right-.01){
    const end=Math.min(right,x+(wide?1.55:1)+1.15*noise())
    const depth=.2+noise()*(wide?.76:.28)
    const a=[x+.02,y,-depth],b=[end-.02,y,-depth*.83]
    const c=[end-.07,top-.035,-depth*.64],e=[x+.09,top-.023,-depth*.85]
    const color=cast(stone[Math.floor(noise()*stone.length)])
    p.quad([x,y,0],[end,y,0],[end,top,0],[x,top,0],cast(0x33342f))
    const mid=[(x+end)*.5,(y+top)*.5,-depth-.06]
    for(const [r,s] of [[a,b],[b,c],[c,e],[e,a]]){
     p.tri(r,s,mid,color,[.69,.89,1])
     p.quad(r,s,[s[0],s[1],.05],[r[0],r[1],.05],cast(0x4d4e48))
    }
    x=end
   }
   y=top
  }
 }
 const top=wide?8.9:7.33
 blocks(-edge,edge,6.45,top)
 p.box(0,6.41,.24,edge*2,.13,.43,cast(0x60605b))
 p.box(0,(top+6.45)*.5,.12,edge*2,top-6.45,.21,cast(0x494944))
 for(const s of sides){
  const depth=wide?3.8:2.9
  for(let j=0;j<3;j++){
   const a=edge+j*depth/3,b=a+depth/3
   const h=top-j*(wide?1.35:.64)
   blocks(s===1?a:-b,s===1?b:-a,-1.6,h)
   p.box(s*(a+b)/2,(h-1.6)/2,1.29,b-a,h+1.6,2.56,cast(0x65645d))
  }
 }
 const ground=u=>{
  const f=p.local(u,0,8)
  return Math.max(6.1,height(f.x,f.z)-f.y-.22)
 }
 for(let i=0;i<12;i++){
  const a=edge*(i/6-1),b=edge*((i+1)/6-1)
  p.quad([a,top,0],[b,top,0],[b,ground(b),8],[a,ground(a),8],cast(0x5c6145))
 }
 for(const s of sides){
  const x=s*edge
  p.quad([x,top,0],[x,ground(x),8],[x,5.98,8],[x,5.98,0],cast(0x696a5d))
 }
}

function fans(p,grade){
 for(const x of [-.8,.8]){
  const pt=z=>[x,4.96+grade*z,z]
  p.rod(pt(-1.56),pt(1.56),.364,0x62676a,16)
  for(const s of sides){
   const a=pt(s*.89)
   p.rod(a,[x,5.53+grade*a[2],a[2]],.067,0x35383c)
   p.rod(pt(s*.84),pt(s*.94),.38,0x383c3c,16)
   p.rod(pt(s*1.49),pt(s*1.61),.383,0x888b88,16)
   p.rod(pt(s*1.61),pt(s*1.63),.326,0x151719,16)
   const q=p.near(92).local(...pt(s*1.65))
   for(let k=0;k<8;k++){
    const t=k*Math.PI/4
    const blade=(r,a)=>[r*Math.cos(a),r*Math.sin(a),0]
    q.tri(blade(.04,t),blade(.302,t+.33),blade(.291,t+.72),0x515450)
   }
   q.rod([0,0,-.043],[0,0,.043],.088,0x6c706f,10)
  }
 }
}

export function tunnels({ctx,g,network,height}){
 const road=network.find(r=>r.id===661)
 if(!road?.flags)return
 const {points,flags,ys,w,halfWidths}=road
 const width=i=>halfWidths?.[i]??w*.5
 for(let i=0;i<flags.length;i++){
  if(flags[i]!==1)continue
  const first=i,dist=[0]
  do{
   const [x,z]=points[i++],[u,v]=points[i]
   dist.push(dist.at(-1)+Math.hypot(u-x,v-z))
  }while(flags[i]===1)
  const length=dist.at(-1),wide=length>3000
  for(const s of sides){
   const k=s===1?first:i,[x,z]=points[k]
   const a=points[k-s]??points[k],b=points[k+s]
   const p=g.local(x,ys[k],z,Math.atan2(b[0]-a[0],b[1]-a[1]))
   mouth(p.near(1400),width(k),wide,height)
   const j=Math.max(0,Math.min(points.length-1,k-4*s))
   const [u,v]=points[j]
   const sign=g.local(u,ys[j],v,p.yaw)
   nameplate(ctx,sign.local(-width(j)-2.05,2.32,0),wide)
  }
  let j=1
  for(let m=25;m<length-18;m+=25){
   while(j<dist.length-1&&dist[j]<m)j++
   const k=first+j-1,[x,z]=points[k],[u,v]=points[k+1]
   const d=Math.max(.001,dist[j]-dist[j-1]),t=(m-dist[j-1])/d
   const dy=ys[k+1]-ys[k]
   const p=g.near(300).local(x+t*(u-x),ys[k]+dy*t,z+t*(v-z),Math.atan2(u-x,v-z))
   // Eight pairs in the long bore, based on the 2017 upgrade tender.
   if(wide&&m%500===250)fans(p,dy/d)
   const side=m%300===0?1:-1
   const h=width(k)
   p.box(side*(h+.495),1.53,0,.14,.08,.26,0xeae6cb)
   if(m%150===0){
    const q=p.local(side*(h+.41),1,0)
    q.box(0,0,0,.32,1.55,.8,0x4d4b47)
    q.box(-side*.165,0,0,.045,1.44,.71,0xa12d1f)
    q.box(-side*.196,.32,0,.023,.32,.52,0xe7dfca)
    q.box(-side*.196,-.37,0,.023,.52,.32,0x391d19)
    q.box(-side*.21,-.4,0,.03,.39,.19,0xd9452c)
   }
  }
 }
}
