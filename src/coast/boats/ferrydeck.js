// Fjon-M. All deck fittings share the hull's local datum and motion.
// +Z points towards Masfjordnes. Both sets of end gear move in gate.js.
const white=0xe3e5df, blue=0x1e5281, navy=0x173955, steel=0x99a5a9
const yellow=0xe3b43c, red=0xb83c2d, dark=0x333e44, zinc=0x78858b
const sides=[-1,1]

function patch(b,x,z,width,length,color,y=.006) {
  const l=x-width/2, r=x+width/2, f=z-length/2, a=z+length/2
  b.quad([l,y,f],[l,y,a],[r,y,a],[r,y,f],color)
}

// Painted dividers, approach hatching and bay numbers on the loading end.
function lanes(b) {
  const ivory=0xd2d2bd
  for (const x of [-4.15,-1.65,.85,3.35]) {
    const paint=x===-1.65?0xc55347:x===.85?ivory:yellow
    for(let i=-3;i<=3;i++) {
      patch(b,x,i*4.05,.087,4.05,paint,.009)
    }
    for(const end of sides) {
      const z=end*14.175, t=end*16.75, k=x*.815+.25
      b.quad([x-.044,.009,z],[k-.044,.009,t],[k+.044,.009,t],[x+.044,.009,z],paint)
    }
  }
  patch(b,0,14.35,6.9,.145,ivory,.011)
  // Read left to right when looking along +Z from the slipway.
  for(const [i,x] of [2.1,-.4,-2.9].entries()){
    const z=-12.8
    if(i===0) patch(b,x,z,.111,.935,ivory,.009)
    else {
      for(const d of [-.414,0,.414])patch(b,x,z+d,.49,.104,ivory,.009)
      patch(b,x-.19,z+.205,.11,.31,ivory,.009)
      patch(b,x+(i===1?.19:-.19),z-.205,.11,.31,ivory,.009)
    }
  }
  // Non-slip walking lane and hashed approaches beside the barriers.
  for(const end of sides) {
    patch(b,3.91,9.05*end,.97,6.95,0x4e6e71)
    for(let j=0; j<6; j++) {
      const z=end*(12.62+.4*j)
      b.quad([3.51,.01,z],[4.22,.01,z+.25*end],[4.22,.01,z+.38*end],[3.51,.01,z+.13*end],yellow)
    }
  }
}

// Lifebuoy with four reflective bands and a separately lashed perimeter line.
function lifebuoy(b,x,z) {
  const n=32, tau=Math.PI*2
  b.at([x,.785,z],[0,0,0],()=>{
    const rope=[], groups=[{v:[],ix:[]},{v:[],ix:[]}]
    for(let i=0;i<n;i++){
      const point=(j,r)=>[0,r*Math.sin(j*tau/n),r*Math.cos(j*tau/n)]
      const band=i%8===3 || i%8===4
      const p=point(i,.309), q=point(i+1,.309)
      // Revolve the section, keeping band ends exactly against orange foam.
      const {v,ix}=groups[+band], offset=v.length/3
      for(let j=0;j<8;j++){
        const a=j*tau/8, k=offset+2*j, l=offset+(2*j+2)%16
        for(const a0 of [p,q])v.push(.074*Math.sin(a),a0[1]*(1+.24*Math.cos(a)),a0[2]*(1+.24*Math.cos(a)))
        ix.push(k,k+1,l,l,k+1,l+1)
      }
      rope.push(point(i,.391+.043*(.5+.5*Math.cos(4*i*tau/n))))
    }
    groups.forEach(({v,ix},i)=>b.mesh(v,ix,i?white:0xe4692d))
    b.line(rope,.011,0xc5bda5,4,true)
    for(const k of sides) {
      b.box([Math.sign(x)*.112,-.109,k*.222],[.04,.544,.081],steel)
      b.box([Math.sign(x)*.061,-.21,k*.222],[.114,.09,.073],zinc)
    }
  })
}

function rail(b,side,start,end) {
  const x=side*5.34, n=Math.ceil((end-start)/1.84)
  patch(b,x-side*.05,(start+end)/2,.204,end-start,0x35434c,.007)
  b.box([x,.104,(start+end)/2],[.1,.208,end-start],blue)
  for(const y of [.42,.73,1.043])b.rod([x,y,start],[x,y,end],y===1.043?.032:.019,white,6)
  for(let i=0;i<=n;i++) {
    const z=start+i*(end-start)/n
    b.box([x,.6,z],[.058,.876,.064],white)
    b.box([x,.235,z],[.092,.096,.105],steel)
    if(i%2===1) {
      b.rod([x,.746,z],[x-side*.263,.017,z],.024,steel,5)
      b.box([x-side*.26,.019,z],[.136,.038,.1],zinc)
    }
  }
}

