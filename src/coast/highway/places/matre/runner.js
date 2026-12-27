import {concrete,glass} from '../../../village/finishes.js'

// Roadside wheel, seen looking SE on E39 in August 2026. The visible
// annulus is open. Scale, bucket count and rear mounting are estimates.
const red=0xab3028, oxide=0x762822, steel=glass(0xc9c9bf), iron=0x414343
const turn=Math.PI*2
const xy=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z]

function boss(g){
  // Lathe the hollow boss, short turned lip and recessed red web.
  const section=[
    [.377,-.2,iron],[.377,.2,steel],[.398,.226,steel],[.546,.226,steel],
    [.559,.213,0x888e8b],[.559,.163,oxide],[.6,.13,red],[.69,.11,red],
    [.784,.15,oxide],[.784,-.15,red],[.69,-.11,red],[.6,-.13,oxide],
    [.559,-.163,0x888e8b],[.559,-.213,steel],[.546,-.226,steel],
    [.398,-.226,steel]
  ]
  for(let i=0;i<72;i++){
    const a=turn*i/72,b=turn*(i+1)/72
    for(let j=0;j<section.length;j++){
      const [r,z,c]=section[j],[R,Z]=section[(j+1)%section.length]
      g.quad(xy(a,r,z),xy(b,r,z),xy(b,R,Z),xy(a,R,Z),c)
    }
    if(i%4)continue
    const near=g.near(80)
    for(const s of [-1,1]){
      near.rod(xy(a,.481,.225*s),xy(a,.481,.232*s),.024,iron,10)
      near.rod(xy(a,.481,.232*s),xy(a,.481,.249*s),.017,0x858984,6)
    }
  }
}

function bucket(g,a){
  // Paired cups share a splitter. Sweep the lips around the wheel,
  // scooping back each bowl and cutting a notch at its outer tip.
  const cos=Math.cos(a),sin=Math.sin(a)
  function skin(u,v,back){
    const cross=Math.abs(v),edge=Math.sin(Math.PI*u)
    const r=.704+.535*u-.081*u**5*(1-cross)**4
    const z=v*(.156+.146*edge**.55)
    const bowl=edge*Math.sin(Math.PI*cross)
    const t=.135-.195*u-.154*bowl-.029*back
    return [cos*r-sin*t,sin*r+cos*t,z]
  }
  const n=8,m=10
  let prev
  for(let i=0;i<=n;i++){
    const row=[]
    for(let j=0;j<=m;j++){
      const u=i/n,v=2*j/m-1
      const p=skin(u,v,0),q=skin(u,v,1)
      row.push([p,q])
      if(j){
        const [left,back]=row[j-1]
        if(i){
          const [A,B]=prev[j-1],[C,D]=prev[j]
          const rim=j===1||j===m
          g.quad(A,left,p,C,rim?steel:0xbb372f,[.78,.97,1,.83])
          g.quad(D,q,back,B,rim?0x9aacae:red,[.72,.93,1,.8])
        }
        if(i===n||i===0)g.quad(left,back,q,p,i?steel:oxide)
      }
      if(i&&(j===0||j===m))g.quad(prev[j][0],p,q,prev[j][1],steel)
    }
    prev=row
  }
}

export function runner(frame){
  const g=frame.near(450)
  g.box(0,-.124,0,2.05,.65,1.02,{layer:concrete,color:0xaaa89f})
  g.box(0,.22,0,2.09,.062,1.065,{layer:concrete,color:0xcac9bb})
  g.shadow(0,.003,0,2.6,1.47,.43)
  for(const s of [-1,1]){
    const x=.422*s
    g.box(x,.28,0,.33,.06,.75,iron)
    for(const side of [-1,1]){
      g.box(x,.601,.223*side,.118,.62,.1,0x575958)
      g.box(x,.905,.145*side,.118,.109,.231,iron)
      for(const d of [-1,1])g.near(80).rod([x+.11*d,.31,side*.297],
        [x+.11*d,.35,side*.297],.024,0x858984,6)
    }
  }
  const wheel=g.local(0,1.62,0)
  boss(wheel)
  for(let i=0;i<24;i++)bucket(wheel,turn*(i+.5)/24)
}
