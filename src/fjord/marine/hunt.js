import {Vector3} from '../../../vendor/three/three.module.js'

const {sin,cos,min,max,exp,sqrt}=Math

function swimming(f){
  return !f.absent && !f.dead && f.alive!==false && f.awake!==false &&
    typeof f.profile?.style!=='number' && f.vel && f.vel.lengthSq()>1e-6
}

export function forage(animals,predators,bite){
  const schools=new Map(),forward=new Vector3(),aim=new Vector3()
  for(const a of predators)for(const id of a.profile.prey)schools.set(id,[])
  for(const f of animals)schools.get(f.id)?.push(f)

  // Prefer a clear approach over turning sharply after the closest fish.
  function choose(a,radius,mouth){
    const diet=a.profile.prey,wideTurn=a.profile.style>=3
    let best=null,score=Infinity
    for(let i=0;i<diet.length;i++){
      const group=schools.get(diet[i])
      if(!group)continue
      for(let j=0;j<group.length;j++){
        const fish=group[j]
        if(fish===a || !swimming(fish))continue
        aim.subVectors(fish.pos,a.pos)
        const d2=aim.lengthSq()
        if(d2>radius*radius || d2<mouth*mouth || aim.y*aim.y>.45*d2)continue
        const alignment=aim.dot(forward)/sqrt(d2)
        if(alignment<(wideTurn ? .35 : -.15))continue
        const cost=(d2+1.5*aim.y*aim.y)*(1+2*(1-alignment))
        if(cost<score){score=cost;best=fish}
      }
    }
    return best
  }

  return function hunt(a,t,h,allowed){
    const p=a.profile,L=a.length
    if(!a.foraging){
      a.foraging={next:t+3.2*a.seed,end:0}
      a.target??=a.pos.clone()
      a.hunt=0
      a.prey=null
    }
    const s=a.foraging,mouth=.47*L+.24,radius=min(28,9+1.3*L+1.6*p.cruise)
    if(!allowed && t>=s.next)s.next=t+.12+.7*a.seed
    if(!a.prey && !a.hunt && t<s.next)return
    const horizontal=cos(a.pitch)
    forward.set(horizontal*cos(a.heading),sin(a.pitch),-horizontal*sin(a.heading))
    if(allowed && !a.prey && t>=s.next){
      a.prey=choose(a,radius,mouth)
      s.next=t+.8+.7*a.seed
      s.end=t+5+.34*L+1.6*sin(t*.71+a.phase)
    }

    let drive=0
    const f=a.prey
    if(f){
      const d=aim.subVectors(f.pos,a.pos).length()
      if(allowed&&d<=mouth&&swimming(f))bite?.(a,f,t)
      if(!allowed || !swimming(f) || t>=s.end || d<=mouth || d>1.3*radius || aim.dot(forward)<-.35*d){
        a.prey=null
        s.next=t+7+.6*L+2.6*cos(t*.37+a.phase)
      }else{
        // Predict a short lead from closing speed. Limit the forecast
        // because the school can scatter on approach.
        const closing=.65*p.burst+.35*a.speed-aim.dot(f.vel)/d
        const lead=min(1.65,(d-mouth)/max(.5,closing))
        aim.copy(f.pos).addScaledVector(f.vel,lead)
        a.target.lerp(aim,a.hunt ? 1-exp(-9*h) : 1)
        drive=1-.44*min(1,(d-mouth)/radius)
      }
    }
    if(!a.prey && a.hunt){
      // Carry the aim through a pass so the animal doesn't double back.
      aim.copy(a.pos).addScaledVector(forward,mouth+a.speed)
      a.target.addScaledVector(a.vel,h).lerp(aim,1-exp(-4*h))
    }
    const rate=allowed ? 3/(1+.1*L) : 6
    a.hunt+=(drive-a.hunt)*(1-exp(-rate*h))
    if(!drive && a.hunt<.001)a.hunt=0
  }
}
