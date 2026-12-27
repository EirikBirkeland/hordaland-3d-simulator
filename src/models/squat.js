import * as T from '../../vendor/three/three.module.js';

export const ids = ['spiny-squat-lobster', 'rugose-squat-lobster', 'common-rock-barnacle', 'rough-barnacle'];
const { sin, cos, PI, abs, max, min, exp, pow } = Math;
const TAU = PI * 2, both = [-1, 1];
const vec = (x,y,z) => new T.Vector3(x,y,z);
const mix = (a,b,f) => a+(b-a)*f;
const clamp = x => max(0,min(1,x));
const bell = x => exp(-x*x);
const offset = (v,x,y,z) => vec(v.x+x,v.y+y,v.z+z);

export function build(id, detail='high') {
  const kind = ids.indexOf(id);
  if(kind<0) throw new RangeError('Unsupported species '+id);
  // Adult length with abdomen extended, excluding pincers, or shell diameter.
  const size = [.085,.082,.013,.019][kind];
  const master = detail==='master', low = detail==='low', high = detail==='high';
  const fine = master || high;
  const lod = (a,b,c,d) => master ? a : high ? b : low ? d : c;
  const scale = kind<2 ? .001 : size*.5;
  const pos=[], col=[], ind=[], palette=new Map();
  let seed = 73618 + kind;
  function rand() {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  function paint(c) {
    if (!palette.has(c)) palette.set(c,new T.Color(c));
    return palette.get(c);
  }
  function point(p,hue,k=1,hue2=hue,f=0) {
    const a=paint(hue), b=paint(hue2);
    pos.push(p.x*scale,p.y*scale,p.z*scale);
    col.push(clamp(mix(a.r,b.r,f)*k),clamp(mix(a.g,b.g,f)*k),clamp(mix(a.b,b.b,f)*k));
    return pos.length/3-1;
  }
  // Rings and poles share vertices. The rings wind around the direction of travel.
  function join(a,b) {
    const n=max(a.length,b.length);
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      if(a.length>1) ind.push(a[i],a[j],b[i]??b[0]);
      if(b.length>1) ind.push(a[j]??a[0],b[j],b[i]);
    }
  }
  const ring = (n,fn)=>Array.from({length:n},(_,i)=>fn(i*TAU/n,i));
  // Each path node gives a centre, radius, pigment, and optional value multiplier.
  function tube(nodes,n=lod(14,6,4,3),flat=1,texture=null) {
    let old, up=vec(0,1,0);
    const last=nodes.length-1;
    for(let j=0;j<=last;j++) {
      const [p,r,c,k=1]=nodes[j];
      const t=nodes[min(last,j+1)][0].clone().sub(nodes[max(0,j-1)][0]).normalize();
      if(abs(up.dot(t))>.99) up=vec(0,0,1);
      const side=t.clone().cross(up).normalize();
      up=side.clone().cross(t);
      if(!old && r>0) old=[point(p,c,k*.7)];
      const row=r===0 ? [point(p,c,k)] : ring(n,a=>{
        const radial=up.clone().multiplyScalar(cos(a)*flat).addScaledVector(side,sin(a));
        const v=p.clone().addScaledVector(radial,r);
        return texture ? texture(v,a,j,c,k,radial) : point(v,c,k*(.9+.19*radial.y));
      });
      if(old) join(old,row);
      old=row;
      if(j===last && r>0) join(old,[point(p,c,k)]);
    }
  }
  function thorn(p,q,r,c,tip,n=lod(6,4,3,3)) {
    const path=[[p,r,c,.8]];
    if(master && n>3) path.push([p.clone().lerp(q,.46),r*.5,tip,.92]);
    path.push([q,0,tip]);
    tube(path,n);
  }
  function oval(p,rx,ry,rz,c,n=lod(16,7,5,4),m=lod(9,4,3,2),texture=null) {
    let old=[point(offset(p,-rx,0,0),c)];
    for(let j=1;j<m;j++){
      const b=j*PI/m, row=ring(n,a=>{
        const h=cos(a)*sin(b),z=sin(a)*sin(b);
        const v=offset(p,-rx*cos(b),ry*h,rz*z);
        return texture ? texture(v,-cos(b),h,z) : point(v,c,.9+.18*h);
      });
      join(old,row);
      old=row;
    }
    join(old,[point(offset(p,rx,0,0),c)]);
  }

  function lobster(rugose) {
    // Coordinates in mm. The abdominal axis curls down and back under the sternum.
    const shell=rugose ? 0xab452b : 0x84271b, red=rugose ? 0xe78655 : 0xe45919;
    const seam=rugose ? 0x7f3e2b : 0x541c1f, cream=0xfff9e9;
    const stripe=rugose ? 0x853e2a : 0x0f3d99, edge=rugose ? 0xa45b42 : 0x037bf4;
    const tip=rugose ? 0xfff3db : 0xdf8d46, hair=rugose ? 0xe3b689 : 0x7b5431;
    const width=rugose ? 15.7 : 17.6;
    const rows=lod(154,44,12,7), around=lod(80,24,10,6);
    const bands=rugose ? 13 : 10;
    // The two longer blue arcs trace the neck and branchial grooves. Other
    // marks are short dashes along individual growth ridges, often interrupted.
    function azure(t,z) {
      const u=abs(z), bend=.016*cos(10*z)+.008*sin(14*z);
      const neck=.62+.14*u**1.8+.043*cos(6*u)+.01*sin(17*u);
      const arch=.37+.06*sin(4*u)+bend;
      const spread=master ? 37 : high ? 26 : 11;
      const neckWidth=1+.35*cos(11*u)+.22*sin(6*z);
      const shoulder=bell((t-neck)*spread*neckWidth)*clamp(3*u+.37);
      const arc=bell((t-arch)*spread)*clamp(1.2+cos(11*z)+.4*sin(26*z));
      const chip=bell((t-.171-bend)*spread)*clamp(.32+.53*cos(13*z));
      const mask=clamp(.3+.38*cos(37*z+26*t)+.37*sin(19*z-15*t));
      return max(shoulder,arc,chip,.76*mask*bell((t-.87+.057*u)*spread));
    }
    function carapace(t,a) {
      const z=sin(a),h=cos(a),x=mix(-17,17,t);
      const phase=TAU*(t*bands+.21*cos(z*5+t*2)+.14*sin(z*z*11-t*9)+.085*sin(t*16)+.023*cos(27*z));
      const groove=pow(.5+.5*cos(phase),4.6);
      const cervical=bell((t-.62-.14*abs(z)**1.8-.043*cos(6*z))*25);
      const cheek=bell((t-.42)*4.9)*bell((abs(z)-.64)*4.1);
      const cross=1-.16*pow(1-t,8)-.26*pow(t,3.5)-.045*cervical+.042*cheek;
      const ridges=master ? (.19*sin(phase)-.14*groove+.071*sin(2*phase)+.037*sin(41*a+13*t)+.044*cos(49*a-91*t))*clamp(32*(1-t)) : 0;
      const y=20.5+1.4*t+(11*cross+ridges-1.14*cervical+.74*cheek)*Math.sign(h)*pow(abs(h),.87);
      const w=z*(width*cross+.77*ridged(h)*ridges);
      const p=vec(x+(1-2*t)*z*z*.98+1.3*(1-z*z)*t**6,y,w);
      return {p,groove,h,z,cervical,phase};
    }
    function ridged(h) {return clamp((h+.3)*2);}
    let old=[point(vec(-18,20,0),seam)];
    for(let j=0;j<=rows;j++){
      const t=j/rows;
      const row=ring(around,a=>{
        const {p,h,z,groove,cervical,phase}=carapace(t,a);
        const patches=sin(16*z*z+14*t)+sin(7*z*z-38*t)+cos(41*z*z-23*t);
        const f=ridged(h)*(rugose ? groove*.31 : azure(t,z)*(fine ? 1 : .63));
        const k=(.71+.31*h+.062*patches-.16*cervical-.16*groove)*(master ? .81+.37*rand() : 1);
        if(f>.18) return point(p,f>.57 ? edge : stripe,k*(rugose ? 1 : 1.24),shell,1-clamp(1.24*f));
        const freckle=master && rand()<.015;
        return point(p,shell,k,freckle ? cream : red,clamp(.47+.13*patches+.14*h+.078*sin(phase))*(freckle ? .52 : 1));
      });
      join(old,row);
      old=row;
    }
    // Roll the front margin inward around the stalk sockets. A raised, ridged
    // central lobe sits behind the paired antennules below the rostrum.
    const frontRows=lod(16,4,1,1);
    for(let j=1;j<frontRows;j++){
      const t=j/frontRows;
      const row=ring(around,a=>{
        const {p,z,h}=carapace(1,a);
        p.lerp(vec(19.91,22.6,0),t);
        const raised=bell(p.z*.43)*clamp((p.y-18)*.23);
        const bridge=sin(PI*t);
        const socket=bell((abs(p.z)-7.4)*.37)*bell((p.y-26.2)*.42);
        const line=sin(14*t+cos(3*a)+1.39*cos(9*a));
        p.x+=bridge*(.77+raised*1.02-1.13*socket+.21*line);
        const shade=(.74+.14*h+.11*line-.28*socket)*(master ? .75+.51*rand() : 1);
        const fleck=master&&rand()<.036;
        return point(p,shell,shade,fleck ? cream : red,clamp(.42+.15*cos(22*z)+.21*raised));
      });
      join(old,row);
      old=row;
    }
    join(old,[point(vec(19.91,22.6,0),shell)]);
    if(master) {
      // Setae follow the transverse ridges, leaning forward over the grooves.
      for(let j=1;j<bands;j++) for(let k=0;k<94;k++){
        const a=(k+rand())*.031-1.44;
        let t=j/bands;
        for(let i=0;i<3;i++) t+=(j-carapace(t,a).phase/TAU+.18)/bands;
        const p=carapace(t,a).p;
        const l=.35+rand()*.77;
        thorn(offset(p,0,-.14*cos(a),-.14*sin(a)),offset(p,l,.21+rand()*.31,.22*sin(a)),.056,hair,rugose ? 0xd89359 : tip,3);
      }
    }
    // Six overlapping tergites. The last two turn beneath the first four.
    const spine=[[-15,20.4,13.6],[-20,20,13.7],[-24.8,19.4,13.2],[-28.6,17.1,12.2],[-30.4,13.6,11.2],[-29,10,9.6],[-26,7.6,8]];
    if(low) {
      tube(spine.slice(0,5).map(([x,y,r],j)=>[vec(x,y,0),r,j===1 ? red : shell]),6,.63);
    } else {
      function shellNormal(j) {
        const [xa,ya]=spine[max(0,j-1)], [xb,yb]=spine[min(j+1,6)];
        return vec(yb-ya,xa-xb,0).normalize();
      }
      for(let j=0;j<6;j++){
        const [x,y,r]=spine[j], [X,Y,R]=spine[j+1];
        const axis=vec(X-x,Y-y,0).normalize();
        const centre=vec(x,y,0), start=shellNormal(j), end=shellNormal(j+1);
        let prev=[point(centre,seam)];
        const n=lod(44,10,6), m=lod(17,4,2);
        for(let i=0;i<=m;i++){
          const t=i/m, u=t*1.14-.07, lip=sin(PI*t)**.5;
          const out=start.clone().lerp(end,u).normalize();
          const row=ring(n,a=>{
            const z=-sin(a), h=cos(a), rr=mix(r,R,t)*(.91+lip*.11);
            const p=centre.clone().lerp(vec(X,Y,0),u).addScaledVector(axis,(t-.5)*z*z*1.4-1.18*z*z);
            const ledge=bell((t-.78+.039*cos(9*z))*11);
            p.addScaledVector(out,rr*(h*(h>0 ? .69 : .29)-.12*z*z+.012*cos(3*a+12*t)+.038*ledge-.014*bell((t-.55)*17)));
            p.z=z*rr;
            const mark=clamp(.69+.52*cos(13*z+j*2)+.34*sin(21*z-3*j)-.11*j);
            const line=(master ? bell((t-.63+.063*cos(z*6))*9) : i===m-1 ? 1 : 0)*(rugose ? .78 : mark);
            const fleck=master ? .71+.34*rand()+.096*cos(14*z+5*t) : 1;
            const overlap=bell((t-.15)*8);
            return point(p,t===0||i===m ? seam : red,(.77+.22*h)*(.52+.48*lip-.15*overlap)*fleck,line>.55 ? edge : stripe,line);
          });
          join(prev,row);
          prev=row;
        }
        join(prev,[point(vec(X,Y,0),seam)]);
      }
      if(fine) {
        oval(vec(-21,7.1,0),8.7,1.45,4.3,red);
        for(const s of both) for(let i=0;i<2;i++) {
          const a=vec(-27,7.7,s*(3+i*2.6));
          const b=vec(-14-i*2,7.6,s*(5+i*4.8));
          tube([[a,1.7,shell],[a.clone().lerp(b,.63),3.55,red],[b,2.6,tip]],lod(12,5),.29);
          if(master) for(let k=0;k<16;k++) {
            const p=offset(b,0,0,(k/15-.5)*5);
            thorn(p,offset(p,1+rand(),0,s*.4),.07,hair,tip,3);
          }
        }
      }
    }
    // Central rostral blade, with three teeth per side on Galathea. Munida
    // carries a long needle and a separate pair of supraocular spines.
    const blade=t=>vec(12+(rugose ? 23 : 18)*t,28.6+3*t+.5*sin(PI*t),0);
    const rostralWidth=t=>(rugose ? 2.5 : 6.35)*(1-t)**(rugose ? 1.47 : 1.14);
    const bladeRows=lod(23,6,3,3);
    const bladePath=Array.from({length:bladeRows+1},(_,j)=>{
      const t=j/bladeRows;
      return [blade(t),rostralWidth(t),t>.9 ? tip : red];
    });
    tube(bladePath,lod(24,9,5,4),rugose ? .89 : .38,(p,a,i,c,k,radial)=>{
      const keel=max(0,cos(a))**14;
      p.y+=keel*(1-i/bladeRows)*.72;
      const shade=.73+.37*radial.y+.10*keel+(master ? (rand()-.5)*.45 : 0);
      return point(p,c,shade,rugose ? cream : shell,clamp(.24+.27*sin(5*a+i*.7)));
    });
    if(master) for(let j=0;j<(rugose ? 62 : 240);j++){
      const t=.15+.70*rand(), a=(rand()-.5)*2.72, w=rostralWidth(t);
      const p=offset(blade(t),0,(rugose ? .82 : .36)*w*cos(a),w*sin(a));
      thorn(p,offset(p,.25+rand()*1.7,.5+rand(),.66*sin(a)),.081,hair,rand()<.4 ? cream : tip,3);
    }
    for(const s of both){
      const v=(x,y,z)=>vec(x,y,z*s);
      if(rugose) thorn(v(14,28,4),v(27,30.7,5.7),1.25,red,tip);
      else if(!low) for(let j=0;j<3;j++)
        thorn(v(16.8+j*3.2,29.2+j*.36,3.6-.98*j),v(21+j*3,30.6+j*.41,6.1-1.24*j),1.07-.11*j,red,tip);
      if(fine) {
        for(let j=0;j<7;j++) {
          const p=carapace(.115+.126*j,1.25*s).p;
          thorn(offset(p,0,0,-s*.47),offset(p,1.7+rand(),.85,s*(.8+rand())),.71,shell,tip);
        }
        for(let j=0;j<3;j++){
          const p=carapace(.81,(.16+j*.24)*s).p;
          thorn(offset(p,0,-.42,0),offset(p,1.75,j===1 ? 1.38 : .85,s*.35),.63,red,tip);
        }
      }
      const eye=v(19.6,26.5,rugose ? 8.7 : 8.1), e=rugose ? 2.97 : 2.53;
      if(!low) tube([[v(13,23,8),3.5,seam],[v(16.2,25.1,8),3.24,shell],[v(17.6,25.9,8.1),2.97,rugose ? cream : stripe],[eye,e*.82,rugose ? tip : edge]],lod(19,7,4));
      oval(eye,e,.94*e,e,rugose ? 0x1b1013 : 0x41121c,lod(32,10,6,4),lod(19,6,3,2),(p,x,h,z)=>{
        const glint=bell((h-.53)*7)*bell((x-.79)*7)*bell((z-.3*s)*7);
        const iris=bell((x+.17)*3.1);
        const glimmer=.005*rand()+.014*h*h+.028*iris;
        return point(p,rugose ? 0x140f12 : 0x3c121b,.88+.4*iris,0xd2e7f1,clamp(.8*glint+glimmer));
      });
      if(master) {
        // The pigmented corneal margin is broken up by a fringe of short setae.
        const ringEye=[];
        for(let j=0;j<=36;j++) {
          const a=j*TAU/36;
          const p=offset(eye,-.41*e-.26*cos(a),e*.87*cos(a),e*.92*sin(a));
          ringEye.push([p,.28+.05*cos(6*a),rugose ? 0xfedcbd : cos(a)>.16 ? 0x883524 : edge]);
          if(cos(a)>-.27) {
            const q=offset(p,.65+rand(),.75*cos(a),.75*sin(a));
            thorn(p,q,.083,hair,tip,3);
          }
        }
        tube(ringEye,6);
      }
      if(!low) {
        const root=v(15,21,11.4), base=v(23,23,16);
        tube([[root,2.3,seam],[v(17.6,22,12.5),2.58,red],[v(19.1,22,14),2.23,shell],
          [v(21.4,22.6,15),1.74,red],[base,1.25,rugose ? tip : shell]],lod(11,5,3));
        const feeler=[], n=lod(106,13,6);
        for(let j=0;j<=n;j++) {
          const t=j/n;
          feeler.push([v(23+(rugose ? 41 : 77)*t+19*sin(t*2.78)+s*12*t,23+17*sin(t*2.85)+s*4*t,16+(rugose ? 99 : 66)*t+6*s*t),
            (1-.86*t)*lod(.42,.53,.74),rugose ? 0xe0c7b4 : j%7===0 ? 0xab543a : seam]);
        }
        tube(feeler,lod(6,4,3));
      } else {
        tube([[v(14,21,10),1.18,red],[v(45,33,33),.62,shell],[v((rugose ? 71 : 107)+s*12,26,(rugose ? 115 : 82)+6*s),0,tip]],3);
      }
      if(fine) {
        const p=v(25.7,24.1,4);
        tube([[v(14,20,4),2.7,red],[v(18.4,22.6,4),2.39,seam],[v(21,23.5,4.4),1.75,shell],
          [v(22.4,24,4),1.33,red],[p,.88,tip]],lod(12,4));
        for(const f of both) {
          const path=[];
          for(let i=0;i<=lod(28,5);i++){
            const t=i/lod(28,5);
            path.push([offset(p,(18+f*4)*t,(2+f*6)*t+3*sin(PI*t),s*(f+3)*t*t),.45-.39*t,i%4 ? shell : tip]);
          }
          tube(path,lod(6,3));
        }
        // The paired mouthparts overlap beneath the antennules. Dense brushes
        // on their jointed tips arch towards each other across the midline.
        oval(v(17.8,19.8,3.8),2.9,3.65,4.08,shell,lod(16,6),lod(9,4),(p,x,y,z)=>
          point(p,shell,.87+.21*y,red,clamp(.42+.19*sin(8*y+3*z)+.3*rand())));
        tube([[v(16.2,20.9,6.9),2.4,seam],[v(18.9,20.9,8.2),1.96,shell],
          [v(21,21,8.7),1.11,red],[v(22.3,21.8,8.3),.41,tip]],lod(12,4),.89);
        for(let i=0;i<3;i++){
          const elbow=v(18.7+i*.63,15.5-.49*i,3.6+i*1.76);
          const bend=v(21.2+i*1.22,17.6-.51*i,2.68+i*1.52);
          const end=v(21.9+i*1.79,21.2-.76*i,.91+i*.86);
          tube([[v(13,17,4+i),1.76,seam],[elbow,1.68,red],[bend,1.4,shell]],lod(10,4));
          tube([[bend,1.37,red],[bend.clone().lerp(end,.57),1.18,shell],[end,.77,tip]],lod(10,4));
          if(master) for(let j=0;j<57;j++){
            const angle=rand()*TAU;
            const q=bend.clone().lerp(end,rand()**.68);
            const root=offset(q,.66*cos(angle),0,.61*sin(angle));
            thorn(root,offset(root,.94+rand()*1.62,.7+rand(),-s*rand()*1.84),.088,hair,j%3 ? tip : cream,3);
          }
        }
        const elbow=v(-19,14,16);
        tube([[v(-8,14,9),1.4,shell],[elbow,1,red]],lod(8,3));
        tube([[elbow,1,red],[v(-10,18,16),.69,shell],[v(-2,19,14),.37,tip]],lod(8,3));
        if(master) oval(elbow,1.07,1.07,1.07,red,9,5);
      }

      // Stocky merus, narrower wrist and broad propodus carry distinct spine rows.
      function segment(a,b,r,R,role) {
        const hand=role==='palm', arm=role!=='leg', flat=hand ? .61 : arm ? .82 : .91;
        const d=b.clone().sub(a).normalize(), side=d.clone().cross(vec(0,1,0)).normalize();
        const up=side.clone().cross(d);
        const m=lod(hand ? 43 : arm ? 32 : 17,arm ? 8 : 4,arm ? 3 : 2,1);
        const n=lod(hand ? 24 : arm ? 20 : 14,arm ? 8 : 5,arm ? 5 : 3,3);
        const radius=t=>mix(r,R,t)*(.79+.27*pow(max(0,sin(PI*t)),.44)+.08*bell((t-.87)*12))*(master ? 1+.021*sin(42*t) : 1);
        const midline=t=>a.clone().lerp(b,t).addScaledVector(side,s*(hand ? 2.12 : arm ? 1.24 : .51)*sin(PI*t)).addScaledVector(up,(arm?1.01:.42)*sin(PI*t));
        const path=[];
        for(let i=0;i<=m;i++) {
          const t=i/m;
          const c=i===0 ? seam : i===m ? shell : red;
          path.push([midline(t),radius(t),low ? red : c]);
        }
        tube(path,n,flat,(p,theta,i,c,k,radial)=>{
          const t=i/m;
          const pigment=.52+.23*cos(15*t+2*cos(theta))+.17*sin(5*theta-23*t);
          const grain=rand(), shade=.78+.17*radial.y+(grain-.5)*(fine ? .52 : .16);
          if(master) p.addScaledVector(radial,(grain-.5)*(arm ? .37 : .19));
          if(rugose&&!arm&&R<1.6&&t>.58) return point(p,red,shade,cream,clamp((t-.58)*4.3));
          if(i===0||i===m||!fine) return point(p,c,shade);
          if(master && grain>(arm ? .94 : .966)) return point(p,red,shade,cream,rugose ? .41 : .25);
          const coat=arm ? (rugose ? 0xcb775a : 0xb45626) : rugose ? 0xeb8c64 : 0xde6422;
          return point(p,shell,shade,coat,clamp(pigment+.26*grain));
        });
        if(!fine || (!master && !arm)) return;
        const count=master ? (hand ? 10 : arm ? 8 : 5) : (hand ? 7 : 4);
        for(const row of (master ? (arm ? [-1.46,-.61,.39,1.36] : [.2,1.45]) : [-1.36,1.36])) {
          for(let j=0;j<count;j++) {
            const t=(j+.32+.4*rand())/count;
            const theta=row+(rand()-.5)*.33;
            const radial=up.clone().multiplyScalar(cos(theta)*flat).addScaledVector(side,sin(theta));
            const rad=radius(t),l=min(rad*.73,arm ? (rugose ? 1.71 : 2.29) : 1.03)*(.65+.72*rand());
            const p=midline(t).addScaledVector(radial,.89*rad);
            const q=p.clone().addScaledVector(radial,l).addScaledVector(d,l*.86);
            thorn(p,q,l*.27,shell,tip);
          }
        }
        if(master) {
          const count=arm ? (rugose ? 212 : hand ? 925 : 660) : rugose ? 57 : 156;
          for(let j=0;j<count;j++){
            const t=rand(), theta=rand()*TAU;
            const radial=up.clone().multiplyScalar(cos(theta)*flat).addScaledVector(side,sin(theta));
            const rad=radius(t);
            const p=midline(t).addScaledVector(radial,.91*rad);
            const l=(arm&&!rugose ? 3.72 : 1.78)*(.36+rand());
            const tint=rand();
            thorn(p,p.clone().addScaledVector(radial,l).addScaledVector(d,l*(rand()-.44)),.071+.062*rand(),hair,tint>.63 ? 0xf3d6a8 : tint>.21 ? 0xa67d47 : 0x523116,3);
          }
        }
      }
      // The chelipeds spread at the merus, then turn inward at the wrist.
      // One is lifted and slightly open, the other carries a nearly shut claw.
      const arm=(x,y,z)=>v(x+(s<0 ? -.076*x : 0),y+(s<0 ? 4 : 0),z*(s<0 ? 1.11 : 1));
      const a=v(9,16,10), b=rugose ? arm(42,21,37) : arm(29,23,34);
      const c=rugose ? arm(65,15,49) : arm(46,16,43);
      const palm=rugose ? arm(94,14,43) : arm(66,12,32);
      const r=(rugose ? 4.31 : 7.42)*(s===1 ? 1.03 : .95);
      segment(a,b,r*.66,r*.83,'arm');
      segment(b,c,r*.71,r*.8,'wrist');
      segment(c,palm,r*.65,r,'palm');
      if(!low) for(const [joint,rad] of [[b,r*.62],[c,r*.57]]) oval(joint,rad,rad*.86,rad,shell,lod(12,6,4),lod(8,3,2));
      if(fine) {
        // Rounded articulating end covers the origin of the movable finger.
        oval(offset(palm,-.115*r,0,0),.57*r,.57*r,.847*r,shell,lod(18,7),lod(10,3));
        const hinge=offset(palm,.13*r,-.25*r,-s*r*.48);
        oval(hinge,.44*r,.28*r,.38*r,red,lod(12,6),lod(7,3));
        if(master) {
          const socket=offset(palm,.08*r,.29*r,-s*r*.43);
          oval(socket,.24*r,.17*r,.23*r,seam,12,6);
          oval(offset(socket,0,.107*r,0),.16*r,.1*r,.15*r,tip,11,5);
        }
      }
      for(const f of both) {
        const finger=[], steps=lod(36,6,3,2);
        const centre=t=>{
          const curve=r*(.343+.065*sin(PI*t)-.105*t-.175*t**7);
          const gap=(s<0 ? (rugose ? 3.21 : 1.61) : .04)*t;
          const slope=rugose ? .34 : .71;
          return offset(palm,(rugose ? 36 : 17.6)*t-1.48+f*t*.51+f*curve*slope, .04*r*f-.88*sin(PI*t)-1.18*t*t,
            s*(f*(curve+gap)-(rugose ? 13 : 15)*t+1.71*sin(PI*t)));
        };
        const girth=t=>r*(.437-.291*t+.013*sin(PI*t)+.043*bell((t-.91)*15)-.112*t**16);
        for(let j=0;j<=steps;j++) {
          const t=j/steps;
          const c=rugose ? (t>.63 ? cream : t>.53 ? tip : t>.39 ? red : t>.3 ? cream : red) : (t>.96 ? 0xe38448 : t>.54 ? 0xb82111 : red);
          finger.push([centre(t),girth(t),c]);
        }
        tube(finger,lod(16,6,4,3),.88,(p,a,i,c,k,radial)=>{
          const t=i/steps;
          const fleck=master ? clamp(.36*sin(28*t+1.8*sin(a*4))+.42*cos(17*t+8*a)) : .12;
          const shade=.9+.15*radial.y+.095*(rand()-.5);
          return point(p,c,shade,t>.77 ? c : shell,fleck);
        });
        if(fine) for(let i=1;i<=lod(14,4);i++) {
          const t=i/(lod(14,4)+1),p=centre(t),l=girth(t);
          const tooth=i%3===0 ? .73 : .43;
          thorn(offset(p,0,0,-s*f*l*.74),offset(p,-.39,-f*.39,-s*f*(l+tooth)),tooth*.61,shell,cream,lod(5,3));
          if(master) {
            if(t<.68) thorn(offset(p,0,0,s*f*l*.83),offset(p,.94,.38,s*f*l*1.39),.31,red,tip);
            for(let k=0;k<(rugose ? 6 : 12);k++){
              const q=offset(p,rand(),.4*l,s*f*l*.5);
              thorn(q,offset(q,rand()*2,rand()*2,s*f*rand()*2.8),.067,hair,tip,3);
            }
          }
        }
      }
      // Three pairs of weight-bearing walking legs, ending on the substrate.
      const feet=[
        [[5,15,10],[12,29,36],[20,22,45],[32,7,49],[36,0,48]],
        [[-2,14,10],[-9,29,38],[-8,21,49],[-3,6,58],[1,0,56]],
        [[-10,14,9],[-30,27,31],[-32,19,40],[-29,6,53],[-28,0,51]]
      ];
      for(let j=0;j<3;j++) {
        const path=feet[j].map(([x,y,z],i)=>v(x+s*i*(j===1 ? 1.26 : .56),y,z*(rugose ? 1.12 : 1)));
        if(low) {
          tube(path.map((p,i)=>[p,[3.55,3.42,2.83,1.76,0][i],i===4 ? tip : red]),3);
          continue;
        }
        const radii=rugose ? [2.42,2.49,1.81,1.28] : [2.76,3.02,2.19,1.39];
        for(let i=0;i<3;i++) {
          segment(path[i],path[i+1],radii[i],radii[i+1],'leg');
          if(fine) oval(path[i+1],radii[i+1]*.83,radii[i+1]*.82,radii[i+1]*.83,shell,lod(10,5),lod(6,2));
        }
        const q=path[3].clone().lerp(path[4],.58);
        q.z+=s*1.1;
        tube([[path[3],1.36,rugose ? cream : red],[q,.85,red],[path[4],0,0x431f19]],lod(8,4,3));
        if(master) for(let k=0;k<6;k++) {
          const a=path[3].clone().lerp(q,.1+.14*k);
          thorn(a,offset(a,0,-1.1,-1.67*s),.32,shell,tip,4);
        }
      }
    }
  }

  function barnacle(rough) {
    // Dimensionless lengths here are radii of the attached shell base.
    // The three plates at the carinal (-X) end are narrower than the rostrum.
    const h=rough ? 1.42 : .756;
    const chalk=rough ? 0xd9d7d1 : 0xd5d1c1, shadow=rough ? 0x76614c : 0x6e6350;
    const stain=rough ? 0x884323 : 0xaf932e, dark=0x301e18;
    const aperture=rough ? .362 : .486, axis=rough ? -.118 : .065;
    const opening=x=>{
      if(rough) return .778*max(0,1-x*x)**.52*(.88+.23*x);
      const u=(x-.095)/(x>.095 ? .905 : 1.095);
      const corner=(Math.hypot(u,.118)-.118)/.889;
      return .857*max(0,1-corner)**.82*(1+.046*sin(8*x));
    };
    const steps=lod(60,16,7,4);
    const n=6*steps;
    const plateAngles=rough ? [-.89,.78,1.84,2.53,3.61,4.37,TAU-.89] : [-.79,.81,1.96,2.62,3.77,4.45,TAU-.79];
    // Plate boundaries lean toward the carina at the aperture.
    function profile(i,t) {
      const k=Math.floor(i/steps), u=(i%steps)/steps;
      const a=mix(plateAngles[k],plateAngles[k+1],u);
      const tooth=sin(a*3+1.1)+.53*sin(a*5+4.4)+.34*cos(a*11+3);
      const A=a+.11*sin(a)*t+.011*sin(9*t)*sin(3*a);
      // Distribute rim vertices along each sloping edge of the opening.
      // A cosine alone would crowd almost all the tips onto the centreline.
      const X=cos(A), S=sin(A), C=Math.sign(X)*(1-(1-abs(X))**.67);
      const fade=clamp(abs(S)*4.7);
      const snap=exp(-min(u,1-u)*(rough ? 30 : 21));
      const shoulder=exp(-u*8.5)*(1-snap);
      const striae=(rough ? [5,4,2,4,2,3] : [5,3,2,3,2,3])[k];
      const frequency=master ? striae : min(striae,steps*.42);
      const phase=TAU*(frequency*u-.5)+.44*sin(16*a+2.3*t)+.31*sin(3*t+12*a);
      // Blunt, rounded rib crests with steeper sides than a simple wave.
      const wave=.5+.5*cos(phase);
      const crest=mix(wave,wave*wave*(3-2*wave),.76-.43*t);
      const fineRibs=master ? sin(44*a+4*t)*sin(62*a-1.5*t) : 0;
      const wear=master ? sin(94*a+3*t)*sin(67*t+4*a)+.36*sin(80*a+31*t) : 0;
      const erosion=master ? .47*sin(34*a+12*t)+.42*cos(8*a+27*t)+.23*sin(69*a-31*t) : 0;
      const layerPhase=TAU*(12*t+.23*tooth+.073*cos(22*a+17*t)+.18*cos(5*a+16*t)+.09*sin(k*3.7));
      const layer=master ? .75*sin(layerPhase)+.25*sin(2*layerPhase) : 0;
      // Basal flutes project onto the substrate. In Semibalanus they split
      // unevenly into blunt fingers and die away just above the attachment.
      const exposed=clamp(.58+.38*sin(3*a+1.9)+.31*sin(6*a+.4));
      const basal=rough ? (.134*crest-.062)*(.76+.31*sin(7*a)+.19*cos(13*a)) :
        (.201*crest-.108-.059*snap)*(.26+exposed);
      const baseRadius=.94-.047*tooth-.032*sin(8*a+1);
      const patina=clamp(.31+.52*erosion-.47*t+.12*wear);
      const rib=(crest-.4)*(rough ? .086 : .016)*(1-.48*patina);
      const texture=(rib+.007*fineRibs+.005*wear+.009*erosion+
        .003*layer-(rough ? .029 : .071)*snap+(rough ? .015 : .067)*shoulder)*(1-.68*t);
      const bias=rough ? .041 : .109;
      const toe=basal*(rough ? (1-t)**1.66 : bell(t*3.76))+.028*sin(PI*t)*cos(12*a);
      const bulge=bias*sin(PI*t)+toe+texture*(1-t*(1-fade))*(rough ? 1-.97*t**6 : 1);
      const bevel=(rough ? .094 : .074)+.016*tooth;
      const dx=C*aperture, dz=Math.sign(S)*opening(C)*aperture;
      const rimRadius=Math.hypot(dx,dz)+bevel;
      // Interpolate radial distance separately from direction so a rib cannot
      // cross the next one on the narrow posterior slope of the aperture.
      const baseAngle=Math.atan2(.932*S,X);
      const rimAngle=Math.atan2(dz,dx);
      const angle=mix(baseAngle,rimAngle,t);
      const radius=mix(baseRadius*Math.hypot(X,.932*S),rimRadius,t)+bulge
        -.025*bell(t*22)+.018*bell((t-.87)*17)*sin(5*a+1);
      const x=radius*cos(angle)+t*axis;
      const z=radius*sin(angle);
      const lip=1-.037*tooth-.029*cos(2*a+1)-.069*X+.019*sin(9*a)
        +(rough ? .3 : 1)*(-.059*snap+.009*wear*fade)+.023*cos(17*a)*(rough ? 1 : .32);
      const y=t*h*(1+(lip-1)*t)+.012*sin(PI*t)*sin(5*a+6*t)+(rough ? .003 : .008)*erosion*t*fade;
      const patch=.32*sin(5*a+9*t)+.24*cos(12*a-24*t)+.22*cos(22*a+20*t)+.15*wear+.19*erosion;
      const wash=rough ? .26*patch+.21*(1-t)-.44*crest : .64+.49*cos(3*a+4*t)-.94*t+.19*tooth;
      const ochre=clamp(wash+.77*patch+.34*patina);
      // Rust-coloured attached growth on a few flutes of the white shell.
      // It follows the surface but is distinct from the pigment of the plates.
      const rust=rough ? max(
        bell((a-1.25-.17*t)*14)*bell((t-.49)*5.2),
        bell((a-1.95+.19*t*t)*16)*bell((t-.62)*6.3),
        bell((a-.33+.28*t)*19)*bell((t-.58)*8.2),
        bell((a-4.56+.08*t)*12)*bell((t-.45)*5.8)
      ) : 0;
      const shade=.86+.055*fineRibs+.072*wear+.045*layer+.165*(crest-.55)+.067*sin(k*5.4)
        -.48*snap-.21*(1-t)**6+.045*tooth-.19*patina+.084*shoulder;
      const p=vec(x,y,z);
      if(rust>0) p.addScaledVector(vec(cos(angle),.33,sin(angle)),.015*rust);
      return {p,C,S,snap,shade,ochre,crest,phase,rust};
    }
    // Clockwise as seen from Y. The edge folds inwards over the upper lip,
    // running down into the hollow behind the four opercular valves.
    const band=fn=>Array.from({length:n},(_,i)=>fn((n-i)%n));
    let old;
    const base=band(i=>profile(i,0));
    const m=lod(103,17,9,4);
    const floor=[point(vec(0,0,0),rough ? chalk : shadow,.56)];
    old=floor;
    if(master) {
      for(const t of [.42,.67,.79,.88,.92,.96,.985]) {
        const row=base.map(({p,crest,phase})=>{
          const q=p.clone().multiplyScalar(t);
          const pore=rough&&t>.90&&t<.98 ? pow(.5+.5*cos(phase*2),2) : 0;
          // Pigment records radial sectors of calcified base, or the membrane.
          const k=.6+.09*crest+.07*rand();
          return point(q,rough ? chalk : shadow,k,0x584733,pore*.84);
        });
        join(old,row);
        old=row;
      }
    }
    for(let j=0;j<=m;j++){
      const t=j/m;
      const row=band(i=>{
        const {p,shade,ochre,snap,rust}=profile(i,t);
        const weather=clamp(ochre*.95+.23*(1-t)**3);
        // Small pits and calcium highlights break up the stone-like growth bands.
        const fleck=master ? rand() : .5;
        const k=shade*(.79+.41*fleck);
        if(rust>.29) return point(p,chalk,k,0x782619,clamp(3.5*(rust-.29)+.13*fleck));
        if(fleck<(rough ? .021 : .043)) return point(p,shadow,k,stain,.43);
        if(weather>.12) return point(p,chalk,k,!rough&&weather>.42&&fleck<.37 ? 0x7f833f : stain,weather);
        return point(p,chalk,k,shadow,clamp(.12+.79*snap+.052*cos(25*t+i)));
      });
      join(old,row);
      old=row;
    }
    const lip=band(i=>profile(i,1));
    const rim=lod(7,3,2,1);
    for(let j=1;j<=rim;j++) {
      const t=j/rim;
      const row=lip.map(({p,C,S,snap,shade})=>{
        const x=axis+C*aperture, z=Math.sign(S)*opening(C)*aperture;
        const y=p.y+h*(.027*sin(PI*t)-.033*t);
        return point(vec(mix(p.x,x,t),y,mix(p.z,z,t)),chalk,.81*shade+.14,dark,snap*.37+.58*t**4);
      });
      join(old,row);
      old=row;
    }
    const inner=lod(12,3,2,1);
    for(let j=1;j<=inner;j++){
      const t=j/inner;
      const row=lip.map(({p,C,S,shade})=>{
        const x=axis+C*aperture*(1+.23*t),z=Math.sign(S)*opening(C)*aperture*(1+.25*t);
        const y=mix(p.y-.033*h,h*.49,t);
        return point(vec(x,y,z),shadow,shade,dark,clamp(.48+t*2.14));
      });
      join(old,row);
      old=row;
    }
    join(old,[point(vec(axis,h*.45,0),dark,.73)]);

    // Tergum and scutum on each side meet at an angled, recessed suture.
    // Sculpt a raised beak on each tergum and offset the central mating edges.
    const boundary=rough ? -.335 : -.251;
    const seam=x=>.038*sin(5*x+.4)*pow(max(0,1-x*x),1.4)+.007*sin(x*12);
    const valveRows=lod(57,11,6,3), across=lod(24,7,3,2);
    const membrane=rough ? 0xc5923e : 0x493123;
    for(const s of both) {
      let last;
      for(let j=0;j<=2*valveRows;j++){
        const tergum=j<valveRows, a=j/valveRows;
        const u=tergum ? a : a-1;
        const span=lod(.982,.971,.908,.86);
        const X=tergum ? mix(-span,boundary,u) : mix(boundary,span,u);
        const row=[];
        for(let k=0;k<=across;k++){
          const t=k/across;
          const x=X+(fine ? .267 : .114)*t*pow(max(0,1-X*X),1.5);
          const w=opening(x);
          const z=s*w*(.018+t*1.044)+seam(x)*(1-t);
          const beak=bell((x-boundary+.144-.23*t)/.2)*bell((t-.198)/.45);
          const notch=bell((X-boundary)*22);
          const ripples=sin(TAU*(u*(tergum ? 5 : 9)-2.46*t+1.92*t*t+.038*sin(11*t)+.058*cos(3*t+12*x)));
          const streak=master ? ripples : 0;
          const h0=(rough ? .793 : .871)-.07*x;
          const relief=.054*sin(PI*t)-.212*t*t+(rough ? (fine ? .199 : .108) : .063)*beak-.073*notch+(rough ? .011 : .004)*streak;
          const margin=k===0 ? -.082 : 0;
          const endFade=rough&&!fine ? clamp(w*2.5) : 1;
          const p=vec(axis+aperture*x,h*(h0+(relief+margin)*endFade),aperture*z);
          const color=rough ? (tergum ? 0x95816f : 0xb7a18a) : (tergum ? 0xbeb6a3 : 0xd6cbb7);
          const g=.68+(rough ? .16 : .065)*streak+(master ? .21*rand() : .1)-.33*notch-.23*t*t;
          if(k===0) row.push(point(p,dark,.63));
          else if(k===1&&master) row.push(point(p,membrane,.85));
          else if(t>.76) row.push(point(p,color,g,dark,clamp((t-.76)*6.2)));
          else row.push(point(p,color,g,shadow,clamp(.21+.15*sin(15*x+9*t)+.56*notch+.082*sin(22*x-17*t))));
        }
        if(last) for(let i=0;i<across;i++){
          const left=s>0 ? last : row, right=s>0 ? row : last;
          ind.push(left[i],left[i+1],right[i],left[i+1],right[i+1],right[i]);
        }
        last=row;
      }
    }
  }

  if(kind<2) lobster(kind===1);
  else barnacle(kind===3);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(ind);
  g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors : true,side : T.DoubleSide,roughness : kind<2 ? .53 : .89});
  const mesh=new T.Mesh(g,mat), group=new T.Group();
  group.name=mesh.name=id;
  group.userData.size=size;
  group.add(mesh);
  return group;
}
