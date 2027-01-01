const parkFixes=[];
// Nygårdsparken. Mapped paths and objects follow OSM, pond surfaces stay
// in the underlying terrain. Reference material from Bergen kommune, NODE
// and Bergens Tidende. Curved roofs and sculpture details are interpreted.
import * as THREE from '../../vendor/three/three.module.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),tau=Math.PI*2;
const color=k=>new THREE.Color(k), radial=(a,r,h=0)=>V(r*Math.cos(a),h,r*Math.sin(a));
function studio(ctx){
    let n=4227;
    const rnd=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
    const batch=(name,opt={},cast=true)=>({p:[],c:[],i:[],uv:[],name,opt,cast});
    const matte=batch('Nygårdsparken · bygningsdetaljer');
    const glass=batch('Glass og metall',{roughness:.23,metalness:.2});
    const water=batch('Basseng',{roughness:.15,metalness:.08,emissive:0x072425},false);
    const c=document.createElement('canvas');c.width=c.height=1024;
    const pen=c.getContext('2d');
    const tex=new THREE.CanvasTexture(c);
    tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=6;
    const paint=batch('Malt og murt',{map:tex,alphaTest:.42});
    function add(b,v,col,u=0,t=0){
        b.p.push(v.x,v.y,v.z);b.c.push(col.r,col.g,col.b);b.uv.push(u,t);
    }
    function face(a,d,e,f,k,b=matte,uv=[0,0,1024,1024]){
        const col=color(k),i=b.p.length/3,[x,y,w,h]=uv;
        add(b,a,col,x/1024,1-(y+h)/1024);add(b,d,col,(x+w)/1024,1-(y+h)/1024);
        add(b,e,col,(x+w)/1024,1-y/1024);
        if(f){add(b,f,col,x/1024,1-y/1024);b.i.push(i,i+2,i+3)}
        b.i.push(i,i+1,i+2);
    }
    const frame=(p,a=0)=>(x,z,h=0)=>p.clone().add(radial(a,x,h)).add(radial(a+tau/4,z));
    const up=(p,y)=>p.clone().add(V(0,y,0));
    function box(p,w,d,h,k,a=0,b=matte){
        const pt=frame(p,a);
        const ring=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,z])=>pt(x*w/2,z*d/2));
        const top=ring.map(v=>up(v,h));
        face(...top,k,b);face(ring[3],ring[2],ring[1],ring[0],k,b);
        for(let i=0;i<4;i++){
            const j=(i+1)%4;face(ring[i],ring[j],top[j],top[i],k,b);
        }
    }
    function rod(p,q,r,k,s=r,m=6,b=matte){
        const axis=q.clone().sub(p).normalize(),u=axis.clone().cross(Math.abs(axis.y)>.92?V(0,0,1):V(0,1,0)).normalize();
        const v=axis.clone().cross(u);
        let l,h;
        for(let j=0;j<=m;j++){
            const a=tau*j/m,n=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
            const l1=p.clone().addScaledVector(n,r),h1=q.clone().addScaledVector(n,s);
            if(j)face(l,l1,h1,h,k,b);
            l=l1;h=h1;
        }
    }
    const post=(p,h,r,k,s=r,m=8,b=matte)=>rod(p,up(p,h),r,k,s,m,b);
    const beam=(p,q,w,h,k,b=matte)=>box(p.clone().lerp(q,.5),Math.hypot(p.x-q.x,p.z-q.z),w,h,k,Math.atan2(q.z-p.z,q.x-p.x),b);
    function panel(p,q,h,uv,tint=0xffffff){
        face(p,q,up(q,h),up(p,h),tint,paint,uv);
    }
    function sign(str,y,h,ink='#faf6e8',bg='#174e68',w=1024){
        if(bg){pen.fillStyle=bg;pen.fillRect(0,y,w,h)}
        pen.fillStyle=ink;pen.textAlign='center';pen.textBaseline='middle';pen.font='bold '+Math.round(h*.75)+'px sans-serif';
        pen.fillText(str,w/2,y+h*.53,w*.945);
        return [1,y+1,w-2,h-2];
    }
    function floor(points,k,b=matte){
        const idx=THREE.ShapeUtils.triangulateShape(points.map(p=>new THREE.Vector2(p.x,p.z)),[]);
        for(const [i,j,l] of idx)face(points[i],points[j],points[l],null,k,b);
    }
    function rail(p,q,h,k=0x7d8385,spacing=1.55){
        const count=Math.ceil(p.distanceTo(q)/spacing);
        for(let i=0;i<=count;i++)post(p.clone().lerp(q,i/count),h,.034,k,.034,4);
        for(const y of [.52*h,h])rod(up(p,y),up(q,y),.034,k,.034,4);
    }
    function finish(...extras){
        for(const b of [matte,glass,water,paint,...extras]){
            if(!b.i.length)continue;
            const g=new THREE.BufferGeometry();
            for(const [key,attr,size] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])
                g.setAttribute(key,new THREE.Float32BufferAttribute(attr,size));
            g.setIndex(b.i);g.computeVertexNormals();
            const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.87,...b.opt}));
            if(b.treeRanges){
                m.onBeforeRender=()=>{};
                const attr=g.index,full=attr.array.slice();
                for(const [rec,start,end] of b.treeRanges){
                    const previous=rec.setHidden;
                    rec.setHidden=on=>{
                        previous?.(on);
                        if(on)attr.array.fill(0,start,end);
                        else attr.array.set(full.subarray(start,end),start);
                        attr.addUpdateRange?.(start,end-start);
                        attr.needsUpdate=true;
                    }
                }
            }
            m.name=b.name;m.castShadow=b.cast;m.receiveShadow=true;m.userData.batched=true;ctx.root.add(m);
        }
    }
    return {rnd,batch,matte,glass,water,paint,pen,face,frame,up,box,rod,post,beam,panel,sign,floor,rail,finish};
}

// Leaf sprays in four independently drawn quadrants. Trunks use mapped
// locations, canopy scale samples the nearest existing crown.
function woodland(ctx,tools,trees,name,limit){
    const {batch,rod,face,rnd}=tools;
    // Leaf fans. Keep the texture stream independent from trunk placement.
    let leafSeed=54021;
    const lf=()=>((leafSeed=(Math.imul(leafSeed,1664525)+1013904223)>>>0)/4294967296);
    const c=document.createElement('canvas');c.width=c.height=1152;
    const pen=c.getContext('2d');
    pen.lineCap='round';
    function stem(x,y,u,v,w,col){
        pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);
        pen.lineWidth=w;pen.strokeStyle=col;pen.stroke();
    }
    // Nine atlas cells, with alternating leaflet pairs and sun-facing margins.
    for(let i=0;i<9;i++){
        pen.save();pen.translate(i%3*384,Math.floor(i/3)*384);
        pen.beginPath();pen.rect(5,5,374,374);pen.clip();
        const evergreen=i>6,bend=(lf()-.5)*45;
        const point=t=>[192+bend*Math.sin(t*2),373-t*328];
        let old=point(0);
        for(let j=1;j<=15;j++){
            const q=point(j/15);
            stem(...old,...q,4.6-j*.26,'#958679');old=q;
        }
        for(let j=0;j<22;j++){
            const f=.06+.037*j,side=j%2?1:-1;
            const [u,v]=point(f);
            const w=side*(evergreen?177-146*f:148-34*f*f)*(.61+.48*lf());
            const h=evergreen?19+41*lf():49+37*lf();
            const shoot=t=>[u+w*t,v-h*t+(evergreen?27:16)*Math.sin(Math.PI*t)];
            let last=[u,v];
            const clusters=evergreen?10:7;
            for(let l=0;l<clusters;l++){
                const t=.08+.92*(l+1)/clusters;
                const q=shoot(t);stem(...last,...q,2.44-1.42*t,'#9f9880');last=q;
                const a=side*(.37+lf()*.81)+(l%2?.6:-.8);
                const dx=Math.sin(a),dy=-Math.cos(a);
                const size=evergreen?27+lf()*26:20+lf()*19;
                const light=49+lf()*23+12*t+7*f;
                stem(...q,q[0]+dx*size,q[1]+dy*size,1.4,'#b9b9a0');
                for(let k=0;k<(evergreen?16:10);k++){
                    const pos=lf(),hand=k%2?1:-1;
                    const A=a+hand*(.59+lf()*.81);
                    const x=q[0]+pos*dx*size,y=q[1]+pos*dy*size;
                    const len=evergreen?6+11*lf():9+lf()*11;
                    const X=Math.sin(A)*len,Y=-Math.cos(A)*len;
                    const W=(evergreen?.106:i<3?.46:i<5?.32:.245)*(.77+.35*lf());
                    const lum=Math.min(96,light+lf()*18-8+6*pos);
                    pen.fillStyle='hsl('+(58+lf()*30)+' 21% '+lum+'%)';
                    pen.beginPath();pen.moveTo(x,y);
                    pen.bezierCurveTo(x+.21*X-W*Y,y+.21*Y+W*X,x+.78*X-W*Y,y+.78*Y+W*X,x+X,y+Y);
                    pen.bezierCurveTo(x+.57*X+W*Y,y+.57*Y-W*X,x+.16*X+W*Y,y+.16*Y-W*X,x,y);
                    pen.fill();
                    if(!evergreen&&k%3===0)stem(x,y,x+.84*X,y+.84*Y,.72,'#f6ffe368');
                }
            }
        }
        pen.restore();
    }
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const leaves=batch(name,{map,roughness:.98,alphaTest:.275,emissive:0x060802});





















    const X=trees.map(t=>t.x),Z=trees.map(t=>t.z),l=Math.min(...X)-7,r=Math.max(...X)+7,t=Math.min(...Z)-7,b=Math.max(...Z)+7;
    const old=[];
    for(let j=0;j<ctx.treeData.length;j+=5){
        const x=ctx.treeData[j],z=ctx.treeData[j+1];
        if(x<l||x>r||z<t||z>b)continue;
        old.push({x,z,h:ctx.treeData[j+3],i:j/5});
    }
    const missing=new Set();
    const specimens=ctx.root.userData.parkTrees=[];
    for(const {x,z,height,conifer} of trees.slice(0,limit)){
        const parts=[tools.parkBark,leaves],starts=parts.map(b=>b.i.length);
        const ground=ctx.ground(x,z);
        let h=height||9+rnd()*4,d=4;
        for(const item of old){
            const dist=Math.hypot(item.x-x,item.z-z);
            if(dist<d&&!height){d=dist;h=THREE.MathUtils.clamp(item.h,6.5,18)}
            if(dist<3.35)missing.add(item.i);
        }
        const width=h*(conifer?.235:.323),p=V(x,ground-.14,z);
        const knot=V(x+.15*rnd(),ground+h*(conifer?.19:.35),z),top=V(x,ground+h*(conifer?.91:.74),z);
        let woodSeed=(Math.imul(Math.round(x*100),73939133)^Math.imul(Math.round(z*100),19349663))>>>0;
        const wRand=()=>((woodSeed=Math.imul(woodSeed,1664525)+1013904223>>>0)/4294967296);
        const courtyard=!!height&&Math.hypot(x+760.91,z+232.63)<.6;
        const angle0=tau*wRand();
        const bark=conifer?0x705344:[0x73675d,0x75685a,0x706759,0x706963,0x665e53][Math.floor(wRand()*5)];
        const radius=courtyard?.057:h*(conifer?.017:.019)*(1+wRand()*.27);
        if(courtyard){
            knot.set(x+.012,Math.max(knot.y,33.66),z-.025);
            top.y=Math.max(top.y,knot.y+1.8);
        }else{
            knot.add(radial(angle0,h*(conifer?.006:.032)*wRand()));
            top.add(radial(angle0+.45,h*(conifer?.012:.052)*wRand()));
        }
        const rootScale=courtyard?.08:radius;
        const shoulder=p.clone().lerp(knot,.54).add(radial(angle0+1.32,radius*.37));
        const levels=[
            [V(x,ground-rootScale-.18,z),radius*1.43, .05,0x65614e],
            [V(x,ground+rootScale*.69,z),radius*1.31,.11,0x77745a],
            [V(x,ground+rootScale*2.37,z),radius,.19,bark],
            [shoulder,radius*.89,.26,bark],
            [knot,radius*.81,.29,bark],
            [knot.clone().lerp(top,.54),radius*.49,.34,bark],
            [top,.012,.37,bark]
        ];
        const strips=8,dirs=Array.from({length:strips},(_,i)=>angle0-i*tau/strips+.126*(wRand()-.5));
        let prior;
        const grainX=Math.floor(wRand()*1024),grainY=Math.floor(wRand()*1024);
        for(let m=0;m<levels.length;m++){
            const [ctr,r,twist,shade]=levels[m];
            const ring=dirs.map((a,i)=>ctr.clone().add(radial(a+twist,r*(1+wRand()*.09+(m<2&&i%2===0?.17:0)))));
            if(m){
                const y0=levels[m-1][0].y;
                const k=color(shade);
                for(let i=0;i<strips;i++){
                    const j=(i+1)%strips;
                    face(prior[i],prior[j],ring[j],ring[i],k.clone().multiplyScalar(.91+.15*wRand()),tools.parkBark,
                        [grainX+i*128,grainY-330*(ctr.y-ground),128,(ctr.y-y0)*330]);
                }
            }
            prior=ring;
        }
        // Root collars follow local terrain, fading into turf before their ends.
        if(!courtyard&&!tools.parkPathCheck(x,z,.38)&&!ctx.road(x,z)){
            for(let i=0;i<4;i++){
                const a=dirs[2*i]+.091, reach=Math.min(1.58,radius*(3.65+1.85*wRand()));
                const off=radial(a+tau/4,radius*(wRand()-.5)*.8);
                const toe=p.clone().add(radial(a,reach)).add(off);
                const mid=p.clone().add(radial(a,reach*.56));
                let skip=false;
                for(const point of [mid,toe]){
                    const {x:u,z:v}=point;
                    point.y=ctx.ground(u,v);
                    if(!Number.isFinite(point.y)||Math.abs(point.y-ground)>.41||tools.parkPathCheck(u,v,.27)||ctx.road(u,v)||ctx.roofAt(u,v))skip=true;
                    if(tools.parkWet.some(poly=>{
                        let hit=false;
                        for(let j=0,k=poly.length-1;j<poly.length;k=j++){
                            const [U,V0]=poly[j],[W,Y]=poly[k];
                            if((V0>v)!==(Y>v)&&u<(W-U)*(v-V0)/(Y-V0)+U)hit=!hit;
                        }
                        return hit;
                    }))skip=true;
                }
                if(skip)continue;
                toe.y-=.052;
                const start=p.clone().add(radial(a,radius*.74,.14+radius*.48));
                const peak=mid.clone().add(V(0,radius*.51,0)),crown=start.clone().add(V(0,radius*1.48,0));
                for(const side of [-1,1]){
                    const foot=start.clone().add(radial(a+side*tau/4,radius*.6,-radius*.48-.13));
                    const lip=mid.clone().add(radial(a+side*tau/4,radius*.37,-.088));
                    face(foot,lip,peak,crown,side<0?0x716d52:0x665e4d,tools.parkBark,[i*210,420,208,220]);
                    face(lip,toe,peak,null,0x615e4e,tools.parkBark,[i*232,630,230,110]);
                }
            }
        }

        ctx.block(x,z,.047*h,.047*h,h*.42);
        const copper=(x+539)**2+(z-109)**2<8 || (x+601)**2+(z-131)**2<8;
        const silvery=(x+639)**2+(z-95)**2<10;
        const family=conifer?3:copper?0:silvery?2:Math.floor(lf()*3);
        const palette=[
            [0x627d40,0x738c45,0x677f49,0x69893f],
            [0x80963d,0x7a9348,0x91a54c,0x819749],
            [0x758e54,0x78904c,0x829757,0x6a8653],
            [0x426953,0x467055,0x476746,0x4a6b4d]
        ];
        const tint=copper?0x805565:silvery?0x9ca980:palette[family][Math.floor(4*lf())];
        const breadth=height ? .66 :.86+.31*lf(),lift=lf()*.24-.12;
        const s=rnd()*tau;
        for(let j=0;j<7;j++){
            const a=j*2.4+s,f=j/7,elbow=knot.clone().lerp(top,f*(conifer?1:.62));
            const span=width*(conifer?1-.87*f:1);
            const tip=conifer?elbow.clone().add(radial(a,span*.57,.02*h)):
                knot.clone().add(radial(a,width*(.72-.41*f*f),(.11+f*.34)*h));
            const joint=elbow.clone().lerp(tip,.55).add(radial(a+.6,.08*width,-.048*h));
            // A common miter ring closes each fork at the change of direction.
            const thick=radius*(conifer?.30:.53)*(1-.56*f)*(.92+.16*wRand());
            function sweep(A,B,C,r0,r1,r2,segments){
                const axis=C.clone().sub(A).normalize();
                const u=axis.clone().cross(Math.abs(axis.y)>.88?V(0,0,1):V(0,1,0)).normalize();
                const v=axis.clone().cross(u);
                const off=tau*wRand();
                let first,second,third;
                for(let k=0;k<=segments;k++){
                    const phi=off+tau*k/segments;
                    const n=u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(v,Math.sin(phi));
                    const start=A.clone().addScaledVector(n,r0);
                    const bend=B.clone().addScaledVector(n,r1);
                    const end=C.clone().addScaledVector(n,r2);
                    if(k){
                        face(first,start,bend,second,bark,tools.parkBark,[125*k,464,125,480]);
                        face(second,bend,end,third,bark,tools.parkBark,[125*k,24,125,440]);
                    }
                    first=start;second=bend;third=end;
                }
            }
            sweep(elbow,joint,tip,thick,thick*.61,.009,4);
            if(j!==5){
                const side=(j%2?1:-1)*(.66+wRand()*.47);
                const split=joint.clone().lerp(elbow,.14+wRand()*.16);
                const bend=split.clone().add(radial(a+side,.152*span,h*(conifer?.002:.064)));
                const end=bend.clone().add(radial(a+side*.76,.18*span,h*(conifer?.015:.086)));
                sweep(split,bend,end,thick*.46,thick*.27,.004,3);
            }
            // Build uneven fans around branch tips. Two sprays per branch
            // dip at the tips, with the remaining four filling the interior.
            const phase=lf()*.81,hueShift=lf()*.2-.1;
            for(let k=0;k<6;k++){
                const q=a+k*2.39996+phase+lf()*.3;
                const angle=conifer?.11+.23*k+.25*f:
                    [-.26,.57,1.03,.22,1.41,.68][k]+lift+.41*f+.17*lf();
                const start=tip.clone().lerp(joint,.06+.53*lf());
                const radius=span*breadth*(.51+lf()*.19);
                const extent=(height ? .68 : 1)*h*(.265+lf()*.102)*(conifer?.83-.39*f:1);
                const u=radial(q+tau/4,radius,(lf()-.5)*radius*.54);
                const v=radial(q,extent*Math.cos(angle),extent*Math.sin(angle));
                const cell=conifer?7+Math.floor(lf()*2):
                    family===0?Math.floor(lf()*3):family===1?2+Math.floor(lf()*3):4+Math.floor(lf()*3);
                const W=1024/3,X=cell%3*W+3,Y=Math.floor(cell/3)*W+3;
                const base=color(tint).multiplyScalar(.81+.46*f+hueShift+.23*lf());
                const end=start.clone().add(v);
                const card=(r,s,u0,u1,lo,hi,light)=>{
                    face(r.clone().sub(u0),r.clone().add(u0),s.clone().add(u1),s.clone().sub(u1),
                        base.clone().multiplyScalar(light),leaves,[X,Y+(1-hi)*(W-6),W-6,(hi-lo)*(W-6)]);
                    const l=leaves.c.length;
                    for(let m=l-12;m<l-6;m++)leaves.c[m]*=.81;
                };
                const U=u.clone().multiplyScalar(.71);
                if(k===0 || k===3){
                    const mid=start.clone().lerp(end,.55);
                    mid.y+=extent*(conifer?.073:.129);
                    const w=u.clone().multiplyScalar(.89);
                    card(start,mid,U,u,0,.55,.9);
                    card(mid,end,u,w,.55,1,1.11);
                }else card(start,end,U,u,0,1,1);
            }










        }
        if(!courtyard){
            const rec={x,z,ground,h,width:width*breadth,tint,seed:woodSeed,conifer,copper,silvery};
            specimens.push(rec);
            parts.forEach((b,n)=>(b.treeRanges??=[]).push([rec,starts[n],b.i.length]));
        }
    }
    for(const i of missing)ctx.replaceTree(i);
    return leaves;
}

