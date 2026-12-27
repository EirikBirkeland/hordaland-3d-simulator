import {tiles,glass,concrete} from '../../../../village/finishes.js'

// Ostereidet kyrkje, 60.626497 N, 5.487318 E. The square nave faces NW,
// with the low parish hall and offices wrapping its SE and NE elevations.
const brick={layer:concrete,color:0xab624f}
const plinth={layer:concrete,color:0x88847c}
const fascia=0xe7ded0, window=glass(0x405562)

function belfry(f){
  // Paired brick cheeks rise through the roof on either side of the bells.
  for(const side of [-1,1]){
    f.box(2.15*side,.9,0,.66,5.6,3.9,brick)
    f.box(2.15*side,3.77,0,.75,.25,4,fascia)
  }
  f.box(0,.23,0,4.35,.42,3.85,0x81463b)
  f.box(0,3.65,0,4.4,.48,3.9,fascia)
  const detail=f.near(900)
  for(const x of [-.88,.88]){
    detail.rod([x,3.55,0],[x,2.3,0],.12,0x372f28)
    detail.rod([x,2.4,0],[x,1.53,0],.44,0x69553b)
    detail.rod([x,1.57,0],[x,1.35,0],.62,0x99835b)
  }
  // Broad white pyramidal cap tapering to the tall metal finial.
  for(let i=0;i<4;i++){
    const face=f.local(0,0,0,i*Math.PI/2)
    face.tri([-2.64,3.9,2.64],[2.64,3.9,2.64],[0,11.8,0],0xdadbd5)
    face.box(0,3.9,2.57,5.3,.22,.19,0xb3b7b3)
  }
  f.rod([0,11,0],[0,15.1,0],.105,0x655e50)
  f.rod([-.85,13.95,0],[.85,13.95,0],.105,0x655e50)
}

export function build({g,height}){
  const x=10074.2,z=20329.3
  const site=g.near(1500).local(x,0,z,Math.PI/4)
  const ground=(u,v)=>height(x+site.c*u+site.s*v,z-site.s*u+site.c*v)
  const corners=[ground(-13,-13),ground(13,-13),ground(-13,13),ground(13,13)]
  const floor=Math.max(ground(0,0),...corners)+.25
  const depth=floor-Math.min(ground(0,0),...corners)+2
  const f=site.local(-3,floor,-3)
  f.box(3,-depth/2,3,26,depth,26,plinth)
  f.box(0,2.22,0,20,4.5,20,brick)
  for(const s of [-1,1]){
    const end=f.local(0,0,10*s,s<0?Math.PI:0)
    end.tri([-10,4.45,0],[10,4.45,0],[0,11.45,0],brick)
    end.tri([-8,4.95,.04],[8,4.95,.04],[0,10.55,.04],window)
    for(let i=-3;i<=3;i++){
      const h=5.6-Math.abs(i)*1.4
      end.near(900).box(i*2,4.95+h/2,.09,.14,h,.14,fascia)
    }
    const roof=f.finish(tiles,[0,0,2],[s*1.6,-1.12,0])
    f.box(s*5.25,8.01,0,12.82,.36,21.2,roof(0x984537),0,0,-s*Math.atan(.7))
    f.box(s*10.5,4.16,0,.23,.41,21.3,fascia)
    f.box(s*5.24,7.99,10.65,12.85,.39,.16,fascia,0,0,-s*Math.atan(.7))
    f.box(s*5.24,7.99,-10.65,12.85,.39,.16,fascia,0,0,-s*Math.atan(.7))
  }
  belfry(f.local(0,11.58,7))
  for(const [u,v,w,d] of [[13,0,6,20],[3,13,26,6]]){
    f.box(u,1.82,v,w,3.65,d,brick)
    f.box(u,3.72,v,w+.48,.3,d+.5,0x595751)
  }
  const near=f.near(900)
  for(let i=-8;i<=12;i+=4){
    near.box(i,1.99,16.04,2.6,1.68,.1,window)
    near.box(16.04,1.99,i,.1,1.68,2.6,window)
  }
  near.box(16.1,1.32,12,.23,2.64,3.2,0x563a2b)
  near.box(17.1,2.88,12,2.5,.24,4.4,fascia)
  // Hedges step down the slope around the outer edges of the grounds.
  for(let i=-4;i<=4;i++)for(const [u,v] of [[-18,i*4],[i*4,-19]]){
    site.near(900).box(u,ground(u,v)-.55,v,u===-18?1.7:4.1,3.55,u===-18?4.1:1.7,
      i%2?0x435b33:0x495f36)
  }
}
