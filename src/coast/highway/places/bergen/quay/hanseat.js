import {glass,wood,tiles,concrete} from '../../../../village/finishes.js'

const green=0x26493a, straw=0xe7c07b, ochre=0xd49642, pane=glass(0x354147)

function panel(f,x,y,z,w,h,c){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
  f.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],c)
}

function sash(f,x,y,trim){
  panel(f,x,y,.035,1.24,1.54,trim)
  panel(f,x,y,.054,1.04,1.34,pane)
  const close=f.near(90)
  panel(close,x,y,.07,.055,1.35,straw)
  for(const dy of [-.22,.22])panel(close,x,y+dy,.075,1.06,.04,straw)
  close.box(x,y-.76,.08,1.34,.09,.19,trim)
}

function arcade(f,n,span){
  const bay=span/n
  for(let i=0;i<n;i++){
    const x=(i+.5)*bay-span/2
    for(const [r,z,c] of [[.94,.04,straw],[.8,.059,green],[.69,.08,pane]]){
      panel(f,x,1.23,z,2*r,2.14,c)
      const point=a=>[x+r*Math.cos(a),2.3+r*Math.sin(a),z]
      for(let j=0;j<8;j++)f.tri([x,2.3,z],point(j*Math.PI/8),point((j+1)*Math.PI/8),c)
    }
    panel(f,x,1.55,.1,.075,2.77,green)
    panel(f,x,2.3,.11,1.46,.1,green)
    for(const y of [5.3,8.15])sash(f,x,y,straw)
    f.near(90).box(x,9.48,.12,.24,.37,.27,straw)
  }
  f.box(0,3.61,.1,span,.51,.22,green)
  for(const y of [3.31,3.91,6.67,9.7])f.box(0,y,.09,span,.13,.25,straw)
}

// OSM ways 331274588 and 331274553 share the party wall at local x=4.7.
export function hanseat({g}){
  const b=g.local(1276.6,2.43,46024.95,-.826)
  const m=b.near(340)
  const red=b.finish(wood,[0,3.8,0],[4,0,0])(0xa33826)
  b.box(2.48,-1,-12.65,14.36,2,25.3,{layer:concrete,color:0x756e61})
  b.box(0,4.5,-12.65,9.4,9,25.3,red)
  b.tri([-4.7,9,0],[4.7,9,0],[0,13.7,0],red)
  b.tri([4.7,9,-25.3],[-4.7,9,-25.3],[0,13.7,-25.3],red)
  for(const s of [-1,1]){
    const clay=b.finish(tiles,[0,0,4],[3,-s*3,0])(0x82422c)
    b.box(s*2.37,11.41,-12.65,6.84,.16,25.86,clay,0,0,-s*Math.PI/4)
    m.box(s*2.37,11.4,.28,6.84,.17,.1,green,0,0,-s*Math.PI/4)
    sash(m,s*.91,10.15,green)
  }
  for(const y of [3.28,6.15,8.98])m.box(0,y,.083,9.4,.15,.17,green)
  for(const x of [-3.45,-1.15,1.15,3.45]){
    for(const y of [4.71,7.56])sash(m,x,y,green)
    m.box(x,1.52,.07,1.95,3.04,.16,green)
    panel(m,x,1.66,.16,1.68,2.43,pane)
    panel(m,x,1.66,.17,.08,2.43,straw)
    panel(m,x,2.22,.18,1.68,.08,straw)
  }

  // Murtasken turns the corner into Finnegårdsgaten.
  b.box(7.18,4.96,-12.65,4.96,9.92,25.3,ochre)
  b.box(7.18,9.98,-12.65,5.32,.21,25.63,0x574838)
  arcade(m.local(7.18,0,0),2,4.96)
  arcade(m.local(9.66,0,-12.65,Math.PI/2),10,25.3)
}
