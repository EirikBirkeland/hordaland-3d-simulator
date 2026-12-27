import * as T from '../../../vendor/three/three.module.js'
import { random } from '../../sites.js'
import { crab } from '../../fjord/crust/crab.js'
import { lobster } from '../../fjord/crust/lobster.js'
import { spider } from '../../fjord/crust/spider.js'
import { approach, lobsterRecall, lobsterRisk } from '../../fjord/crust/recall.js'
import { denMotion, againstWall } from '../../fjord/crust/retreat.js'
import { stonework } from '../../fjord/crust/den-rock.js'
import { crabShelf } from './crab-shelf.js'

const {sin,cos,abs,min,max,atan2,PI,exp,sqrt}=Math
const {clamp,smoothstep}=T.MathUtils
const action={
  walk:'Sidestepping',dash:'Scuttling away',brace:'Raising its claws',guard:'On guard',
  back:'Backing into its den',shelter:'Sheltering in its den',emerge:'Leaving its den',
  watch:'Watching',feed:'Feeding',pick:'Feeding',hide:'On guard'
}

// A short lane under the capstone. The lobster always enters tail-first.
function den(x,z,yaw,L,seed){
  const fx=cos(yaw),fz=-sin(yaw)
  const along=p=>((p.x-x)*fx+(p.z-z)*fz)/L
  const across=p=>((p.z-z)*fx-(p.x-x)*fz)/L
  return {x,z,yaw,L,fx,fz,seed,end:3.1,along,across,
    inside:p=>along(p)<1.34&&along(p)>-.35&&abs(across(p))<.42}
}

