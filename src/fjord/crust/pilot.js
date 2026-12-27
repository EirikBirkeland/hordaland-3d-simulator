// Commands use the same slope, cover, gait and limb integration as a wild
// animal. Rates are animation choices in body lengths/s and radians/s.
const {min,max,abs,sin,exp,PI}=Math
const rates={
 //                         walk   fast   pivot
 'lobster':                [.53,  1.14, 1.8],
 'langoustine':            [.63,  1.36, 2.1],
 'spiny-squat-lobster':    [.78,  1.72, 2.6],
 'rugose-squat-lobster':   [.72,  1.61, 2.7],
 'shore-crab':             [1.36, 3.88, 3.3],
 'edible-crab':            [.71,  1.65, 1.9],
 'harbour-crab':           [1.73, 4.65, 3.6],
 'long-clawed-porcelain-crab':[1.32, 3, 3.45],
 'great-spider-crab':      [.52,  1.09, 1.5],
 'long-legged-spider-crab':[.58,  1.25, 1.7],
 'toad-crab':              [.61,  1.28, 1.8],
 'troll-crab':             [.44,   .88, 1.2],
 'hermit-crab':            [.86,  1.64, 2.4],
 'prideaux-hermit-crab':   [.72,  1.41, 2.3],
 'northern-shrimp':        [1.39, 3.48, 3.1],
 'brown-shrimp':           [1.88, 4.18, 3.5],
 'striped-shrimp':         [2.04, 4.32, 3.7],
 'rockpool-prawn':         [2.52, 5.23, 4.2]
}
const clamp=(x,low,high)=>min(high,max(low,x))

export function pilotCrust(c,t,h,pilot){
 const {id,L,mode,swimmer,lateral}=c
 const {drive=0,turn=0,rise=0,fast,act}=pilot
 const [walk,dash,yaw]=rates[id]
 const lobster=mode<=13,hermit=mode===16,porcelain=mode===19
 const paddle=id==='harbour-crab'
 if(!pilot.crust){
  // Drop the old AI destination and any interrupted parry. Keep the actual
  // velocity, heading, foot phase and height continuous through the handoff.
  c.state=swimmer?{task:'hover',wait:.6,hide:0,bold:c.state.bold??.5}:{}
  pilot.crust={turn:0,level:c.height,flip:-Infinity,raised:0}
 }
 const s=pilot.crust
 s.turn+=(turn-s.turn)*(1-exp(-h*(swimmer?15:11)))
 s.raised=act?s.raised+h:0
 c.counter=0
 c.action=c.lift=0
 c.turn=yaw
 c.response=swimmer?11:id==='edible-crab'||mode===15?7:9
 // The lateral gait integrates in local +Z, keeping the face perpendicular
 // to travel. Reverse to switch the leading legs without rotating the shell.
 pilot.sideways=lateral
 c.goal=c.yaw-s.turn*yaw*h
 c.speed=L*(fast?dash:walk)*drive
 if(!lateral&&drive<0)c.speed*=.73
 const moving=abs(drive)>.02
 pilot.activity=moving?(lateral?'Sidestepping':drive<0?'Backing up':swimmer?'Swimming':'Walking'):
  abs(turn)>.02?'Turning':swimmer&&c.height>.1*L?'Hovering':'Resting'
 pilot.label=swimmer?'Tail flick':hermit?'Withdraw':porcelain?'Fan':mode===11?'Snap claw':'Raise claws'

 if(swimmer||paddle){
  // Hold depth relative to the bed. The short paddle stroke of a harbour
  // crab carries it only a few centimetres above the substrate.
  // Limit hover height in lengths so a tiny prawn returning to its normal
  // swim cycle never drops half a metre on release.
  const height=L*(paddle?1.12:mode===17?2.25:id==='brown-shrimp'?1.35:1.95)
  const ceiling=max(0,min(height,c.height-c.a.pos.y-.075))
  s.level=clamp(s.level+h*rise*L*(fast?4.5:2),0,ceiling)
  c.lift=s.level
  if(swimmer){
   // The first autonomous beat starts in the same direction. Ease down in
   // two stages if the player lets go at the crest of a tail stroke.
   c.state.course=c.yaw
   c.state.level=c.height*.55
  }
  if(paddle&&moving&&fast&&rise>=0)c.lift=min(ceiling,max(c.lift,L*(.64+.19*sin(t*8))))
  if(rise)pilot.activity=rise>0?'Rising':'Settling'
  else if(paddle&&c.lift>.12*L)pilot.activity='Paddling'
 }

 // Tail strokes have a finite power phase and recovery. Holding the key
 // requests another stroke once the abdomen has fully extended again.
 if(swimmer||lobster){
  // A defensive pilot uses forward drive once facing away from danger.
  // Thrusting backwards at that point would take it into the attacker.
  const request=swimmer?act&&(!pilot.defensive||drive<.1):rise>0||(fast&&drive<0)
  const duration=swimmer?.22:.34
  if(request&&t-s.flip>(swimmer?.7:1.04))s.flip=t
  const u=(t-s.flip)/duration
  if(u>=0&&u<1){
   const stroke=sin(PI*u)
   c.speed=-L*(swimmer?(mode===17?7.2:10.4):3.7)*(.25+.75*(1-u))
   c.response=24
   c.action=-min(1,1.75*stroke)
   const peak=swimmer?(id==='brown-shrimp'?.5:.84):mode===13?.43:.28
   c.lift=min(max(0,c.height-c.a.pos.y-.075),c.height+.36*L,c.lift+L*peak*stroke)
   pilot.activity='Tail flick'
   return
  }
 }
 if(!act||swimmer)return
 if(hermit){
  c.speed=c.turn=0
  c.response=23
  c.action=id==='prideaux-hermit-crab'?-.78:-1
  pilot.activity='Sheltering'
 }else if(porcelain){
  c.action=.85+.15*sin(5.2*t+c.seed)
  c.speed*=.35
  pilot.activity='Fanning'
 }else{
  c.speed*=.62
  c.action=-1
  pilot.activity='On guard'
  // Only Homarus has a separate crusher channel beyond its guard pose.
  if(mode===11){
   const u=(s.raised%1.16-.17)/.41
   if(u>0&&u<1){
    c.counter=sin(PI*u)**2
    pilot.activity='Snapping'
   }
  }
 }
}
