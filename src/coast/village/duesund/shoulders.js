import {random} from '../../../sites.js'
import {concrete} from '../finishes.js'

const {sin,cos,PI}=Math
const stones=[0x9b9990,0x9d9287,0xb7b1a2,0x908f88,0x86837e,0x767671]
const greens=[0x788345,0x6a7a39,0x535e36,0x83883e,0x869548,0x748e3f]

// Fit broken edges to the cast apron. The original ferrycut already owns
// the sea cliffs, the western wall and the loose chips below that wall.
function fragment(g,r,w,h,fillDepth=0){
  const color=stones[Math.floor(r()*stones.length)]
  const stone=g.finish(concrete,[1.65,.12,.35],[.03,1,1.21])(color)
  const outline=[],cap=[]
  const depth=w*(.43+.58*r()),tilt=.45*(r()-.5)
  for(let i=0;i<6;i++){
    const a=PI*(i+.4*r())/3
    const u=w*cos(a)*(.51+.18*r()),z=depth*sin(a)*(.55+.17*r())
    outline.push([u,-h*.88-fillDepth,z])
    cap.push([u*(.67+.29*r()),h*(.24+.18*r())+u*tilt,z*(.56+.41*r())])
  }
  const ridge=[-.08*w,h*.51,.1*depth]
  for(let i=0;i<6;i++){
    const j=(i+1)%6
    g.quad(outline[i],cap[i],cap[j],outline[j],stone,[.33,.93,.82,.37])
    g.tri(cap[i],ridge,cap[j],stone,[.96,1.18,1])
    if(i>0&&i<5)g.tri(outline[0],outline[i],outline[j],stone,[.32,.34,.28])
  }
}

// Across the two shore wedges, the exposed fill falls away from the pad
// and rejoins the sampled terrain. Keep the largest stones walkable.
function fill(v,g,r,side){
  const m=g.near(210),n=g.near(90)
  for(let row=0;row<4;row++){
    for(let z=-11.91;z<-5.42;){
      const w=.62+.45*r(),x=side*(10.55+row*.59+.27*r())
      const frame=m.local(x,0,z,r()*PI)
      const ground=v.height(frame.x,frame.z)
      const rise=(1.69-ground)*Math.max(0,.91-row*.32)
      const base=ground+rise, h=.45+.3*r()
      if(ground>.04){
        // Bury the skirt in the underlying slope even at the sharp drop
        // beneath the front edge of the quay.
        fragment(frame.local(0,base,0),r,w,h,rise)
        if(base-ground+.35*h>.22){
          v.ctx.blocks.push({x:frame.x,z:frame.z,w:w*.85,d:w*.71,
            yaw:frame.yaw,bottom:ground-.3,top:base+.35*h})
        }
        for(let i=0;i<3;i++){
          const f=n.local(x+r()-.5,0,z+r()-.5,r()*PI)
          const y=v.height(f.x,f.z)
          if(y>.25)fragment(f.local(0,y,0),r,.13+.29*r(),.13+.09*r())
        }
      }
      z+=w*(.59+.28*r())
    }
  }
}

// Short, bent stems with opposite leaves stand out against pale stone.
// The green pass leaves a rectangular gap around the whole terminal.
export function scrub(g,r,h,fine=false){
  const m=g.near(210),n=g.near(90)
  for(let j=0;j<11;j++){
    const yaw=j*2.4+.34*r(),reach=(.16+.39*r())*h
    const b=m.local(0,0,0,yaw)
    const height=h*(.46+.62*r())
    const pt=t=>[reach*t,height*(t-.2*t*t)-.075,reach*(t*t-.4*t)]
    const color=greens[Math.floor(r()*greens.length)]
    const radius=fine?.005:.012
    b.rod(pt(0),pt(.52),h*radius,0x62503c,4)
    b.rod(pt(.52),pt(1),h*(fine?.003:.007),0x594a35,4)
    const count=fine?15:7
    for(let i=1;i<=count;i++){
      const [x,y,z]=pt(.23+i*.77/count)
      const d=i%2?1:-1
      const length=(.1+.1*r())*(fine?Math.min(h*.6,1.13):h),width=length*.34
      const leaf=b.local(x,y,z,(fine?3:.72)*r())
      const tip=[length*.48,.42*length,d*length]
      const root=[0,0,0],left=[-width,.42*length,d*.52*length],right=[width*1.8,.54*length,d*.46*length]
      leaf.quad(root,left,tip,right,color,[.46,.85,1.28,1.02])
      // A finer, differently angled spray fades before the main outline.
      const branch=n.local(0,0,0,yaw).local(x,y,z,1.51)
      branch.quad(root,[-width*.62,.018,d*.36*length],
        [length*.13,.81*length,d*.81*length],[width,.029,d*.36*length],color,[.6,.91,1.23,1.11])
    }
  }
}

// The ordinary roadside grass pass stops short of the three queue lanes.
// Follow only the outer bend. The inner edge meets the parking loop.
function verge(v,r){
  const {points,normals,halfWidths}=v.roads.find(road=>road.id===7)
  const n=v.g.near(90)
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[X,Z]=points[i]
    const count=Math.ceil(Math.hypot(X-x,Z-z)/.32)
    for(let j=0;j<count;j++){
      const t=(j+r())/count
      const blend=(a,b)=>a+(b-a)*t
      const step=k=>blend(normals[i-1][k],normals[i][k])
      const width=blend(halfWidths[i-1],halfWidths[i])
      const bloom=r()<.085
      for(let row=0;row<7;row++){
        const d=.57+(row+r())*.34
        const u=blend(x,X)+(width+d)*step(0),f=blend(z,Z)+(width+d)*step(1)
        const bank=.47+.24*sin(.73*u+.29*f)+.23*cos(.42*f-.53*u)
        if(r()>bank+.24-.07*row)continue
        const tuft=n.local(u,v.height(u,f),f,6.28*r())
        const h=(.08+.11*r()+.046*d)*(.7+.62*bank)
        const pigment=r()<.29?0x9f9a57:0x7a8d43
        for(let leaf=0;leaf<10;leaf++){
          const a=leaf*2.4,w=.017+.014*r(),reach=.09+.21*r()
          const s=sin(a),c=cos(a)
          tuft.tri([.06*c-w*s,-.031,.06*s+w*c],[.06*c+w*s,-.031,.06*s-w*c],
            [reach*c,h*(.52+.61*r()),reach*s],pigment,[.38,.6,1.47])
        }
        if(bloom&&row>0){
          const tip=[.062,h*1.32,.052]
          tuft.tri([-.007,-.02,0],[.007,-.02,0],tip,0x70763b)
          tuft.disc(tip[0],tip[1],tip[2],.025,.022,0xe1b745)
        }
      }
    }
  }
}

export function shoulders(v,g){
  const r=random(572054)
  for(const side of [-1,1])fill(v,g,r,side)
  // Small pockets on the east bluff and beside the old stone return.
  for(const [x,z,h] of [[17.5,-4.2,1.3],[18.3,-5,1.95],[17.4,-6.25,.83],
    [16.7,-7.64,1.09],[-15.75,-6.87,.76],[-14.97,-7.7,.92],[-13.7,-10.6,.52],
    [-11.85,-12.6,.56],[-15.92,-17.5,.94],[-17.03,-16.18,.58]]){
    const u=g.local(x,0,z)
    scrub(u.local(0,v.height(u.x,u.z),0),r,h)
  }
  verge(v,r)
}