function summer(ctx){
    const tools=studio(ctx);
    const extraBatches=[];const upperF=V(-734.95,26.88,-146.03);
    const {batch,pen,face,up,frame,box,rod,post,beam,panel,sign,rail,glass,water,rnd,floor,finish}=tools;
    const green=0x1a4038,bronze=0x34574d,brass=0xbca070,stone=0x9c9485,white=0xe6e5da,wood=0x936744;
    const yAt=p=>ctx.ground(p.x,p.z),M=(p,h=0)=>V(p.x,yAt(p)+h,p.z);
    const ground=(x,z,h=0)=>V(x,ctx.ground(x,z)+h,z);
    const wayMap=new Map(ctx.ways.map(w=>[w.id,w]));
    const path=key=>wayMap.get(key).points.map(([x,z])=>V(x,0,z));
    const block=(p,w,d,h,a=0)=>ctx.block(p.x,p.z,w,d,h,-a);
    const title=sign('NYGÅRDSPARKEN',0,108,'#f4eedb','#1d433a');
    const cafe=sign('KOLLEKTIV',110,105,'#e9eee4','#35413c',648);
    // Gilded rosettes and scrolls in the park's iron parapets.
    pen.strokeStyle=pen.fillStyle='#fcfbec';pen.lineWidth=6;
    for(let j=0;j<7;j++){
        const x=7+j*168;
        if(j<6){
            pen.beginPath();pen.ellipse(x+84,348,80,115,0,0,tau);pen.stroke();
            pen.beginPath();pen.ellipse(x+84,348,42,42,0,0,tau);pen.stroke();
            pen.beginPath();pen.moveTo(x+84,242);pen.lineTo(x+84,460);pen.stroke();
        }
        pen.fillRect(x-4,226,9,247);
    }
    for(const y of [224,269,423,468])pen.fillRect(4,y,1016,6);
    const scroll=[4,221,1016,257];
    // Two weathered boards per bridge segment, drawn in the unused
    // rectangle beside the café lettering. Grain runs across the span.
    const decking=[656,112,364,100];
    pen.fillStyle='#514e42';pen.fillRect(654,110,370,104);
    for(const y of [114,164]){
        pen.fillStyle=y===114?'#ac9980':'#b4a38d';pen.fillRect(655,y,368,46);
        for(let i=0;i<44;i++){
            pen.fillStyle=i%2?'#57412838':'#fffbe62e';
            pen.fillRect(656+i*57%321,y+i*17%46,26+i*13%45,1);
        }
        pen.fillStyle='#f8e7c692';pen.fillRect(655,y,368,2);
        for(const x of [676,1000])for(const offset of [10,35]){
            pen.fillStyle='#645d50';pen.fillRect(x-1,y+offset-3,3,7);
        }
    }
    // The UVs address four square swatches. The fountain samples only the
    // central 228/256 of the flags. Keep kerbs outside that rectangle.
    const gravel=document.createElement('canvas');
    {
        const S=512,kerb=26;
        gravel.width=S*4;gravel.height=S;
        const p=gravel.getContext('2d',{willReadFrequently:true});
        // Retain the original seeded stream position for woodland and park
        // details, using the old tile's random draws as a field of samples.
        const samples=new Float32Array(4*(6500*5+32)+36+234);
        for(let i=0;i<samples.length;i++)samples[i]=rnd();
        let index=0;
        const R=()=>samples[index++%samples.length];
        const line=(a,b,col,w)=>{
            p.strokeStyle=col;p.lineWidth=w;
            p.beginPath();p.moveTo(...a);p.lineTo(...b);p.stroke();
        };
        // Inset split-face granite. Each shared corner is jittered once,
        // then individual blocks lose a different amount at the arrises.
        function block4(pts,type){
            const fine=type===2,edge=type===4;
            const gap=fine?1.1:.86;
            const shape=[];
            for(let j=0;j<4;j++){
                const [x,y]=pts[j],a=pts[(j+3)%4],b=pts[(j+1)%4];
                const u=x+(j===0||j===3?gap:-gap),v=y+(j<2?gap:-gap);
                for(const [X,Y] of [a,b]){
                    const t=(.75+R()*(fine?3.8:2.6))/Math.hypot(X-x,Y-y);
                    shape.push([u+(X-x)*t,v+(Y-y)*t]);
                }
            }
            const light=(edge?58:fine?68:61)+(R()+R()-1)*(fine?9:17);
            p.fillStyle='hsl('+(26+R()*25)+' '+(3+R()*9)+'% '+light+'%)';
            p.beginPath();p.moveTo(...shape[0]);
            for(let k=1;k<8;k++)p.lineTo(...shape[k]);
            p.closePath();p.fill();
            line(shape[1],shape[2],'#fffde450',1.48);
            line(shape[7],shape[0],'#fffcef26',1.23);
            line(shape[5],shape[6],'#39352d48',1.53);
            line(shape[3],shape[4],'#443c383e',1.24);
        }
        for(let strip=0;strip<4;strip++){
            p.save();p.translate(strip*S,0);p.beginPath();p.rect(0,0,S,S);p.clip();
            p.fillStyle=['#c3baa9','#898986','#827b70','#766e63'][strip];
            p.fillRect(0,0,S,S);
            if(strip>1){
                const flags=strip===2,rows=flags?8:22,cols=flags?6:19;
                const step=(S-2*kerb)/cols,dy=S/rows;
                const lattice=Array.from({length:rows},(_,j)=>
                    Array.from({length:cols+1},(_,k)=>[
                        kerb+step*(k+(k===0||k===cols?0:(j%2-.5)*.15+(R()-.5)*(flags ? .67 : .34))),
                        dy*(j+.5+(R()-.5)*(flags ? .58 : .17))]));
                const course=j=>lattice[(j+rows)%rows].map(([x,y])=>[x,y+Math.floor(j/rows)*S]);
                const firstCourseSeed=index;
                for(let j=-1;j<rows;j++){
                    // Last and first half-courses are one row across the wrap.
                    const resume=index;
                    if(j===rows-1)index=firstCourseSeed;
                    const a=course(j),b=course(j+1);
                    for(let k=0;k<cols;k++)block4([a[k],a[k+1],b[k+1],b[k]],strip);
                    if(j===rows-1)index=resume;
                }
            }
            for(const x of [0,S-kerb]){
                p.fillStyle='#716b5c';p.fillRect(x,0,kerb,S);
                const joint=[0];
                for(let k=1;k<16;k++)joint.push(32*k+(R()-.5)*11);
                joint.push(S);
                for(let k=0;k<16;k++){
                    const y=joint[k],h=joint[k+1];
                    block4([[x,y],[x+kerb,y],[x+kerb,h],[x,h]],4);
                }
            }
            p.restore();
        }
        // Periodic value noise along the direction of travel keeps wet patches
        // continuous across tile boundaries. High frequencies supply the grit.
        const field=(x,y,n,seed)=>{
            const u=x*n/S,v=y*n/S,i=u|0,j=v|0;
            const a=u-i,b=v-j,c=seed+i+j*131,d=seed+i+((j+1)%n)*131;
            return ((1-a)*samples[c]+a*samples[c+1])*(1-b)
                +((1-a)*samples[d]+a*samples[d+1])*b-.5;
        };
        const im=p.getImageData(0,0,S*4,S),pixels=im.data;
        for(let strip=0;strip<4;strip++){
            const seed=strip*28000;
            for(let y=0;y<S;y++)for(let x=0;x<S;x++){
                const i=(y*S*4+strip*S+x)*4;
                const distance=Math.min(x,S-1-x);
                const patch=field(x,y,9,seed),grit=field(x,y,157,seed+5000);
                const damp=field(x,y,4,seed+2000);
                const bank=Math.max(0,1-Math.abs(distance-kerb+patch*9)/(14+16*(damp+.5)));
                const stain=bank*(18+patch*23+grit*31);
                const loose=strip===0&&distance>=kerb;
                const fleck=R()-.5;
                const light=patch*17+damp*14+grit*(loose?84:28)
                    +fleck*(loose?51:strip===1?39:29)-stain;
                pixels[i]+=light;
                pixels[i+1]+=light+stain*.1-patch*3;
                pixels[i+2]+=light-stain*.29+patch*5;
            }
        }
        p.putImageData(im,0,0);
        // Embedded angular chips concentrated in the looser gravel shoulders.
        const chips=['#6a605487','#dfd9c6c2','#8d7768a8','#eee9daca','#635f5594','#a99a85ae'];
        for(let i=0;i<5700;i++){
            const x=kerb+3+R()*(S-2*kerb-6),y=R()*S;
            const w=(.45+R()*1.73)*(1+Math.abs(x/S-.5)),h=w*(.46+R()*.53);
            p.fillStyle=chips[Math.floor(R()*chips.length)];
            p.beginPath();p.moveTo(x-w,y);p.lineTo(x-.3*w,y-h);
            p.lineTo(x+w,y-h*.33);p.lineTo(x+.52*w,y+h);p.closePath();p.fill();
            if(w>1.77)line([x-.26*w,y-h],[x+.66*w,y-h*.53],'#fff6d978',.84);
        }
    }
    const tex=new THREE.CanvasTexture(gravel);tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=8;



































    const paths=batch('Parkveier og kantstein',{map:tex},false);
    const ids=[4308689,4310870,4310871,4703277,4703278,4704396,4704397,4711694,4787733,4787838,
        4787839,4805231,4805232,4805385,4805386,4805388,4805389,4805390,4805391,4805395,4805407,
        4805427,4805437,4805443,103842229,107583584,124780828,173578756,194773915,194773916,
        194773917,194773919,194773922,194773923,194773924,194773925,464577202,468794705,482985878,
        482985880,482985881,492338351,492338354,492338355,492338356,500797126,512539905,524600222,
        563656294,721317277,721317278,731892063,1112481232,1112495230,1243305660,1243305661];
    const corridor=[];
    for(const id of ids){
        const pts=path(id);
        const narrow=[482985880,721317277,721317278,524600222,4805232,1243305660].includes(id);
        const d=narrow?.76:([4704396,4787838,4787839,4805391,4805395,194773924].includes(id)?1.89:1.4);
        const surface=wayMap.get(id).tags.surface;
        const strip=surface==='asphalt'?1:surface==='paving_stones'?2:surface==='unhewn_cobblestone'?3:0;
        const shade=surface==='dirt'?0xc6a47e:surface==='concrete'?0xe3eaf1:0xf9f9f6;
        const repeat=1024/(d*2);
        let last=null,dist=0;
        const shift=(i)=>{
            const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)];
            return V(a.z-b.z,0,b.x-a.x).normalize();
        };
        for(let j=1;j<pts.length;j++){
            const a=pts[j-1],b=pts[j],len=a.distanceTo(b);
            const count=Math.ceil(len/1.72);
            const left=shift(j-1),right=shift(j);
            for(let i=j===1?0:1;i<=count;i++){
                const at=a.clone().lerp(b,i/count);
                const v=left.clone().lerp(right,i/count).normalize();
                const across=s=>M(at.clone().addScaledVector(v,s),.099);
                const edge=[across(-d),across(0),across(d)];
                if(last){
                    const len=i===0?0:edge[1].distanceTo(last[1]);
                    for(let k=0;k<2;k++)face(last[k],last[k+1],edge[k+1],edge[k],shade,paths,
                        [strip*256+1+k*127,-(dist+len)*repeat,127,len*repeat]);
                    dist+=len;
                }
                if(i%2===0)corridor.push({at,d});
                last=edge;
            }
        }
    }
    // Nygårdsparken pavilion, board seams and form-tie impressions on soffit and walls.
    const pvConcrete=(()=>{
        const tile=document.createElement('canvas');tile.width=tile.height=512;
        const g=tile.getContext('2d');
        let seed=7230183;
        const noise=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
        g.fillStyle='#f5f3ef';g.fillRect(0,0,512,512);
        for(let j=0;j<420;j++){
            const x=noise()*512,z=noise()*512,r=4+noise()*36;
            const stain=g.createRadialGradient(x,z,0,x,z,r);
            stain.addColorStop(0,'rgba(110,95,73,.044)');stain.addColorStop(1,'rgba(109,106,90,0)');
            g.fillStyle=stain;g.fillRect(x-r,z-r,2*r,2*r)
        }
        for(let j=0;j<17200;j++){
            g.fillStyle=j%4===0?'rgba(94,87,74,.11)':'rgba(255,255,255,.36)';
            g.fillRect(noise()*512,noise()*512,1.1+noise()*1.5,.8+noise()*.6)
        }
        for(let i=0;i<2;i++)for(let j=0;j<4;j++){
            const x=256*i,z=128*j;
            g.fillStyle='rgba(69,64,57,.23)';g.fillRect(x,z,256,.85);g.fillRect(x,z,.85,128);
            g.fillStyle='rgba(255,255,255,.49)';g.fillRect(x,z+1,256,.9);
            for(let u of [18,238])for(let v of [15,113]){
                g.fillStyle='rgba(82,73,63,.38)';
                g.beginPath();g.arc(x+u,z+v,1.03,0,tau);g.fill()
            }
        }
        const texture=new THREE.CanvasTexture(tile);
        texture.colorSpace=THREE.SRGBColorSpace;
        texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;
        const layer=batch('Paviljongen · forskalt betong',{map:texture,roughness:.94});
        extraBatches.push(layer);
        return layer
    })();
    function pvSlab(a,b,c,k){
        face(a,b,c,null,k,pvConcrete);
        // Keep the same physical UV scale across the triangulation and around the eye.
        const offset=pvConcrete.uv.length-6;
        [a,b,c].forEach((v,i)=>{
            pvConcrete.uv[offset+2*i]=(v.x+766.13)/4.88;
            pvConcrete.uv[offset+2*i+1]=(v.z+244.72)/4.88
        })
    }

    const pavilion=7230183;
    ctx.claim(pavilion);
    const ring=ctx.byId.get(pavilion).rings[0].map(([x,z])=>V(x,33.34,z));
    const centre=V(-759.17,0,-220.77);
    for(let j=0;j<ring.length;j++){
        const a=ring[j],b=ring[(j+1)%ring.length];
        const l=up(a,-4.96),r=up(b,-4.96);
        const front=j>=18&&j<=32;
        if(front&&j<29){
            // Pale reflected sky above the transom, shaded green below.
            const u=up(l,2.17),v=up(r,2.17);
            face(l,r,v,u,0xbec4bb); // Upper panes and open serving hatch are in the café batch.

            // Clear service aperture at spans 19 and 20. Neoprene gaskets at the other bay joints.
            const hatch=j===19||j===20;
            if(j!==20){
                const width=j===18||j===19||j===21?.081:.034;
                box(up(l,.08),width,width,4.64,0x404c49,0,glass);
                box(up(l,.08),width+.011,width+.011,1.98,0xb5bab1,0,glass)
            }
            beam(up(l,.09),up(r,.09),.13,.16,0x3d4d48);
            beam(up(a,-.58),up(b,-.58),.119,.056,0x56635f,glass);
            beam(up(a,-.526),up(b,-.526),.127,.4,0xe2e1d7);
            beam(up(a,-.133),up(b,-.133),.148,.038,0x898d84);
            beam(up(a,-2.97),up(b,-2.97),.16,.19,white);
            beam(up(a,-2.783),up(b,-2.783),.168,.039,0x79817d,glass);
            if(!hatch)beam(up(a,-2.738),up(b,-2.738),.086,.019,0xabb2aa,glass);
        } else {
            face(l,r,b,a,0xe1ded4,pvConcrete,[0,0,l.distanceTo(r)*210,1041]);
            beam(up(a,-.18),up(b,-.18),.045,.085,0xaead9f);
            if(j===29){
                const theta=Math.atan2(b.z-a.z,b.x-a.x);
                const edge=frame(l,theta);
                box(edge(.154,.032,.1),.305,.087,4.74,0xdcddd6,theta);
                box(edge(.473,.042,3.16),.084,.047,.168,0x303132,theta);
                for(let u=0;u<3;u++)for(let v=0;v<4;v++)
                    box(edge(.448+.024*u,.068,3.182+.027*v),.012,.005,.012,0xb8b9b0,theta)
            }
        }
        beam(a,b,.14,.14,0x7f8a83);
        beam(up(a,.133),up(b,.133),.156,.03,0xc4c8bf,glass)
    }






    floor(ring,0x929b78);
    // A canopy over the cafe, with an actual circular opening.
    const tree=V(-760.91,33.41,-232.63);
    const holes=[],outer=[];
    for(let j=0;j<64;j++)holes.push(tree.clone().add(radial(j*tau/64,1.14)));
    outer.push(V(-766.13,33.41,-244.72),V(-760.65,33.41,-244.73));
    for(let j=17;j<=33;j++)outer.push(V(ring[j].x,33.41,ring[j].z));
    for(let i=0;i<=24;i++)outer.push(centre.clone().add(radial(.16-1.54*i/24,9.52,33.41)));
    outer.push(V(-766.13,33.41,-230.79));
    const flat=r=>r.map(p=>new THREE.Vector2(p.x,p.z));
    const all=[...outer,...holes];
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(flat(outer),[flat(holes)])){
        pvSlab(all[a],all[b],all[c],0xe2e1d9);
        pvSlab(up(all[c],-.21),up(all[b],-.21),up(all[a],-.21),0xe9e6de)
    }
    // Laminated canopy edge with inset shadow reveal and narrow upper flashing.
    for(let i=0;i<outer.length;i++){
        const a=outer[i],b=outer[(i+1)%outer.length];
        face(a,b,up(b,-.18),up(a,-.18),i%4===0?0xbcc0ba:0xc9cfc9,glass);
        face(up(a,-.18),up(b,-.18),up(b,-.21),up(a,-.21),0x4f5550,glass);
        if(i>=2&&i<18)continue;
        beam(up(a,-.012),up(b,-.012),.074,.037,0xdce0da,glass);
        beam(up(a,-.219),up(b,-.219),.051,.016,0x919892,glass)
    }
    // Polished reveal around the tree, with a continuous underside bead.
    const pvLining=[0x8495a7,0x8999a1,0x495a5b,0x475446,0x647459,0x354443,0x6e817c,
        0x97a3a5,0xb4b9b5,0xc8c2ae,0xb3b2a7,0x757e7d,0x777f83,0x50606a,0x62727d,0x697f94];
    for(let j=0;j<holes.length;j++){
        const a=holes[j],b=holes[(j+1)%holes.length];
        const shade=pvLining[Math.floor(j*pvLining.length/holes.length)];
        face(up(a,.04),up(b,.04),up(b,-.206),up(a,-.206),shade,glass);
        const u=a.clone().sub(tree).normalize(),v=b.clone().sub(tree).normalize();
        for(const h of [.04,-.21]){
            const A=up(a,h),B=up(b,h);
            const C=A.clone().addScaledVector(u,.068),D=B.clone().addScaledVector(v,.068);
            face(A,B,D,C,h>0?0xebebe3:0x566160,glass);
            face(C,D,up(D,h>0?-.04:.015),up(C,h>0?-.04:.015),0x777e78,glass)
        }
    }
    // A slender steel shaft ends at a polished circular bearing plate.
    const pvSteel=[0x6b716c,0x7f8982,0x9ba29a,0xb7b9ae,0xd9dbd4,0x838a83,0x626964,0x464b45,
        0x666f6a,0x73817b,0x9eaaa5,0xadb5ad,0x81887e,0x586059,0x53615d,0x515a55];
    for(const [x,z] of [[-765,-243.6],[-765,-237.3],[-765,-231.9],[-757,-231.3],[-751.3,-228.1],[-749,-222.1]]){
        const p=ground(x,z),pivot=V(x,33.185,z);
        for(let j=0;j<16;j++){
            const u=radial(tau*j/16,1),v=radial(tau*(j+1)/16,1);
            const Q=(o,d,r)=>o.clone().addScaledVector(d,r);
            face(Q(p,u,.064),Q(p,v,.064),Q(pivot,v,.064),Q(pivot,u,.064),pvSteel[j],glass);
            face(pivot,Q(pivot,u,.229),Q(pivot,v,.229),null,0x454f50,glass)
        }
        post(pivot,.023,.229,0xb4bab9,.229,16,glass);
        post(up(pivot,-.216),.215,.071,0xbbc1be,.071,16,glass);
        post(up(pivot,-.225),.017,.079,0x4e5653,.079,16,glass);
        post(p,.11,.091,0x717a77,.072,12,glass)
    }













    for(let j=0;j<3;j++)box(V(-764.75+.39*j,29.29+.139*j,-238.11),6.6-.78*j,11.84,.91,0xc9c2b7);
    panel(V(-766.16,32.66,-241.31),V(-766.16,32.66,-237.67),.59,cafe);
    panel(V(-754.55,32.24,-233.5),V(-751.59,32.24,-231.74),.49,cafe);
    // Fitted serving hatch is aligned to the two central bays below.

    // Terrace seating and lights are assembled with the other exterior furnishings.












    // Raised path edging of the upper water garden. Follow the stored
    // multipart shoreline instead of covering its two islands.
    const upper=[[-813,-296],[-815,-300.6],[-816.8,-305.4],[-819,-311.8],[-820.9,-316.2],[-821.2,-318.4],
        [-821.1,-319.8],[-820.7,-320.5],[-819.9,-321.3],[-819.3,-321.4],[-817.3,-321.1],[-812.5,-318.8],
        [-806.2,-315.4],[-802.4,-313.7],[-800.3,-312.5],[-797,-311.3],[-794.2,-310.9],[-787.8,-310.9],
        [-785.8,-310.6],[-783.3,-308.2],[-781.8,-306.4],[-780.9,-301.3],[-778,-297],[-775.5,-295.5],
        [-772.1,-294.1],[-769,-292.4],[-767.4,-291.3],[-764.9,-289.1],[-763.2,-287],[-763.6,-283],
        [-765.6,-279.8],[-767.6,-277.4],[-768.4,-276.3],[-769.8,-276],[-772.1,-276.3],[-774.3,-277],
        [-776.1,-278],[-779.5,-280.1],[-782.5,-283.5],[-785.6,-287.8],[-788.3,-289.8],[-793.1,-292.1],
        [-797.6,-291.4],[-799.3,-290.6],[-802.7,-287.5],[-803.6,-287.1],[-804.9,-286.7],[-806.1,-287],[-808.7,-289.5]];
    const edge=(pts,y,raised)=>{
        for(let j=0;j<pts.length-1;j++){
            const a=pts[j],b=pts[j+1],n=Math.ceil(a.distanceTo(b)/2.7);
            for(let i=0;i<n;i++){
                const A=a.clone().lerp(b,i/n),B=a.clone().lerp(b,(i+1)/n);
                const h=raised?.51:.27;
                A.y=B.y=y-.31;
                beam(A,B,.35,h+.31,0x66635b);
                beam(up(A,h+.31),up(B,h+.31),.48,.097,rnd()<.48?0x938f82:0x9b9484);
                if(raised||j%13<7){
                    const p=up(A,h+.417),q=up(B,h+.417);
                    panel(p,q,.57,scroll,green);
                    rod(up(p,.58),up(q,.58),.026,green,.026,4);
                }
            }
        }
    };
    // Preserve the random stream of the lower garden after replacing the upper curb.
    upper.forEach(([x,z],i)=>{const [X,Z]=upper[(i+1)%upper.length];for(let k=0;k<Math.ceil(Math.hypot(X-x,Z-z)/2.7);k++)rnd();});
    edge(path(24051992),.82,false);
    // Recessed channel iron with curved bands, scrolled feet and crossed leaves.
    // Single bay based on the lower park span, separate from the shore edging.
    const parkIron=(()=>{
        const c=document.createElement('canvas');
        c.width=256;c.height=384;
        const g=c.getContext('2d');
        g.lineCap='round';g.lineJoin='round';
        function forge(d,w){
            const p=new Path2D(d);
            g.lineWidth=w+2;g.strokeStyle='#394b42';g.stroke(p);
            g.lineWidth=w;g.strokeStyle='#b7c4ae';g.stroke(p);
            g.save();g.translate(-.9,-1.1);g.lineWidth=w*.3;g.strokeStyle='#f8f3df';g.stroke(p);g.restore();
        }
        for(const y of [44,70,292,316])forge('M0 '+y+'H256',5);
        for(let i=0;i<2;i++){
            g.save();
            if(i){g.translate(256,0);g.scale(-1,1)}
            forge('M0 3H128 M0 292 Q41 205 128 179 L254 77',5.5);
            forge('M1 292 C9 199 78 138 63 107 C52 83 19 83 19 105 C19 123 42 123 40 109',5);
            forge('M0 43 C14 2 79 -3 83 34 C86 65 51 69 48 48 C45 32 64 29 65 42',5.5);
            forge('M2 316 C4 356 48 371 58 342 C64 320 33 318 34 339',5.5);
            forge('M0 63 C19 79 50 72 64 58 Q88 38 128 45',4);
            forge('M1 292 Q30 246 55 279 C73 301 36 314 34 290',4);
            g.restore();
        }
        g.beginPath();g.arc(128,179,10,0,tau);g.fillStyle='#ddd8b6';g.fill();
        const filigreeMap=new THREE.CanvasTexture(c);
        filigreeMap.colorSpace=THREE.SRGBColorSpace;filigreeMap.anisotropy=4;
        const iron=batch('Nygårdsparken · broslyng',{map:filigreeMap,roughness:.57,metalness:.12,alphaTest:.34});
        extraBatches.push(iron);
        return iron;
    })();
    // Span and collision crown are unchanged. The support arches face outwards.


    for(const id of [103842228,194773912,194773914]){
        const [a,b]=path(id),len=a.distanceTo(b),angle=Math.atan2(b.z-a.z,b.x-a.x);
        const middle=a.clone().lerp(b,.5);
        const y=(ctx.bridge?.(middle.x,middle.z)??(id===103842228?2.02:2.38))+.046;
        const pt=frame(V(middle.x,y,middle.z),angle);
        const arc=(t,s,h=0)=>pt((t-.5)*len,s*1.43,h+.17*Math.sin(Math.PI*t));
        const steel=0x517068, flange=0x37524d, patina=0x84968a;
        const lip=t=>-.29-.93*(2*t-1)**2;
        for(let j=0;j<22;j++){
            const t=j/22,f=(j+1)/22;
            const plank=(t,s)=>arc(t,s*1.527/1.43);
            face(up(plank(t,-1),-.072),up(plank(t,1),-.072),up(plank(f,1),-.072),up(plank(f,-1),-.072),j%2?0x776552:0x706153);
            if(j%2===0)box(pt((t-.5)*len,0,.17*Math.sin(Math.PI*t)-.153),.093,2.99,.082,flange,angle);
            for(const side of [-1,1]){
                const joist=u=>arc(u,side*.66,-.144);
                rod(joist(t),joist(f),.083,0x534a3b,.083,3);
            }
            face(plank(t,-1),plank(t,1),plank(f,1),plank(f,-1),[0xebe8df,0xf8f6ec,0xeae7e4,0xf3f4ef][j%4],tools.paint,decking);
        }
        for(const s of [-1,1]){
            const at=(t,h,out=1.526)=>arc(t,s*out/1.43,h);
            for(let j=0;j<22;j++){
                const t=j/22,f=(j+1)/22,m=(t+f)*.5;
                // End grain of two boards and the shadow line beneath their lip.
                for(const [l,r] of [[t,m],[m,f]]){
                    const p=at(l,0,1.527),q=at(r,0,1.527);
                    face(p,q,up(q,-.074),up(p,-.074),l===t?0x927556:0x846f58);
                    face(p,at(l,0,1.534),at(l,-.074,1.534),up(p,-.074),0x50463a);
                }
                const band=(h1,h2,k,out)=>face(at(t,h1(t),out),at(f,h1(f),out),at(f,h2(f),out),at(t,h2(t),out),k);
                band(()=>-.073,()=>-.148,0x273b37,1.514);
                if(j>=5 && j<17)band(()=>-.147,v=>lip(v)+.105,0x3e514b,1.508);
                band(v=>lip(v)+.12,v=>lip(v)-.058,steel,1.531);
                band(v=>lip(v)+.12,v=>lip(v)-.058,flange,1.37);
                face(at(t,lip(t)+.12,1.531),at(f,lip(f)+.12,1.531),at(f,lip(f)+.12,1.37),at(t,lip(t)+.12,1.37),steel);
                face(at(t,lip(t)-.058,1.531),at(f,lip(f)-.058,1.531),at(f,lip(f)-.058,1.37),at(t,lip(t)-.058,1.37),0x29413d);
                rod(at(t,lip(t)+.116,1.536),at(f,lip(f)+.116,1.536),.024,flange,.024,4);
                rod(at(t,lip(t)-.054,1.541),at(f,lip(f)-.054,1.541),.031,flange,.031,4);
                // Shallow forged rivets in the web.
                for(const v of [m]){
                    const y=lip(v)+.023,dt=.024/len;
                    const head=at(v,y,1.552);
                    const ring=[at(v-dt,y,1.53),at(v,y+.024,1.53),at(v+dt,y,1.53),at(v,y-.024,1.53)];
                    for(let i=0;i<4;i++)face(head,ring[i],ring[(i+1)%4],null,patina);
                }
                rod(at(t,1.11,1.4),at(f,1.11,1.4),.047,flange,.047,6,glass);
                if(j%2===0)panelIron(t,(j+2)/22,1.4);
            }
            function panelIron(l,r,d){
                face(at(l,.005,d),at(r,.005,d),at(r,1.112,d),at(l,1.112,d),0x455f55,parkIron,[1,1,1022,1022]);
            }
            for(let j=0;j<=11;j++){
                const t=j/11;
                box(at(t,-.13,1.4),.042,.051,1.267,flange,angle);
                for(const h of [.105,1.027])box(at(t,h,1.4),.078,.084,.052,steel,angle);
            }
            for(const depth of [.19])for(let j=0;j<11;j++)rod(at(j/11,depth,1.4),at((j+1)/11,depth,1.4),.016,flange,.016,4);
            // Triangulated end bays and diamond gusset plates.
            for(const start of [0,1]){
                const T=d=>start?1-d:d;
                const brace=(u,h,v,k)=>rod(at(T(u),h,1.534),at(T(v),k,1.534),.048,steel,.048,4);
                brace(.005,-.105,.005,lip(.005));
                brace(.005,-.106,.129,lip(.129)+.07);
                brace(.129,lip(.129)+.07,.224,-.11);
                const plate=(d,h)=>at(T(d),h,1.588);
                face(plate(.084,-.396),plate(.13,-.197),plate(.176,-.342),plate(.126,-.548),patina);
                box(at(T(.017),-1.437,1.445),.31,.34,.21,0x878478,angle);
                box(at(T(.017),-1.236,1.445),.28,.23,.19,flange,angle);
            }
        }













        for(const s of [-1,1]){
            const t=s>0?1:0,ext=s>0?b:a,center=pt((t-.5)*len+s*1.98,0);
            const l=M(pt((t-.5)*len+s*2.5,-1.43),.114);
            const r=M(pt((t-.5)*len+s*2.5,1.43),.114);
            face(arc(t,-1),arc(t,1),r,l,stone);
        }
    }
    // Reinstated bronze fountain in the lower park. Stacked basins,
    // statuary, eight smaller scalloped spillways and converging jets.
    function spin(origin,profile,n=28){
        for(let j=1;j<profile.length;j++){
            const [y,r]=profile[j-1],[h,s,k,b]=profile[j];
            post(up(origin,y),h-y,r,k,s,n,b);
        }
    }
    const f=V(-612.91,2.48,72.88),rose=0xb99a83;
    const pavedCircle=(p,r,y)=>{
        // Follow the 2 m terrain grid closely even on the uphill side.
        // Keep one continuous run of paving courses across each half-radius.
        const bands=Math.ceil(r/1.8);
        for(let j=0;j<48;j++){
            const v=(k,l)=>{
                if(!l)return up(p,y);
                const q=M(p.clone().add(radial(tau*k/48,l)),.11);
                // Don't drape the apron into the depression beneath the basin.
                if(p===f && l<=7)q.y=Math.max(q.y,p.y+.10);
                return q;
            };
            const step=2048/bands;
            for(let i=0;i<bands;i++){
                const inner=i*r/bands,outer=(i+1)*r/bands;
                const paving=p===f?[15,i*step,224,step]:[526+(j%4)*57,i*step,57,step];
                const tint=p===f?(i<4?0xd4d1cd:0xf0f0ee):(i<bands*.5?0xe6ded2:j%2?0xf6f1e8:0xfffaf4);

                face(v(j,outer),v(j+1,outer),v(j+1,inner),i?v(j,inner):null,tint,paths,paving);
            }
        }
    };
    pavedCircle(f,14,.02);
    {
        // Pink stone blocks, shallow recessed pointing and two separately rounded rolls.
        const centre=(a,r,h)=>f.clone().add(radial(a,r,h));
        const curb=[
            [-1.08,5.95,0x827268],[.105,5.95,0x897972],[.28,5.95,0xb19888],
            [.303,5.925,0xc9b09b],[.303,5.815,0xc8ad9b],[.318,5.815,0x756154],
            [.335,5.864,0x947868],[.364,5.895,0xa18876],[.414,5.901,rose],
            [.453,5.881,0xc4aa94],[.487,5.837,0xc9ae98],[.492,5.778,0x9c7e6a],
            [.513,5.778,0x705e56],[.529,5.825,0xb49983],[.55,5.843,0xbf9e88],
            [.584,5.838,0xc9af9a],[.61,5.806,0xd3b59f],[.617,5.762,0xdbc1aa],
            [.617,5.435,0xc9b19d],[.59,5.39,0xc5a892],[.42,5.366,0xa98673],
            [.358,5.366,0x756050]
        ];
        const blocks=28, gap=.0033;
        for(let i=0;i<blocks;i++){
            const lo=i*tau/blocks,hi=(i+1)*tau/blocks;
            const angles=[lo,lo+gap,lo+(hi-lo)/3,hi-(hi-lo)/3,hi];
            const light=.96+.045*Math.sin(i*14.35);
            for(let j=1;j<curb.length;j++){
                const [y,r]=curb[j-1],[h,s,k]=curb[j];
                for(let m=1;m<angles.length;m++){
                    const a=angles[m-1],b=angles[m];
                    const tint=color(m===1?0x91877b:k).multiplyScalar(light);
                    face(centre(a,r,y),centre(a,s,h),centre(b,s,h),centre(b,r,y),tint);
                }
            }
        }
        // The water edge tucks into the inner stone reveal.
        spin(f,[[.42,5.38],[.414,.002,0x718b82,water]],112);

        // Octagonal granite die, coved transition and broad ledge supporting the seated figures.
        const plinth=[
            [.25,1.218],[.683,1.218,0x8d766a],[.712,1.205,0xa8917f],
            [.737,1.15,0xbaa18c],[.776,1.106,0xb19885],[.832,1.083,0x9c8579],
            [.898,1.081,0xa88d7f],[.93,1.064,0xc2a894],[.93,.597,0xbd9f8e]
        ];
        for(let i=0;i<8;i++){
            const a=(i-.5)*tau/8,b=a+tau/8;
            for(let j=1;j<plinth.length;j++){
                const [y,r]=plinth[j-1],[h,s,k]=plinth[j];
                face(centre(a,r,y),centre(a,s,h),centre(b,s,h),centre(b,r,y),k);
            }
        }
        // Turned collars with a green edge on worn bronze.
        const black=0x203b36,dark=0x294741,verdigris=0x52776a,lip=0x738e7e;
        spin(f,[[.923,.746],[.972,.746,dark],[.991,.712,verdigris],[1.005,.65,bronze],
            [1.033,.641,black],[1.058,.669,verdigris],[1.089,.658,bronze],
            [1.162,.495,green],[1.268,.413,dark],[1.671,.367,bronze],
            [1.701,.436,verdigris],[1.755,.436,dark],[1.768,.409,lip],
            [1.81,.401,black],[1.938,.539,green],[1.96,.587,bronze],[2.055,.605,dark]],32);
        // Eight broad scallops feather into a slim rolled edge over the lower group.
        const bell=[
            [1.978,.466,black,0],[2.007,.627,green,.027],[2.056,.711,dark,.082],
            [2.102,.828,bronze,.111],[2.186,.935,green,.153],[2.252,1.084,dark,.164],
            [2.324,1.236,bronze,.137],[2.372,1.358,green,.073],[2.392,1.408,verdigris,.028],
            [2.417,1.454,lip,0],[2.454,1.453,bronze,0],[2.467,1.418,verdigris,0],
            [2.462,1.357,dark,0],[2.49,.319,0x385855,0]
        ];
        const flute=(i,row)=>{
            const a=tau*i/64,[y,r,,v]=row;
            const scallop=.5+.5*Math.cos(8*a);
            return centre(a,r+v*(scallop-.5),y-v*scallop);
        };
        for(let i=0;i<64;i++)for(let j=1;j<bell.length;j++){
            face(flute(i,bell[j-1]),flute(i,bell[j]),flute(i+1,bell[j]),flute(i+1,bell[j-1]),bell[j][2]);
        }
        // Narrow upper stem, moulded lower foot and support for the crowning pair.
        spin(f,[[2.452,.372],[2.523,.372,dark],[2.542,.337,verdigris],[2.567,.324,bronze],
            [2.652,.243,green],[2.766,.203,dark],[3.123,.212,bronze],
            [3.16,.252,verdigris],[3.184,.232,black],[3.271,.392,dark],
            [3.333,.586,bronze],[3.367,.644,green],[3.398,.688,verdigris],
            [3.427,.696,lip],[3.44,.65,dark],[3.446,.395,bronze],
            [3.475,.374,green],[3.496,.327,verdigris],[3.499,.001,bronze]],32);
        for(let i=0;i<12;i++){
            const a=i*tau/12;
            rod(centre(a,.243,2.622),centre(a,.216,3.102),.028,0x476c5e,.022,5);
            rod(centre(a,.216,3.102),centre(a,.371,3.267),.022,verdigris,.035,5);
            rod(centre(a,.371,3.267),centre(a,.602,3.357),.035,bronze,.018,5);
        }
    }





    const stat=(origin,H,k)=>{
        const T=(x,z,h)=>origin.clone().add(V(x*H,h*H,z*H));
        for(const s of [-1,1]){
            rod(T(s*.088,0,0),T(s*.064,.038,.51),.064*H,k,.076*H);
            rod(T(s*.118,0,.781),T(s*.196,0,.65+s*.18),.049*H,k,.037*H);
        }
        post(T(0,0,.48),.31*H,.108*H,k,.151*H);
        post(T(0,0,.78),.068*H,.154*H,k,.051*H);
        post(T(0,0,.841),.118*H,.066*H,k,.08*H);
        post(T(0,0,.959),.043*H,.08*H,k,.002);
    };
    // Two figures share the finial. Four seated, draped figures surround the foot.
    const fountainBronzes = (() => {
        const alloy=tools.matte, light=0x52766a, mid=0x395b50, dark=0x223e38;
        // Joined section rings give the small castings continuous normals.
        // The longitudinal axis remains stable as elbows and knees flex.
        function sculpt(p){
            function loft(nodes,k=mid,n=8,vertical=false){
                let offset=-1;
                const pts=nodes.map(([x,z,h])=>p(x,z,h));
                let seed=V(1,0,0);
                for(let i=0;i<pts.length;i++){
                    const axis=vertical?V(0,1,0):pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(i-1,0)]).normalize();
                    if(Math.abs(seed.dot(axis))>.995) seed=V(0,0,1);
                    const e=seed.clone().addScaledVector(axis,-seed.dot(axis)).normalize(),d=axis.clone().cross(e);
                    seed=e;
                    const first=alloy.p.length/3, [,,,r,s=r]=nodes[i];
                    const col=color(k);
                    for(let j=0;j<n;j++){
                        const phase=j*tau/n;
                        const v=pts[i].clone().addScaledVector(e,r*Math.cos(phase)).addScaledVector(d,s*Math.sin(phase));
                        alloy.p.push(v.x,v.y,v.z);alloy.uv.push(0,0);
                        const tint=.94+.09*Math.cos(phase*2+i*.32);
                        alloy.c.push(col.r*tint,col.g*tint,col.b*tint);
                        if(i){
                            const next=(j+1)%n;
                            alloy.i.push(offset+j,offset+next,first+j,offset+next,first+next,first+j);
                        }
                    }
                    offset=first;
                }
            }
            function head(x,z,h,r,turn,tilt){
                const cos=Math.cos(turn),sin=Math.sin(turn);
                function q(u,v,w,a,b=a){return [x+r*(cos*u+sin*(v+w*tilt)),z+r*(cos*(v+w*tilt)-sin*u),h+r*w,a*r,b*r]}
                loft([q(0,0,-1.38,.49),q(0,0,-.67,.45)],mid,7,true);
                loft([q(0,.4,-.87,.05),q(0,.22,-.74,.51,.62),q(0,.08,-.25,.83,.89),q(0,0,.18,.84,.93),q(0,-.13,.65,.73,.78),q(0,-.2,.91,.09)],light,9,true);
                loft([q(0,.87,-.36,.08),q(0,1,-.19,.15,.2),q(0,.85,.14,.09)],mid,5,true);
                loft([q(0,-.43,-.72,.3),q(0,-.4,-.14,.91,.73),q(0,-.18,.41,1,1.02),q(0,-.16,.86,.77,.78),q(0,-.18,1.06,.11)],dark,10,true);
                for(let j=-2;j<=2;j++){
                    const t=.57*j;
                    const u=.83*Math.sin(t), v=.76*Math.cos(t)-.09;
                    loft([q(u,v,.22,.09),q(u,v,.5,.27),q(.78*u,v*.8,.78,.2),q(.4*u,v*.53,.89,.05)],mid,5,true);
                }
            }
            return [loft,head];
        }
        spin(f,[[3.45,.29],[3.54,.33,dark],[3.575,.29,light],[3.66,.27,mid],[3.685,.001,bronze]],24);
        const T=frame(up(f,3.67),-.26);
        const [loft,head]=sculpt(T);
        // Braced left figure, leaning companion, their hands meet above the nearer shoulder.
        for(const s of [-1,1]){
            const reach=s===1;
            const h=reach?.43:.51;
            for(const m of [-1,1]){
                const foot=reach?(m>0?.302:-.004):(m>0?.057:-.24);
                const knee=reach?(m>0?.23:.012):(m>0?.024:-.217);
                const v=reach?.093:-.074;
                loft([[foot,v,.001,.012],[foot,v,.048,.054],[foot,v,.126,.066],[knee,v+.044,.231,.057],[knee,v+.026,.297,.079],[.102*s+.048*m,v,h,.097]],mid,8);
                loft([[foot+.036,v,.032,.012],[foot,v,.041,.052],[foot-.082,v,.029,.042],[foot-.113,v,.016,.007]],light,7);
            }
            const side=reach?.105:-.075;
            loft([[.096*s,side,h-.064,.066],[.104*s,side,h,.133,.105],[.121*s,side,h+.076,.117,.094],[.143*s,side,h+.135,.103,.086],[.19*s,side,h+.235,.13,.098],[.212*s,side,h+.305,.11,.084],[.227*s,side,h+.337,.044]],mid,11,true);
            head(.273*s,side,h+.406,.115,reach?-1.05:.38,reach?.18:-.14);
        }
        for(let s of [-1,1]){
            loft([[.225,.106+.068*s,.714,.07],[.13,.103+.084*s,.787,.06],[.042,.07+.067*s,.841,.046],[-.06,.04+.066*s,.911,.05],[-.127,.007+.058*s,.952,.034],[-.16,-.023+.06*s,.976,.05],[-.187,-.032+.063*s,.982,.012]],light,8);
        }
        loft([[-.19,-.11,.795,.061],[-.105,-.121,.903,.057],[-.042,-.091,1.035,.042],[-.025,-.038,1.148,.049],[-.018,-.02,1.247,.03],[0,0,1.289,.043],[.012,0,1.34,.01]],mid,8);
        loft([[-.23,.002,.8,.058],[-.247,.043,.886,.06],[-.196,.075,.949,.044],[-.124,.071,.995,.035],[-.082,.068,1.02,.043],[-.061,.04,1.028,.01]],mid,7);
        spin(f,[[4.89,.023],[5.026,.032,mid],[5.048,.092,dark],[5.07,.095,light],[5.077,.028,bronze],[5.186,.026,mid],[5.2,.015,dark]],12);
        return a=>{
            const pos=frame(f,a);
            const P=(u,v,h)=>pos(.85+v,u,.93+h);
            const [cast,portrait]=sculpt(P);
            const index=Math.round(8*a/tau);
            if(index%2){
                // Folded scroll between seats, in silhouette behind the falling water.
                cast([[0,-.03,.01,.11],[0,.016,.046,.146],[0,.033,.136,.152],[0,.033,.255,.137],[0,-.083,.36,.075],[0,-.107,.48,.008]],dark,8,true);
                for(let s of [-1,1])cast([[s*.036,.145,.074,.017],[s*.117,.071,.156,.04],[s*.095,.096,.253,.039],[s*.074,.028,.31,.027],[s*.032,.043,.326,.011]],mid,5);
                return;
            }
            const side=index%4===0?1:-1;
            const incline=index===2?.056:index===4?-.045:.008;
            cast([[0,-.064,.003,.129,.167],[0,-.041,.097,.17,.153],[0,-.05,.174,.15,.15],[.02*side,-.04,.254,.112,.104],[.043*side,-.041+incline,.392,.15,.119],[.046*side,-.053+incline,.469,.179,.098],[.056*side,-.043+incline,.516,.067]],mid,10,true);
            portrait(.061*side,-.038+incline,.612,.104,side*(index<4?.65:.23),.15);
            for(let s of [-1,1]){
                const knee=.263+(s===side?.061:0);
                const u=.068*s+.063*side;
                cast([[s*.077,-.065,.107,.116],[s*.081,.085,.111,.107],[u,knee-.066,.142,.087],[u,knee,.103,.082],[u,knee+.04,.001,.068],[u,knee+.059,-.093,.056],[u-.049*side,knee+.091,-.224,.035],[u-.051*side,knee+.155,-.283,.033],[u-.052*side,knee+.198,-.302,.008]],mid,7);
                cast([[s*.128+.038*side,-.042+incline,.451,.068],[s*.168+.04*side,-.02,.405,.055],[s*.17+.054*side,.023,.284,.043],[s*.16+.05*side,.082,.254,.045],[s*.105+.054*side,.171,.245,.032],[u,.213,.224,.04],[u,.26,.202,.014]],light,7);
            }
            // Folded skirt over lap with narrow raised, sweeping creases
            cast([[0,-.11,.143,.14],[.032*side,.054,.149,.175],[.064*side,.191,.17,.168],[.065*side,.267,.14,.148],[.07*side,.329,.046,.135],[.058*side,.353,-.076,.106],[.046*side,.355,-.109,.09]],dark,8);
            for(let k=-2;k<3;k++){
                const x=.048*k;
                cast([[x,-.035,.305,.014],[x+.057*side,.115,.282,.026],[x+.05*side,.265,.228,.018],[x+.06*side,.379,.101,.014],[x+.059*side,.40,-.082,.005]],mid,5);
            }
        };
    })();
    for(let j=0;j<8;j++){
        const a=j*tau/8;
        const at=(r,h)=>f.clone().add(radial(a,r,h));
        fountainBronzes(a);
        // The nozzle is at t=1. The jet widens while rising and breaks up beyond the apex.
        const stream=t=>at(1.12+3.79*t,2.5-1.93*t+8.3*t*(1-t));
        const weir=t=>at(1.39+.28*t,2.46-2.07*t*t);
        let spraySeed=3481+137*j;
        const wet=()=>((spraySeed=Math.imul(spraySeed,1664525)+1013904223>>>0)/4294967296);
        const cross=radial(a+tau*.25,1);
        function tube(curve,n,fall){
            let prev;
            for(let i=0;i<=n;i++){
                const t=i/n,p=curve(t);
                const tangent=curve(t+.0001).sub(curve(t-.0001)).normalize();
                const normal=tangent.clone().cross(cross).normalize();
                const foam=fall?t:Math.max(0,1-1.54*t);
                const radius=fall?.022-.009*t:.0165*Math.sqrt(10.9/Math.hypot(3.79,6.37-16.6*t));
                const width=radius*(1+foam*(wet()*1.54-.57));
                p.addScaledVector(cross,foam*(wet()-.5)*.095).addScaledVector(normal,foam*(wet()-.5)*.056);
                const section=[];
                for(let k=0;k<5;k++){
                    const u=k*tau/5;
                    section.push(p.clone().addScaledVector(cross,Math.cos(u)*width*(fall?1.9:1))
                        .addScaledVector(normal,Math.sin(u)*width));
                }
                if(prev && !(fall && t>.68 && wet()<.17)){
                    for(let k=0;k<5;k++){
                        const l=(k+1)%5;
                        const tint=k===0?0xf1f8ee:k===3?0x85a8a9:wet()<.35+foam*.42?0xdbece6:0xb4cfca;
                        face(prev[k],prev[l],section[l],section[k],tint,water);
                    }
                }
                prev=section;
            }
        }
        tube(stream,42,false);
        tube(weir,15,true);
        // Flakes of spray suspended along the broken portion of the jet.
        for(let k=0;k<21;k++){
            const fall=k>14,t=fall?.22+.77*wet():.025+.55*wet();
            const curve=fall?weir:stream;
            const p=curve(t).add(radial(tau*wet(),.041+.084*wet(),(wet()-.48)*.126));
            const v=curve(t+.002).sub(curve(t)).normalize().multiplyScalar(.022+.057*wet());
            rod(p,p.clone().add(v),.007+.01*wet(),k%3?0xdcece7:0xb5d5cf,.003,3,water);
        }








        post(at(4.91,.4),.14,.092,bronze,.063,6);
        rod(at(4.91,.54),stream(.994),.064,brass,.04,6);
        // Broken radial crests along each outfall and a low irregular, scalloped splash crown.
        const impact=at(1.675,.43);
        const bank=(u,r,y=0)=>impact.clone().add(radial(u,r,y));
        for(let k=0;k<20;k++){
            const u=a+tau*k/20,v=u+tau/20,r=.109+wet()*.04;
            const tip=bank((u+v)*.5,r+.12*wet(),.032+.104*wet());
            face(impact,bank(u,r,.01),tip,bank(v,r,.01),k%3?0xd1e6dc:0xa4c9c2,water);
            if(k%2===0)rod(tip,tip.clone().add(radial(u,.024,.019+wet()*.043)),.012,0xe6f5ef,.003,3,water);
        }
        for(const r of [.233,.371,.558,.746]){
            const steps=16;
            for(let k=0;k<steps;k++){
                if(wet()<.13+r*.53)continue;
                const u=a+tau*k/steps,v=u+tau/steps;
                if(Math.cos((u+v)*.5-a)*r<-.411)continue;
                const w=.012+.019*wet(),h=.004+wet()*.008;
                face(bank(u,r),bank(u,r+w,h),bank(v,r+w,h),bank(v,r),r<.3?0xc6e0d8:0x91b6ad,water);
            }
        }





    }
    block(f,9.17,9.17,.56);
    {
    // Vigeland's Jomfruen og enhjørningen, OSM 4183884542 / basin 721317279.
    const o=V(-734.95,26.88,-146.03), angle=-.697, at=frame(o,angle);
    pavedCircle(o,7.3,.09);
    block(o,3.65,2.4,.41,angle);
    const rim=[[-735.52,-147.27],[-736.17,-146.7],[-736.51,-146.15],[-736.59,-145.68],[-736.54,-145.17],[-736.19,-144.75],[-735.7,-144.45],[-735.25,-144.36],[-734.83,-144.5],[-733.88,-145.13],[-733.39,-145.59],[-733.18,-145.99],[-733.21,-146.46],[-733.53,-147.05],[-733.94,-147.4],[-734.35,-147.55],[-734.92,-147.53]];
    const perimeter=new THREE.CatmullRomCurve3(rim.map(([x,z])=>V(x,o.y,z)),true);
    for(let i=0;i<51;i++){
      const a=perimeter.getPointAt(i/51),b=perimeter.getPointAt((i+1)/51);
      const p=(v,r,h)=>up(o,h).addScaledVector(v.clone().sub(o),r);
      face(up(o,.303),p(a,1,.303),p(b,1,.303),null,0x59645a,water);
      face(p(a,1,-.64),p(b,1,-.64),p(b,1,.365),p(a,1,.365),0x655d51);
      const L=a.distanceTo(b),theta=Math.atan2(b.z-a.z,b.x-a.x);
      box(p(a.clone().lerp(b,.5),1.031,-.27),L*1.02,.18,.68,[0x948a7b,0x998f81,0x958e84,0x80786e][i%4],theta);
    }
    box(at(0,0,.16),1.73,1.015,.452,0x96725a,angle);
    box(at(0,0,.612),1.78,1.05,.082,0x39574e,angle,glass);
    for(const s of [-1,1]){
      box(at(.87*s,0,.32),.04,.39,.175,0x60584a,angle,glass);
      for(let i=-7;i<=7;i++)box(at(.897*s,.023*i,.335),.016,.011,.14,0x2c322c,angle);
      for(let j=-1;j<=1;j+=2){
        const jet=t=>at(s*(1.53-.497*t),j*.13,.366+.31*t*(1-t)-.065*t);
        for(let i=0;i<7;i++)rod(jet(i/7),jet((i+1)/7),.008,0xc3d2c9,.007,4,water);
        for(let i=0;i<10;i++){
          const v=(n,r)=>at(s*1.035+r*Math.cos(tau*n/11),j*.13+r*Math.sin(tau*n/11),.309);
          face(v(i,.096),v(i,.11),v(i+1,.11),v(i+1,.096),0x91a99f,water);
        }
      }
    }
    // Indexed bronze lofts. Local station format x, height, depth, radii.
    const G=glass,pat=0x48736b,lit=0x658780,deep=0x304f4a,wear=0x8c7662;
    const P=(x,y,z)=>at(x,z,.69+y);
    function cast(stations,tint=pat,n=9){
      const C=stations.map(p=>P(...p)), col=color(tint);
      let U;
      C.forEach((q,j)=>{
        const T=C[Math.min(C.length-1,j+1)].clone().sub(C[Math.max(0,j-1)]).normalize();
        if(!U)U=T.clone().cross(Math.abs(T.y)<.86?V(0,1,0):radial(angle+tau/4,1)).normalize();
        U.addScaledVector(T,-U.dot(T)).normalize();
        const W=T.clone().cross(U),start=G.p.length/3;
        const [,,,r,d=r]=stations[j];
        for(let k=0;k<n;k++){
          const a=tau*k/n,v=q.clone().addScaledVector(U,r*Math.cos(a)).addScaledVector(W,d*Math.sin(a));
          const t=.94+.09*Math.cos(7*j+3*k);
          G.p.push(v.x,v.y,v.z);G.c.push(col.r*t,col.g*t,col.b*t);G.uv.push(0,0);
          if(j){
            const A=start+k,B=start+(k+1)%n;
            G.i.push(A-n,B-n,B,A-n,B,A);
          }
        }
        if(!j||j===C.length-1)for(let k=1;k<n-1;k++)G.i.push(start,start+k+(j?0:1),start+k+(j?1:0));
      });
    }
    // Slender arched back, shoulder, lifted neck and long tapered muzzle.
    cast([[-.35,1.07,-.125,.048,.09],[-.29,1.06,-.13,.151,.227],[-.13,1.04,-.13,.199,.277],[.06,1.015,-.13,.183,.236],[.25,1.007,-.135,.16,.193],[.421,1.004,-.134,.199,.224],[.56,.967,-.136,.175,.181],[.63,.949,-.136,.063,.077]],pat,15);
    cast([[-.14,1.02,-.127,.22,.187],[-.16,1.21,-.12,.214,.179],[-.188,1.42,-.10,.163,.14],[-.208,1.63,-.086,.137,.117],[-.259,1.835,-.088,.124,.122],[-.331,1.918,-.086,.116,.122],[-.375,1.953,-.09,.057,.068]],lit,14);
    cast([[-.223,1.857,-.086,.065,.076],[-.335,1.88,-.086,.128,.149],[-.45,1.901,-.085,.119,.125],[-.564,1.935,-.09,.084,.085],[-.726,1.98,-.093,.067,.078],[-.793,1.994,-.093,.046,.055],[-.81,2.005,-.092,.012]],pat,13);
    cast([[-.301,1.963,-.09,.075],[-.217,2.036,-.09,.054],[-.079,2.112,-.087,.033],[.044,2.153,-.081,.018],[.104,2.159,-.079,.003]],wear,10);
    for(const s of [-1,1]){
      const z=-.13+.103*s,u=-.13+.126*s;
      cast([[-.18,1.146,z,.108,.1],[-.165,.96,z,.094,.085],[-.125,.787,z,.064,.066],[-.151,.548,z,.048],[-.15,.491,z,.052],[-.127,.236,u,.032],[-.114,.143,u,.043],[-.147,.088,u,.04],[-.187,.041,u,.051]],pat,10);
      cast([[.436,1.127,z,.124,.09],[.441,.989,z,.174,.111],[.402,.811,z,.142,.096],[.34,.668,z,.079,.069],[.434,.552,z,.061,.055],[.54,.44,u,.05],[.53,.355,u,.04],[.506,.185,u,.034],[.501,.119,u,.046],[.446,.05,u,.043]],pat,11);
      for(const x of [-.165,.466])cast([[x,.104,u,.041],[x-.021,.067,u,.069,.054],[x-.049,.007,u,.086,.058],[x-.049,0,u,.09,.061]],deep,9);
      cast([[-.315,1.953,-.09+s*.085,.045],[-.365,2.04,-.09+s*.136,.039,.024],[-.438,2.129,-.09+s*.166,.004]],lit,8);
      cast([[-.447,1.934,-.086+s*.101,.035],[-.447,1.934,-.086+s*.123,.031],[-.447,1.934,-.086+s*.138,.013]],deep,9);
      cast([[-.773,2.018,-.09+s*.053,.017],[-.752,2.024,-.09+s*.064,.012]],deep,7);
      cast([[-.795,1.977,-.092+s*.048,.005],[-.728,1.948,-.092+s*.064,.007],[-.666,1.935,-.092+s*.066,.002]],deep,5);
    }
    cast([[.56,1.092,-.17,.064],[.627,.994,-.18,.052],[.655,.829,-.185,.04],[.633,.635,-.208,.035],[.602,.562,-.213,.062],[.616,.416,-.221,.005]],deep);
    // Kneeling figure, draped sleeve across the shoulders and braided hair.
    cast([[-.532,.18,.198,.168,.166],[-.518,.424,.202,.177,.153],[-.52,.654,.188,.155,.137],[-.511,.855,.187,.131,.118],[-.491,1.061,.182,.148,.139],[-.469,1.243,.18,.146,.177],[-.454,1.372,.17,.126,.17],[-.433,1.439,.154,.102,.117],[-.345,1.512,.145,.098,.086]],pat,14);
    for(const s of [-1,1]){
      const z=.193+s*.103;
      cast([[-.704,.104,z,.068],[-.57,.13,z,.119,.14],[-.405,.14,z,.135,.146],[-.264,.222,z,.138,.15],[-.306,.316,z,.158],[-.445,.46,z,.148],[-.539,.537,z,.139]],s>0?lit:pat,11);
      cast([[-.773,.088,z,.062],[-.657,.074,z,.084],[-.584,.09,z,.092]],deep);
      for(let j=0;j<5;j++){
        const x=-.693+.088*j;
        cast([[x,.011,z+s*.098,.042],[x+.019,.142,z+s*.112,.051],[x+.046,.255,z+s*.095,.038],[-.451+.03*j,.414,z+s*.1,.01]],j%2?pat:lit,7);
      }
    }
    cast([[-.466,1.312,.265,.112],[-.45,1.296,.341,.108],[-.415,1.153,.367,.091],[-.325,.997,.351,.08],[-.236,.918,.301,.086],[-.1,.966,.21,.085],[.033,1.074,.095,.066],[.091,1.135,.053,.067]],lit,11);
    cast([[-.47,1.344,.059,.094],[-.467,1.171,-.061,.089],[-.424,1.063,-.203,.079],[-.356,1.021,-.332,.074],[-.203,1.088,-.357,.064],[-.109,1.17,-.303,.049]],pat,10);
    cast([[.011,1.066,.106,.084],[.079,1.128,.064,.08],[.102,1.151,.042,.081]],wear,11);
    cast([[.077,1.142,.05,.057],[.148,1.196,-.006,.061,.038],[.206,1.222,-.05,.055,.027]],pat,10);
    for(let k=0;k<4;k++)cast([[.165,1.202+.008*k,.017-.031*k,.018],[.26+.008*k,1.226+.007*k,-.005-.027*k,.017],[.338+.009*k,1.215+.008*k,-.039-.024*k,.009]],lit,7);
    // Inclined face resting on the unicorn's neck.
    cast([[-.341,1.455,.158,.077],[-.272,1.462,.179,.112,.099],[-.218,1.523,.177,.141,.113],[-.218,1.617,.16,.139,.127],[-.249,1.692,.148,.115,.106],[-.281,1.726,.127,.069,.066]],wear,13);
    cast([[-.151,1.558,.237,.026],[-.125,1.489,.25,.023],[-.108,1.477,.257,.011]],wear,8);
    cast([[-.216,1.541,.289,.005],[-.184,1.532,.291,.008],[-.157,1.539,.278,.003]],deep,6);
    cast([[-.181,1.453,.251,.007],[-.155,1.448,.248,.006],[-.139,1.449,.233,.003]],deep,5);
    cast([[-.389,1.573,.14,.102],[-.344,1.675,.144,.145],[-.267,1.732,.132,.145,.125],[-.177,1.713,.119,.12],[-.108,1.666,.104,.058]],deep,12);
    for(let i=0;i<7;i++){
      const d=.019*i;
      cast([[-.114-d*.3,1.572+d*.66,.184,.014],[-.18-d*.32,1.651+d*.63,.254,.019],[-.249,1.663+d*.67,.269,.022],[-.311,1.641+d*.77,.263,.018],[-.386,1.591+d*.8,.22,.023],[-.49,1.542+d*.59,.171,.021],[-.617,1.406+d*.45,.135,.018],[-.651,1.299+d*.21,.138,.005]],i%2?pat:lit,6);
    }
    for(let i=0;i<4;i++){
      const d=.026*i;
      cast([[-.328,1.548,.247+d*.3,.025],[-.351+d,1.456,.264,.024],[-.321+d,1.41,.242,.022],[-.304+d,1.352,.238,.018],[-.275+d,1.308,.224,.013],[-.293+d,1.275,.225,.004]],i%2?deep:lit,6);
    }
    }













    {
    // Nygaardsgutten, Sofus Madsen, 1947. Local z points out to the footpath.
    const O=ground(-772.22,-220.96),a=.53,P=frame(O,a),B=1.218;
    const dark=0x29413f,pat=0x477064,light=0x698f80,black=0x182f2e;
    let seed=19470418;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    box(P(0,0,-.27),.87,.86,.36,0x87857e,a);
    box(P(0,0,.09),.85,.84,.038,0xa7a29a,a);
    box(P(0,0,.128),.65,.65,1.03,0x88878a,a);
    // Lettering incised into grey granite, no separate plaque.
    const c=document.createElement('canvas');c.width=320;c.height=512;
    const g=c.getContext('2d'),data=g.createImageData(320,512);
    for(let i=0;i<data.data.length;i+=4){
       let r=137+52*(random()-random())+(random()<.05?-45:0);
       data.data.set([r,r+1,r+5,255],i);
    }
    g.putImageData(data,0,0);g.textAlign='center';g.textBaseline='middle';
    ['OVE  JOHNSEN','BJØRN  KIELLAND','PAUL  KVAMME','BJØRN  ERIK','RASMUSSEN','','','FALT  FOR  NORGE','1940  -  1945'].forEach((str,i)=>{
       g.font=(i===8?'19':'22')+'px sans-serif';
       g.fillStyle='#b3b0b0';g.fillText(str,160,88+31*i);
       g.fillStyle='#231f22';g.fillText(str,160,86+31*i);
    });
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=6;
    const letters=batch('Nygaardsgutten · minneord',{map:tex,roughness:.96});
    extraBatches.push(letters);
    face(P(-.325,.326,.128),P(.325,.326,.128),P(.325,.326,1.158),P(-.325,.326,1.158),0xffffff,letters);
    box(P(0,0,1.158),.41,.396,.06,pat,a);
    for(let x of [-.145,.068])rod(P(x,.197,1.183),P(x,.203,1.183),.01,black,.01,8);
    // Sections [height, transverse and sagittal radii, transverse and sagittal offsets].
    const M=tools.matte,Q=(x,y,z)=>P(x,z,B+y);
    function loft(rows,k=pat,n=14,tilt=0){
      const origin=M.p.length/3;
      for(let i=0;i<rows.length;i++){
        const [y,w,d,x=0,z=0]=rows[i];
        for(let j=0;j<n;j++){
          const t=tau*j/n,X=w*Math.cos(t),Z=d*Math.sin(t),r=1+.027*(random()-.5);
          const q=Q(x+X*r,y+tilt*X,z+Z*r),col=new THREE.Color(k).multiplyScalar(.72+.49*random());
          M.p.push(q.x,q.y,q.z);M.c.push(col.r,col.g,col.b);M.uv.push(0,0);
          if(i){
            const lo=origin+(i-1)*n+j,hi=origin+(i-1)*n+(j+1)%n;
            M.i.push(lo,lo+n,hi,hi,lo+n,hi+n);
          }
        }
      }
      for(let i=1;i<n-1;i++){
        const last=origin+(rows.length-1)*n;
        M.i.push(origin,origin+i,origin+i+1,last,last+i+1,last+i);
      }
    }
    const line=(u,v,r,col=dark,s=r)=>rod(Q(...u),Q(...v),r,col,s,6);
    const spot=(x,y,z,w,h,d,k)=>loft([[y-h,.18*w,.18*d,x,z],[y-.6*h,.84*w,.84*d,x,z],[y,w,d,x,z],[y+.65*h,.78*w,.78*d,x,z],[y+h,.16*w,.16*d,x,z]],k,8);
    for(const t of [-1,1]){
      // Low shoes with soles, cuffs, pressed creases, knee and ankle folds.
      const x=.061*t;
      loft([[0,.059,.126,x+t*.022,.038],[.018,.061,.126,x+t*.022,.038],[.023,.058,.124,x+t*.022,.038]],dark,14);
      loft([[.021,.06,.124,x+t*.022,.038],[.043,.058,.123,x+t*.021,.038],[.062,.053,.104,x+t*.018,.021],[.078,.05,.073,x,-.006],[.111,.046,.056,x,-.008]],pat,16);
      loft([[.086,.058,.083,x,-.005],[.095,.061,.082,x,-.004],[.12,.058,.08,x,-.009],[.168,.055,.073,x,-.015],[.2,.062,.075,x,-.01],[.226,.058,.073,x,-.01],[.35,.062,.081,.064*t,-.007],[.45,.064,.09,.065*t,.005],[.484,.065,.089,.065*t,.009],[.54,.071,.086,.068*t,.002],[.70,.083,.10,.078*t,-.004],[.875,.088,.117,.08*t,0]],pat,16);
      line([x,.106,.073],[t*.065,.48,.098],.004,light);
      line([t*.065,.48,.098],[t*.08,.835,.112],.004,pat);
    }
    loft([[.783,.18,.128],[.799,.181,.129],[.9,.175,.122],[.97,.168,.115],[1.038,.174,.124],[1.074,.165,.117],[1.17,.167,.112],[1.28,.184,.128],[1.375,.201,.126],[1.407,.211,.111],[1.434,.183,.095],[1.48,.076,.075]],pat,22);
    const cloth=(k,...p)=>face(Q(...p[0]),Q(...p[1]),Q(...p[2]),p[3]?Q(...p[3]):null,k);
    cloth(black,[-.045,1.468,.08],[.049,1.468,.08],[.012,1.287,.142]);
    cloth(dark,[-.083,1.465,.07],[-.149,1.401,.09],[.013,1.221,.139],[.025,1.31,.14]);
    cloth(0x395953,[.086,1.468,.065],[.151,1.398,.094],[.038,1.242,.143],[-.04,1.105,.125]);
    line([-.04,1.105,.125],[-.036,.79,.128],.004,light);
    for(const t of [-1,1]){
      cloth(light,[.064*t,1.49,.05],[.085*t,1.442,.076],[.036*t,1.396,.126],[.006*t,1.456,.109]);
      line([t*.09,1.461,.075],[t*.148,1.397,.095],.005,light);
      for(let h of [1.096,.968])spot(.049*t,h,.119,.011,.012,.009,light);
    }
    line([-.157,1.005,.06],[-.091,1.009,.109],.006,light);
    line([.104,1.165,.106],[.141,1.206,.083],.009,light);
    line([.108,1.206,.106],[.142,1.165,.08],.009,light);
    for(const t of [-1,1]){
      const left=t>0;
      loft([[left?.924:.81,.042,.046,t*.206,left?.088:.015],[left?.963:.88,.047,.049,t*.213,left?.048:.001],[1.039,.05,.052,t*.218,left?.011:-.019],[1.08,.05,.057,t*.218,-.025],[1.104,.045,.055,t*.217,-.026],[1.125,.052,.055,t*.212,-.024],[1.32,.051,.064,t*.201,-.012],[1.396,.054,.066,t*.186,-.01],[1.424,.031,.042,t*.17,-.006]],pat,12);
      line([t*.209,1.085,.028],[t*.251,1.118,.008],.006,light);
    }
    spot(-.207,.768,.022,.034,.071,.041,dark);
    for(let i=0;i<4;i++)line([-.213,.766,i*.017],[-.196,.69+i*.005,i*.014+.021],.009,pat,.006);
    line([-.179,.795,.048],[-.18,.737,.072],.012,light,.008);
    // The left palm cups the foot of an upright drill rifle.
    spot(.207,.911,.123,.044,.036,.069,pat);
    line([.208,.915,.142],[.187,1.359,.089],.031,dark,.021);
    line([.187,1.342,.091],[.171,1.549,.067],.018,pat,.014);
    line([.19,1.385,.115],[.173,1.548,.087],.009,dark);
    for(const h of [1.04,1.24,1.393,1.54]){
      const t=(h-.915)/.634;
      spot(.208-.037*t,h,.142-.075*t,.032-.014*t,.009,.034-.015*t,light);
    }
    for(let i=0;i<4;i++)line([.242,.906,.122+i*.016],[.201,.909+i*.004,.152+i*.014],.009,light,.008);
    // Neck, jaw, cheekbones, recessed eyelids and lips.
    loft([[1.435,.06,.06,0,.012],[1.496,.063,.069,0,.014],[1.579,.056,.07,0,.025]],dark);
    loft([[1.529,.037,.047,.002,.076],[1.549,.059,.073,.002,.057],[1.585,.078,.089,.001,.039],[1.636,.09,.104,0,.026],[1.675,.088,.098,0,.025],[1.711,.089,.105,0,.018],[1.761,.078,.094,0,.012],[1.8,.047,.055,0,.005]],0x364e47,20,-.045);
    for(const t of [-1,1]){
      spot(.086*t,1.615,.006,.017,.034,.022,dark);
      spot(.037*t,1.652,.117,.021,.007,.007,black);
      line([.017*t,1.675,.128],[.056*t,1.67,.104],.008,pat,.005);
      line([.019*t,1.65,.127],[.054*t,1.65,.111],.004,pat,.002);
      line([.001,1.59,.133],[.032*t,1.584,.115],.005,black,.003);
    }
    loft([[1.608,.017,.011,0,.132],[1.618,.016,.017,0,.136],[1.659,.008,.008,0,.121]],pat,10);
    spot(0,1.579,.126,.021,.006,.006,pat);
    // Raised tam with rolled rim, tilted crown and pom.
    loft([[1.702,.094,.105,0,.005],[1.721,.097,.11,0,.006],[1.731,.1,.116,0,.008]],black,18,.19);
    loft([[1.715,.107,.116,-.013,0],[1.741,.134,.141,-.019,.002],[1.763,.137,.146,-.019,.003],[1.794,.104,.109,-.019,.003],[1.817,.046,.06,-.02,-.009]],pat,20,.31);
    spot(-.021,1.831,-.017,.024,.024,.024,dark);
    block(O,.87,.86,3.08,a);
    }








    const pond=V(-796.13,26.8,-300.72);
    {
        // Upper lake aerator. Each continuous jet thins, beads and breaks at its apex.
        let seed=12084;
        const spray=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const point=(a,r,h=0)=>pond.clone().add(radial(a,r,h));
        const shine=[0xc5dedf,0xe3f1e6,0x9bbabd,0xf0f7f5,0xbcd3d5];
        const glint=()=>shine[Math.floor(spray()*shine.length)];
        const bead=(p,r,stretch=1)=>{
            const a=tau*spray(),v=radial(a,r),w=radial(a+1.57,r);
            const o=p.clone().add(v),l=p.clone().sub(v);
            const low=up(p,-r*stretch).add(w),high=up(p,r*stretch).add(w);
            const k=glint();
            face(o,l,low,null,k,water);face(l,o,high,null,k,water);
            face(o,low,high,null,k,water);face(l,high,low,null,k,water);
        };
        // Thin, broken highlights on the windward side of each wave.
        const ripple=(center,r,w,parts,shade)=>{
            const phase=tau*spray();
            const v=(i,d)=>center.clone().add(radial(phase+tau*i/parts,r+d+.018*Math.cos(i*7*tau/parts),.015+.003*Math.sin(i*4*tau/parts)));
            for(let i=0;i<parts;i++){
                if(spray()<.34)continue;
                const width=w*(.36+spray());
                face(v(i,0),v(i,width),v(i+1,width*.6),v(i+1,0),spray()<.15?0xb3c8bd:shade,water);
            }
        };
        for(let j=0;j<16;j++){
            const inner=j>=8, angle=.22+j*tau/8+(inner?.39:0);
            const range=(inner?.78:2.09)+.13*(spray()-.5);
            const peak=(inner?2.96:1.68)+.18*(spray()-.5);
            const arc=t=>point(angle,.077+t*range,4*peak*t*(1-t)+.055*(1-t));
            const radius=t=>.022-.017*t+.002*Math.sin(3*tau*t);
            for(let i=0;i<21;i++){
                const t=i/21,s=(i+1)/21;
                if(i>13&&spray()<.41)continue;
                rod(arc(t),arc(s),radius(t),i<9?0xb5d1d5:glint(),radius(s),3,water);
            }
            for(let i=0;i<37;i++){
                const t=.35+.65*spray();
                const p=arc(t).add(radial(spray()*tau,spray()*.094*t,.1*(spray()-.5)));
                if(p.y>pond.y)bead(p,.006+spray()*.012,1+Math.abs(2*t-1));
            }
            const impact=point(angle,.077+range);
            for(let i=0;i<18;i++){
                const a=tau*spray(),d=spray()*.24;
                bead(impact.clone().add(radial(a,d,.016+(.25-d)*spray()*.47)),.01+.014*spray(),1.16);
            }
            ripple(impact,.135,.036,14,0xb4d4ce);
            ripple(impact,.28,.014,21,0x87aaa5);
        }
        for(let i=0;i<5;i++)ripple(pond,2.6+i*(.18+i*.018),.024-i*.0034,86,i%2?0x6f9287:0x819e99);
    }




    // Five resident swans. Shared vertices around the cross-sections keep the contours soft.
    {
        const swanSites=[
            [-610.85,151.6,1,.14,.02,.02],[-613,151.8,.965,-.39,-.11,.046],
            [-668,104,1.04,-.12,.07,.058],[-575,177,.93,.44,-.16,.012],[-789,-302,1.01,-.32,-.04,.033]
        ];
        const feather=0xf4f2e9,shade=0xc0c6c7,ink=0x211e21;
        for(const [x,z,size,turn,bow,lift] of swanSites){
            const Q=frame(V(x,z>0?.844:26.82,z),.5+2*rnd());
            const P=(u,h,v)=>Q(size*u,size*v,size*h);
            // A longitudinal sweep with elliptical sections. Profile columns are
            // forward, up, lateral, half height, half breadth. Follow curvature on the neck.
            function sweep(profile,N,pt,top,bottom,curve=false,b=tools.matte){
                let prev;
                for(let k=0;k<profile.length;k++){
                    const [u,h,v,r,w]=profile[k],offset=b.p.length/3;
                    const L=profile[Math.max(k-1,0)],R=profile[Math.min(k+1,profile.length-1)];
                    const angle=curve?Math.atan2(R[1]-L[1],R[0]-L[0]):0;
                    for(let j=0;j<N;j++){
                        const a=tau*j/N,y=r*Math.cos(a);
                        const t=pt(u-y*Math.sin(angle),h+y*Math.cos(angle),v+w*Math.sin(a));
                        const tint=color(bottom).lerp(color(top),.5+.5*Math.cos(a));
                        b.p.push(t.x,t.y,t.z);b.c.push(tint.r,tint.g,tint.b);b.uv.push(0,0);
                        if(k){
                            const l=(j+1)%N;
                            b.i.push(prev+j,prev+l,offset+l,prev+j,offset+l,offset+j);
                        }
                    }
                    prev=offset;
                }
            }
            // Upturned tail, broad back, low waterline and rounded breast.
            sweep([[-.588,.201,0,.004,.01],[-.517,.164,0,.043,.078],[-.427,.114,0,.096,.116],
                [-.324,.088,0,.148,.18],[-.197,.081,0,.185,.212],[-.045,.075,0,.202,.231],
                [.082,.078,0,.194,.225],[.192,.085,0,.177,.203],[.281,.096,0,.143,.162],
                [.344,.108,0,.098,.108],[.375,.11,0,.049,.061],[.385,.108,0,.004,.005]],14,P,0xedece6,0xabb8bc);
            for(const sign of [-1,1]){
                const W=(u,h,v)=>P(u,h,sign*v);
                sweep([[-.494,.227+lift,.067,.005,.005],[-.407,.229+lift,.111,.039,.05],
                    [-.335,.226+lift,.142,.074,.069],[-.231,.216+lift,.161,.106,.083],
                    [-.113,.203+lift*.63,.177,.119,.088],[.019,.185+lift*.29,.181,.109,.085],
                    [.119,.156,.175,.082,.065],[.189,.141,.155,.046,.039],[.241,.13,.134,.005,.005]],
                    10,W,feather,shade);
                // Shingled secondary feathers. Raised central vanes catch the skylight.
                for(let j=0;j<6;j++){
                    const u=-.44+j*.054,y=.205+lift-.015*j,v=.108+j*.021;
                    const start=W(u,y,v),edge=W(u+.115,y+.038,v+.035);
                    const ridge=W(u+.113,y+.013,v+.046);
                    const end=W(u+.224,y+.051,v+.028);
                    const low=W(u+.115,y-.012,v+.032);
                    face(start,edge,end,ridge,0xf2f0e9);
                    face(start,ridge,end,low,0xd7dcda);
                }
            }
            const crest=.79+bow,forward=.32-.62*bow;
            const neck=[
                [.19,.115,0,.129,.132],[.238,.179,0,.112,.107],[.249,.232,0,.089,.087],
                [.234,.291,0,.074,.073],[.203,.346+bow*.13,0,.065,.067],
                [.174,.411+bow*.28,0,.058,.058],[.156,.478+bow*.42,0,.054,.053],
                [.157,.546+bow*.59,0,.051,.05],[.173,.618+bow*.72,0,.048,.048],
                [.198,.673+bow*.85,0,.046,.045],[.224,.72+bow*.94,0,.044,.044],
                [forward-.063,crest-.029,0,.044,.043],[forward-.034,crest-.004,0,.045,.045],
                [forward,.004+crest,0,.044,.045],[forward+.032,crest,0,.039,.042]
            ];
            for(let n=0;n<neck.length;n++){
                const t=n/(neck.length-1);
                neck[n][2]=turn*.19*t*t;
                if(n>6&&n<=10)neck[n][0]-=.62*bow*(n-6)/5;
            }
            sweep(neck,12,P,feather,0xd9dbd7,true);
            const H=(u,h,v)=>P(forward+u*Math.cos(turn)-v*Math.sin(turn),crest+h+.37*bow*u,turn*.19+u*Math.sin(turn)+v*Math.cos(turn));
            sweep([[-.031,.006,0,.018,.024],[-.014,.008,0,.043,.042],[.014,.007,0,.058,.052],
                [.045,.001,0,.064,.057],[.076,-.006,0,.059,.054],[.098,-.011,0,.048,.043],
                [.114,-.019,0,.036,.034],[.132,-.024,0,.019,.021]],12,H,0xf7f3e9,0xdad9d1);
            // Mute swan's black basal knob, orange bill with dark nail and tapering eye mask.
            sweep([[.091,-.024,0,.027,.032],[.12,-.029,0,.026,.036],[.141,-.039,0,.019,.033],
                [.176,-.052,0,.015,.029],[.206,-.061,0,.012,.024],[.215,-.065,0,.006,.012]],
                10,H,0xe47732,0x934027);
            sweep([[.201,-.063,0,.01,.013],[.212,-.065,0,.01,.014],[.221,-.068,0,.003,.005]],8,H,ink,0x342625);
            sweep([[.093,.009,0,.009,.014],[.107,.01,0,.021,.029],[.122,.009,0,.024,.028],
                [.134,.004,0,.018,.021],[.141,-.004,0,.005,.007]],8,H,0x343236,ink);
            for(const s of [-1,1]){
                const E=(u,h,v)=>H(u,h,s*v);
                face(E(.058,.007,.057),E(.102,.013,.041),E(.13,-.01,.027),E(.118,-.042,.035),ink);
                face(E(.058,.007,.057),E(.118,-.042,.035),E(.085,-.018,.052),null,ink);
                sweep([[.054,.005,.053,.003,.003],[.061,.005,.055,.009,.006],[.07,.005,.055,.008,.006],
                    [.076,.005,.054,.002,.002]],7,E,0x302722,0x14151a,false,glass);
                face(E(.060,.007,.061),E(.063,.011,.061),E(.065,.006,.061),null,0xf4eee2,glass);
                rod(E(.122,-.041,.033),E(.203,-.067,.022),.0023,ink,.0018,4);
            }
            // Bow wave peeling into a broken V. Muted troughs and narrow highlights
            // lie at the existing local water level and narrow away from the bird.
            for(const s of [-1,1]){
                for(let arc=0;arc<3;arc++){
                    const point=(t,d)=>P(.417-.18*arc-t*(1.63-.17*arc),
                        .005+arc*.0015,s*(.021+.236*Math.sqrt(t*4.5)+.135*t-.06*arc+d));
                    for(let j=0;j<16;j++){
                        if((j>8||arc)&&((j+arc*2)%5===0))continue;
                        const t=j/16,b=(j+1)/16,w=(1-t)*(.019-arc*.003);
                        face(point(t,0),point(b,0),point(b,w),point(t,w),arc===0?0x9cb0ab:0x728e8d,water);
                        if(!arc&&j<10)face(point(t,-.024),point(b,-.024),point(b,0),point(t,0),0x3e6266,water);
                    }
                }
            }
        }
    }





















    // Nygårdsparken, turned posts and paired scrolls after the BT entrance photo.
    {
        const stock=0x18463c, band=0x296154, shade=0x123730, highlight=0x3a685b;
        // One shared cutout for the pierced scroll bands. The uprights, hinge
        // knuckles, collars, curved top rail and end posts retain real depth.
        const iron=document.createElement('canvas');
        iron.width=iron.height=1024;
        const g=iron.getContext('2d');
        const line=(callback,w=12)=>{
            g.beginPath();callback();
            g.lineJoin='round';g.lineCap='round';g.lineWidth=w;g.strokeStyle='#c8d3ca';g.stroke();
            g.save();g.translate(-1.5,-2);g.strokeStyle='#fbfff8';g.lineWidth=w*.27;g.stroke();g.restore();
        };
        for(let i=0;i<4;i++){
            const x=128+256*i;
            // A mirrored pair of recurved tips above and below a diamond.
            for(const k of [-1,1]){
                line(()=>{
                    g.moveTo(x+k*23,71);
                    g.bezierCurveTo(x+k*100,119,x+k*103,8,x+k*36,16);
                    g.bezierCurveTo(x-k*2,22,x-2*k,68,x+13*k,105);
                    g.lineTo(x+k*119,292);
                    g.bezierCurveTo(x+k*165,405,x+k*13,411,x+k*41,347);
                    g.bezierCurveTo(x+k*50,328,x+k*78,331,x+k*82,352);
                },13);
                line(()=>{
                    g.moveTo(x,456);g.lineTo(x+k*122,548);g.lineTo(x,638);
                },11);
                line(()=>{
                    g.moveTo(x+k*93,871);
                    g.bezierCurveTo(x+k*142,824,x+k*24,789,x+k*37,871);
                    g.bezierCurveTo(x+k*54,951,x+k*172,918,x+k*94,750);
                    g.bezierCurveTo(x+k*40,650,x,721,x,988);
                },13);
            }
            line(()=>{g.moveTo(x-123,450);g.lineTo(x-123,642)},9);
            line(()=>{g.arc(x,939,41,0,tau)},11);
        }
        const tex=new THREE.CanvasTexture(iron);
        tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=6;
        const grille=batch('Nygårdsparken · portornamenter',{map:tex,alphaTest:.36,roughness:.58,metalness:.15});
        extraBatches.push(grille);
        function gate(x,z,a,direction,length){
            const P=frame(ground(x,z),a);
            for(const s of [-1,1]){
                const foot=M(P(s*2.46,0),-.04);
                spin(foot,[[0,.174],[.184,.174,stock],[.208,.187,band],[.245,.187,band],
                    [.268,.15,stock],[.646,.15,stock],[.665,.156,band],[.692,.118,highlight],
                    [1.978,.105,stock],[2.012,.155,band],[2.057,.155,band],[2.085,.103,stock],
                    [2.37,.104,stock],[2.419,.17,shade],[2.443,.17,band],[2.472,.11,stock],
                    [2.533,.107,stock],[2.549,.122,highlight],[2.586,.03,stock],[2.59,.002,stock]],12);
                post(up(foot,2.227),.023,.116,band,.116,10);
                block(foot,.37,.37,2.59,a);
                for(const sign of [-1,1]){
                    const p=foot.clone().add(radial(a,.152*sign));
                    post(up(p,.22),2.158,.019,band,.019,5);
                    for(const h of [.276,.652,2.004,2.224])post(up(p,h),.043,.031,highlight,.031,6);
                }
                for(const leaf of [true,false]){
                    const angle=leaf?a+direction*tau/4:a+(s<0?tau/2:0);
                    const span=leaf?2.25:length, count=leaf?12:Math.round(span/.89)*4;
                    const hinge=foot.clone().add(radial(angle,.192));
                    const end=foot.clone().add(radial(angle,span));
                    if(!leaf)end.y=yAt(end)-.05;
                    else end.y=Math.max(foot.y,yAt(end)-.143);
                    const at=(u,h)=>up(hinge.clone().lerp(end,u),h);
                    const sweep=u=>1.846+.335*(1-u)**2;
                    for(const h of [.218,.641,1.088,1.625]){
                        rod(at(0,h),at(1,h),.021,stock,.021,6);
                    }
                    for(let i=0;i<count;i++){
                        const u=i/count,v=(i+1)/count;
                        post(at(u,.139),1.487,.011,stock,.011,4);
                        if(i%2===0)rod(at(u,sweep(u)),at((i+2)/count,sweep((i+2)/count)),.017,band,.017,5);
                        const crop=(i%4)*256;
                        face(at(u,.648),at(v,.648),at(v,1.083),at(u,1.083),band,grille,[crop,4,256,398]);
                        face(at(u,.219),at(v,.219),at(v,.635),at(u,.635),stock,grille,[crop,445,256,201]);
                        face(at(u,1.631),at(v,1.631),at(v,sweep(v)),at(u,sweep(u)),band,grille,[crop,685,256,325]);
                    }
                    post(at(1,.13),1.744,.027,band,.027,6);
                    post(at(1,1.874),.088,.046,stock,.015,7);
                    if(leaf){
                        for(const h of [.308,1.48]){
                            post(at(0,h),.164,.042,band,.042,7);
                            rod(at(-.056,h+.087),at(.041,h+.087),.028,shade,.028,6);
                        }
                        box(at(.981,.932),.129,.057,.163,stock,angle);
                    }else{
                        post(at(1,-.09),1.96,.062,stock,.061,8);
                        post(at(1,1.851),.06,.092,band,.093,9);
                        post(at(1,1.91),.07,.078,stock,.007,9);
                    }
                }
            }
        }
        gate(-832.18,-325.68,-.53,1,4.68);
        gate(-595.42,200.1,.693,-1,4.68);
        gate(-604.7,-49.18,-.46,1,3.81);
        gate(-729.70,62.89,-1.023,1,2.91);
    }





























    // Both mapped flights are open. The iron guard belongs on the bank behind the lower one.
    {
        let seed=464577203;
        const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const canvas=document.createElement('canvas'); canvas.width=canvas.height=256;
        const g=canvas.getContext('2d');
        g.fillStyle='#f3f2f0';g.fillRect(0,0,256,256);
        // Fine mineral inclusions, mapped continuously over each broken stone face.
        for(let i=0;i<10240;i++){
            g.fillStyle=i%3?'rgba(72,67,63,.23)':'rgba(255,255,255,.92)';
            const r=rand()>.91?2:1;
            g.fillRect(Math.floor(rand()*256),Math.floor(rand()*256),r,r);
        }
        const granite=new THREE.CanvasTexture(canvas);
        granite.wrapS=granite.wrapT=THREE.RepeatWrapping;
        granite.colorSpace=THREE.SRGBColorSpace;granite.anisotropy=4;
        const masonry=batch('Nygårdsparken · Trappestein',{map:granite,roughness:.96});
        extraBatches.push(masonry);
        for(const id of [464577203,482985879]){
            const lower=id===464577203;
            const [A,B]=path(id),n=lower?20:15;
            // Follow actual DEM orientation, including the reversed upper OSM way.
            const [p,q]=yAt(A)>yAt(B)?[A,B]:[B,A];
            const yaw=Math.atan2(q.z-p.z,q.x-p.x),P=frame(p,yaw);
            const run=p.distanceTo(q)/n,half=lower?3.73:1.82;
            const palette=lower?[0xb7b3a8,0xb5afa3,0xbcb9af,0xada99e,0xb4b1a9]:[0xb8b6b1,0xb2b1ad,0xbab8b4];
            const tops=[];
            for(let i=n-1;i>=0;i--){
                let y=yAt(P(i*run,0))+.068;
                for(let j=0;j<=8;j++)
                    y=Math.max(y,yAt(P(i*run,half*(j/4-1)))+.042);
                tops[i]=i<n-1?Math.max(y,tops[i+1]+.069):y;
            }
            for(let i=0;i<n;i++){
                const left=i*run,end=left+run,top=tops[i];
                const recess=top-.046,foot=top-.69;
                box(P((left+end)/2,0,foot),run+.002,half*2-.026,recess-foot,0x746f66,yaw);
                const cuts=[-half];
                const count=lower?6+(i%2):2;
                for(let k=1;k<count;k++) cuts.push(half*(2*k/count-1)+.17*(rand()-.5));
                cuts.push(half);
                for(let j=0;j<count;j++){
                    const a=cuts[j]+.005,b=cuts[j+1]-.005;
                    const h=top-rand()*.004,stone=palette[Math.floor(rand()*palette.length)];
                    const uv=[rand()*1024,rand()*1024,(b-a)*745,run*745];
                    const section=s=>[P(left,s,h),P(end+.001,s,h),P(end+.014,s,h-.013),
                        P(end+.014,s,h-.044),P(end-.006,s,h-.05),P(end-.006,s,foot),P(left,s,foot)];
                    const lo=section(a),hi=section(b);
                    for(let k=0;k<5;k++){
                        const c=k===0?stone:k===1?0xd3cec4:k===2?0xb7afa2:k===3?0x68675f:0x928f86;
                        face(lo[k],hi[k],hi[k+1],lo[k+1],c,masonry,uv);
                    }
                    for(const f of [lo,hi]){
                        face(f[0],f[1],f[2],f[3],stone,masonry,uv);
                        face(f[0],f[3],f[4],null,stone,masonry,uv);
                        face(f[0],f[4],f[5],f[6],0x918d85,masonry,uv);
                    }
                }
            }
            if(!lower) continue;
            // Narrow courses of mixed schist behind the landing. Keep the lateral path open.
            const field=[0x948c7e,0x9b9994,0x83868a,0xada290,0x8a7b6d,0xa49987,0x998671,0x747777];
            const toe=yAt(P(-3.65,0))-.22;
            const wallTop=yAt(P(-5.04,0))+.19;
            const count=10,H=(wallTop-toe)/count;
            box(P(-4.78,0,toe),.42,7.72,wallTop-toe,0x514f49,yaw);
            for(let i=0;i<count;i++){
                let a=-3.87;
                while(a<3.87){
                    let b=a+(i%2&&a===-3.87?.41:.58+.75*rand());
                    if(b>3.5)b=3.87;
                    const lx=-4.23-.032*i+.046*rand(),y=toe+i*H;
                    const k=field[Math.floor(rand()*field.length)];
                    box(P(lx-.24,(a+b)/2,y),.47,b-a-.012,H-.015,k,yaw,masonry);
                    a=b;
                }
            }
            for(let i=0;i<7;i++) box(P(-4.76,-3.36+1.12*i,wallTop),.65,1.11,.144,0xa8a498,yaw,masonry);
            // Simple dark guard above the ivy bank visible in fountain view 09.
            const foot=u=>M(P(-7.72,u),-.087);
            const y=yAt(P(-7.72,0))+1.04;
            for(let i=0;i<=6;i++){
                const u=(i-3)*1.42,bottom=foot(u),top=P(-7.72,u,y);
                rod(bottom,top,.027,0x283632,.025,6);
                post(bottom,.23,.069,0x4a504b,.052,6);
                post(up(top,-.048),.058,.042,0x3d4f44,.038,6);
                if(i) for(const off of [-.45,0])
                    rod(P(-7.72,u-1.42,y+off),up(top,off),.025,0x33443e,.025,6);
            }
        }
    }












    const trees=[{x:tree.x,z:tree.z,height:7.35}];
    let benches=0;
    // Four long weathered grain samples. Independent stream keeps the rest of the park fixed.
    const seatTimber=(()=>{
        const canvas=document.createElement('canvas');
        canvas.width=1024;canvas.height=256;
        const g=canvas.getContext('2d');
        let seed=31435;
        const R=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
        for(let j=0;j<4;j++){
            const y=64*j;
            g.save();g.beginPath();g.rect(0,y,1024,64);g.clip();
            g.fillStyle=['#d9d7cf','#d4d0c9','#e0dcd4','#dedbd5'][j];g.fillRect(0,y,1024,64);
            const knot=163+R()*696,v=14+R()*36;
            for(let i=0;i<350;i++){
                const start=R()*1190-160,h=R()*64,len=12+R()*293;
                g.strokeStyle=R()<.51?'#58473c32':'#fffce749';
                g.lineWidth=.25+R()*1.13;g.beginPath();
                for(let d=0;d<=len;d+=9) {
                    const u=start+d;
                    g.lineTo(u,y+h+.61*Math.sin(u*.024+h)+(h-v)*.46*Math.exp(-((u-knot)**2/1450+(h-v)**2/175)));
                }
                g.stroke();
            }
            g.beginPath();g.ellipse(knot,y+v,11,3,-.03,0,tau);g.fillStyle='#58453466';g.fill();
            for(const edge of [0,61]){
                g.fillStyle='#fff8dc92';g.fillRect(0,y+edge,1024,2);
                for(let i=0;i<55;i++){
                    g.fillStyle='#ffe3be66';g.fillRect(R()*1024,y+edge-4*R(),6+R()*23,1+R()*6);
                }
            }
            g.restore();
        }
        const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
        const material=batch('Parkbenker · værslitt tre',{map,roughness:.85});
        extraBatches.push(material);
        return material;
    })();
    const closeToPath=(x,z,extra)=>corridor.some(({at,d})=>(at.x-x)**2+(at.z-z)**2<(d+extra)**2);
    for(const {x,z,tags} of ctx.nodes){
        const lower=z>0&&x>-743&&x< -523&&z<212&&z<x+789;
        const upper=z<=0&&z> -326&&x> -841&&x< -580&&Math.abs(z-x-552)<79;
        if(!lower&&!upper)continue;
        if(tags.natural==='tree'&&!ctx.roofAt(x,z)&&!closeToPath(x,z,-.5)&&!ctx.road(x,z))
            trees.push({x,z,conifer:tags.leaf_type==='needleleaved'});
        if(tags.amenity==='bench'&&benches++<27){
            // Fountain seats look inward. Use exact path tangents for the rest.
            const dist=Math.hypot(x-f.x,z-f.z);
            let a=Math.atan2(f.z-z,f.x-x)-tau/4;
            if(dist<14||dist>16.5){
                let nearest=Infinity;
                for(const id of ids){
                    const points=wayMap.get(id).points;
                    for(let j=1;j<points.length;j++){
                        const [u,v]=points[j-1],dx=points[j][0]-u,dz=points[j][1]-v;
                        const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
                        const sx=u+t*dx-x,sz=v+t*dz-z,dd=sx*sx+sz*sz;
                        if(dd>=nearest)continue;
                        nearest=dd;
                        a=Math.atan2(dz,dx)+(sz*dx-sx*dz<0?Math.PI:0);
                    }
                }
                if(x>-558&&x< -550&&z>67&&z<72)a=.866;
                if(x>-587&&x< -581&&z>43&&z<49)a=.71;
            }
            const backed=tags.backrest!=='no';
            const B=frame(ground(x,z,.059),a);
            const shade=Math.abs(Math.round(x*21+z*3));
            const timber=tags.material==='wood'?[0xaa794c,0xb58554,0x9f7049,0xae7e50]:[0x315346,0x36594e,0x375953,0x2b4c43];
            const iron=0x20322e;
            function plank(n,depth,y,w,h,back=false){
                const shift=back?.179:0;
                const T=(u,v,b)=>B(u,depth+v-b*shift,y+b);
                const low=[T(-.945,w/2,0),T(.945,w/2,0),T(.945,-w/2,0),T(-.945,-w/2,0)];
                const top=[T(-.945,w/2,h),T(.945,w/2,h),T(.945,-w/2,h),T(-.945,-w/2,h)];
                const j=(n+shade)%4,col=timber[j],uv=[1,j*256+3,1022,250];
                face(...top,col,seatTimber,uv);
                face(low[3],low[2],low[1],low[0],col);
                for(let k=0;k<4;k++){
                    const r=(k+1)%4;
                    if(k%2)face(low[k],low[r],top[r],top[k],col);
                    else face(low[k],low[r],top[r],top[k],col,seatTimber,uv);
                }
                for(const s of [-.766,.766]){
                    const bolt=(u,v,delta)=>back?T(s+u,w/2+delta,h*.5+v):T(s+u,v,h+delta);
                    const center=bolt(0,0,.008);
                    for(let i=0;i<6;i++){
                        const R=j=>bolt(.013*Math.cos(j*tau/6),.013*Math.sin(j*tau/6),.0008);
                        face(center,R(i),R(i+1),null,i<3?0xa19880:0x6c6a60,glass);
                    }
                }
            }
            for(let i=0;i<4;i++)plank(i,-.168+i*.113,.404,.104,.038);
            if(backed)plank(5,-.245,.654,.036,.174,true);
            rod(B(-.766,.01,.276),B(.766,.01,.276),.014,iron,.014,4);
            for(const s of [-.766,.766]){
                const end=(z,h)=>B(s,z,h);
                const cast=(u,v,r=.016,m=4)=>rod(end(...u),end(...v),r,iron,r,m);
                const foot=z=>yAt(end(z,0))-end(z,0).y-.028;
                const front=foot(.158),rear=foot(-.169);
                // Heel runners and the braced slat bearer.
                cast([-.253,rear+.034],[.248,front+.034],.026);
                cast([-.169,rear],[-.164,.385],.021);
                cast([.158,front],[.138,.385],.021);
                cast([-.215,.383],[.222,.383],.027);
                cast([-.166,.249],[.142,.299],.014);
                // Narrow inward curl forged below the front apron.
                const curl=[[.151,front+.043],[.221,.118],[.268,.206],[.264,.286],[.229,.337],[.166,.354],[.1,.335],[.071,.29],[.081,.247],[.117,.227],[.149,.239],[.158,.265],[.143,.278]];
                for(let i=1;i<curl.length;i++)cast(curl[i-1],curl[i],.012,3);
                if(backed){
                    cast([-.164,.37],[-.307,.832],.019);
                    const rail=[[-.259,.655],[-.18,.639],[.132,.62],[.183,.605],[.213,.574],[.213,.538],[.19,.515],[.158,.514],[.136,.537],[.147,.561]];
                    for(let i=1;i<rail.length;i++)cast(rail[i-1],rail[i],.014,3);
                    cast([.185,.383],[.185,.606],.015);
                }
            }
        }











    }
    const lamps=[];
    for(let i=1;i<corridor.length;i+=19){
        const {at,d}=corridor[i],q=corridor[i-1].at;
        const foot=M(at.clone().add(radial(Math.atan2(at.z-q.z,at.x-q.x)+tau/4,d+.49)),.016);
        if(ctx.roofAt(foot.x,foot.z)||foot.y<1.18||ctx.road(foot.x,foot.z))continue;
        if(lamps.some(p=>p.distanceTo(foot)<11))continue;
        lamps.push(foot);
        // Opal globes with a painted equatorial band, as beside the lower fountain.
        // Keep the shaft narrow and the turned castings confined to the foot and cup.
        {
            const iron=0x28473f, collar=0x426057, lip=0x58736a;
            const casting=(y,h,r,R,tint)=>post(up(foot,y),h,r,tint,R,6,glass);
            casting(-.106,.175,.149,.149,iron);
            casting(.069,.045,.149,.104,collar);
            casting(.114,.346,.104,.081,iron);
            casting(.46,.055,.081,.105,lip);
            casting(.515,.071,.105,.066,collar);
            casting(.586,2.674,.066,.043,0x385c52);
            casting(3.26,.079,.043,.091,iron);
            // Share latitude vertices for smooth curved glass. Split at the metal joint.
            const n=10;
            const half=(sign)=>{
                const first=glass.p.length/3;
                for(let j=0;j<3;j++){
                    const angle=.066+j*.506, r=.245*Math.cos(angle);
                    const y=foot.y+3.565+sign*.245*Math.sin(angle);
                    const tint=color((sign>0?[0xf2ead7,0xf8f2e2,0xfffaf0]:[0xefe4c9,0xeaddbc,0xd6c8a9])[j]);
                    for(let k=0;k<n;k++){
                        const t=tau*k/n;
                        glass.p.push(foot.x+r*Math.cos(t),y,foot.z+r*Math.sin(t));
                        glass.c.push(tint.r,tint.g,tint.b);
                        glass.uv.push(0,0);
                    }
                }
                const tip=glass.p.length/3, tint=color(sign>0?0xfffdf4:0xc4b897);
                glass.p.push(foot.x,foot.y+3.565+sign*.245,foot.z);
                glass.c.push(tint.r,tint.g,tint.b);
                glass.uv.push(0,0);
                for(let k=0;k<n;k++){
                    let a=first+k,b=first+(k+1)%n;
                    if(sign<0)[a,b]=[b,a];
                    for(let j=0;j<2;j++){
                        glass.i.push(a,a+n,b+n,a,b+n,b);
                        a+=n;b+=n;
                    }
                    glass.i.push(a,tip,b);
                }
            };
            half(-1);half(1);
            post(up(foot,3.547),.036,.246,0x405e51,.246,10,glass);
        }



    }
    for(let i=0;i<ctx.lampData.length;i+=3){
        const x=ctx.lampData[i],z=ctx.lampData[i+1];
        if(x< -845||x> -497||z< -334||z>215)continue;
        if(lamps.some(p=>Math.hypot(p.x-x,p.z-z)<6))ctx.replaceLamp(i/3);
    }
    // Rhododendron trusses, glossy terminal whorls and willow-green rushes.
    {
        // Preserve the random stream used for existing plant and tree positions.
        for(let i=0;i<4*80*18+2*76*8;i++)rnd();
        let seed=68739;
        const draw=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        const stroke=(x,y,u,v,w,k)=>{
            pen.strokeStyle=k;pen.lineWidth=w;
            pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);pen.stroke();
        };
        function leaf(x,y,a,length,width,light){
            pen.save();pen.translate(x,y);pen.rotate(a);
            const g=pen.createLinearGradient(-width,0,width,0);
            const hue=77+draw()*28;
            for(const [offset,bias] of [[0,-3],[.47,6],[.52,-5],[1,2]])
                g.addColorStop(offset,'hsl('+hue+' 31% '+(light+bias)+'%)');
            pen.fillStyle=g;
            pen.beginPath();pen.moveTo(0,0);
            pen.bezierCurveTo(-width,-length*.38,-width,-length*.88,0,-length);
            pen.bezierCurveTo(width,-length*.84,width,-length*.31,0,0);
            pen.fill();
            stroke(0,0,0,-length*.87,.91,'rgba(205,211,139,.53)');
            pen.restore();
        }
        function truss(x,y,pink){
            const shades=pink?['#843d57','#b05976','#c77496','#e4a6b6']:['#a69487','#bcada3','#dfcdbd','#f2e7d5'];
            for(let f=0;f<9;f++){
                const a=f*2.4,v=f<7?14:5;
                const u=x+Math.cos(a)*v,t=y+Math.sin(a)*v*.86;
                const r=4.2+draw()*2.4;
                for(let i=0;i<5;i++){
                    const theta=a+i*tau/5;
                    pen.fillStyle=shades[1+Math.floor(draw()*2)+(i===0?1:0)];
                    pen.beginPath();pen.ellipse(u+Math.cos(theta)*r,t+Math.sin(theta)*r,r*1.09,r*.76,theta,0,tau);pen.fill();
                }
                pen.fillStyle=shades[0];pen.beginPath();pen.arc(u,t,2.6,0,tau);pen.fill();
                stroke(u,t,u+2.4,t-3,1.5,'#f1d6a4');
            }
        }
        for(let tile=0;tile<4;tile++){
            pen.save();pen.translate(tile*256,508);
            pen.beginPath();pen.rect(4,5,248,503);pen.clip();
            if(!tile){
                for(let n=0;n<125;n++){
                    const x=128+(draw()-.5)*98,y=24+draw()*287,tip=11+draw()*234;
                    pen.fillStyle='hsl('+(60+draw()*31)+' 32% '+(21+draw()*29)+'%)';
                    pen.beginPath();pen.moveTo(x-5,508);
                    pen.quadraticCurveTo(x,219+y*.5,tip,y);
                    pen.quadraticCurveTo(x+12,219+y*.5,x+5,508);pen.fill();
                    if(n%14===0)stroke(tip,y,tip+2,y-23,3,'#9d8350');
                }
            } else {
                const ends=[];
                for(let j=0;j<13;j++){
                    const x=36+draw()*184,y=58+(x-128)**2*.009+draw()*157;
                    const elbow=98+draw()*60;
                    stroke(128,509,elbow,337,8,'#50412f');
                    stroke(elbow,338,x,y,4,'#746047');
                    for(let k=0;k<4;k++){
                        const v=k/4;
                        ends.push([x*(1-v)+elbow*v,y*(1-v)+337*v,0]);
                    }
                }
                for(const [x,y] of [[72,94],[161,59],[198,176],[101,221],[69,317],[150,281],[120,170],[128,397]])
                    ends.push([x,y,1]);
                for(const [x,y,front] of ends){
                    const phase=draw()*tau;
                    for(let n=0;n<8;n++)
                        leaf(x,y,phase+tau*n/8+(draw()-.5)*.4,25+draw()*27,8+draw()*5,17+draw()*15+front*5);
                    if(front&&tile>1&&y<300&&draw()>.2)truss(x,y-10,tile===2);
                }
            }
            pen.restore();
        }
        function shrubs(x,z,u,v,h,kind){
            const n=Math.ceil(Math.hypot(x-u,z-v)/.51);
            for(let j=0;j<n;j++){
                const px=x+(u-x)*j/n+rnd()*.38,pz=z+(v-z)*j/n+rnd()*.38;
                if(closeToPath(px,pz,.07))continue;
                const origin=ground(px,pz,-.035);
                const tile=kind===0?0:kind===1?1:rnd()<.48?1:rnd()<.51?2:3;
                const span=closeToPath(px,pz,.66*h)?.31:.52;
                const phase=draw()*tau;
                if(kind)rod(origin,origin.clone().add(radial(phase,.078*h,.46*h)),.036*h,0x594531,.017*h,4);
                for(let i=0;i<6;i++){
                    const a=tau*i/6+rnd()*.51+phase;
                    const extent=rnd()*.54*h,height=h*(.87+rnd()*.36);
                    const width=radial(a+tau/4,span*h*(.85+draw()*.14));
                    const flower=tile>1&&i%3===0;
                    const index=flower?tile:kind?1:0;
                    const d=radial(a,extent*(span/.54),height);
                    const top=origin.clone().add(d);
                    const l=origin.clone().add(width),r=origin.clone().sub(width);
                    const tint=i%2?0xf3f3e5:0xe4ebdf;
                    face(l,r,top.clone().sub(width),top.clone().add(width),tint,tools.paint,[index*256+3,512,250,505]);
                }
                if(kind)for(let i=0;i<3;i++){
                    const a=phase+i*tau/3;
                    const center=up(origin,h*(.58+.14*draw()));
                    const w=radial(a+tau/4,h*span*.62),d=radial(a,h*span*.81,h*.18);
                    const tip=center.clone().add(d);
                    const inner=center.clone().sub(radial(a,h*span*.36));
                    const t=tile>1&&i===0?tile:1;
                    face(inner.clone().add(w),inner.clone().sub(w),tip.clone().sub(w),tip.clone().add(w),
                        0xf5f5ec,tools.paint,[t*256+4,517,248,256]);
                }
            }
        }
    for(const [x,z,u,v,h,k] of [[-614,42,-605,51,1.42,2],[-589,64,-569,88,1.13,2],
        [-601,56,-595,62,1.31,1],[-619,45,-637,37,1.34,1],[-635,126,-646,122,1.12,2],
        [-625,113,-606,134,.97,0],[-675,88,-648,87,1.22,2],[-589,149,-575,158,1.04,0],
        [-678,120,-662,130,1.23,1],[-779,-245,-776,-224,1.3,2],[-794,-284,-814,-291,1.16,2],
        [-787,-306,-778,-302,.87,0],[-770,-273,-793,-285,.91,0]])shrubs(x,z,u,v,h,k);
    }












































    // One repeating strip of broken bark, shared by the stems, without
    // consuming the canopy's random sequence.
    const skin=document.createElement('canvas');
    skin.width=384;skin.height=768;
    const bx=skin.getContext('2d');
    let inkSeed=17321;
    const inkRand=()=>((inkSeed=Math.imul(inkSeed,1664525)+1013904223>>>0)/4294967296);
    bx.fillStyle='#c8c4be';bx.fillRect(0,0,384,768);
    bx.lineCap='round';
    for(let i=0;i<1620;i++){
        const x0=384*inkRand(),y0=768*inkRand(),deep=i<280;
        const len=(deep?32:3)+inkRand()*(deep?204:67);
        const step=deep?7:3,w=.55+inkRand()*(deep?5:2);
        const points=[[x0,y0]];
        for(let j=1;j<=step;j++)points.push([points[j-1][0]+(inkRand()-.51)*(deep?9:4),y0+len*j/step]);
        for(const dy of y0+len>=768?[0,-768]:[0]){
            for(const dx of x0<25?[0,384]:x0>359?[0,-384]:[0]){
                for(let k=0;k<2;k++){
                    bx.strokeStyle=k?'#403a354c':'#fffbed79';
                    bx.lineWidth=k?w*.74:w;
                    bx.beginPath();
                    for(const [X,Y] of points)bx.lineTo(X+dx+k*w*.68,Y+dy);
                    bx.stroke();
                }
            }
        }
    }
    for(let i=0;i<3900;i++){
        bx.fillStyle=i%3?'#484c332c':'#f9f7e34d';
        bx.fillRect(inkRand()*384,inkRand()*768,1+inkRand()*3,1+inkRand()*5);
    }
    const grain=new THREE.CanvasTexture(skin);
    grain.colorSpace=THREE.SRGBColorSpace;
    grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.anisotropy=4;
    tools.parkBark=tools.batch('Nygårdsparken · bark',{map:grain,roughness:.98});
    extraBatches.push(tools.parkBark);
    tools.parkPathCheck=closeToPath;
    // OSM water boundaries for the ponds and fountain.
    tools.parkWet=[24051992,404534381,406608735,721317279].map(id=>wayMap.get(id)?.points).filter(Boolean);
    const [first,...rest]=trees;
    // Retain the purple crowns and the light pond-side tree in the detail budget.
    const marked=t=>(t.x+539)**2+(t.z-109)**2<8 || (t.x+601)**2+(t.z-131)**2<8 || (t.x+639)**2+(t.z-95)**2<10;
    rest.sort((a,b)=>Number(marked(b))-Number(marked(a)) || Math.sin(a.x*17+a.z*3)-Math.sin(b.x*17+b.z*3));
{
// Morgendæmring. Local +Z faces across the flower crescent.
{
 const foot=ground(-657.56,61.43), W=frame(foot,-.79), teal=0x47746b, dark=0x31534d;
 let state=418388;
 const dice=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 // Horizontal sections through the draped support, pelvis, back and tilted head.
 function form(rows,n=14,tint=teal,folds=0){
  let prev;
  for(const [y,x,z,w,d] of rows){
   const loop=Array.from({length:n},(_,i)=>{
    const a=tau*i/n, f=1+folds*Math.cos(5*a+.8*y);
    return W(x+w*Math.cos(a)*f,z+d*Math.sin(a)*f,y);
   });
   if(prev)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    face(prev[i],loop[i],loop[j],prev[j],new THREE.Color(tint).multiplyScalar(.95+dice()*.12),glass);
   }
   prev=loop;
  }
 }
 form([[-.38,0,.13,.5,.55],[.065,0,.13,.50,.55],[.086,0,.13,.45,.52],[.15,.005,.115,.423,.5],[.16,0,.11,.001,.001]],16,0x65736b);
 form([[.1,0,.12,.411,.5],[.17,0,.12,.4,.47],[.24,.03,.09,.33,.39],[.45,.048,-.03,.272,.218],[.77,.06,-.095,.226,.193],[.94,.039,-.09,.235,.163],[1,.025,-.08,.19,.133],[1.01,.03,-.07,.01,.01]],22,dark,.088);
 form([[.873,.03,-.05,.126,.135],[.92,.04,-.034,.179,.181],[1,.047,-.005,.215,.171],[1.10,.07,-.008,.192,.15],[1.19,.074,-.013,.154,.133],[1.25,.066,-.014,.145,.124],[1.36,.032,-.006,.159,.136],[1.48,-.018,.005,.193,.141],[1.54,-.042,.025,.187,.129],[1.592,-.07,.047,.111,.086],[1.665,-.111,.076,.072,.073]],18);
 for(const side of [-1,1]){
  const x=side*.088-.024;
  form([[1.368,x,.092,.01,.01],[1.405,x,.126,.074,.057],[1.46,x,.12,.077,.071],[1.515,x,.085,.058,.051]],10);
 }
 form([[1.506,-.147,.15,.006,.01],[1.54,-.154,.14,.061,.067],[1.602,-.156,.14,.091,.1],[1.677,-.16,.126,.101,.11],[1.742,-.17,.11,.093,.089],[1.79,-.18,.09,.042,.046],[1.8,-.18,.09,.001,.001]]);
 form([[1.56,-.16,.067,.089,.104],[1.66,-.169,.088,.114,.115],[1.74,-.177,.098,.106,.119],[1.79,-.18,.096,.076,.083],[1.82,-.184,.09,.001,.001]],14,dark);
 function limb(rows,tint=teal){
  let last;
  for(let i=0;i<rows.length;i++){
   const [x,z,y,r]=rows[i],p=W(x,z,y);
   const before=rows[Math.max(0,i-1)],after=rows[Math.min(i+1,rows.length-1)];
   const axis=W(...after).sub(W(...before)).normalize();
   const u=new THREE.Vector3().crossVectors(axis,V(.7,0,-.7)).normalize();
   const v=new THREE.Vector3().crossVectors(axis,u);
   const loop=Array.from({length:10},(_,j)=>p.clone().addScaledVector(u,r*Math.cos(j*tau/10)).addScaledVector(v,r*Math.sin(j*tau/10)));
   if(last)for(let j=0;j<10;j++){
    const k=(j+1)%10;
    face(last[j],last[k],loop[k],loop[j],tint,glass);
   }
   last=loop;
  }
 }
 for(const s of [-1,1]){
  const r=.099*s;
  limb([[r+.035,-.108,1.017,.067],[r+.043,.027,.989,.12],[r+.002,.166,.905,.126],[r-.041,.352,.782,.104],[r-.064,.43,.74,.089],[r-.078,.454,.689,.074],[r-.07,.419,.632,.077],[r-.048,.36,.537,.086],[r-.021,.304,.426,.061],[r,.262,.313,.039],[r,.274,.256,.048],[r,.33,.216,.051],[r,.395,.19,.041],[r,.42,.183,.001]]);
  const bias=s*.047;
  limb([[-.04+s*.142,.032,1.51,.083],[-.04+s*.196,.066,1.56,.079],[-.065+s*.176,.161,1.627+bias,.068],[-.129+s*.123,.261,1.654+bias,.053],[-.188+s*.087,.314,1.666+bias,.049],[-.222+s*.06,.313,1.692+bias,.052],[-.242+s*.034,.263,1.738+bias,.058],[-.209,.164,1.785+bias,.037],[-.186,.114,1.795+bias,.045],[-.142,.081,1.799+bias,.03],[-.101,.071,1.791+bias,.003]]);
  rod(W(-.156+s*.044,.226,1.622),W(-.15+s*.016,.23,1.619),.004,dark,.003,5,glass);
 }
 rod(W(-.157,.23,1.624),W(-.15,.249,1.584),.011,teal,.016,6,glass);
 rod(W(-.169,.215,1.561),W(-.136,.217,1.563),.005,dark,.004,5,glass);
 // Small gold flower heads in three spreading drifts, as seen in the July photo.
 for(let row=0;row<11;row++){
  const rad=1.03+row*.256, count=Math.ceil(rad*1.13/.221);
  for(let i=0;i<count;i++){
   const a=.20+1.13*(i+.15+.7*dice())/count,r=rad+.16*dice();
   const x=foot.x+Math.cos(a)*r,z=foot.z+Math.sin(a)*r;
   if(closeToPath(x,z,.42))continue;
   const p=ground(x,z,.024);
   for(let j=0;j<6;j++){
    const angle=j*2.4+dice(), d=radial(angle,.145+dice()*.07,.13+dice()*.09);
    const side=radial(angle+1.57,.056);
    const mid=p.clone().addScaledVector(d,.54);mid.y+=.058;
    face(p,mid.clone().add(side),p.clone().add(d),mid.clone().sub(side),[0x52652c,0x557337,0x405b32,0x728138][j%4]);
   }
   const q=p.clone().add(radial(a*7,.055,.24+.14*dice()));
   rod(p,q,.007,0x4b642b,.005,3);
   const hue=[0xf2b72a,0xffdb4f,0xe4a329,0xf0cd55][(i+row)%4];
   const h=.051+.029*dice();
   for(let j=0;j<8;j++){
    const angle=j*tau/8, outer=q.clone().add(radial(angle,h,.01+.022*dice())),side=radial(angle+1.571,.022);
    face(q,outer.clone().sub(side),outer.clone().add(side),null,hue);
   }
   post(up(q,.006),.021,.024,0x9b501b,.016,6);
  }
 }
}

}
{
    {
        // Kollektiv. Keep the dark green reflected sheen at the curved flank,
        // open the two serving bays so the worktop meets the customers.
        const pane=batch('Kollektiv · buet vindu',{transparent:true,opacity:.28,
            depthWrite:false,roughness:.16,metalness:.12,forceSinglePass:true},false);
        const fittings=batch('Kollektiv · innredning',{roughness:.69,emissive:0x13100b},false);
        extraBatches.push(pane,fittings);
        const Y=30.55, h=33.20-Y, A=Math.atan2(.5,3.8), P=frame(V(-757.2,Y,-235.05),A);
        const bone=0xe3e0d4,nickel=0xaaaead,pine=0xb2885e,slate=0x303839,black=0x1e2627;
        const B=(x,z,y,w,d,t,k,a=0,m=fittings)=>box(P(x,z,y),w,d,t,k,A+a,m);
        const disc=(x,z,y,r,R,H,k,n=10)=>{
            const p=P(x,z,y);
            post(p,H,r,k,R,n,fittings);
            post(up(p,H),.002,R,k,.0001,n,fittings);
        };
        for(let j=18;j<29;j++){
            const a=ring[j],b=ring[j+1],base=j===19||j===20?32.76:Y;
            face(up(a,base-a.y),up(b,base-b.y),b,a,j%2?0x507466:0x65847a,pane);
        }
        floor(ring.map(p=>up(p,Y-p.y)),0x908a80,fittings);
        floor(ring.map(p=>up(p,33.167-p.y)),0xd9d6cc,fittings);
        // Ash veneer to the counter and framed sliding serving opening.
        B(0,-.518,0,3.805,.72,.933,0x775739);
        for(let i=0;i<31;i++)B(-1.8+i*.12,-.142,.061,.117,.037,.871,
            [0xbf966b,0xc29b71,0xbe966e,0xb99168][(i*7+i%3)%4]);
        B(0,-.461,.932,3.805,.922,.056,0xe5daca);
        B(0,-.004,.922,3.783,.013,.023,0x777267);
        B(0,-.142,2.206,3.83,.226,.411,bone);
        B(0,-.135,2.165,3.79,.173,.043,nickel);
        for(let s of [-1,1]){
            B(s*1.844,-.114,.98,.113,.206,1.212,bone);
            B(s*1.773,-.084,.985,.026,.052,1.2,nickel);
        }
        // Shadowed preparation area and open stock shelves.
        B(.73,-3.412,0,8.54,.113,h-.033,0xb8b9ac);
        B(4.95,-1.55,0,.102,3.633,h-.033,0xd8d6c8);
        B(.26,-2.985,0,5.37,.648,.881,0x686962);
        B(.26,-2.966,.881,5.47,.76,.047,nickel);
        for(let i=0;i<9;i++){
            let x=-2.111+i*.595;
            B(x,-2.644,.088,.579,.026,.76,0xd7d6ca);
            B(x,-2.613,.77,.203,.027,.021,slate);
        }
        for(const y of [1.31,1.774]){
            B(-.01,-3.136,y,4.61,.43,.038,pine);
            for(let x of [-2.16,-.72,.72,2.16]){
                B(x,-3.303,y-.159,.034,.046,.159,slate);
                B(x,-3.114,y-.052,.034,.358,.052,slate);
            }
        }
        // Nested white cups, canisters, plates at the back.
        for(let i=0;i<9;i++){
            const x=-2.09+.151*i;
            for(let j=0;j<2+i%3;j++)disc(x,-3.024,1.349+j*.055,.042,.062,.082,bone,8);
        }
        for(let i=0;i<6;i++){
            const x=1.02+.213*i;
            disc(x,-3.065,1.349,.082,.082,.233,i%3?0x464f42:0x866146);
            disc(x,-3.065,1.582,.089,.089,.024,0xc3ae83);
        }
        for(let i=0;i<3;i++)for(let j=0;j<5;j++)disc(-1.9+i*.384,-3.107,1.813+j*.026,.113,.149,.023,bone);
        // Stainless espresso group. A dark recess, drip grid and lever ends
        // read separately against the light stone even under the canopy.
        B(-1.41,-2.931,.928,.842,.56,.049,slate);
        B(-1.41,-3.086,.97,.8,.275,.442,nickel);
        B(-1.41,-2.936,1.272,.849,.538,.155,0xb6b7ad);
        B(-1.41,-2.931,1.426,.876,.56,.019,0x4f5551);
        for(let j=0;j<13;j++)B(-1.759+j*.058,-2.773,.977,.023,.226,.011,nickel);
        for(let s of [-1,1]){
            const x=-1.41+s*.183;
            disc(x,-2.752,1.201,.057,.071,.072,slate);
            rod(P(x,-2.752,1.231),P(x+.132,-2.607,1.209),.014,black,.018,6,fittings);
            for(let i=-1;i<=1;i++)B(x+i*.061,-2.656,1.322,.035,.021,.033,slate);
        }
        for(let i=0;i<4;i++)disc(-1.67+i*.17,-2.914,1.445,.052,.04,.075,bone);
        B(-.735,-2.891,.93,.234,.289,.387,0x303330);
        disc(-.735,-2.941,1.316,.052,.119,.21,0x5d4332);
        disc(-.735,-2.941,1.526,.123,.123,.018,black);
        // Low glazed case with two pale trays, including the corner runners.
        B(1.08,-.486,.988,1.125,.564,.126,0xc1b8a8);
        for(const y of [1.114,1.329]){
            B(1.08,-.486,y,1.042,.48,.024,bone);
            for(let j=0;j<5;j++)for(let t=0;t<2;t++){
                const x=.69+j*.195,z=-.383-t*.204;
                disc(x,z,y+.024,.064,.079,.043,j%2?0xb77637:0x975a28);
                disc(x,z,y+.066,.079,.039,.033,j%2?0xdb9b56:0xc88c4e);
            }
        }
        for(let x of [.534,1.625])for(let z of [-.752,-.22])B(x,z,1.114,.019,.019,.439,nickel);
        B(1.08,-.487,1.549,1.123,.561,.024,nickel);
        B(1.08,-.217,1.113,1.074,.008,.431,0x9baeb3,0,pane);
        for(let x of [.535,1.624])B(x,-.483,1.113,.006,.498,.437,0x9eaaa4,0,pane);
        // Card terminal and a small stack of takeaway cups.
        B(-.53,-.32,.988,.172,.181,.025,black);
        B(-.53,-.357,1.011,.047,.047,.125,slate);
        B(-.53,-.321,1.106,.154,.073,.105,black);
        B(-.53,-.282,1.125,.129,.006,.068,0x59857e);
        for(let i=0;i<2;i++)for(let j=0;j<5;j++)
            disc(-1.47+i*.159,-.567,.988+j*.025,.034,.049,.107,i?bone:0xc89b66,8);
        // Pale freestanding cabinet and small secondary work table visible
        // to one side of the hatch. No furniture extends onto the path.
        B(3.836,-.959,.048,1.287,.747,.912,0xe1e1d9);
        B(3.836,-.959,.959,1.302,.764,.047,0xf1eee5);
        for(let x of [3.36,4.312])for(let z of [-.665,-1.232])B(x,z,0,.068,.068,.052,slate);
        B(3.852,-.578,.233,.867,.019,.531,0xd5d6ce);
        for(let x of [2.335,3.044])for(let z of [-.841,-.39])B(x,z,0,.034,.034,.769,nickel);
        B(2.688,-.615,.769,.837,.544,.044,bone);
        for(let s of [-1,1])disc(2.69+s*.19,-.547,.813,.062,.082,.225,bone);
        // Partition screens off the rear facilities beyond the curved glazing.
        const inner=(i,d)=>{
            const a=ring[i],b=ring[i+1];
            const p=a.clone().lerp(b,.5),u=p.clone().sub(centre);u.y=0;
            return up(p,Y-p.y).addScaledVector(u.normalize(),d);
        };
        for(let j=22;j<=28;j++){
            const a=inner(j,2.53),b=inner(j+1,2.53);
            beam(a,b,.103,h-.034,0xcacac0,fittings);
            beam(a,b,.153,.126,0x767a73,fittings);
            beam(up(a,2.24),up(b,2.24),.157,.044,nickel,fittings);
        }
        for(let j of [20,22,24,26]){
            const a=inner(j,.91),b=inner(j+1,.91);
            beam(up(a,2.537),up(b,2.537),.099,.055,nickel,fittings);
            beam(up(a,2.518),up(b,2.518),.08,.021,0xfff5db,fittings);
        }
    }

}
{
{
    // Terrace follows the glass crescent and the slope beneath the café tables.
    const terrace=(i,j)=>{
        const a=-1.80+1.99*i/54;
        const p=centre.clone().add(radial(a,7.1+j*.50));
        return ground(p.x,p.z,.041);
    };
    for(let i=0;i<54;i++)for(let j=0;j<15;j++){
        face(terrace(i,j),terrace(i+1,j),terrace(i+1,j+1),terrace(i,j+1),
            0xf6f5f1,paths,[526+38*(i%6),j*124,38,124]);
    }
    // The shallow basin has a paved surround above a dip in the terrain.
    const skirt=(i,j)=>{
        const p=V(-734.95,0,-146.03).add(radial(i*tau/72,.91+j*.29));
        return V(p.x,Math.max(27.04,ctx.ground(p.x,p.z)+.144),p.z);
    };
    for(let i=0;i<72;i++){
        for(let j=0;j<11;j++){
            face(skirt(i,j),skirt(i+1,j),skirt(i+1,j+1),skirt(i,j+1),
                0xf6f1e7,paths,[526+55*(i%4),j*100,55,100]);
        }
        const a=skirt(i,11),b=skirt(i+1,11);
        face(a,b,up(b,-.48),up(a,-.48),0x867d71);
    }
}

}
{
// A mallard pair away from the mute swans. Long axis +X, waterline at local y=0.
{
    function mallard(x,z,yaw,drake,turn) {
        const rootPt = V(x,.82,z), measure = drake ? 1 : .925;
        const local=frame(rootPt,yaw);
        const body=(u,v,h)=>local(u*measure,v*measure,h*measure);
        const pivot=frame(body(.123,0,0),yaw+turn);
        const head=(u,v,h)=>pivot((u-.123)*measure,v*measure,h*measure);
        const ink=0x262223, cream=0xe7dfcc, brown=0x61412a;
        const green=0x124839, buff=0xbf986a;
        // Each section records the station, its centre, and two semi-axes.
        function loft(point,stations,n=12,reverse=true) {
            let aft;
            for(const [along,centre,w,d,tint] of stations){
                const fore=[];
                for(let j=0;j<n;j++){
                    const t=j*tau/n;
                    fore.push(point(along,Math.cos(t)*w,centre+Math.sin(t)*d));
                }
                if(aft)for(let j=0;j<n;j++){
                    const k=(j+1)%n;
                    const shade=typeof tint==='number'?tint:tint(j);
                    if(reverse)face(aft[j],fore[j],fore[k],aft[k],shade);
                    else face(aft[j],aft[k],fore[k],fore[j],shade);
                }
                aft=fore;
            }
        }
        const flank=drake?0xb5b1a7:0xac8353, chest=drake?0x713c2b:0xb79462;
        loft(body,[
            [-.284,.109,.008,.001],
            [-.238,.092,.048,.014,drake?cream:0x87694b],
            [-.20,.047,.069,.05,drake?ink:brown],
            [-.141,.039,.097,.077,drake?ink:flank],
            [-.036,.04,.112,.096,flank],
            [.065,.044,.108,.095,flank],
            [.099,.061,.10,.09,chest],
            [.174,.072,.064,.064,chest],
            [.195,.07,.001,.001,chest]
        ]);
        // Curved breast rises into the narrow white gorget of the drake.
        loft((h,u,v)=>body(v,u,h),[
            [.089,.102,.07,.067],
            [.131,.113,.056,.054,chest],
            [.149,.119,.045,.047,chest],
            [.161,.122,.044,.045,drake?cream:buff],
            [.19,.123,.045,.047,drake?green:buff]
        ],12,false);
        const hood=drake?green:buff;
        loft(head,[
            [.061,.221,.002,.003],
            [.076,.219,.039,.047,hood],
            [.102,.222,.052,.059,hood],
            [.142,.224,.055,.058,drake?j=>j<5?0x165646:0x143a35:j=>j===2||j===3?brown:buff],
            [.176,.222,.044,.047,drake?green:j=>j===2||j===3?brown:buff],
            [.193,.215,.024,.026,drake?green:0xbb8b56],
            [.199,.215,.003,.007,hood]
        ]);
        const bill=drake?0xe3b343:0xb96832;
        loft(head,[
            [.176,.215,.021,.018],
            [.203,.207,.025,.011,bill],
            [.244,.199,.024,.009,drake?bill:j=>j===2||j===3?ink:bill],
            [.254,.198,.018,.008,bill],
            [.26,.197,.006,.004,ink]
        ]);
        for(const side of [-1,1]){
            const H=(u,v,h)=>head(u,side*v,h),B=(u,v,h)=>body(u,side*v,h);
            if(!drake){
                rod(H(.08,.039,.231),H(.136,.054,.232),.007,brown,.004,5);
                rod(H(.084,.037,.244),H(.151,.047,.248),.005,cream,.003,5);
            }
            rod(H(.151,.046,.232),H(.151,.055,.232),.007,ink,.005,9);
            rod(H(.151,.055,.232),H(.151,.056,.232),.005,ink,.0005,9);
            rod(H(.153,.056,.235),H(.155,.056,.235),.0012,cream,.001,4);
            rod(H(.205,.012,.216),H(.212,.012,.214),.0019,brown,.001,4);
            rod(H(.195,.023,.202),H(.25,.019,.196),.0015,ink,.001,4);
            // Layered flight feathers and the narrow indigo speculum between white bars.
            const wing=(u,v,h)=>B(u,.065+v,h);
            loft(wing,[
                [-.249,.115,.001,.001],
                [-.195,.105,.013,.011,drake?ink:brown],
                [-.15,.095,.024,.019,drake?0x565550:brown],
                [-.126,.094,.029,.022,cream],
                [-.088,.094,.036,.027,0x343d70],
                [-.079,.094,.038,.028,cream],
                [.004,.091,.046,.036,drake?0x87837a:0x725236],
                [.075,.087,.018,.015,flank]
            ],10,side>0);
            for(let j=0;j<4;j++){
                const off=j*.007;
                rod(B(-.192,.077-off,.11+off*.2),B(.031,.093-off,.115+off*.7),
                    .0034,drake?0x89867f:0x846242,.006,5);
            }
            if(!drake) for(let j=0;j<8;j++){
                const u=-.14+j*.027;
                for(let row=0;row<3;row++){
                    const h=.033+row*.017,v=.113-(u+.025)**2*1.21-.001*row;
                    rod(B(u,v,h),B(u+.016,v+.001,h+.007),.004,brown,.0008,4);
                }
            }
            // A shallow orange ankle and three toes under the water, trailing on the power stroke.
            const web=B(-.131,.084,-.067),leg=0xad5d2d;
            rod(B(-.042,.042,-.022),web,.008,leg,.004,5);
            for(let j=-1;j<1;j++) face(web,B(-.2,.085+.033*j,-.046),B(-.2,.118+.033*j,-.046),null,leg);
            // Broken, tapering wakes, well below the body rim.
            for(let j=0;j<2;j++){
                const wave=(t,s)=>B(.177-t*(.77+.25*j),.047+Math.sqrt(t)*(.235+.13*j)+s,.024/measure);
                for(let i=0;i<16;i++){
                    if(i===10+j||i===6-j)continue;
                    const t=i/16,v=(i+1)/16;
                    face(wave(t,0),wave(v,0),wave(v,.012*(1-v)+.001),wave(t,.012*(1-t)+.001),
                         j?0x719593:0x99b5ac,water);
                }
            }
        }
        if(drake){
            let last=body(-.181,0,.096);
            for(let j=0;j<8;j++){
                const t=2.36+j*.56,p=body(-.206+.022*Math.cos(t),0,.129-.023*Math.sin(t));
                rod(last,p,.006,ink,.005,5);
                last=p;
            }
        }
    }
    mallard(-618.28,136.16,-.88,true,-.17);
    mallard(-617.32,136.83,-1.16,false,.21);
}

}
{
{
    // Short meadow grass along the innermost arcs and the margins of the mown lawns.
    let seed=57823;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=256;
    const ink=sheet.getContext('2d');
    for(let i=0;i<8;i++){
        ink.save();ink.translate(i%4*256,i<4?0:128);
        ink.beginPath();ink.rect(2,2,252,124);ink.clip();
        const lean=rand()*30-15;
        for(let j=0;j<104;j++){
            const x=37+rand()*182,w=1.5+rand()*3;
            const end=x+lean+(x-128)*.18+20*rand()-10;
            const h=(34+rand()*75)*(1-Math.abs(x-128)/225);
            const l=rand()*15;
            const tone=ink.createLinearGradient(0,124,0,124-h);
            tone.addColorStop(0,'#384628');
            tone.addColorStop(.5,'hsl('+(74+rand()*19)+' 34% '+(31+l)+'%)');
            tone.addColorStop(1,'hsl('+(64+rand()*20)+' 39% '+(44+l)+'%)');
            ink.fillStyle=tone;
            ink.beginPath();ink.moveTo(x,126);ink.quadraticCurveTo(x-w,125-h*.69,end,125-h);
            ink.quadraticCurveTo(x+w,125-h*.69,x+w,126);ink.fill();
        }
        if(i>=6)for(let j=0;j<(i===6?2:4);j++){
            const x=43+j*43+rand()*25,y=20+rand()*28;
            ink.strokeStyle='#82903a';ink.lineWidth=1.6;
            ink.beginPath();ink.moveTo(x+6,126);ink.quadraticCurveTo(x-6,61,x,y);ink.stroke();
            ink.save();ink.translate(x,y);ink.rotate(rand()-.5);ink.scale(1,.48+rand()*.4);
            ink.fillStyle='#fff9e3';
            for(let k=0;k<10;k++){
                ink.rotate(tau/10);ink.beginPath();ink.ellipse(5,0,4.7,1.55,0,0,tau);ink.fill();
            }
            ink.beginPath();ink.arc(0,0,3.7,0,tau);ink.fillStyle='#e9b948';ink.fill();ink.restore();
        }
        ink.restore();
    }
    const mat=new THREE.CanvasTexture(sheet);
    mat.colorSpace=THREE.SRGBColorSpace;mat.anisotropy=4;
    const turf=batch('Nygårdsparken · plenkanter',{map:mat,alphaTest:.36,roughness:1},false);
    extraBatches.push(turf);
    // Restrict path checks to the local cells. Distance is to the segment, not just the vertices.
    const near=new Map(),cell=(x,z)=>Math.floor(x/6)*1024+Math.floor(z/6);
    for(const id of ids){
        const pts=wayMap.get(id).points;
        const r=[482985880,721317277,721317278,524600222,4805232,1243305660].includes(id)?1.15:
            [4704396,4787838,4787839,4805391,4805395,194773924].includes(id)?2.29:1.8;
        for(let i=1;i<pts.length;i++){
            const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z;
            const segment=[x,z,dx,dz,dx*dx+dz*dz||1,r*r];
            for(let a=Math.floor((Math.min(x,u)-r)/6);a<=Math.floor((Math.max(x,u)+r)/6);a++)
            for(let b=Math.floor((Math.min(z,v)-r)/6);b<=Math.floor((Math.max(z,v)+r)/6);b++){
                const key=a*1024+b;if(!near.has(key))near.set(key,[]);
                near.get(key).push(segment);
            }
        }
    }
    let clumps=0;
    function sow(x,z,size,bloom){
        if(clumps>=5240||Math.hypot(x-f.x,z-f.z)<14.31||Math.hypot(x-upperF.x,z-upperF.z)<7.68)return;
        const roads=near.get(cell(x,z));
        if(roads)for(const [a,b,u,v,len,r] of roads){
            const t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/len));
            if((x-a-t*u)**2+(z-b-t*v)**2<r)return;
        }
        const h=size*(.74+.47*rand()),w=h*(.98+.38*rand());
        const ang=rand()*tau, shade=rand()<.5?0xfffbe5:0xe5eee2;
        for(let j=0;j<2;j++){
            const a=ang+j*1.57,dx=w*Math.cos(a),dz=w*Math.sin(a);
            const left=ground(x-dx,z-dz,-.026),right=ground(x+dx,z+dz,-.026);
            const bend=V(dz*.22,h,-dx*.22);
            const k=bloom&&j===0?6+Math.floor(rand()*2):Math.floor(rand()*6);
            face(left,right,right.clone().add(bend),left.clone().add(bend),shade,turf,[256*(k%4)+2,k<4?2:130,252,124]);
        }
        clumps++;
    }
    // Broken crescents leave open approaches and clear sight lines across both lawns.
    for(const [pool,r,start,end,n] of [[f,14.4,2.96,4.86,880],[f,14.4,-.33,1.43,820],[upperF,7.74,.97,2.43,334]]){
        for(let i=0;i<n;i++){
            const a=start+rand()*(end-start),d=r+rand()**2*(.75+.85*(1+Math.sin(a*17)));
            sow(pool.x+d*Math.cos(a),pool.z+d*Math.sin(a),.13+.048*rand(),rand()<.037);
        }
    }
    for(const [x,z,u,v,n] of [
        [-654,33,-631,35,324],[-653,40,-638,58,380],[-640,56,-633,65,335],
        [-629,41,-615,49,275],[-592,73,-587,78,285],[-586,78,-572,98,435],
        [-599,92,-597,110,354],[-591,113,-580,115,298],
        [-662,-8,-648,18,350],[-714,-142,-707,-135,160],[-737,-133,-729,-129,180]
    ]){
        for(let j=0;j<n/10;j++){
            const t=rand(),a=x+(u-x)*t+rand()*3-1.5,b=z+(v-z)*t+rand()*3-1.5;
            const bloom=rand()<.1;
            for(let k=0;k<10;k++){
                const theta=rand()*tau,d=rand()*.96;
                sow(a+Math.cos(theta)*d,b+Math.sin(theta)*d,.14+.08*rand(),bloom&&rand()<.27);
            }
        }
    }
}

}
{
    {
        // Water fan above the bronze children, with a broken rim of droplets.
        let seed=883972;
        const glint=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        for(let i=0;i<26;i++){
            const a=tau*i/26,r=.43+.078*glint(),height=.425+.053*glint();
            const jet=t=>f.clone().add(radial(a,.017+r*t,5.195+height*t*(2-t)));
            for(let j=0;j<5;j++){
                const l=j*.2,v=l+.2;
                rod(jet(l),jet(v),.012-l*.007,i%4?0xbfdbd7:0xeef6ef,.012-v*.007,3,water);
            }
            if(i%3){
                const tip=jet(1.07+glint()*.31);
                rod(tip,tip.clone().add(radial(a,.015,-.036)),.012,0xe1f1ee,.005,3,water);
            }
        }
        // Short low wavelets carry the light of the sky between turbulent outfalls.
        for(let i=0;i<172;i++){
            const a=tau*glint(),r=2.33+2.94*glint(),s=.023+.174*glint();
            const p=(u,d,h)=>f.clone().add(radial(a+u/r,r+d,.426+h));
            const shade=[0x7c998e,0x8faea5,0x91aaa1,0x66847a,0xabc4b7][Math.floor(glint()*5)];
            face(p(-s,0,0),p(0,-.009-.024*glint(),.013),p(s,0,0),p(0,.011,.003),shade,water);
        }
    }

}
{
{
    // Svanedammen. The right-hand normal in world X/Z points up the bank.
    let marshSeed=187939;
    const next=()=>((marshSeed=(Math.imul(1664525,marshSeed)+1013904223)>>>0)/4294967296);
    const bank=path(24051992);
    const pick=a=>a[Math.floor(next()*a.length)];
    const shades=[0x516033,0x566941,0x6a783e,0x5a6b3d,0x495d33,0x839050,0x767038];

    // Taper to a point, with the older leaves curving down at the tips.
    function sword(root,angle,height,reach,w,tone,drop){
        const F=frame(root,angle);
        const a=F(0,-w*.62),b=F(0,w*.62);
        const c=F(.18*reach,w,height*.61),d=F(.18*reach,-w,height*.61);
        face(a,b,c,d,tone);
        const e=F(.61*reach,w*.61,height*.91),f=F(.61*reach,-w*.61,height*.91);
        face(d,c,e,f,tone);
        face(f,e,F(reach,0,height*(1-drop)),null,tone);
    }
    function flag(root,a,bloom){
        const h=.58+next()*.19;
        for(let i=-4;i<=4;i++) {
            const spread=Math.abs(i)/4;
            sword(root,a+(i<0?Math.PI:0)+next()*.49,h*(1-.35*spread),.05+.32*spread,.026,
                pick([0x475e37,0x61763f,0x74844e,0x546d40]),spread*.29);
        }
        if(!bloom)return;
        const tip=root.clone().add(radial(a,.064,h+.093));
        rod(root,tip,.009,0x758044,.005,4);
        for(let k=0;k<3;k++){
            const T=frame(tip,a+k*tau/3);
            face(T(0,0),T(.035,-.018,.011),T(.071,0,-.018),T(.035,.018,.011),0xd5ad3e);
            face(T(0,0),T(.011,-.013,.032),T(.026,0,.056),T(.011,.013,.032),0xe3c463);
        }
    }
    function fern(root,a){
        for(let k=0;k<5;k++){
            const F=frame(root,a+k*2.39996);
            const span=.32+next()*.21,h=.28+next()*.24;
            const p=(t,v=0)=>F(span*t*t,v,h*(2.22*t-1.46*t*t));
            const tone=pick([0x4b6032,0x526735,0x6c8045,0x6b7839,0x40582e]);
            for(let j=0;j<4;j++){
                const t=j/4;
                face(p(t,-.006),p(t,.006),p(t+.25,.005),p(t+.25,-.005),tone);
            }
            for(let j=0;j<6;j++)for(const side of [-1,1]){
                const t=.23+j*.118+(side>0?.024:0);
                const width=side*(.047+.054*Math.sin(4.1*t))*(1-.4*t);
                face(p(t),p(t+.08,width*.61),p(t+.135,width),p(t+.088),tone);
            }
        }
    }
    function rush(root,a,tall){
        const h=(.26+next()*.23)*(tall?1.22:1);
        for(let i=0;i<11;i++)sword(root,a+2.4*i,h*(.62+.44*next()),.09+.29*next(),
            .011+.011*next(),pick(shades),.15+next()*.54);
        if(tall)for(let i=0;i<3;i++){
            const A=a+i*2.4,tip=root.clone().add(radial(A,.13,h+.11+.17*next()));
            rod(root,tip,.006,0x7e8044,.004,3);
            rod(tip,tip.clone().add(radial(A,.024,.109)),.015,0x907045,.002,4);
        }
    }
    // Individual short banks, each described by one survey edge, not a continuous fringe.
    for(const [i,count,kind] of [[1,9,1],[4,6,0],[25,5,1],[37,8,2],[42,8,1],[55,5,0],
        [60,7,2],[73,7,0],[81,7,1],[105,5,2],[128,7,0],[138,5,2]]){
        const A=bank[i],B=bank[i+1],angle=Math.atan2(B.z-A.z,B.x-A.x);
        for(let j=0;j<count;j++){
            const t=.11+.78*(j+.14+.68*next())/count;
            const at=A.clone().lerp(B,t).add(radial(angle-tau/4,.68+next()*.62));
            if(closeToPath(at.x,at.z,1.02))continue;
            const root=ground(at.x,at.z,-.045);
            if(root.y<.76)continue;
            const yaw=angle+next()*.93-.46;
            if(kind===2&&j%2===0)fern(root,yaw);
            else if(kind===1&&j%3!==2)flag(root,yaw,j===1||j===4);
            else rush(root,yaw,kind!==2&&j%3===0);
        }
    }
}

}
{
{
    // The eight nozzles shoot inwards. Travel from rim to bowl, then
    // shed shorter arcs from the scalloped lip into the pool below.
    let seed=813233;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const pos=[],flight=[],drop=[];
    function spray(source,dest,lift,diameter,opacity){
        const delta=dest.clone().sub(source);
        pos.push(source.x,source.y,source.z);
        flight.push(delta.x,delta.y,delta.z,lift);
        // y(t)=y0+t*dy+lift*t*(1-t), with gravity 9.81 m/s².
        drop.push(rand(),Math.sqrt(4.905/lift),diameter,opacity);
    }
    for(let k=0;k<8;k++){
        const a=tau*k/8,at=(r,h)=>radial(a,r,h);
        for(let j=0;j<94;j++){
            const scatter=.04+.17*rand()**2;
            const end=at(1.12,2.5).add(radial(tau*rand(),scatter,(rand()-.5)*scatter));
            spray(at(4.91,.57),end,8.3+(rand()-.5)*.44,.013+.025*rand(),.38+.53*rand());
        }
        for(let j=0;j<40;j++){
            const lip=at(1.39,2.46).add(radial(a+tau/4,.09*(rand()-.5)));
            const impact=at(1.67,.425).add(radial(tau*rand(),.09*rand()));
            spray(lip,impact,2.04+.12*rand(),.016+.023*rand(),.32+.53*rand());
            spray(impact,impact.clone().add(radial(tau*rand(),.05+.28*rand())),.07+.54*rand()**2,.013+.022*rand(),.3+.5*rand());
        }
    }
    for(let i=0;i<230;i++){
        const a=tau*rand(),height=.425+.053*rand();
        // The crest of the small fan above the bronze is halfway through its flight.
        spray(radial(a,.017,5.195),radial(a,.877+.16*rand(),5.195),height*4,.012+.017*rand(),.31+.49*rand());
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('arc',new THREE.Float32BufferAttribute(flight,4));
    geo.setAttribute('droplet',new THREE.Float32BufferAttribute(drop,4));
    geo.boundingSphere=new THREE.Sphere(V(0,2.6,0),5.6);
    geo.boundingBox=new THREE.Box3(V(-5,.4,-5),V(5,5.7,5));
    const uniforms={seconds:{value:0},halfHeight:{value:1}};
    const mat=new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,uniforms,
        vertexShader:`
            uniform float seconds,halfHeight;
            attribute vec4 arc,droplet;
            varying float strength;
            void main(){
                float t=fract(droplet.x+seconds*droplet.y);
                vec3 p=position+t*arc.xyz;
                p.y+=arc.w*t*(1.0-t);
                vec4 eye=modelViewMatrix*vec4(p,1.0);
                gl_Position=projectionMatrix*eye;
                float size=droplet.z*halfHeight*projectionMatrix[1][1]/max(.2,gl_Position.w);
                gl_PointSize=clamp(size,1.35,9.0);
                float edge=smoothstep(.0,.10,t)*(1.0-smoothstep(.92,1.0,t));
                strength=edge*droplet.w*min(1.0,size/1.35)*(1.0-smoothstep(35.0,90.0,length(eye.xyz)));
            }`,
        fragmentShader:`
            varying float strength;
            void main(){
                vec2 d=gl_PointCoord*2.0-1.0;
                float shape=1.0-smoothstep(.20,1.0,dot(d,d));
                float glint=max(0.0,1.0-1.8*length(d+vec2(.25)));
                gl_FragColor=vec4(mix(vec3(.64,.82,.81),vec3(.98,1.,.99),glint),shape*strength);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`
    });
    const droplets=new THREE.Points(geo,mat);
    droplets.name='Nygårdsparken · fontenedråper';
    droplets.position.copy(f);
    droplets.userData.batched=true;
    const viewport=new THREE.Vector4();
    droplets.onBeforeRender=renderer=>{
        uniforms.seconds.value=performance.now()*.001;
        uniforms.halfHeight.value=renderer.getCurrentViewport(viewport).w*.5;
    };
    ctx.root.add(droplets);
}

}
{
{
    // Sheltered pockets on the wooded bank. A fine terrain-following patch
    // takes the trunk shadow down to a diffuse, irregular humus fringe.
    let state=948521;
    const roll=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    const cover=document.createElement('canvas');
    cover.width=cover.height=384;
    const brush=cover.getContext('2d'),soil=brush.createRadialGradient(192,192,18,192,192,163);
    soil.addColorStop(0,'rgba(29,23,13,.81)');
    soil.addColorStop(.37,'rgba(57,42,22,.66)');
    soil.addColorStop(.69,'rgba(78,62,31,.34)');
    soil.addColorStop(1,'rgba(87,82,40,0)');
    brush.fillStyle=soil;brush.fillRect(0,0,384,384);
    for(let j=0;j<1480;j++){
        const a=roll()*tau,r=40+123*roll(),x=192+r*Math.cos(a),z=192+r*Math.sin(a);
        brush.fillStyle=j<1200?(roll()<.5?'#644e302e':'#24230f40'):['#85723996','#a2784287','#786840a4','#59643093'][j%4];
        const l=j<1200?roll()*3:roll()*6+2;
        brush.beginPath();brush.ellipse(x,z,l,.43*l,tau*roll(),0,tau);brush.fill();
    }
    const tex=new THREE.CanvasTexture(cover);
    tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const humus=batch('Skogbunn · Nygårdsparken',{map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1},false);
    extraBatches.push(humus);
    const palette=[0xa4864b,0x705029,0x847340,0xb5935d,0x726535,0x8d6232];
    for(const {x,z,conifer} of rest.slice(0,119)){
        if(z<=-199||z>=-1||Math.abs(z-x-552)>71||closeToPath(x,z,1.28))continue;
        if(Math.hypot(x-upperF.x,z-upperF.z)<9.4||ctx.ground(x,z)<3)continue;
        const angle=roll()*tau,co=Math.cos(angle),si=Math.sin(angle);
        const radius=1.04+.36*roll(),depth=radius*(.76+.17*roll());
        const at=(u,v,h=.011)=>ground(x+u*co-v*si,z+u*si+v*co,h);
        const patch=(i,j)=>at((i/4-1)*radius,(j/4-1)*depth);
        for(let i=0;i<8;i++)for(let j=0;j<8;j++){
            const A=patch(i,j),B=patch(i,j+1),C=patch(i+1,j+1),D=patch(i+1,j);
            if(Math.abs(A.y+C.y-B.y-D.y)<.08)face(A,B,C,D,0xffffff,humus,[j*128,(7-i)*128,128,128]);
        }
        for(let k=0;k<4;k++){
            const theta=tau*roll(),r=.54+.47*roll();
            const u=Math.cos(theta)*r,v=Math.sin(theta)*r;
            for(let j=0;j<(conifer?2:6);j++){
                const a=tau*roll(),l=.038+roll()*.04,w=l*(.38+.29*roll());
                const dx=Math.cos(a),dz=Math.sin(a),cx=u+roll()*.34-.17,cz=v+roll()*.34-.17;
                const tip=at(cx+l*dx,cz+l*dz,.027),heel=at(cx-l*dx,cz-l*dz,.019);
                const col=palette[Math.floor(roll()*palette.length)];
                face(heel,at(cx-w*dz,cz+w*dx,.014),tip,null,col);
                face(tip,at(cx+w*dz,cz-w*dx,.012),heel,null,color(col).multiplyScalar(.72));
            }
            if(k%2===0){
                const joint=at(u,v,.024);
                rod(at(u-.15,v+.08,.022),joint,.012,0x5a422c,.009,4);
                rod(joint,at(u+.19,v+.04,.023),.009,0x60462c,.004,4);
                rod(joint,at(u+.074,v-.085,.02),.006,0x674b30,.003,3);
            }
        }
    }
}

}
{
// Flagghaugen climbing course. Follow the tree gaps, with an extra-high span over way 1112495235.
const iron=0x954532,lip=0x672c22,rope=0x524a41,bolt=0xbab9b0;
const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
const g=canvas.getContext('2d');
for(const [th,col] of [[3.8,'#544b40'],[1.9,'#bfb9a5']]){
    g.lineWidth=th;g.strokeStyle=col;g.beginPath();
    for(let k=-256;k<=512;k+=32){
        g.moveTo(k,0);g.lineTo(k+256,256);
        g.moveTo(k,0);g.lineTo(k-256,256);
    }
    g.stroke();
}
const meshTex=new THREE.CanvasTexture(canvas);
meshTex.wrapS=meshTex.wrapT=THREE.RepeatWrapping;
meshTex.colorSpace=THREE.SRGBColorSpace;meshTex.anisotropy=4;
const net=batch('Flagghaugen · tauverk',{map:meshTex,alphaTest:.32,roughness:.94},false);
extraBatches.push(net);
const stations=[
    [-829.6,-211.35,34.62, .43],
    [-832.25,-206.9,33.93,.13],
    [-831.56,-202.03,33.20,.1],
    [-825.93,-205.03,33.92,.12],
    [-821.08,-202.25,32.72,.05],
    [-820.95,-198.53,31.75,-.31],
    [-817.92,-190.52,30.10,-.35],
    [-814.72,-185.66,27.19,-.04],
    [-815.76,-179.14,23.78,.12],
    [-821.78,-178.96,22.15,-.04],
    [-817.8,-206.78,32.70,-.38]
];
const centers=stations.map(([x,z,y])=>V(x,y,z));
const spans=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[4,10]];
const ax=stations.map(() => new Set());
function socket(i,j){
    const d=centers[j].clone().sub(centers[i]),turn=stations[i][3];
    const side=Math.round((Math.atan2(d.z,d.x)-turn)*4/tau);
    ax[i].add((side+4)%4);
    return centers[i].clone().add(radial(turn+side*tau/4,.79));
}
function cable(p,q,r=.025,k=rope){rod(p,q,r,k,r,4)}
for(const [i,j] of spans){
    const p=socket(i,j),q=socket(j,i),dx=q.x-p.x,dz=q.z-p.z;
    const span=Math.hypot(dx,dz),theta=Math.atan2(dz,dx)+tau/4;
    const n=12,m=Math.max(4,Math.ceil(span/.98));
    const ring=(t,k,r=.647)=>p.clone().lerp(q,t).add(radial(theta,r*Math.cos(k*tau/n),r*Math.sin(k*tau/n)-span*.18*t*(1-t)));
    for(let u=0;u<m;u++){
        for(let k=0;k<n;k++){
            const a=ring(u/m,k),b=ring((u+1)/m,k),c=ring((u+1)/m,k+1),d=ring(u/m,k+1);
            face(a,b,c,d,0xd9d6cb,net,[0,0,span*1024/m,352]);
            if(k%3===0)cable(a,b,.033);
            if(u===0||u===Math.floor(m/2))cable(a,d,.03);
            if(u===m-1)cable(b,c,.03);
        }
    }
}
for(const [i,[x,z,y,turn]] of stations.entries()){
    const O=centers[i],P=frame(O,turn);
    const entry=[0,2,7,9,10].includes(i);
    const entrance=[3,2,0,2,3][[0,2,7,9,10].indexOf(i)];
    for(const dx of [-.79,.79])for(const dz of [-.79,.79]){
        const toe=P(dx,dz);toe.y=yAt(toe)-.17;
        const top=P(dx,dz,entry?1.36:1.18);
        rod(toe,top,.084,iron,.084,8);
        post(top,.04,.086,lip,.025,8);
        for(const h of [-.71,.71])post(P(dx,dz,h-.052),.104,.108,lip,.108,7);
        ctx.block(toe.x,toe.z,.17,.17,top.y-toe.y);
    }
    for(let s=0;s<4;s++){
        const a=turn+s*tau/4,Q=frame(O.clone().add(radial(a,.79)),a);
        for(const h of [-.71,.71])cable(Q(0,-.79,h),Q(0,.79,h),.05);
        if(ax[i].has(s))continue;
        if(entry&&s===entrance){
            for(const v of [-.58,.58])for(let k=-1;k<2;k++)
                box(Q(0,v+k*.137,-.65),.09,.12,1.31,k%2?0xaf6142:0x67544b,a);
            const steps=Math.max(1,Math.round((y-.69-yAt(Q(.83,0)))/.30));
            const end=Math.min(1.05,steps*.14),low=yAt(Q(end,0))-.1;
            for(const sign of [-1,1])cable(Q(0,sign*.33,-.69),Q(end,sign*.33,low-y),.032,bolt);
            for(let k=1;k<steps;k++)box(Q(end*k/steps,0,-.69+(low-y+.69)*k/steps),.17,.78,.068,0xb07b51,a);
        }else{
            face(Q(0,-.78,-.7),Q(0,.78,-.7),Q(0,.78,.7),Q(0,-.78,.7),0xf2e7d1,net,[0,0,1600,1440]);
        }
    }
    for(const h of [-.704,.704])
        face(P(-.78,-.78,h),P(.78,-.78,h),P(.78,.78,h),P(-.78,.78,h),0xc9bfb0,net,[0,0,1536,1536]);
}

}
{
// Two still-water polygons in the city datum. The little islands remain dry.
const poolSheet=[];
function pondPlate(outline,islets,y){
 const rim=outline.map(([x,z])=>new THREE.Vector2(x,z));
 const cut=islets.map(ring=>ring.map(([x,z])=>new THREE.Vector2(x,z)));
 const faces=THREE.ShapeUtils.triangulateShape(rim,cut),v=[rim,...cut].flat();
 for(const [i,j,k] of faces)for(const p of [v[i],v[k],v[j]])poolSheet.push(p.x,y,p.y);
}
pondPlate(wayMap.get(24051992).points,[],.82);
pondPlate(upper,[
 [[-804.2,-309.5],[-804.7,-308.9],[-804.9,-308.1],[-804.7,-307.4],[-804.2,-307.2],[-803.5,-306.9],[-802.7,-306.6],[-802.1,-307.1],[-801.8,-307.8],[-801.8,-308.5],[-802.3,-308.9],[-802.9,-309.2],[-803.6,-309.4]],
 [[-806.5,-297.5],[-807.7,-297.3],[-808.2,-295.8],[-806.5,-294],[-806.2,-292.6],[-805.4,-291.7],[-804.7,-291.8],[-803.9,-292.5],[-803.5,-293.8],[-803.7,-295.7],[-805.1,-297]]
],26.79);
const poolGeo=new THREE.BufferGeometry();
poolGeo.setAttribute('position',new THREE.Float32BufferAttribute(poolSheet,3));
poolGeo.computeVertexNormals();
poolGeo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(poolSheet.length/3*2),2));
// Local reflection atlas. Red samples the high canopy and green the low
// bridge plane. Projecting each separately gives parallax without a second render.
const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=1024;
const mask=atlas.getContext('2d');
mask.scale(4,4);
mask.fillStyle='black';mask.fillRect(0,0,256,256);
let parkSeed=9981;
const randPond=()=>((parkSeed=Math.imul(parkSeed,1664525)+1013904223>>>0)/4294967296);
function parkCrown(x,z,h){
 const u=z<0?x+917:x+765,v=z<0?z+341:z-29;
 if(u<0||u>256||v<0||v>256||(z<0?v>75:v<75))return;
 const r=Math.max(1.3,Math.min(h*.33,7.2));
 for(let k=0;k<14;k++){
  const a=k*2.4,dist=r*.82*randPond();
  mask.fillStyle='rgb('+Math.round(143+randPond()*108)+',0,0)';
  mask.beginPath();mask.arc(u+dist*Math.sin(a),v+dist*Math.cos(a),r*(.27+.33*randPond()),0,tau);mask.fill();
 }
}
for(const t of trees)parkCrown(t.x,t.z,t.height||11);
for(let i=0;i<ctx.treeData.length;i+=5)parkCrown(ctx.treeData[i],ctx.treeData[i+1],ctx.treeData[i+3]);
mask.globalCompositeOperation='lighter';mask.lineWidth=2.92;mask.strokeStyle='#00ff00';
for(const id of [103842228,194773912,194773914]){
 const [a,b]=path(id);mask.beginPath();mask.moveTo(a.x+765,a.z-29);mask.lineTo(b.x+765,b.z-29);mask.stroke();
}
const poolMap=new THREE.CanvasTexture(atlas);poolMap.flipY=false;
const poolMat=new THREE.MeshLambertMaterial({map:poolMap,side:THREE.DoubleSide});
const pondClock={value:0};
poolMat.customProgramCacheKey=()=>'nygarden-reflection-1';
poolMat.onBeforeCompile=shader=>{
 shader.uniforms.pondTime=pondClock;
 const vary='varying vec3 pondEye; varying vec3 pondPoint;\n';
 shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pondPoint=position;
   pondEye=(cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix);
 `);
 shader.fragmentShader=vary+'uniform float pondTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 s=pondPoint.xz;
    bool highPool=pondPoint.y>20.;
    vec2 uvP=s+(highPool?vec2(917.,341.):vec2(765.,-29.));
    vec3 eyeP=normalize(pondEye);
    float px=length(fwidth(s));
    float tP=pondTime;
    float longP=sin(dot(s,vec2(1.9,3.8))+.86*tP+sin(.82*s.y));
    float waveP=sin(dot(s,vec2(5.,-14.5))+2.12*tP+1.32*longP);
    float capP=sin(dot(s,vec2(16.8,31.7))-2.86*tP+sin(s.x*4.6+longP));
    vec2 gradP=vec2(.011,-.014)*longP*(1.-smoothstep(.42,1.1,px))
        +vec2(.012,.023)*waveP*(1.-smoothstep(.14,.4,px))
        +vec2(-.015,.019)*capP*(1.-smoothstep(.048,.17,px));
    vec3 normalP=normalize(vec3(gradP.x,1.,gradP.y));
    vec3 rayP=reflect(-eyeP,normalP);
    vec2 leanP=rayP.xz/max(.16,rayP.y);
    vec2 crownUV=uvP+leanP*9.;
    crownUV.y=highPool?clamp(crownUV.y,1.,73.):clamp(crownUV.y,77.,255.);
    vec2 coverP=texture2D(map,uvP/256.).rg;
    float shadeP=texture2D(map,crownUV/256.).r;
    float deckP=highPool?0.:texture2D(map,(uvP+1.55*leanP)/256.).g;
    vec3 skyP=mix(vec3(.54,.68,.73),vec3(.14,.31,.46),clamp(rayP.y,0.,1.));
    vec3 leafP=mix(vec3(.115,.149,.046),vec3(.024,.048,.03),shadeP);
    vec3 imageP=mix(skyP,leafP,smoothstep(.08,.63,shadeP));
    imageP=mix(imageP,vec3(.028,.031,.026),deckP);
    float edgeP=1.-clamp(dot(normalP,eyeP),0.,1.);
    float amountP=.128+.63*pow(edgeP,2.75);
    vec3 depthP=mix(vec3(.025,.071,.063),vec3(.011,.027,.025),max(coverP.g,coverP.r));
    diffuseColor.rgb=mix(depthP,imageP,amountP);
    diffuseColor.rgb+=vec3(.45,.43,.36)*pow(max(dot(rayP,normalize(vec3(-.44,.5,.7))),0.),640.);
 `);
};
const stillWater=new THREE.Mesh(poolGeo,poolMat);
stillWater.name='Svanedammen og øvre dam';
stillWater.receiveShadow=true;stillWater.userData.batched=true;
stillWater.onBeforeRender=()=>{pondClock.value=performance.now()*.001};
ctx.root.add(stillWater);

}
{
{
    // Parkveien pond. Inner normals follow the winding of the surveyed bank.
    let seed=97351;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const points=upper.map(([x,z])=>V(x,26.79,z)),N=points.length;
    const normals=points.map((a,i)=>{
        const b=points[(i+1)%N];
        return V(a.z-b.z,0,b.x-a.x).normalize();
    });
    const miters=normals.map((v,i)=>{
        const m=normals[(i+N-1)%N].clone().add(v);
        return m.multiplyScalar(1/Math.max(.58,m.dot(v)));
    });
    const courses=[
        [0x484945,0x52534d,0x494743,0x54534c,0x454743],
        [0x696962,0x62625d,0x766e64,0x69675f,0x5f5e56],
        [0x81786a,0x7a7871,0x787166,0x706e66,0x827e76],
        [0xa5a196,0x999587,0x908d83,0x9c978e,0xa29c91]
    ];
    const iron=0x16352d,edgeIron=0x203f36;
    for(let j=0;j<N;j++){
        const next=(j+1)%N,a=points[j],b=points[next],length=a.distanceTo(b);
        const at=(t,h,d)=>up(a.clone().lerp(b,t),h).addScaledVector(miters[j],d*(1-t)).addScaledVector(miters[next],d*t);
        const band=(h,d,H,D,k)=>face(at(0,h,d),at(1,h,d),at(1,H,D),at(0,H,D),k);
        // Recessed pointing and continuous backing beneath the coping.
        band(-.31,.134,.567,.134,0x474640);
        band(.567,.134,.567,-.196,0x6a665f);
        band(.567,-.196,-.31,-.196,0x6b6661);
        const levels=[-.066,.133,.298,.483,.599];
        for(let layer=0;layer<4;layer++){
            const cap=layer===3;
            const count=Math.max(1,Math.round(length/(cap?1.14:.91+random()*.27)));
            let u=0;
            for(let i=0;i<count;i++){
                const end=i===count-1?1:(i+1+(random()-.5)*.34)/count;
                const gap=(cap?.007:.011)/length,l=u+gap,r=end-gap;
                u=end;
                const depth=cap?.241:.166+.054*random();
                const shoulder=cap?.228:depth-.014*random();
                const h=levels[layer]+.005,top=levels[layer+1]-.005+.007*random();
                const k=courses[layer][Math.floor(random()*5)];
                const p=at(l,h,depth),q=at(r,h,depth);
                const L=at(l,top-(cap?.014:0),shoulder),R=at(r,top-(cap?.014:0),shoulder);
                const d=cap?-.223:.129;
                face(p,q,R,L,k);
                face(p,L,at(l,top,d),at(l,h,d),k);
                face(q,R,at(r,top,d),at(r,h,d),k);
                if(cap){
                    const U=at(l,top,.208),W=at(r,top,.208);
                    face(L,R,W,U,0xb3aba0);
                    face(U,W,at(r,top,d),at(l,top,d),k);
                    face(at(l,top,d),at(r,top,d),at(r,h,d),at(l,h,d),k);
                }else face(L,R,at(r,top,d),at(l,top,d),k);
            }
        }
        // Open stone edge around the paved bend. Picket fence on the deeper wooded bank only.
        if(j>=3&&j<44)continue;
        const bays=Math.ceil(length/2.27);
        const pin=t=>{
            post(at(t,.56,0),.744,.039,iron,.032,5);
            post(at(t,1.298,0),.096,.042,edgeIron,.002,5);
            post(at(t,.577,0),.088,.067,iron,.056,5);
        };
        for(let i=0;i<bays;i++){
            const t=i/bays,w=(i+1)/bays;
            pin(t);
            for(const y of [.811,1.146])rod(at(t,y,0),at(w,y,0),.020,iron,.020,5);
            const n=Math.max(2,Math.round(length/bays/.18));
            for(let k=1;k<n;k++){
                const v=t+(w-t)*k/n;
                post(at(v,.582,0),.695,.013,edgeIron,.013,4);
                post(at(v,1.277,0),.059,.016,iron,.001,3);
            }
        }
        if(j===2)pin(1);
    }
    // Nested curved returns visible beside the end standard in the restoration photograph.
    for(const [k,adjacent] of [[3,4],[44,43]]){
        const base=up(points[k],.582),dir=points[adjacent].clone().sub(points[k]).normalize();
        const arc=(r,i)=>up(base,i===10?0:r*Math.cos(i*Math.PI/20)).addScaledVector(dir,r*Math.sin(i*Math.PI/20));
        for(const r of [.23,.565])for(let i=0;i<10;i++)rod(arc(r,i),arc(r,i+1),.022,iron,.022,4);
        for(let i=2;i<=8;i+=2)rod(arc(.21,i),arc(.692,i),.014,edgeIron,.004,4);
    }
}

}
{
{
    // The path through the stepped approach runs along x=-764.7.
    // Keep the tables on its building side and leave the serving hatch open.
    const metal=0x9da5a1, dark=0x444647, red=0x9d3832;
    function chair(q,a,k,level){
        const T=frame(q,a);
        for(const s of [-1,1]){
            for(const t of [-1,1]){
                const foot=T(.205*s,.207*t);
                if(!level)foot.y=yAt(foot)-.021;
                rod(foot,T(.165*s,.167*t,.43),.014,metal,.015,5,glass);
                post(foot,.031,.017,dark,.017,5);
            }
            rod(T(.165,.167*s,.41),T(.227,.184*s,.82),.014,metal,.014,5,glass);
            rod(T(-.165,.167*s,.416),T(.165,.167*s,.416),.013,metal,.013,5,glass);
        }
        // Pressed curved seat and back, the metal tubes show below the backrest.
        box(T(0,0,.424),.408,.425,.026,k,a);
        for(let j=0;j<5;j++){
            const u=(j-2)*.086,dx=.208-.71*u*u;
            box(T(dx,u,.63),.026,.09,.203,k,a+1.42*u);
        }
        for(let s of [-1,1])rod(T(.162,.17*s,.655),T(.166,.17*s,.812),.01,metal,.01,4,glass);
    }
    function table(q,chairs,square,level=false){
        const T=frame(q,.07);
        // Wide foot and the rolled return on a thin metal table top.
        spin(q,[[-.038,.232],[.015,.242,dark],[.032,.203,metal],[.052,.052,metal],
            [.681,.043,metal],[.696,.144,dark]],10);
        if(square){
            box(T(0,0,.694),.774,.735,.026,metal,.07);
            box(T(0,0,.72),.788,.744,.022,0xe7e2d8,.07);
        }else spin(q,[[.692,.035],[.699,.417,dark],[.727,.422,metal],[.742,.411,0xe5e2d8],[.743,.001,0xe5e2d8]],16);
        for(const [a,k,r] of chairs){
            const c=q.clone().add(radial(a,r));
            if(!level)c.y=yAt(c);
            chair(c,a,k,level);
        }
    }
    const ivory=0xd9dcd2;
    table(V(-762.29,30.478,-242.6),[[-1.67,red,.69],[1.39,red,.77]],false,true);
    table(V(-762.42,30.478,-239.46),[[-1.42,red,.74],[1.78,red,.73]],true,true);
    table(V(-762.32,30.478,-235.74),[[-1.54,red,.82],[1.32,red,.68]],true,true);
    for(const [a,r,chairs] of [
        [-1.48,8.15,[[-.08,red,.75],[2.82,red,.79]]],
        [-.93,8.35,[[.65,red,.76],[2.14,red,.73],[3.80,red,.71]]],
        [-.49,8.57,[[1.09,ivory,.73],[4.34,ivory,.76]]],
        [-.04,8.43,[[1.63,ivory,.74],[-1.44,ivory,.8],[3.04,ivory,.81]]]
    ])table(M(centre.clone().add(radial(a,r))),chairs,false);
    // Small wicker planter beside the outer red chairs.
    const pot=V(-762.68,30.478,-232.65);
    spin(pot,[[0,.137],[.286,.183,0x896242],[.307,.195,0xb28862],[.319,.18,0x906d49],[.307,.001,0x42372b]],10);
    for(let j=0;j<12;j++){
        const T=frame(pot,j*2.4), h=.60+.131*Math.cos(j*4.3),r=.194+.102*Math.cos(j*1.63);
        rod(T(.032,0,.3),T(r,0,h),.007,0x596634,.004,3);
        for(const d of [-1,1])face(T(r*.66,0,h*.66+.102),T(r,.069*d,h),T(r+.087,.115*d,h+.044),T(r+.047,.026*d,h+.058),j%2?0x647f41:0x8b9d54);
    }
    // Follow the pier line, with a soffit fixing just to the south of the oculus.
    const anchors=[[-765,-243.6],[-765,-237.3],[-765,-231.9],[-760.87,-231.16],[-757,-231.3],[-751.3,-228.1],[-749,-222.1]];
    const ink=0x333837, lamps=[0xa86522,0x2c6536,0xa03230,0x287784];
    let lamp=0;
    for(let i=1;i<anchors.length;i++){
        const end=([x,z])=>V(x,33.099,z);
        const p=end(anchors[i-1]),q=end(anchors[i]);
        const D=p.distanceTo(q),n=Math.max(3,Math.round(D/.65));
        const point=t=>up(p.clone().lerp(q,t),-.069*D*t*(1-t));
        if(i===3)post(q,.113,.021,ink,.024,5);
        for(let j=0;j<n;j++){
            const b=point((j+.5)/n);
            rod(point(j/n),b,.0085,ink,.0085,3);
            rod(b,point((j+1)/n),.0085,ink,.0085,3);
            const k=lamps[lamp++%lamps.length];
            spin(b,[[0,.013],[-.029,.019,ink],[-.042,.021,metal,glass],[-.055,.029,k,glass],
                [-.079,.042,k,glass],[-.103,.037,k,glass],[-.118,.024,k,glass],[-.124,.001,k,glass]],6);
        }
    }
}

}
    finish(paths,woodland(ctx,tools,[first,...rest],'Nygårdsparkens trær',120),...extraBatches);
}
export function parkBuilder(original) {
 return function nygardspark(ctx) {
  const after=new THREE.Group()
  after.name='Nygårdsparken · summer'
  ctx.root.add(after)
  summer({...ctx,root:after})
  if(new URLSearchParams(globalThis.location?.search).get('tour')!=='park')return
  const before=new THREE.Group()
  before.name='Nygårdsparken · original'
  ctx.root.add(before)
  const noop=()=>{}
  original({...ctx,root:before,block:noop,claim:noop,replaceTree:noop,replaceLamp:noop})
  ctx.root.userData.showPark=on=>{before.visible=!on;after.visible=on}
  before.visible=false
 }
}

