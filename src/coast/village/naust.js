import {wood,glass,zinc,tiles} from './finishes.js'
import {siding} from './siding.js'

// Local +Z looks out through the boat doors. The eastern row has a single
// timber quay and shared party walls between the pitched roof bays.
const iron=0x333637, dark=0x25282a, timber=0x746353, tar=0x47413a
function tint(rgb,k){
  const c=n=>Math.min(255,Math.round((rgb>>n&255)*k))
  return c(16)<<16|c(8)<<8|c(0)
}

function panel(g,x,y,z,w,h,color,lo=1,hi=1){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
  g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],color,[lo,lo,hi,hi])
}

function boards(g,w,h,rise,paint,random){
  // Lay the actual planks in one plane, letting the darker underboards
  // show through the joints. Short, faded ends on the splash course.
  const close=g.near(90),mid=g.near(210)
  const n=2*Math.round(w/.355),pitch=w/n
  const plank=g.finish(wood,[24*pitch,0,0,n/48],[0,3.7,0])
  siding(g,w/2,0,h,rise,plank(tint(paint,.91)))
  for(let i=0;i<n;i++){
    const left=i*pitch-w/2+.004,right=left+pitch-.008
    const top=x=>h+rise*(1-Math.abs(x)*2/w)
    const color=tint(paint,.91+.16*random())
    const face=plank(color),a=top(left),b=top(right)
    mid.quad([left,0,.023],[right,0,.023],[right,b-.45,.023],[left,a-.45,.023],face,[.65,.65,1,1])
    mid.quad([left,a-.45,.023],[right,b-.45,.023],[right,b,.023],[left,a,.023],face,[1,1,.38,.38])
    if(random()>.5){
      const y=.05+.17*random()
      close.quad([left,.01,.029],[right,.01,.029],[right,y*.7,.029],[left,y,.029],tint(color,.81))
    }
    if(i%2===0)panel(close,left+.026,top(left)*.5,.031,.041,top(left)-.045,tint(color,1.09))
  }
}

function windowPane(g,x,y,w,h,trim){
  const f=g.local(x,y,.043),mid=f.near(210)
  f.box(0,0,.014,w+.16,h+.16,.095,trim)
  panel(f,0,0,.08,w,h,glass(0x253239),.71,1.2)
  // Cooler sky in the upper panes, shadow under the lintel.
  panel(mid,0,h*.19,.092,w-.045,h*.46,glass(0x424f58),1,.54)
  panel(mid,0,0,.103,w,.044,trim)
  panel(mid,0,0,.105,.044,h,trim)
  mid.box(0,-h/2-.06,.075,w+.23,.056,.17,tint(trim,.84))
  panel(mid,0,h*.46,.096,w,.065,dark)
}

// The roadless western sheds are seen at eye level from the float.
// A timber drying rail carries three soft vinyl fenders by short lines.
function dryingRail(g,x){
  const f=g.local(x,1.16,.078)
  f.box(0,0,0,1.06,.105,.103,0x796854)
  for(const i of [-1,0,1]){
    const u=i*.327,top=-.22+.061*i
    const p=f.local(u,top,.114)
    const paint=i===0?0xbd5b3a:0xc4c4b9
    f.rod([u,0,0],[u,0,.129],.031,tar)
    f.rod([u,.016,.098],[u,top,.114],.011,0x968e70)
    // The tapered ends and darker valves read best against the red wall.
    const ring=(k,y,r)=>[Math.sin(k*Math.PI/4)*r,y,Math.cos(k*Math.PI/4)*r]
    for(let k=0;k<8;k++){
      for(const [a,b,r,t,c] of [[0,-.094,.021,.104,0x334856],
        [-.094,-.451,.104,.104,paint],[-.451,-.534,.104,.025,paint]]){
        p.quad(ring(k,a,r),ring(k,b,t),ring(k+1,b,t),ring(k+1,a,r),c)
      }
    }
    p.rod([0,-.53,0],[0,-.56,0],.026,0x334856)
  }
}

