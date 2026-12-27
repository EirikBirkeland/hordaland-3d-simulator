// Same offsets as the 1924 refit model in src/sub/masfjord.js, in station coordinates.
import {shipRecord} from "../../sub/masfjord.js"
const {max,min,sqrt}=Math
const L=shipRecord.length
const stations=[
 // distance, half beam, draught, deck, bulwark
 [0,.023,1.63,3.58,4.48],[.55,.31,2.29,3.36,4.21],[1.8,.9,2.63,3.22,3.97],
 [4,1.79,2.72,3.04,3.7],[6,2.42,2.76,2.94,3.46],[9,2.94,2.8,2.79,3.24],
 [12,3.055,2.84,2.65,3.09],[16,3.065,2.86,2.48,2.92],[21,3.065,2.89,2.37,2.73],
 [26,3.045,2.91,2.37,2.73],[30,2.98,2.93,2.43,2.8],[32,2.84,2.93,2.52,2.85],
 [33.65,2.62,2.38,2.59,2.92],[34.8,2.28,-.06,2.66,3.04],
 [36,1.56,-1.15,2.76,3.12],[36.68,.74,-1.78,2.83,3.15],[L,.016,-2.15,2.85,3.16]]
function curve(x,k){
 let i=0
 while(i<stations.length-2&&stations[i+1][0]<x)i++
 const a=stations[i],b=stations[i+1],p=stations[max(0,i-1)],q=stations[min(stations.length-1,i+2)]
 const d=b[0]-a[0],t=(x-a[0])/d
 const m=(b[k]-p[k])/(b[0]-p[0]),n=(q[k]-a[k])/(q[0]-a[0])
 return a[k]+t*t*(3-2*t)*(b[k]-a[k])+d*t*(1-t)*(m*(1-t)-n*t)
}
const deck=x=>curve(x,3),rail=x=>curve(x,4),width=x=>curve(x,1)
function breadth(x,y){
 const keel=-curve(x,2),t=min(1,max(0,(y-keel)/(deck(x)-keel)))
 const flare=max(0,1-x/10),counter=max(0,min(1,(x-29)/5))
 const round=sqrt(max(0,1-(1-t)**5))
 const run=1-counter*.93*(1-t**1.8)
 return width(x)*round*run*(1-flare*.85*(1-t)**1.5)
}
const keel=x=>-curve(x,2)
export {keel,deck,rail,width,breadth}
export function random(seed){
 let n=seed>>>0
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
