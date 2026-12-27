function smooth(lo,hi,value){
 const x=Math.max(0,Math.min(1,(value-lo)/(hi-lo)))
 return x*x*(3-2*x)
}

// One soft glow inside a distant cloud. Jitter the peak within each
// 41-second window, leaving at least 27 seconds between peaks.
function lightning(t,site){
 const window=Math.floor(t/41)
 const age=t-41*window-18-7*Math.sin(2.53*window+1.3*site)
 const peak=.22+.10*Math.sin(3.54*window+.91*site)
 return peak*smooth(-.36,0,age)*(1-smooth(0,1.14,age))
}

// Sample the dive clock in seconds. No history or random state is needed
// when pausing, seeking, or revisiting a site.
export function forecast(time,siteIndex=0,preset='clear'){
 if(preset!=='drift'&&preset!=='overcast'&&preset!=='rain'&&preset!=='storm')
  return {cover:0,occlusion:0,rain:0,roughness:0,flash:0}

 // A front takes about three minutes to pass. Faster gusts ripple the
 // surface and carry patches of thicker cloud across the sun.
 const front=.5+.39*Math.sin(.032*time+2.3*siteIndex-.64)+.11*Math.sin(.078*time-.77*siteIndex)
 const gust=.5+.32*Math.sin(.187*time+1.24*siteIndex+1.1)+.18*Math.sin(.31*time-1.11*siteIndex-.2)
 const cloud=.7*front+.3*gust
 const wind=.35*front+.65*gust
 if(preset==='overcast')return {
  cover:.68+.25*cloud,occlusion:.46+.33*cloud,rain:0,roughness:.15+.24*wind,flash:0
 }
 if(preset==='rain')return {
  cover:.81+.17*cloud,occlusion:.64+.25*cloud,rain:.32+.43*wind,roughness:.39+.29*wind,flash:0
 }
 if(preset==='storm')return {
  cover:.91+.09*cloud,occlusion:.81+.19*cloud,rain:.75+.25*wind,
  roughness:.72+.28*wind,flash:lightning(time,siteIndex)
 }

 // In drifting weather the sky closes before showers reach the water.
 const cover=.06+.94*smooth(.04,.81,cloud)
 return {
  cover,occlusion:cover*(.49+.51*cloud),
  rain:smooth(.43,.84,cloud)*(.56+.44*gust),
  roughness:.06+.94*wind,flash:smooth(.71,.87,cloud)*lightning(time,siteIndex)
 }
}
