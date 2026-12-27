import {MathUtils} from '../../../vendor/three/three.module.js'

const {sin,cos,PI,SQRT1_2,atan2,max}=Math
const ramp=MathUtils.smoothstep,tau=2*PI

// Mean and half range in metres. Measure the hydroid up its main stem
// and the other shapes across their longest horizontal axis.
const spans=[[.08,.034],[.042,.017],[.093,.044],[.066,.033]]

// Project the southeast tide into the same local frame used to attach
// the meshes. Hydroid plumes bend along local Z, shells lie along X.
function heading(n,kind,rand){
 if(kind===1||kind===3||n.y<-.9999)return tau*rand()
 const k=(n.x+n.z)/(1+n.y)
 const x=1-k*n.x,z=1-k*n.z
 if(x*x+z*z<.04)return tau*rand()
 const yaw=atan2(x,z)-(kind===0?PI/2:0)
 return (yaw+tau+(rand()-.5)*(kind===0?1.65:.94))%tau
}

// These are illustrative weights for the two coastal sites. Neighbouring
// patches on each boulder share a bias towards either mussels or hydroids.
// The finer pattern wraps around vertical faces.
export function profile(site,p,n,boulder,rand){
 const depth=-p.y
 if(depth<.15)return null
 const stock=.5+.5*sin(1.31*boulder.x-.58*boulder.y+2*cos(.83*boulder.z))
 const patch=.5+.5*cos(4.6*p.z-2.7*p.x+3.9*p.y+sin(6*p.x+2*p.z))
 if(rand()<.18*patch)return null

 const harbour=site.index===0
 const flow=.5-.5*SQRT1_2*(n.x+n.z)
 const wall=1-max(0,n.y)
 const wash=1-ramp(depth,1.2,4.5)
 const mussel=n.y<0?0:(1-ramp(depth,6,22))*(harbour?1.6:1.05)*
  (.38+1.3*stock)*(1.25-.56*flow)
 const limpet=n.y<0?0:(wash+.31*(1-ramp(depth,3,12)))*
  (.55+.64*n.y)*(.52+flow)*(harbour?.83:1.24)
 const hydroid=(.27+flow)*(1.38-.76*stock)*(1-.53*wash)*(harbour?.78:1.08)
 const anemone=(.33+.7*wall)*(1.33-.65*flow)*(.54+.91*patch)
 const draw=rand()*(mussel+limpet+hydroid+anemone)
 const kind=draw<mussel?0:draw<mussel+limpet?1:draw<mussel+limpet+hydroid?2:3
 const [mean,spread]=spans[kind]
 const size=mean+spread*(1.54*(rand()-.5)+.46*(stock-.5))
 const tint=(.87+.28*rand())*(.87+.13*n.y)
 return {kind,size,yaw:heading(n,kind,rand),tint}
}