{
// The three lower-pond footbridges have a generic opaque slab, parapets and
// surface in the Bergen bridges layer. These tight bounds come directly from
// bridges.pos.bin.bin, in local east / up / south metres. Keep all source
// vertices for roadSurface, collision, and the original comparison view.
const spans = [
  // OSM 103842228, 194773912, 194773914
  [-577.42, 1.29, 182.44, -570.73, 3.12, 189.07],
  [-639.57, 1.65, 145.22, -633.02, 3.48, 153.01],
  [-694.95, 1.65, 101.06, -691.34, 3.49, 108.81],
]
const masks = new WeakMap()

function bridgeIndices(scene) {
  // splitGeometry() puts all three spans in the same indexed 720 m tile.
  for (const mesh of scene.children) {
    if (!mesh.isMesh || !mesh.userData.shoreline || mesh.material.roughness !== .85) continue
    const geometry = mesh.geometry, box = geometry.boundingBox
    const before = geometry.index
    if (!before || !box || box.max.x < -571 || box.min.x > -694 ||
        box.max.z < 189 || box.min.z > 102) continue

    const p = geometry.attributes.position
    function spanAt(i) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      for (let s = 0; s < spans.length; s++) {
        const b = spans[s]
        if (x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]) return s
      }
      return -1
    }

    const keep = [], removed = [0, 0, 0]
    for (let i = 0; i < before.count; i += 3) {
      const a = before.getX(i), b = before.getX(i+1), c = before.getX(i+2)
      const s = spanAt(a)
      if (s >= 0 && spanAt(b) === s && spanAt(c) === s) removed[s]++
      else keep.push(a, b, c)
    }
    // Decline to mask a changed terrain export until it is surveyed again.
    if (removed.every(n => n === 104)) {
      geometry.setIndex(keep)
      const after = geometry.index
      geometry.setIndex(before)
      return { geometry, before, after }
    }
  }
  console.warn('Nygårdsparken: original bridge layout changed, retaining the base geometry.')
  return null
}