function entrance(g,s,w,index){
  const {id,h,rise,trim,wall}=s
  const doorColor=({61:0x4d585a,68:0x53453b,91:0x66372e})[id]??tint(wall,.79)
  const brace=id===68?0x76614b:tint(doorColor,1.21)
  const width=Math.min(w*.67,3.5),height=Math.min(3.35,h-.43),half=width/2
  const close=g.near(90),mid=g.near(210)
  g.box(0,height/2,.055,width+.28,height+.21,.112,trim)
  panel(g,0,height/2,.12,width+.05,height+.03,dark)
  const plank=g.finish(wood,[24*half/Math.ceil(half/.153),0,0],[0,3.7,0])
  g.box(0,height/2,.116,width-.035,height-.04,.058,plank(doorColor))
  panel(mid,0,height/2,.159,.031,height,dark)
  mid.box(0,height+.089,.091,width+.39,.055,.24,0x625d54)
  panel(mid,0,height-.037,.169,width,.092,tint(doorColor,.55))
  for(const side of [-1,1]){
    const count=Math.ceil(half/.153),pitch=half/count
    for(let i=0;i<count;i++){
      const x=side*(i+.5)*pitch
      panel(close,x,height/2,.157,pitch-.009,height-.075,plank(tint(doorColor,1.10+Math.sin(7*i+index)*.055)),.63,1)
    }
    // Ledged plank doors, with the compression brace down to the hinge.
    const a=half-.19,b=height-.65
    const cx=side*half/2
    for(const y of [.3,height-.35]){
      mid.box(cx,y,.173,half-.078,.14,.056,brace)
      panel(close,side*(half-.23),y,.208,.49,.056,iron)
      close.box(side*(half+.026),y,.192,.049,.17,.078,iron)
      for(const dx of [.085,.375])panel(close,side*(half-dx),y,.217,.025,.025,0x868784)
    }
    if(id!==91)mid.box(cx,height/2-.025,.176,Math.hypot(a,b),.122,.042,brace,0,0,-side*Math.atan2(b,a))
    else for(let i=1;i<6;i++)panel(mid,cx,height*i/6,.2,half-.07,.029,iron)
  }
  close.box(0,1.07,.227,.33,.072,.04,iron)
  close.box(.038,1.02,.253,.062,.134,.052,0x997f52)
  // Daylight through the loft. Keep the larger working sheds distinct
  // from the small ochre one with a slatted vent.
  if(id===68){
    panel(g,0,h+.45,.052,.65,.46,0x423932)
    for(let i=0;i<5;i++)mid.box(0,h+.27+i*.087,.085,.65,.055,.08,brace,0,-.28)
  }else windowPane(g,0,h+rise*.28,id===91?1.24:.86,.65,trim)
  if(w>6.3){
    const x=w*.372
    windowPane(g,x,1.76,.89,.69,trim)
    if(w>7){
      g.box(-x,1.08,.065,1.13,2.23,.11,trim)
      panel(g,-x,1.035,.134,.94,2.11,doorColor)
      windowPane(mid.local(0,0,.097),-x,1.58,.53,.49,trim)
      close.box(-x+.317,1.02,.174,.16,.047,.082,0x8c877e)
    }
    if(id===67)dryingRail(close,x)
  }
  // Enamel bulkhead lamp on a short backplate.
  const x=-half-.38
  mid.box(x,2.44,.071,.185,.24,.1,iron)
  mid.box(x,2.45,.168,.147,.169,.135,0xe2dac5)
  mid.box(x,2.56,.153,.243,.057,.21,iron)
}

