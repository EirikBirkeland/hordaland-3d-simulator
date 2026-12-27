import {sheds} from './sheds.js'
import {wood,tiles,concrete} from '../../../../village/finishes.js'
import {facades} from './facades.js'
import {row} from './row.js'
import {hotel} from './hotel.js'
import {merchant} from './merchant.js'
import {hanseat} from './hanseat.js'
import {market} from './market.js'
import {opposite} from './opposite.js'
import {wharf} from './wharf.js'
import {paving} from './paving.js'
import {lamps} from './lamps.js'
import {sailors} from './sailors.js'
import {statsraad} from './statsraad.js'
import {cafe} from './cafe.js'

// The shop thresholds meet the raised inland pavement. Long warehouse
// roofs run straight back from each gable, leaving lanes between yards.
function warehouse(g,[x,z,w,d,yaw,h,color],id){
 const b=g.local(x,2.43,z,yaw),m=b.near(340)
 const a=w/2,peak=h+w*.47,slope=Math.atan(.94)
 const front=b.finish(wood,[0,3.8,0],[4,0,0])(color)
 const side=b.finish(wood,[0,3.8,0],[0,0,4])(color)
 const roof=[0x803e26,0x8a4329,0x954e32,0x753822][id%4]
 b.box(0,-1.4,-d/2,w+.02,2.8,d,{layer:concrete,color:0x716e62})
 b.quad([-a,0,0],[a,0,0],[a,h,0],[-a,h,0],front,[.72,.76,1,1])
 b.quad([a,0,-d],[-a,0,-d],[-a,h,-d],[a,h,-d],front)
 b.tri([a,h,-d],[-a,h,-d],[0,peak,-d],front)
 for(const s of [-1,1]){
  const f=b.local(s*a,0,-d/2,s*Math.PI/2)
  f.quad([-d/2,0,0],[d/2,0,0],[d/2,h,0],[-d/2,h,0],side,[.5,.5,.85,.85])
  const sheet=b.finish(tiles,[0,0,4],[3,-s*2.82,0])(roof)
  b.box(s*a/2,peak-w*.235+.08,-d/2,a/Math.cos(slope)+.21,.15,d+.52,sheet,0,0,-s*slope)
  m.box(s*a,h-.105,-d/2,.16,.16,d+.55,0x403630)
  m.box(s*(a-.17),h*.49,.137,.08,h*.98,.086,0x584f48)
 }
 m.box(0,peak+.15,-d/2,.22,.19,d+.56,roof)
 facades(b,w,h,color,id)
}

export function clear(x,z){
 if(z<45500||z>46200||x<600||x>1450)return false
 const offset=x-(z-44800)
 return offset>-350&&offset<190
}

export function build({ctx,g,height,network,road}){
 const site={ctx,g:g.near(1600),height,network,road,warehouse}
 row.forEach((lot,i)=>warehouse(site.g,lot,i))
 for(const place of [sheds,hotel,merchant,hanseat,market,opposite,wharf,paving,lamps,sailors,statsraad,cafe])place(site)
}
