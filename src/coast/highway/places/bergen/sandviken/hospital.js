import {glass,tiles} from '../../../../village/finishes.js'

const brick=0xab6246, trim=0xe1d9c7, slate=0x43494a
const panes=[0x334043,0x475455,0x536065,0x39484d].map(glass)

function windows(face,width,levels,door=false){
  const detail=face.near(210)
  const count=Math.round(width/3.1)
  for(let j=0;j<count;j++){
    const x=((j+.5)/count-.5)*width
    for(let i=0;i<levels;i++){
      if(door&&!i&&Math.abs(x)<2)continue
      const y=1.1+3.6*i,t=y+1.91
      detail.quad([x-.8,y-.1,.035],[x+.8,y-.1,.035],[x+.8,t+.1,.035],[x-.8,t+.1,.035],trim)
      face.quad([x-.68,y,.07],[x+.68,y,.07],[x+.68,t,.07],[x-.68,t,.07],panes[(j*3+i)%4],[.87,.87,.62,.62])
      detail.quad([x-.68,t-.6,.1],[x+.68,t-.6,.1],[x+.68,t-.5,.1],[x-.68,t-.5,.1],trim)
    }
  }
}

// Each pavilion has its own stone underpinning on the slope above Åsaneveien.
function pavilion(site,height,w,d,levels,entrance=false){
  const ground=[height(site.x,site.z)]
  for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
    const corner=site.local(u,0,v)
    ground.push(height(corner.x,corner.z))
  }
  const low=Math.min(...ground),base=(Math.max(...ground)+low)/2+.6
  const b=site.local(0,base,0),h=levels*3.6+.52
  const depth=base-low+1
  b.box(0,-depth/2,0,w+.24,depth,d+.24,0x777568)
  b.box(0,h/2,0,w,h,d,brick)
  b.box(0,h-.16,0,w+.55,.35,d+.55,0x784331)
  const a=w/2+.46,r=d/2+.36,rise=.54*r
  const roof=b.finish(tiles,[2.4,0,0],[0,0,2.1])(slate)
  for(const sign of [-1,1]){
    const side=b.local(0,0,0,sign===1?0:Math.PI)
    side.quad([-a,h,r],[a,h,r],[a,h+rise,0],[-a,h+rise,0],roof)
    const end=b.local(sign*w/2,0,0,sign*Math.PI/2)
    end.tri([-d/2,h,0],[d/2,h,0],[0,h+rise,0],brick)
    const mid=side.near(650)
    windows(mid.local(0,0,d/2),w,levels,entrance&&sign===1)
    windows(end.near(650),d,levels)
    mid.box(w*.28,h+rise-.35,0,1.04,3.1,1.25,0x924d37)
    mid.box(w*.28,h+rise+1.22,0,1.3,.22,1.48,slate)
  }
  if(entrance){
    const front=b.near(650).local(0,0,d/2)
    front.box(0,1.54,.1,3.65,3.08,.25,0x2d393a)
    front.box(0,3.23,1.56,6.1,.32,3.26,slate)
    front.box(0,.02,1.56,6.1,.26,3.26,0x999589)
    for(const x of [-2.64,2.64])front.box(x,1.55,2.84,.24,3.1,.24,trim)
  }
}

export function build({g,height}){
  const campus=g.near(1600).local(669,0,43560,-.84)
  pavilion(campus.local(0,0,4),height,18,17,3,true)
  for(const s of [-1,1]){
    pavilion(campus.local(21*s,0,0),height,24.2,11,2)
    pavilion(campus.local(40*s,0,0,Math.PI/2),height,32,14.2,3)
  }
  pavilion(campus.local(0,0,-21),height,48,12,2)
}
