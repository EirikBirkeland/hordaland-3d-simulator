// Pontoon numbers run from Flatøy towards Bergen, starting at one.
export function freeboard(i){
  return i===1||i===10 ? 1.78 : 3.08
}

// Stadium plan, 42 m across the road and 20.5 m along it.
const rim=[]
for(const side of [1,-1]){
  for(let k=-5;k<=5;k++){
    const angle=k*Math.PI/10
    rim.push([side*(10.75+10.25*Math.cos(angle)),side*10.25*Math.sin(angle)])
  }
}

function pontoon(g,top,draft){
  const at=(i,y)=>[rim[i][0],y,rim[i][1]]
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length
    const a=at(i,top),b=at(j,top)
    g.quad(at(i,-draft),at(i,.36),at(j,.36),at(j,-draft),0x576966,[.45,.9,.9,.45])
    g.quad(at(i,.36),a,b,at(j,.36),0xc5c3b9,[.55,1,1,.55])
    g.tri([0,top,0],b,a,0xb0b1ab,[.4,1,1])
  }

  // Bearing plinths sit within the flat underside of the steel box.
  for(const side of [-1,1]){
    const x=side*4
    g.shadow(x,top+.01,0,4.7,8.2,.42)
    g.box(x,top+.18,0,3.7,.36,7.1,0x91938f)
    const base=top+.36
    g.box(x,(base+5.18)/2,0,2.9,5.18-base,6.3,0xa4a5a0)
    g.box(x,5.365,0,3.2,.37,6.5,0x49555a)
  }
}

export function floats({frame,at}){
  for(let i=1;i<=10;i++){
    const s=i*113.25
    const g=frame(s).local(-1.4,-at(s).y,0).near(1600)
    const top=freeboard(i)
    pontoon(g,top,top===1.78 ? 5.6 : 4.3)
  }
}
