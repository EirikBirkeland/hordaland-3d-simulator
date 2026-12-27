import {concrete} from '../../../../village/finishes.js'

// A splayed retaining wall, measured from the headwall out to the approach.
// The last pour ends just above the bank, with a short vertical nose.
export function wings({p,half,height,k},side){
 const g=p.near(850),detail=p.near(90)
 const toe=p.local(side*(half+2.37),0,-3.6)
 const ground=height(toe.x,toe.z)-p.y
 const low=Math.min(-.65,ground-.35)
 const end=Math.min(3.65,Math.max(.88,ground+.47))
 const top=t=>6.32+(end-6.32)*t
 const point=(t,y,out=0)=>[side*(half+1.35+.83*t+out),y,.1-3.7*t]
 const cast=p.finish(concrete,[side*.83,0,-3.7],[0,2.5,0])
 function face(frame,a,b,c,d,color,tones){
  if(side>0)frame.quad(a,d,c,b,color,tones&&[tones[0],tones[3],tones[2],tones[1]])
  else frame.quad(a,b,c,d,color,tones)
 }

 // Bake the road spray and shade under the coping into the face.
 const wall=cast(0x999990)
 const width=.44
 const a=point(0,low),b=point(1,low),c=point(1,end),d=point(0,top(0))
 const e=point(0,low,width),f=point(1,low,width)
 const h=point(0,top(0),width),i=point(1,end,width)
 face(g,a,b,point(1,.46),point(0,.46),wall,[.34,.42,.91,.85])
 face(g,point(0,.46),point(1,.46),c,d,wall,[.85,.91,.84,.72])
 face(g,b,f,i,c,wall,[.42,.42,.92,.84])
 face(g,f,e,h,i,wall,[.4,.38,.8,.92])
 face(g,e,a,d,h,wall)
 const rim=t=>point(t,top(t)+.12,-.036)
 const back=t=>point(t,top(t)+.12,width+.036)
 const cap=cast(0xb7b3a9)
 face(g,d,c,rim(1),rim(0),cap)
 face(g,rim(0),rim(1),back(1),back(0),cap)
 face(g,i,h,back(0),back(1),cap)
 face(g,c,i,back(1),rim(1),cap)
 face(g,h,d,rim(0),back(0),cap)

 // Tapered mineral stains below the rectangular weep slots.
 for(const t of [.28,.74]){
  const y=.54+.04*((k+side+1)%3)
  face(detail,point(t-.01,.02,-.009),point(t+.018,.02,-.009),
   point(t+.023,y,-.009),point(t-.023,y,-.009),cast(0x747569),[1,1,.6,.6])
  face(detail,point(t-.021,y,-.012),point(t+.021,y,-.012),
   point(t+.021,y+.085,-.012),point(t-.021,y+.085,-.012),0x303534)
 }
}