// One outboard hose/equipment chest per end, hard against the port rail.
function locker(b,z) {
  patch(b,-4.856,z,1.155,2.27,0x444e54)
  b.box([-4.82,.115,z],[.923,.23,2.02],navy)
  b.box([-4.82,.685,z],[.896,.93,1.97],white)
  b.box([-4.82,1.152,z],[.948,.07,2.024],steel)
  for(const s of sides) {
    const t=z+.475*s
    b.box([-4.365,.679,t],[.025,.834,.918],zinc)
    b.box([-4.346,.679,t],[.033,.804,.884],0xd8dcd7)
    for(let i=0;i<4;i++)b.box([-4.324,.42+i*.048,t],[.026,.022,.598],0x718087,[0,0,-.35])
    b.box([-4.307,.8,t-.317*s],[.059,.168,.045],dark)
  }
  b.box([-4.318,.886,z-.347],[.027,.196,.206],red)
  b.box([-4.298,.886,z-.347],[.019,.118,.038],white)
  b.box([-4.298,.886,z-.347],[.019,.038,.118],white)
}

export function apron(b) {
  // The top plating is flush with the main deck. Longitudinal stiffeners
  // underneath, transverse grip bars on top and a tapered landing shoe.
  b.box([0,-.078,3.34],[7.1,.156,6.68],0x939da1)
  for(let k=-6;k<=6;k++) {
    const x=k*.55
    b.box([x,-.238,3.34],[.058,.183,6.57],0x364750)
    b.box([x,-.326,3.34],[.171,.035,6.57],0x566974)
  }
  for(let i=0;i<=5;i++)b.box([0,-.235,.115+i*1.292],[7.04,.177,.056],0x48606d)
  for(const side of sides) {
    pin(b,side,.124,4.25)
    b.box([side*3.65,.006,4.25],[.242,.43,.687],blue)
    b.box([side*3.573,-.074,.31],[.198,.405,.62],navy)
    const x=side*3.49
    b.box([x,-.077,3.35],[.155,.536,6.7],blue)
    b.box([x,.179,3.35],[.191,.056,6.7],yellow)
    // Red handrail turns down the end post above the white guard bars.
    b.line([[x,1.06,.02],[x,1.06,6.29],[x,1.034,6.35],[x,.982,6.38],[x,.19,6.38]],.038,0xc63232,8)
    for(const y of [.47,.76])b.rod([x,y,.02],[x,y,6.38],.021,white,6)
    for(let i=0;i<4;i++)b.box([x,.628,.028+i*1.584],[.052,.855,.066],white)
    patch(b,side*3.275,3.34,.092,6.66,yellow,.013)
  }
  for(let k=1;k<31;k++){
    const z=.218*k
    b.quad([-3.204,0,z],[-3.204,.009,z+.031],[3.204,.009,z+.031],[3.204,0,z],0xa7b1b4)
    b.quad([-3.204,.009,z+.031],[-3.204,0,z+.061],[3.204,0,z+.061],[3.204,.009,z+.031],0x7c878e)
  }
  for(let i=0;i<8;i++){
    const l=-3.46+i*.865, r=l+.852
    b.quad([l,0,6.68],[l,0,7.3],[r,0,7.3],[r,0,6.68],i%3===0?0xa0a9ad:0x98a3a7)
    b.quad([l,-.246,6.68],[r,-.246,6.68],[r,-.043,7.3],[l,-.043,7.3],dark)
    b.quad([l,-.043,7.3],[r,-.043,7.3],[r,0,7.3],[l,0,7.3],steel)
    for(const x of [l,r])b.quad([x,-.246,6.68],[x,0,6.68],[x,0,7.3],[x,-.043,7.3],zinc)
    b.rod([l,-.039,.006],[r,-.039,.006],.067,steel,8)
    for(const dx of [.17,.58])b.rod([l+dx,-.012,6.68],[l+dx+.146,-.012,6.68],.032,dark,6)
  }
  for(const side of sides)patch(b,side*3.275,6.99,.092,.62,yellow,.008)
}

// Local +Z runs from hinge to toe on either ramp.
export const raisedAngle=.36, ramHead=[0,1.936,-.494]

function pin(b,side,y,z) {
  const x=side*3.91
  b.rod([x-side*.475,y,z],[x+side*.301,y,z],.142,blue,10)
  b.rod([x+side*.301,y,z],[x+side*.317,y,z],.129,dark,10)
  b.rod([x+side*.317,y,z],[x+side*.337,y,z],.078,steel,6)
}

// Rotation about the top pivot and position of the eye on the apron.
// The rod runs back into the barrel, keeping a fixed chrome diameter.
export function ramPose(angle) {
  const s=Math.sin(angle), c=Math.cos(angle)
  const foot=[0,.124*c+4.25*s,4.25*c-.124*s]
  return {foot,pitch:Math.atan2(ramHead[1]-foot[1],foot[2]-ramHead[2])}
}

export function barrels(b) {
  for(const side of sides) {
    const x=side*3.91, pipe=x+side*.168
    b.rod([x,0,0],[x,0,2.43],.117,0x325f80,9)
    b.rod([x,0,2.36],[x,0,2.48],.133,dark,9)
    b.line([[pipe,0,0],[pipe,0,2.223],[x,0,2.223]],.027,dark,6)
    for(const d of [.69,1.94])b.rod([x,0,d],[x,0,d+.055],.175,steel,9)
  }
}