function fixBridges(scene, after) {
  if (!masks.has(scene)) masks.set(scene, bridgeIndices(scene))
  const mask = masks.get(scene)
  if (mask) mask.geometry.setIndex(after ? mask.after : mask.before)
}

parkFixes.push(fixBridges);
}

{
// Measured trees rooted on the bed of the pavilion pond. Mapped islands are
// excluded. Trunk and near/far crown batches share the same X/Z coordinates.
const wet = new Set(['-804.5,-312.5','-802.5,-312.5','-792.5,-308.5','-814.5,-306.5','-814.5,-302.5','-807.5,-289.5','-780.5,-284.5'])
const byCity = new WeakMap()
function fixClutter(scene,after) {
    let edits=byCity.get(scene)
    if(!edits){
        edits=[]
        for(const m of scene.children){
            if(!m.isInstancedMesh)continue
            const attr=m.instanceMatrix,a=attr.array
            for(let j=0;j<m.count*16;j+=16){
                const x=a[j+12],z=a[j+14]
                if(x< -815||x> -780||z< -313||z> -284||!wet.has(x+','+z))continue
                edits.push([attr,j+13,a[j+13]])
            }
        }
        byCity.set(scene,edits)
    }
    for(const [attr,i,y] of edits){
        attr.array[i]=after?y-65:y
        attr.needsUpdate=true
    }
}

parkFixes.push(fixClutter);
}

import {streamTrees} from './stream.js'
export function enablePark(scene,data) {
 const stream=streamTrees(scene,data,THREE)
 let display
 scene.traverse(obj=>{if(obj.userData.showPark)display=obj.userData.showPark})
 function set(after){ stream.show(after);display?.(after);for(const fix of parkFixes)fix(scene,after) }
 set(true)
 if(display)scene.userData.parkCompare=set
 return stream
}
