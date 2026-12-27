import {random} from '../../../../sites.js'

// The village-side shingle bar curls around the end of the Fv5444 bridge.
// Work in the actual bridge frame so the rocks die away below both rails.
export function build({roads,g,height}){
 const r=roads.find(r=>r.id===502)
 const i=r?.flags?.lastIndexOf(2)??-1
 if(i<0)return
 const [x,z]=r.points[i+1],[u,v]=r.points[i]
 const bank=g.near(180).local(x,0,z,Math.atan2(u-x,v-z))
 const rand=random(368033899)
 const tints=[0x99988c,0x8f8a7d,0xa19e91,0x767a77,0x666861,0x87837a,0xb1a492]
 for(const side of [-1,1]){
  for(let j=0;j<460;j++){
   const across=side*(6.45+rand()*22)
   const along=-2.1+rand()*10.5
   const p=bank.local(across,0,along)
   const y=height(p.x,p.z)
   if(y<.025||y>1.86||Math.hypot(across+18,along)<1.35)continue
   const size=.081+.38*rand()**3
   const rock=(size<.19?p.near(80):p).local(0,y,0,rand()*1.36-.68)
   const color=tints[Math.floor(rand()*tints.length)]
   const scale=.51+.39*rand(),top=.37+.41*rand()
   const rim=[],foot=[]
   for(let k=0;k<6;k++){
    const t=(k+rand()*.18)*Math.PI/3
    const a=size*Math.cos(t),b=size*scale*Math.sin(t)
    const h=height(p.x+rock.c*a+rock.s*b,p.z-rock.s*a+rock.c*b)-y
    foot.push([a,h-.045,b])
    rim.push([a*.74,h*.47+size*top*(.47+.27*rand()),b*.7])
   }
   const cap=[size*.08,top*size,-size*.08]
   const tone=y<.41?.62:1
   for(let k=0;k<6;k++){
    const m=(k+1)%6
    rock.quad(foot[k],rim[k],rim[m],foot[m],color,[.47,tone,tone,.47])
    rock.tri(rim[k],cap,rim[m],color,[tone,1.1*tone,tone])
   }
  }
 }
}
