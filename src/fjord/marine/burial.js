const settle=1.08
const exposed=Object.freeze({time:0,burial:0,shuffle:0,dig:false,emerging:false})

// The same fin strokes can bury or uncover a flatfish. Keep their progress
// on the animal, since taking the helm and departing both reset idle time.
export function updateBurial(b,h,helm,soil){
 const {a}=b
 if(a.profile.style!=='flat')return exposed
 // A disturbance on the first step may already have cleared a.buried.
 const s=b.burialState??={...exposed,time:(a.buried||a.pose[1]<0)?settle:0}
 const startled=b.run==='Escaping'||a.pilot?.defensive
 const grounded=helm?helm.burrow&&b.idle>0:a.state.alt<(.091+b.belly)*a.length
 const digging=soil&&grounded&&!b.run&&!startled

 // An escape throws off the covering faster than a voluntary departure.
 // Reverse the stroke in place if interrupted or ordered back into the sand.
 const exit=(startled||b.run==='Hunting') ? .18 : .34
 const time=s.time+(digging?h:-h*settle/exit)
 // End the stroke on the same tick even if the sum is a few ulps short.
 s.time=time<1e-9?0:time>settle-1e-9?settle:time
 const u=s.time/settle
 s.dig=digging&&u<1
 s.emerging=!digging&&u>0
 s.burial=u*u*(3-2*u)
 s.shuffle=s.dig||s.emerging?Math.sin(Math.PI*u):0
 return s
}
