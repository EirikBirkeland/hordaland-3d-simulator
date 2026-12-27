// Parked at the terminal. Dimensions are in metres, the bonnet faces +Z.
// Width, length, height, belt line, wheelbase, tyre radius, bonnet and boot
// setbacks, windscreen and tailgate rake, paint, window post.
const fleet = [
  [1.94,4.88,1.99,1.035,3.04,.345,.80,.12,.74,.08,0xd2d2c9, .02], // panel van
  [1.86,4.53,1.63,.972,2.78,.361,.98,.36,.96,.59,0x405264,-.08], // crossover
  [1.83,4.71,1.49,.886,2.80,.324,1.26,.28,.80,.30,0xa4a9a8,-.18], // estate
  [1.74,4.02,1.43,.858,2.52,.303,.90,.29,.85,.37,0x813b36,-.12], // hatch
  [1.84,4.64,1.45,.897,2.83,.335,1.11,.71,.91,.73,0x45484d,-.15]  // fastback
]
const rubber=0x212326, trim=0x303338, glass=0x34434c, alloy=0xb0b4b2
const both=[-1,1]

export function cars(v){
  v.parking.slice(0,fleet.length).forEach((slot,i)=>park(v,slot,i))
}

function park(v,{x,y,z,yaw,height},i){
  const [width,length,H,belt,wb,r,hood,tail,rake,back,paint,post]=fleet[i]
  const w=width/2, l=length/2, van=i===0, electric=i===1||i===4
  const g=v.g.local(x,y,z,yaw), mid=g.near(210), close=g.near(90)
  // Derive the slope in each car's own frame, including reversed bays.
  const c=Math.cos(yaw), s=Math.sin(yaw)
  const dx=height?(height(x+c,z-s)-height(x-c,z+s))/2:0
  const dz=height?(height(x+s,z+c)-height(x-s,z-c))/2:0
  const point=(u,h,f)=>[u-dx*h,h+u*dx+f*dz,f-dz*h]
  function box(u,h,f,a,b,d,col,frame=mid){
    frame.box(...point(u,h,f),a,b,d,col,0,-Math.atan(dz),Math.atan(dx))
  }
  function side(X,Y0,Y1,Z0,Z1,col,frame=mid){
    frame.quad(point(X,Y0,Z0),point(X,Y1,Z0),point(X,Y1,Z1),point(X,Y0,Z1),col)
  }
  function end(Z,X0,X1,Y0,Y1,col,frame=mid){
    frame.quad(point(X0,Y0,Z),point(X0,Y1,Z),point(X1,Y1,Z),point(X1,Y0,Z),col)
  }
  const base=.202, shoulder=belt-.097, nose=l-hood, rear=-l+tail
  const roofFront=nose-rake, roofBack=rear+back, roofY=H-.10
  const sillW=.933*w, topW=w*(van?.87:.793), corner=l-.305
  g.shadow(0,.013,0,width+.36,length+.27,.54,0,dx,dz)
  mid.shadow(0,.014,0,width-.03,length-.13,.41,0,dx,dz)
  box(0,base+.012,0,width-.47,.101,length-.26,rubber,g)

  // Tyres sit inside cut-out arches. Inset brake face and swept alloy spokes.
  function wheel(sign,f){
    const axle=r-.008, rimU=sign*(w-.012)
    g.rod(point(sign*(w-.254),axle,f),point(sign*(w-.018),axle,f),r,rubber,16)
    const rim=(radius,theta,offset=0)=>point(rimU+sign*offset,
      axle+radius*Math.cos(theta),f+radius*Math.sin(theta))
    const step=Math.PI/8
    for(let n=0;n<16;n++){
      const a=n*step,b=a+step
      mid.tri(rim(0,0),rim(.66*r,a),rim(.66*r,b),van?0x757979:0x44484a)
      close.quad(rim(.59*r,a,.002),rim(.66*r,a,.002),rim(.66*r,b,.002),rim(.59*r,b,.002),alloy)
    }
    const count=van?8:i===1?6:5
    for(let n=0;n<count;n++){
      const a=n*2*Math.PI/count
      mid.quad(rim(.15*r,a-.45,.009),rim(.64*r,a+.02,.005),
        rim(.64*r,a+.27,.005),rim(.15*r,a+.45,.009),van?0x3c4042:alloy)
    }
    close.rod(rim(0,0,.006),rim(0,0,.023),.052,van?trim:alloy,8)
    const u=sign*(w-.135)
    mid.shadow(u,.012+dx*u+dz*f,f,.39,.47,.68,0,dx,dz)
  }

  for(const sign of both){
    const X=sign*w
    // Wing panel follows each circular opening down to the rocker.
    const opening=r+.049, archHalf=Math.acos((base-r+.008)/opening)
    let edge=-corner
    for(const f of [-wb/2,wb/2]){
      const cut=f-opening*Math.sin(archHalf)
      side(X,base,shoulder,edge,cut,paint,g)
      mid.rod(point(X,base+.024,edge),point(X,base+.024,cut),.024,trim,4)
      let lower=point(X,base,cut), upper=point(X,shoulder,cut)
      for(let k=1;k<=10;k++){
        const a=archHalf*(k/5-1)
        edge=f+opening*Math.sin(a)
        const next=point(X,r-.008+opening*Math.cos(a),edge)
        const top=point(X,shoulder,edge)
        g.quad(lower,upper,top,next,paint)
        close.quad(lower,next,point(X*.76,r-.008+opening*Math.cos(a),edge),
          point(X*.76,r-.008+opening*Math.cos(a-archHalf/5),f+opening*Math.sin(a-archHalf/5)),trim)
        lower=next
        upper=top
      }
      side(X*.76,base,shoulder,cut,edge,rubber,g)
      wheel(sign,f)
    }
    side(X,base,shoulder,edge,corner,paint,g)
    g.quad(point(X,shoulder,-corner),point(X,shoulder,corner),
      point(sign*sillW,belt,nose),point(sign*sillW,belt,rear),paint)

    // Side glazing follows the taper of the roof. Cargo sides stay solid.
    function pane(a,b,u,t,col){
      g.quad(point(sign*sillW,belt,a),point(sign*sillW,belt,b),
        point(sign*topW,roofY,t),point(sign*topW,roofY,u),col)
    }
    const quarter=rear+.18+(van?0:.13)
    const quarterTop=roofBack+.135
    if(van){
      pane(rear,post-.066,roofBack,post-.066,paint)
    }else{
      pane(rear,quarter,roofBack,quarterTop,paint)
      pane(quarter,post-.066,quarterTop,post-.066,0x2d3a42)
    }
    pane(post-.066,post+.065,post-.066,post+.065,rubber)
    pane(post+.065,nose,post+.065,roofFront,glass)
    mid.rod(point(sign*sillW,belt,van?post:quarter),point(sign*sillW,belt,nose),.018,trim,4)
    close.rod(point(sign*topW,roofY,van?post:quarterTop),point(sign*topW,roofY,roofFront),.018,trim,4)
    // Rounded roof rail edge, small rain gutter, door and mirror fittings.
    g.quad(point(sign*topW,roofY,roofBack),point(sign*topW,roofY,roofFront),
      point(sign*(topW-.105),H,roofFront-.10),point(sign*(topW-.105),H,roofBack+.10),paint)
    if(i===1||i===2) mid.rod(point(sign*(topW-.10),H+.012,roofBack+.17),
      point(sign*(topW-.10),H+.012,roofFront-.12),.024,trim)
    const seam=sign*(w+.005)
    side(seam,base+.07,shoulder,post-.007,post+.007,trim,close)
    const jamb=Math.min(nose-.19,wb*.5-opening-.02)
    side(seam,base+.07,shoulder,jamb,jamb+.013,trim,close)
    for(const f of [post+.20,van?post-.17:-wb/2+.46]){
      if(!van||sign>0||f>post) box(seam,shoulder-.068,f,.048,.035,.16,van?trim:alloy,close)
    }
    if(van) side(seam,shoulder-.062,shoulder-.03,rear+.25,post-.42,trim,close)
    const mirrorZ=nose-.22
    mid.rod(point(sign*(w-.11),belt,mirrorZ),point(sign*(w+.08),belt+.094,mirrorZ),.034,trim)
    box(sign*(w+.083),belt+.12,mirrorZ,.18,van?.20:.117,.107,trim)
    end(mirrorZ-.056,sign*(w+.005),sign*(w+.155),belt+.08,belt+.16,0x82939e,close)
  }
  g.quad(point(-topW+.105,H,roofBack+.10),point(topW-.105,H,roofBack+.10),
    point(topW-.105,H,roofFront-.10),point(-topW+.105,H,roofFront-.10),paint)

  // Front and rear fascias use the same rounded plan, with separate tapered
  // headlamps, recessed grille and reflectors. No externally sourced decals.
  for(const dir of both){
    const front=dir===1, lowerZ=front?nose:rear, upperZ=front?roofFront:roofBack
    const glassW=sillW-.09, upperGlassW=topW-.076
    const wind=front?0x455761:van?paint:glass
    g.quad(point(-glassW,belt,lowerZ),point(glassW,belt,lowerZ),
      point(upperGlassW,roofY,upperZ),point(-upperGlassW,roofY,upperZ),wind)
    g.quad(point(-topW,roofY,upperZ),point(topW,roofY,upperZ),
      point(topW-.105,H,upperZ-dir*.10),point(-topW+.105,H,upperZ-dir*.10),paint)
    for(const sign of both){
      g.quad(point(sign*glassW,belt,lowerZ),point(sign*sillW,belt,lowerZ),
        point(sign*topW,roofY,upperZ),point(sign*upperGlassW,roofY,upperZ),paint)
      const xs=[0,.49,.81,.945,1], zs=[0,0,.045,.131,.305]
      const p=(j,h)=>point(sign*w*xs[j],h,dir*(l-zs[j]))
      const lamp=front?0xb2c1c3:0x8e2925
      for(let j=0;j<4;j++){
        const strip=(a,b,col)=>g.quad(p(j,a),p(j+1,a),p(j+1,b),p(j,b),col)
        strip(base,.31,trim)
        strip(.31,shoulder-.142,van?trim:paint)
        strip(shoulder-.142,shoulder-.04,j===0?(front&&!electric?trim:paint):j===3?paint:lamp)
        strip(shoulder-.04,shoulder,paint)
        const q=k=>point(sign*sillW*xs[k],belt,lowerZ)
        g.quad(p(j,shoulder),p(j+1,shoulder),q(j+1),q(j),paint)
        if(j===1||j===2){
          const stripe=(k,h)=>point(sign*(w+.003)*xs[k],h,dir*(l+.005-zs[k]))
          close.quad(stripe(j,shoulder-.07),stripe(j+1,shoulder-.07),
            stripe(j+1,shoulder-.054),stripe(j,shoulder-.054),front?0xdeebec:0xc33b31)
        }
      }
    }
    if(front)end(l+.003,-.421,.421,.323,.432,0x181f24)
    if(van&&!front){
      end(-l-.003,-.007,.007,.31,shoulder,trim)
      close.quad(point(-.007,belt,rear-.005),point(.007,belt,rear-.005),
        point(.007,roofY,roofBack-.005),point(-.007,roofY,roofBack-.005),trim)
      for(const sign of both){
        mid.quad(point(sign*(sillW-.09),belt,rear-.01),point(sign*sillW,belt,rear-.01),
          point(sign*topW,roofY,roofBack-.01),point(sign*(topW-.076),roofY,roofBack-.01),0x8c2e28)
      }
    }
    end(dir*(l+.005),-.276,.276,.431,.563,trim)
    end(dir*(l+.009),-.26,.26,.442,.552,van?0x80a974:0xc5c9c3)
    end(dir*(l+.012),-.26,-.218,.442,.552,0x2d5077,close)
    for(let k=0;k<7;k++){
      const a=-.196+.059*k+(k>1?.024:0)
      end(dir*(l+.012),a,a+.033,.466,.532,0x414646,close)
    }
  }
  v.ctx.blocks.push({x,z,w:width,d:length,bottom:y,top:y+H,yaw})
}