function roof(g,s,w,left,right){
  const {roof,h,d,rise,trim,id}=s
  const pitch=2*rise/w,angle=Math.atan(pitch),scale=Math.hypot(1,pitch)
  const mid=g.near(210),close=g.near(90)
  for(const side of [-1,1]){
    const outside=side<0?left:right
    const span=w/2+(outside?.235:0),len=span*scale,theta=-side*angle
    const x=side*span/2,y=h+rise-pitch*span/2
    const cover=id===68?g.finish(tiles,[0,0,4.72],[side*12*.316/scale,0,0]):
      g.finish(zinc,[0,0,8*.49,(d/2+.12)/(8*.49)],[side*4.3/scale,0,0])
    g.box(x,y+.06,0,len+.046,.135,d+.57,cover(roof),0,0,theta)
    for(const end of [-1,1]){
      g.box(x,y+.024,end*(d/2+.289),len+.049,.183,.069,trim,0,0,theta)
      mid.box(x,y+.135,end*(d/2+.284),len+.086,.052,.119,tint(roof,1.13),0,0,theta)
    }
    // Slender standing seams run down the fall. Clay tiles read as
    // horizontal courses on the western, lower shed.
    if(id===68){
      for(let i=1;i<len/.316;i++){
        const t=i*.316/scale
        mid.box(side*t,h+rise-pitch*t+.146,0,.058,.044,d+.55,0x713e32,0,0,theta)
      }
    }else{
      for(let z=-d/2-.12;z<d/2+.18;z+=.49){
        const dy=.134*scale
        mid.quad([0,h+rise+dy,z],[0,h+rise+dy,z+.025],
          [side*span,h+rise-pitch*span+dy,z+.025],[side*span,h+rise-pitch*span+dy,z],tint(roof,1.29))
      }
    }
    if(outside){
      const lip=h+rise-pitch*span
      g.box(side*span,lip-.018,0,.113,.144,d+.53,iron)
      if(side<0||id===91){
        const px=side*(w/2+.091),pz=d/2-.23
        mid.rod([px,.045,pz],[px,lip-.18,pz],.052,0x555c5e)
        mid.rod([px,lip-.18,pz],[side*span,lip-.04,pz],.052,0x555c5e)
        for(const y of [.38,lip-.44])close.box(px,y,pz,.112,.055,.12,iron)
      }
    }
  }
  g.box(0,h+rise+.139,0,.248,.117,d+.691,tint(roof,.88))
}

function landing(v,g,s,random){
  const {w,d,x,y,z,yaw,id}=s
  const depth=id===91||id===80?2.2:1.15
  const side=Math.cos(yaw),front=Math.sin(yaw)
  const at=(u,f)=>({x:x+u*side+f*front,z:z-u*front+f*side})
  const end=d/2+depth,mid=g.near(210)
  v.ctx.decks.push({...at(0,(d+depth)/2),w,d:depth,y:y-.04,yaw,thickness:.26})
  g.box(0,-.142,depth/2,w,.184,d+depth,tar)
  g.box(0,-.167,end,.12+w,.244,.092,timber)
  const n=Math.round(depth/.145),step=depth/n
  for(let i=0;i<n;i++){
    const f=d/2+i*step
    g.quad([-w/2,-.04,f],[w/2,-.04,f],[w/2,-.04,f+step-.007],[-w/2,-.04,f+step-.007],tint(0x928370,.90+.16*random()))
  }
  g.shadow(0,-.033,d/2+.24,w,.62,.55)
  const m=Math.ceil((w-.36)/3.2)
  for(const f of [-d/2+.22,d/2-.4,end-.183]){
    g.box(0,-.319,f,w-.15,.225,.207,0x544b41)
    for(let i=0;i<=m;i++){
      const u=(w-.36)*(i/m-.5),p=at(u,f)
      const bottom=Math.min(y-.55,v.height(p.x,p.z)-.4)
      const top=y-.28
      g.box(u,(top+bottom)/2-y,f,.215,top-bottom,.235,timber)
      if(bottom<.19){
        const line=.19+.15*random()
        g.box(u,(bottom+line)/2-y,f,.225,line-bottom,.247,0x3c4036)
      }
      if(f===end-.183)mid.box(u,-.381,f+.138,.084,.27,.021,iron)
    }
  }
}

export function naust(v){
  for(const s of v.sites){
    if(s.kind!=='boathouse')continue
    const {x,y,z,yaw,w,d,h,rise,wall,trim}=s
    const g=v.g.local(x,y,z,yaw)
    let state=s.id
    const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
    const count=s.id===91?3:1,bay=w/count
    landing(v,g,s,random)
    for(const side of [-1,1]){
      const end=g.local(side*w/2,0,0,side*Math.PI/2)
      boards(end,d,h,0,wall,random)
      windowPane(end,0,h*.55,1.08,.75,trim)
      for(const a of [-1,1])g.box(side*(w/2-.021),h/2,a*(d/2-.02),.165,h,.161,trim)
    }
    for(let i=0;i<count;i++){
      const b=g.local((i+.5-count/2)*bay,0,0)
      roof(b,s,bay,i===0,i===count-1)
      for(const sign of [-1,1]){
        const f=b.local(0,0,sign*d/2,sign>0?0:Math.PI)
        boards(f,bay,h,rise,wall,random)
        if(sign>0)entrance(f,s,bay,i)
        else windowPane(f,0,h*.58,1.07,.73,trim)
      }
    }
  }
}
