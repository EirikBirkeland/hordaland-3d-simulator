// Stations follow local +Z from the two cable sockets at Duesund. The
// double-ended ferry keeps the same heading on both legs. Both quays
// meet a lowered 7.3 m apron at the 1.55 m vehicle-deck datum.
const yaw=Math.atan2(-.28,.96)
export const crossingLength=770,halfLength=24.8
export const northLandingGate={x:336.7,z:152.8,yaw,gateZ:-.55,pivot:4.79}
export const southLandingGate={x:121.1,z:892,yaw,gateZ:2.677,pivot:4.86,
 gateY:1.55+.55/12.5*2.4+1.087}
export const approachSignal={x:122.72,y:2.1,z:907.16,yaw:-.42}
export const ferryDistance=crossingLength-2*halfLength

// Compressed sailing times for the simulation. The arms close before
// the apron lifts. Allow a further second at rest with the lifts locked.
export const boardingTime=30
const gateTime=5,interlock=1,leg=100,ramp=18
const depart=boardingTime+gateTime+interlock
const stop=depart+leg
export const halfPeriod=stop+interlock+gateTime,ferryPeriod=2*halfPeriod
export const cruise=ferryDistance/(leg-ramp)

function ease(u){
 return u*u*(3-2*u)
}

// Integrate smoothstep velocity analytically. Both acceleration and speed
// match the constant-speed section and fall to zero at the stops.
function passage(t,outbound){
 const end=t>leg/2
 const seconds=end?leg-t:t
 const u=Math.min(1,seconds/ramp)
 const travel=cruise*(seconds<ramp?ramp*u*u*u*(1-u/2):seconds-ramp/2)
 // Distance increases along local +Z. Vessel speed is positive along -Z.
 const distance=end===outbound?ferryDistance-travel:travel
 const speed=(outbound?-cruise:cruise)*ease(u)
 return {distance,speed,gate:1,state:outbound?'outbound':'inbound'}
}

function phase(t,outbound){
 const start=outbound?0:ferryDistance
 if(t<=boardingTime)return {distance:start,speed:0,gate:0,state:'boarding'}
 if(t<=depart){
  const gate=ease(Math.min(1,(t-boardingTime)/gateTime))
  return {distance:start,speed:0,gate,state:'closing'}
 }
 if(t<stop)return passage(t-depart,outbound)
 const gate=ease(Math.min(1,(halfPeriod-t)/gateTime))
 return {distance:outbound?ferryDistance:0,speed:0,gate,state:'opening'}
}

// Evaluate the complete service from one clock, including the two shore
// interlocks. No door may open into water, even after a large time jump.
export function ferryRun(){
 return function(clock=0){
  const t=Math.max(0,clock)%ferryPeriod
  const outbound=t<halfPeriod,elapsed=outbound?t:t-halfPeriod
  const pose=phase(elapsed,outbound)
  const from=outbound?'duesund':'masfjordnes'
  const berth=pose.state==='opening'?(outbound?'masfjordnes':'duesund'):
   pose.state==='boarding'||pose.state==='closing'?from:null
  return {...pose,from,elapsed,berth,open:pose.gate===0?berth:null,
   northGate:berth==='duesund'?pose.gate:1,southGate:berth==='masfjordnes'?pose.gate:1}
 }
}
