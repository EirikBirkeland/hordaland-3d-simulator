import {wood,tiles,glass} from '../../../../village/finishes.js'

// Elsesro, metres east and south of the Gamle Bergen museum pin.
const X=522.3,Z=43571.57
const ivory=0xf2ead7, butter=0xe7be72, rose=0xd69881, mint=0xaac3ad
const red=0xa44735, slate=0x49494a, clay=0xb45b3e, trim=0xf8efdb
const panes=glass(0x496475)

// Width runs along the eaves. The first two rows flank the north-south
// lane, which bends west towards the square and the waterfront stores.
const houses=[
  [-2,-12,1.48,10,8,2,butter,slate],[-2,-1,1.49,10,8,2,ivory,clay],
  [-3,11,1.37,12,9,2,rose,clay],[-6,24,1.28,11,8,1,mint,slate],
  [-10,36,1.25,10,8,2,ivory,clay],
  [-22,-10,1.5,12,8,2,mint,clay],[-23,3,1.48,11,10,2,ivory,slate],
  [-26,16,1.3,11,8,1,butter,clay],[-31,27,1.16,10,8,2,red,clay],
  [-24,-38,-.07,12,9,2,ivory,slate],[-38,-39,-.04,13,10,2,butter,clay],
  [-53,-40,-.09,12,9,1,rose,clay],[-67,-34,.54,11,8,2,ivory,slate],
  [-43,-12,0,15,9,2,ivory,clay],[-58,-9,.48,9,8,1,red,slate],
  [-39,4,.1,10,8,1,rose,slate],[-47,16,.6,9,7,1,ivory,clay],
  [9,56,-.52,22,11,2,ivory,slate],[25,43,1.07,12,8,1,butter,clay],
  [-65,20,.59,8,13,2,red,clay],[-55,33,.59,8,13,2,butter,slate]
]

function panel(f,x,y,w,h,color,z){
  f.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color)
}

function house(g,height,[dx,dz,yaw,w,d,floors,paint,roof]){
  const x=X+dx,z=Z+dz,base=g.local(x,0,z,yaw)
  const ground=[height(x,z)]
  for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
    const p=base.local(u,0,v)
    ground.push(height(p.x,p.z))
  }
  const low=Math.min(...ground),high=Math.max(...ground)
  if(high<0||high-low>7)return
  const floor=Math.max(1.1,(high+ground[0])*.5+.45)
  const f=base.local(0,floor,0),h=floors*2.86+.35,rise=d*.41
  const boards=f.finish(wood,[0,4,0],[4,0,0])(paint)
  f.box(0,(low-floor-.35)/2,0,w+.15,floor-low+.35,d+.15,0x858179)
  f.box(0,h/2,0,w,h,d,boards)
  for(const turn of [0,Math.PI]){
    const side=f.local(0,0,0,turn)
    const end=side.local(w/2,0,0,Math.PI/2)
    end.tri([-d/2,h,0],[d/2,h,0],[0,h+rise,0],boards)
    const cover=side.finish(tiles,[3,0,0],[0,0,3])(roof)
    side.quad([-w/2-.25,h-.19,d/2+.29],[w/2+.25,h-.19,d/2+.29],
      [w/2+.25,h+rise+.05,0],[-w/2-.25,h+rise+.05,0],cover)
    side.near(450).box(0,h-.16,d/2+.18,w+.5,.2,.22,trim)
    for(const [wall,width,depth] of [[side,w,d/2],[end,d,0]]){
      const front=wall.near(450),count=Math.max(3,Math.floor(width/2.35))
      for(let j=0;j<floors;j++)for(let i=0;i<count;i++){
        const u=((i+.5)/count-.5)*width,y=j*2.86
        if(wall===side&&j===0&&i===Math.floor(count/2)){
          panel(front,u,0,1.48,2.37,trim,depth+.04)
          panel(front,u,0,1.19,2.18,0x3b5548,depth+.06)
        }else{
          panel(front,u,y+.68,1.27,1.67,trim,depth+.04)
          panel(front,u,y+.8,1.04,1.43,panes,depth+.06)
          panel(front.near(180),u,y+.8,.075,1.43,trim,depth+.08)
          panel(front.near(180),u,y+1.65,1.04,.075,trim,depth+.08)
        }
      }
    }
    panel(end.near(450),0,h+.48,.86,1.05,panes,.04)
  }
  f.box(w*.27,h+rise+.12,-.48,.78,2.1,.74,0x885946)
  f.near(450).box(w*.27,h+rise+1.12,-.48,.94,.2,.92,slate)
}

export function build({g,height}){
  const site=g.near(1000)
  for(const row of houses)house(site,height,row)
  // Keep the landing at water level even when a coarse DEM shifts the bank.
  for(let x=X-58;x>=X-81;x-=2){
    const z=Z+7
    if(height(x,z)>1.35||height(x-3,z)>0||height(x+3,z)<0)continue
    site.box(x,.85,z,10,.44,6,0x917456)
    for(const u of [-4,0,4])for(const v of [-2.7,2.7])
      site.box(x+u,-1.3,z+v,.36,5.6,.36,0x574432)
    break
  }
}