export function rods(b) {
  for(const side of sides)b.rod([side*3.91,0,-2.7],[side*3.91,0,0],.075,0xbec9ca,9)
}

export function boom(b,length) {
  b.box([length*.5,0,0],[length-.021,.139,.104],white)
  const marks=Math.round(length/.715), pitch=length/marks
  for(let i=0;i<marks;i++)b.box([(i+.5)*pitch,0,0],[pitch*.48,.145,.11],red)
}

function endGear(b) {
  for(const side of sides) {
    const x=side*3.91
    patch(b,x,-1.06,.79,2.11,dark)
    b.box([x,.151,-1.02],[.676,.302,2.02],blue)
    b.box([x,1.208,-.494],[.504,1.972,.64],white)
    b.box([x,2.21,-.494],[.542,.084,.701],blue)
    b.box([x,1.21,-1.313],[.324,2.297,.223],white,[.645,0,0])
    b.box([x,.462,-1.644],[.428,.4,.427],blue)
    pin(b,side,ramHead[1],ramHead[2])
    const pipe=x+side*.168
    b.line([[pipe,.286,-1.81],[pipe,.507,-1.851],[pipe,1.852,-.878],
      [pipe,2.043,-.455],[pipe,ramHead[1],ramHead[2]]],.027,dark,6)
    // Deck-edge returns, landing lights and guards.
    b.box([side*4.697,.29,-1.362],[.873,.58,1.98],blue)
    patch(b,side*4.697,-1.362,.984,2.119,0x404c55,.008)
    b.box([side*4.697,.592,-1.362],[.901,.054,2.017],steel)
    b.box([side*4.697,.54,-.356],[.897,1.073,.057],0x1a426f)
    b.box([side*4.697,.674,-1.895],[.436,.124,.54],dark)
    b.rod([side*4.697,.731,-1.895],[side*4.697,.933,-1.895],.107,yellow,8)
    b.rod([side*4.697,.932,-1.895],[side*4.697,.966,-1.895],.111,zinc,8)
    // Separate access panels and ventilation slots below the warning lamp.
    b.box([side*4.697,.315,-2.36],[.724,.391,.027],zinc)
    b.box([side*4.697,.315,-2.381],[.674,.34,.029],white)
    for(let j=0;j<3;j++)b.box([side*4.697,.21+j*.069,-2.412],[.413,.038,.048],dark,[-.3,0,0])
    b.box([side*4.697,.414,-2.421],[.189,.037,.064],steel)
    for(const y of [.833,1.043])b.rod([side*5.34,y,-1.32],[x,y,-1.32],.025,white,6)
    b.box([side*4.701,.826,-1.32],[.068,.459,.064],white)
    const g=side*3.61
    b.box([g,.57,-2.161],[.345,1.14,.334],0xcc9735)
    b.box([g,.045,-2.161],[.424,.09,.411],dark)
    b.box([g,1.129,-2.161],[.385,.076,.373],dark)
    b.rod([g-.239,1.002,-2.161],[g+.239,1.002,-2.161],.091,steel,7)
    b.box([g,.91,-2.276],[.143,.335,.169],dark)
    b.rod([g-side*.09,1.014,-2.238],[g-side*.09,1.014,-2.45],.084,steel,10)
    b.rod([g-side*.09,1.014,-2.45],[g-side*.09,1.014,-2.493],.047,dark,6)
  }
}

function deckLight(b,z) {
  const x=-5.245, sign=Math.sign(z)
  b.rod([x,0,z],[x,.85,z],.102,steel,8)
  b.rod([x,.85,z],[x,5.62,z],.069,white,8,.045)
  b.rod([x,5.62,z],[x,5.7,z],.099,zinc,8)
  b.box([x,5.787,z],[.402,.192,.284],white,[sign*.31,0,0])
  b.box([x,5.75,z+.138*sign],[.356,.15,.027],dark,[sign*.31,0,0])
  b.box([x,5.744,z+.154*sign],[.313,.115,.012],0xfff2ce,[sign*.31,0,0])
  b.rod([x,4.67,z],[x+.12,4.73,z],.029,zinc,6)
  b.rod([x+.11,4.73,z],[x+.153,4.707,z],.18,white,12)
}

export function ferrydeck(b) {
  b.at([0,1.55,0],[0,0,0],()=>{
    lanes(b)
    for(const side of sides) {
      rail(b,side,-16.18,-5.5)
      rail(b,side,5.5,16.18)
      deckLight(b,side*13.66)
      for(const end of sides)lifebuoy(b,side*5.205,end*10.83)
      locker(b,side*3.884)
      rail(b,-1,side<0?-5.5:1.877,side<0?-1.877:5.5)
      b.at([0,0,side*17.5],[0,side<0?Math.PI:0,0],()=>endGear(b))
    }
    // Port rescue boat foundation. Cradle and davit are built with the house.
    patch(b,-4.855,0,1.19,3.84,dark)
    b.box([-5.011,.142,0],[1.502,.284,3.78],blue)
    b.box([-5.011,.299,0],[1.54,.042,3.816],steel)
  })
}
