// Strandkaien from the fish market towards Nordnes. Front corners and
// roof levels adapted from the local Bergen survey in the Hordaland grid.
// x, z, bearing (Frame yaw), frontage, eaves, ridge, render, roof, bays
const slate=0x504e4e, tile=0xa04e37
const blocks=[
  [1209.5,46214.6,2.699,25.6,21.4,28.4,0xf1e5cc,slate,9], // Scandic Torget
  [1186.4,46203.6,2.699,17.9,21.4,28.1,0xd3af9f,tile,5],
  [1170.3,46196,2.645,16.25,21.7,27.8,0xa25849,tile,5], // Aasegården
  [1156,46188.3,2.623,43.8,21.5,28.2,0xf2eee1,tile,14], // Kløverhuset
  [1108,46160.9,2.568,33.8,25.8,29.2,0xc3bdaf,slate,10], // Wallendahl
  [1079.8,46142.3,2.542,20.4,21.6,27.6,0xeae3d5,slate,6],
  [1063.2,46130.4,2.531,39.15,22.2,29.2,0xe5dfce,tile,15]
]

function panel(g,x,y,z,w,h,color){
  const a=x-w/2,b=x+w/2
  g.quad([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],color,[.65,.65,1,1])
}

function pitched(g,a,b,y,h,color,wall){
  g.quad([a,y,.2],[b,y,.2],[b,h,-7.5],[a,h,-7.5],color)
  g.quad([a,h,-7.5],[b,h,-7.5],[b,y,-15.2],[a,y,-15.2],color)
  g.tri([a,y,.2],[a,h,-7.5],[a,y,-15.2],wall)
  g.tri([b,y,-15.2],[b,h,-7.5],[b,y,.2],wall)
}

function parapet(g,x,w,h,color,stepped=false){
  g.box(x,22.6,-1.85,w,3.6,4.2,color)
  if(stepped){
    g.box(x,25.6,-1.85,w*.73,2.5,4.2,color)
    g.box(x,27.9,-1.85,w*.4,2.2,4.2,color)
  }else{
    g.tri([x-w/2,24.4,.25],[x+w/2,24.4,.25],[x,h,.25],color)
    for(const s of [-1,1]){
      const edge=x+s*w/2
      const a=s<0?edge:x,b=s<0?x:edge,lo=s<0?24.4:h,hi=s<0?h:24.4
      g.quad([a,lo,.25],[b,hi,.25],[b,hi,-7.5],[a,lo,-7.5],slate)
    }
  }
  for(const side of [-1,1])panel(g,x+side*w*.17,21.7,.32,1.23,1.9,0x46515a)
  panel(g,x,25,.32,1.3,1.4,0x46515a)
}

function terminal(g){
  // Three adjoining ticket halls with folded sheet-metal roofs.
  const f=g.local(1101.7,0,46134.5,2.569)
  f.box(21,.7,7,47,2,27,0x878581)
  for(let j=0;j<3;j++){
    const x=8.1+13.2*j
    f.box(x,3.75,7.5,11.9,4.3,15,0xafa99d)
    f.quad([x-6,5.9,15],[x+6,5.9,15],[x+3.9,8.9,15],[x-3.9,8.9,15],0xe0dacc)
    const folds=[[-6,5.9],[-3.9,8.9],[3.9,8.9],[6,5.9]]
    for(let i=0;i<3;i++){
      const [a,y]=folds[i],[b,h]=folds[i+1]
      f.quad([x+a,y,15.5],[x+b,h,15.5],[x+b,h,-.5],[x+a,y,-.5],i===1?0xbd7160:0x983c2d)
    }
    panel(f,x,7.2,15.1,7.1,1,0x3c494d)
    for(const dx of [-3.4,0,3.4])panel(f,x+dx,2,15.1,3,3.4,0x33454a)
  }
}

export function opposite({g}){
  const row=g.near(1600)
  terminal(row)
  blocks.forEach(([x,z,yaw,w,eaves,ridge,wall,roof,bays],i)=>{
    const f=row.local(x,0,z,yaw),front=f.near(720),step=w/bays
    // Vary the apron height slightly between intersecting blocks.
    f.box(w/2,.7,7,w+2,2+.012*i,20,0x93918d)
    const depth=i===4?38.7:15
    f.box(w/2,eaves/2,-depth/2,w,eaves,depth,wall)
    if(i===4){
      f.box(w/2+1,27.5,-19.6,w-2,3.4,37,0xeee7d8)
      f.box(10,30.5,-14,13,2.6,9,slate)
      panel(front,w/2,2,.07,w,8.3,0x64594e)
    }else if(i===3){
      pitched(f,0,27.8,eaves,ridge,roof,wall)
      pitched(f,27.8,w,eaves,ridge,slate,wall)
      f.box(28.8,12,-27.9,30,24,26,wall)
      for(const u of [4.7,13.9,23.1]){
        const top=u===13.9?29.8:27.6
        f.box(u,(21+top)/2,-4.9,5.2,top-21,5.4,wall)
        panel(front,u,top-1.6,-2.12,4.7,1.1,0x424c53)
      }
      parapet(f,35.8,9,29,wall,true)
    }else pitched(f,0,w,eaves,ridge,roof,wall)

    if(i===0)for(const u of [7,18.6])parapet(f,u,8,29,wall,true)
    if(i===1)parapet(f,w/2,10.7,29.7,wall)
    if(i===5||i===6)f.box(w/2,22.7,-1.9,w*.66,3.6,4.2,wall)
    front.box(w/2,6.1,.35,w,.44,1.25,i===2?0x722c25:0x423e3c)
    for(let j=0;j<bays;j++){
      const u=(j+.5)*step
      panel(front,u,2.35,.15,step-.36,3.4,0x394243)
      for(let k=0;k<(i===4?5:4);k++){
        const wide=i===4||(i===2&&j%2===1)
        panel(front,u,6.8+k*3.57,.14,step*(wide ? .77 : .48),wide?2.65:2.1,
          (j+2*k+i)%5===0?0x63717a:0x39444c)
      }
      if((i===5||i===6)&&Math.abs(u-w/2)<w*.31)panel(front,u,21.6,.29,1.4,1.9,0x39444c)
    }
  })
}