export function crust(env){
  const {ctx,sites,add,near,height,valid}=env
  const list=[],dens=[],build=stonework({floor:height})
  const saved=ctx.site?.memories?.coast?.lobsters,lobsters={}
  if(env.recall)env.recall.lobsters=lobsters
  const scatter=random(17635)
  const front=new T.Vector3(),right=new T.Vector3(),normal=new T.Vector3()
  let stone,shelf
  // Probe across the footprint using the expanded bed's actual elevation.
  function support(x,z,r){
    normal.set(height(x-r,z)-height(x+r,z),2*r,height(x,z-r)-height(x,z+r)).normalize()
    return normal.y
  }

  function place(c){
    const {a,x,z,L,yaw}=c,n=c.n
    if(a.pos.x!==x||a.pos.z!==z||!n.y){
      support(x,z,L*(c.den?.36:c.mode===15?1.1:.66))
      n.copy(normal)
      a.pos.set(x,height(x,z)+L*.003,z)
    }
    const dx=cos(yaw),dz=-sin(yaw)
    if(c.mode!==14){
      front.set(dx,-(n.x*dx+n.z*dz)/n.y,dz).normalize()
      right.crossVectors(front,n)
      if(c.den)a.shade=-.47*(1-smoothstep(c.den.along(c),-.1,1.15))
    }else{
      right.set(-dz,(n.x*dz-n.z*dx)/n.y,dx).normalize()
      front.crossVectors(n,right)
    }
    a.mat.makeBasis(front,n,right).scale(c.scale).setPosition(a.pos)
  }

  function populate(area,budget,anchor){
    const shell=area==='shell',bait=area==='bait',bank=area==='bank'
    const pool=anchor?[anchor]:shell?env.shellBeds:sites[area]
    if(!pool?.length)return
    const rand=bank?scatter:env.rand
    const target=list.length+budget
    const offset=Math.floor(pool.length*rand())
    let theta
    for(let i=0;i<(shell?pool.length*2:budget*6)&&list.length<target;i++){
      const p=pool[(offset+(shell?i>>1:Math.floor(rand()*pool.length)))%pool.length]
      theta=bait?1.86+i*.84:shell&&i%2?theta+PI+rand()-.5:2*PI*rand()
      const first=bank&&i===0
      const r=bait?.78:bank?(first?0:1.35+p.reach*rand()):.48+rand()*(shell?.2:2.15)
      const x=p.x+r*cos(theta),z=p.z+r*sin(theta),y=height(x,z)
      const deep=area==='wreck'&&y<=-80
      if(y>-.85||(!deep&&y< -65)||!valid(x,y+.3,z,.24)||support(x,z,.17)<.74)continue
      if(list.some(c=>(c.x-x)**2+(c.z-z)**2<(c.den||first?2.25:.65)))continue
      const yaw=bait?1.5*PI-theta:first&&p.view?-.35:2*PI*rand()
      const dx=cos(yaw),dz=-sin(yaw)
      // Check the whole shelter and approach before laying stone on a slope.
      const sheltered=!bait&&!shell&&ctx.subsea&&ctx.water?.material&&y<-5&&y>=-40&&
        (bank?first&&(p.view||rand()<.72):rand()<.13)&&
        normal.y>.91&&[-.55,0,.52,1.06].every(t=>{
          const u=x+t*dx,v=z+t*dz,f=height(u,v)
          return abs(f-y)<.27&&valid(u,f+.64,v,.56)&&support(u,v,.22)>.9
        })
      const shallow=y>(area==='pier'?-9:-6)
      const id=deep?'troll-crab':sheltered?'lobster':!bait&&shallow&&rand()<.69?'shore-crab':'edible-crab'
      const scale=.68+.41*rand(),a=add(id,x,y,z,scale)
      const L=a.length=a.size*scale,seed=rand()*2*PI
      a.awake=true
      a.tint=.041*cos(seed)
      a.shade=.088*sin(seed)
      const c={a,x,z,id,L,seed,yaw,mode:deep?15:sheltered?11:14,
        n:new T.Vector3(),scale:new T.Vector3().setScalar(scale),
        homeX:x,homeZ:z,safeX:x,safeZ:z,hasCover:false,rand:random(rand()*4294967296),
        state:{},threat:0,visitorPeak:0,fishPeak:0,rivalPeak:0,vehicle:false,calm:0,v:0,blocked:false,rivals:[]}
      if(bait){
        // Investigate the scent from outside the mesh. The pot's own
        // collision box stops the animal before it reaches the frame.
        c.state={phase:'walk',x:p.x+.49*cos(theta),z:p.z+.49*sin(theta),
          left:5,rate:.48,side:1}
      }else if(shell){
        // Approach opposite sides of a mussel patch. Centre later
        // foraging sorties on the same feeding ground.
        c.homeX=p.x
        c.homeZ=p.z
        c.hasCover=true
        c.state={phase:'walk',x:p.x+.94*L*cos(theta),z:p.z+.94*L*sin(theta),
          left:id==='shore-crab'?7:5,rate:id==='shore-crab'?1:.55,side:sin(yaw+theta+PI)<0?-1:1}
      }
      if(sheltered){
        const d=c.den=den(x,z,yaw,L,Math.floor(rand()*2147483647))
        // A den's position survives changes to the order of the colonies.
        const key=Math.round(10*x)+','+Math.round(10*z)
        lobsters[key]=c.recall=lobsterRecall(saved?.[key])
        stone??=ctx.water.material(7)
        const featured=first&&p.view
        if(featured)shelf=crabShelf(ctx,d)
        const rock=new T.Mesh(featured?shelf.geometry:build(d,false),stone)
        rock.name='European lobster shelter'
        ctx.subsea.add(rock)
        dens.push(rock)
        // Keep the diver off the capstone while leaving its underside
        // open for the animal. Match the cap's orientation in stonework.
        if(!featured)ctx.blocks?.push({x:x-.35*dx*L,z:z-.35*dz*L,w:2.08*L,d:2.7*L,
          yaw,bottom:y+.41*L,top:rock.geometry.boundingBox.max.y})
        c.x+=dx*L*.52
        c.z+=dz*L*.52
        c.state={phase:'watch',left:1+6*rand(),hide:1}
        if(featured)ctx.spots.push({id:'crab-shelf',name:'Crab shelf',
          x:x+1.21,y:y+.49,z:z+.83,heading:306,tilt:-19.5})
      }
      a.pose[0]=a.pose[2]=seed
      a.activity=sheltered?'Watching':'Resting'
      place(c)
      list.push(c)
    }
  }
  for(const b of ctx.blocks)if(b.pot)populate('bait',1,b)
  populate('shell',30)
  populate('wreck',32)
  populate('pier',40)
  populate('shore',87)
  populate('reef',79)

  // Seek unoccupied stretches of the outer shelves. Each loose group
  // can have one den at its centre, with edible crabs foraging around it.
  const start=list.length
  populate('bank',6,{x:425.5,z:-455.25,reach:1.8,view:true})
  // The static obstacle grid predates this ledge. Its five roaming crabs
  // also check the new rocks, while the lobster uses its own retreat lane.
  for(const c of list.slice(start))if(!c.den)c.shelf=shelf
  const [west,north,east,south]=ctx.terrain.bounds
  const remaining=[17,16]
  for(let i=0;i<1600&&remaining.some(Boolean);i++){
    const x=west+(east-west)*scatter(),z=north+(south-north)*scatter()
    const depth=-height(x,z),band=depth<40?0:1
    if(!remaining[band]||depth<13||depth>62||!ctx.terrain.isClear(x,z,6))continue
    if(support(x,z,.6)<.81||list.some(c=>(c.x-x)**2+(c.z-z)**2<18**2))continue
    const before=list.length
    populate('bank',3+Math.floor(4*scatter()),{x,z,reach:1.25+2.9*scatter()})
    if(list.length>before)remaining[band]--
  }
  env.crustaceans=list.map(c=>c.a)

  // Only neighbours with overlapping foraging grounds need to sense each
  // other. The smaller crab yields when a competitor holds the patch.
  for(const c of list)for(const b of list){
    if(c===b||(b.homeX-c.homeX)**2+(b.homeZ-c.homeZ)**2>16)continue
    c.rivals.push(b)
  }

  function sense(c,visitor,hull,quiet,h){
    const {a,L}=c
    // Learn tolerance at a stand-off distance. Sudden movement or a close
    // pass overrides it, and a hull never inherits a diver's familiarity.
    if(c.vehicle!==(hull>0)){c.vehicle=hull>0;c.visitorPeak=0}
    const proximity=visitor?1-smoothstep(a.pos.distanceTo(visitor)-hull,.28,.66+4.8*L):0
    if(quiet>.8&&proximity>.04&&proximity<.54)c.calm+=(1-c.calm)*h*.22
    else c.calm*=1-h*(proximity>.66?.72:.013)
    const visit=proximity*(1-.67*quiet*c.calm*(1-smoothstep(proximity,.32,.66)))
    let rival,contest=0
    for(const b of c.rivals){
      if(b.a.absent||b.a.dead||b.a.alive===false)continue
      const span=L+b.L
      const r=1-smoothstep(a.pos.distanceTo(b.a.pos),span,1.95*span)
      const signal=r*(b.L>L?.92:.48)
      if(signal>contest){contest=signal;rival=b}
    }
    let predator,nearest=1.42**2
    if(env.bottomPredators)for(const b of env.bottomPredators){
      if(b.dead||b.absent||b.alive===false||abs(b.pos.x-c.x)>1.42||abs(b.pos.z-c.z)>1.42)continue
      const d=a.pos.distanceToSquared(b.pos)
      if(d<nearest){nearest=d;predator=b.pos}
    }
    const fish=predator?1-smoothstep(sqrt(nearest),.29,1.42):0
    // One close encounter can span several pulses. A contest over food
    // is a separate cue and does not teach the resident to fear a diver.
    const visitorAlarm=approach(c,'visitorPeak',visit)
    const fishAlarm=approach(c,'fishPeak',fish)
    const challenge=approach(c,'rivalPeak',contest)
    const cue=max(visitorAlarm,fishAlarm)
    const alarm=c.den?lobsterRisk(c,h,max(visit,fish),cue):cue
    c.threat*=exp(-.85*h)
    if(max(alarm,challenge)>c.threat){
      const competing=challenge>alarm
      const danger=competing?rival.a.pos:fishAlarm>visitorAlarm?predator:visitor
      c.threat=max(alarm,challenge)
      c.dangerYaw=atan2(danger.z-c.z,c.x-danger.x)
      if(competing&&c.mode===14&&rival.mode===14&&L>rival.L*1.05&&challenge>.16&&!c.state.alert){
        const s=c.state
        s.phase='guard'
        s.away=c.dangerYaw
        s.left=s.span=1.5+1.6*c.rand()
        s.alert=true
      }
    }
    if(proximity>.23&&visit<.2&&c.threat<.08&&fish<.04&&contest<.04){
      a.memoryNote='Settled beside a familiar diver.'
    }
  }

  function step(c,t,h,visitor,hull,quiet){
    const {a,L,n}=c,p=a.pose
    a.memoryNote=null
    sense(c,visitor,hull,quiet,h)
    if(c.den){
      lobster(c,t,h)
      denMotion(c,false)
    }else if(c.mode===15)spider(c,t,h)
    else crab(c,t,h)
    const d=c.goal-c.yaw
    const turn=clamp(atan2(sin(d),cos(d)),-h*c.turn,h*c.turn)
    c.yaw+=turn
    c.v+=(c.speed-c.v)*(1-exp(-h*c.response))
    if(abs(c.v)<.001*L)c.v=0
    c.blocked=false
    if(c.v){
      const theta=c.yaw-(c.mode===14?PI/2:0)
      const dx=cos(theta),dz=-sin(theta),slope=(n.x*dx+n.z*dz)/n.y
      const dist=h*c.v/sqrt(1+slope*slope)
      const x=c.x+dx*dist,z=c.z+dz*dist,y=height(x,z)
      const clear=c.den?.12*L:c.mode===15?1.1*L:.68*L
      c.blocked=y>-.58||!valid(x,y+clear+.01,z,clear)||c.shelf?.blocked(x,z,clear)||support(x,z,.68*L)<.69||
        abs(y-a.pos.y)>abs(dist)*1.45+.012*L||
        (c.den?c.den.inside(c)&&againstWall(c,x,z):
          (x-c.homeX)**2+(z-c.homeZ)**2>1.44)
      for(const b of c.rivals){
        if(b.a.absent||b.a.dead||b.a.alive===false)continue
        if(b.den&&(x-b.homeX)**2+(z-b.homeZ)**2<(2.2*b.L+L)**2||
          (x-b.x)**2+(z-b.z)**2<(.92*(L+b.L))**2)c.blocked=true
      }
      if(c.blocked)c.v=0
      else{c.x=x;c.z=z}
    }
    // Match stride length and claw expression to the original crust shader.
    const rate=abs(c.v)/L
    p[0]+=2*PI*(c.v*h/L+.18*turn*(1-smoothstep(rate,.02,.1)))/(c.den?.24:.32)
    p[1]+=(min(1,10*(rate+.18*abs(turn)/h))-p[1])*(1-exp(-13*h))
    p[2]=t+c.seed
    p[3]+=(c.action-p[3])*(1-exp(-10*h))
    const phase=c.state.phase??c.state.task
    a.activity=c.mode===15&&phase==='walk'?'Foraging':action[phase]??'Resting'
    if(!c.den&&c.state.patchNote)a.memoryNote=c.state.patchNote
    place(c)
  }

  return frame=>{
    const eye=frame.camera.position
    shelf?.draw(frame.camera,frame.clock)
    for(const m of dens)m.visible=frame.fullRange||eye.distanceToSquared(m.geometry.boundingSphere.center)<55**2
    if(frame.paused||!(frame.dt>0))return
    const dt=min(frame.dt,.2),steps=Math.ceil(dt*30),h=dt/steps
    const visitor=frame.sub?.pos??(frame.diving&&!frame.air?eye:null)
    const hull=frame.sub?.radius??0,quiet=frame.sub?0:1-smoothstep(frame.diverSpeed??0,.25,.85)
    for(const c of list){
      if(c.a.dead||c.a.absent||c.a.alive===false||!near(c.x,c.z,44)||abs(eye.y-c.a.pos.y)>40)continue
      for(let i=0;i<steps;i++)step(c,frame.clock-(steps-1-i)*h,h,visitor,hull,quiet)
    }
  }
}
