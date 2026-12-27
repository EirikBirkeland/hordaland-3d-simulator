import {random} from '../../sites.js'
import {habitats} from './habitat.js'
import {path} from './path.js'
import {render} from './render.js'
import {sessile} from './sessile.js'
import {crust} from './crust.js'
import {bottom} from './bottom.js'
import {reef} from './reef.js'
import {school} from './school.js'
import {drift} from './drift.js'
import {seal} from './seal.js'
import {flight} from './flight.js'
import {raft} from './raft.js'
import {shore} from './shore.js'
import {kelp} from './kelp.js'
import {banks} from './banks.js'
import {shallows} from './shallows.js'
import {channels} from './channels.js'

// Keep the coast's animals separate from the original square's simulation
// and caches. A guide pick can still follow them across the extended area.
export function wildlife(ctx){
 const draw=render(ctx)
 const {height}=ctx.terrain
 const {swim,valid}=path(ctx)
 const sites=habitats(ctx,valid)
 let eye=ctx.camera?.position,last
 function near(x,z,r=80){
  return (x-eye.x)**2+(z-eye.z)**2<r*r
 }
 const recall={},env={ctx,height,sites,items:draw.items,add:draw.add,near,swim,valid,recall}
 // Communities share actual prey, territories and feeding sites. Seed each
 // independently so adding a mussel does not rearrange the gulls or shoals.
 const updates=[]
 const communities=[sessile,crust,bottom,reef,school,drift,seal,flight,raft,shore,kelp,banks,shallows,channels]
 for(const [i,start] of communities.entries()){
  env.rand=random(52811+i*7423)
  const step=start(env)
  if(step)updates.push(step)
 }
 // Other sites can add a community before the first draw. Keep the same
 // contacts, picking and simulation clock without reseeding the old coast.
 const brushItems=(ctx.life?.items??[]).concat(draw.items.filter(a=>!a.static))
 function community(start,seed){
  const first=draw.items.length
  const step=start({...env,rand:random(seed)})
  if(step)updates.push(step)
  for(let i=first;i<draw.items.length;i++)if(!draw.items[i].static)brushItems.push(draw.items[i])
 }
 const save=ctx.ground?.saveResidents
 if(save)ctx.ground.saveResidents=()=>({...save(),coast:structuredClone(recall)})
 const previous={x:0,y:0,z:0}
 let visitor=null
 return {
  items:draw.items,pick:draw.pick,brushItems,community,
  get visible(){return draw.visible},
  update(frame){
   eye=frame.camera.position
   // Camera motion uses real seconds. Life follows the adjustable dive
   // clock, including slow motion and the first update after a pause.
   const elapsed=frame.paused?0:last==null?frame.dt:Math.max(0,Math.min(.16,frame.clock-last))
   last=frame.clock
   const ticks=Math.max(1,Math.ceil(elapsed*16))
   // Measure once per frame. Repeated samples of the same camera pose
   // inside substeps would alternate large spikes with zero motion.
   const body=frame.sub?.pos??(frame.diving?eye:null)
   const speed=body&&body===visitor&&elapsed>0?
    Math.hypot(body.x-previous.x,body.y-previous.y,body.z-previous.z)/elapsed:0
   visitor=body
   if(body){previous.x=body.x;previous.y=body.y;previous.z=body.z}
   const tick={...frame,dt:elapsed/ticks,diverSpeed:speed<=10?speed:0}
   for(let i=1;i<=ticks;i++){
    tick.clock=frame.clock-(ticks-i)*tick.dt
    for(const step of updates)step(tick)
   }
   draw.update(frame)
  },
  dispose(){
   if(save)ctx.ground.saveResidents=save
   draw.dispose()
  }
 }
}
