import {wood,tiles,zinc,concrete,glass} from '../../../../village/finishes.js'

// Leknesvegen terrace, western farmyards and houses on the bend.
// Rounded oriented footprints from OpenStreetMap contributors. The smaller
// envelopes leave room for porches and lean-tos. Colours and heights inferred.
const cream=0xeae6d8,red=0x963d31,grey=0xa4a6a2,ochre=0xc69454,slate=0x414548
const lots=[
  [3453,25284,11,9,2.29,cream],[3458,25360,11,8,2.21,red],
  [3438,25359,8,7,2.35,red,'garage'],[3526,25383,11,9,-2.7,grey],
  [3485,25402,14,9,2.26,cream],[3549,25413,10,8,-.98,ochre],
  [3505,25453,8,7,-2.59,cream,'garage'],[3518,25463,21,10,-.76,grey],
  [3592,25532,17,11,2.24,cream],[3610,25511,12,9,2.3,ochre],
  [3604,25555,10,9,2.24,grey],[3622,25576,14,10,-.89,cream],
  [3656,25564,13,9,-.84,red],[3677,25589,12,10,2.28,cream],
  [3699,25614,12,10,2.28,grey],[3715,25671,18,11,2.09,ochre],
  [3844,25651,14,9,2.11,cream],[3823,25668,7,6,-.96,red,'garage'],
  [3734,25702,9,8,-2.43,cream],[3752,25722,9,8,.66,grey],
  [3748,25760,13,8,2.12,red],[3760,25801,11,8,2.23,cream],
  [3734,25838,11,9,-.91,grey],[3745,25857,14,10,2.23,cream],
  [3755,25876,8,6,-.92,grey,'garage'],[3764,25884,14,10,-.92,grey],
  [3776,25916,20,9,-1.01,cream],[3800,25947,20,8,2.07,cream],
  [3519,26268,14,12,-.95,red,'barn'],[3532,26306,14,10,-.99,cream],
  [3659,26340,15,10,-.86,cream],[3690,26327,12,10,-2.43,ochre],
  [3712,26346,17,8,1.96,grey],[3738,26373,10,8,.71,cream],
  [3771,26376,16,11,2.21,cream],[3931,26358,12,9,-.9,red],
  [3791,26408,13,8,-.94,ochre],[3808,26411,7,7,-.92,cream,'garage'],
  [3819,26436,16,10,-.92,cream],[3825,26421,8,5,-1.56,grey,'garage'],
  [3669,26508,38,16,2.26,red,'barn'],[3691,26541,13,9,-.9,cream],
  [3801,26497,13,10,.61,grey],[3856,26504,10,7,-2.38,red,'garage'],
  [3867,26531,17,12,-.82,cream],[3979,26614,15,11,.53,grey],
  [3971,26646,15,11,-.75,cream],[4000,26673,13,10,-.78,red],
  [3808,26686,11,8,-.95,cream],[3782,26722,19,10,-.93,ochre],
  [3834,26834,21,11,2.28,grey]
]

export function clear(x,z){
  if(x<3300||x>4300||z<25250||z>26850)return false
  if(((x-3660)/115)**2+((z-26506)/83)**2<1 ||
     ((x-3520)/64)**2+((z-26292)/84)**2<1)return true
  return lots.some(([u,v,w,d])=>Math.abs(z-v)<20 && (x-u)**2+(z-v)**2<(w/2+d/2+3)**2)
}

function pane(f,x,y,w,h){
  const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2
  f.quad([a,c,.06],[b,c,.06],[b,d,.06],[a,d,.06],glass(0x394f5a),[.64,.73,1.26,1.19])
  const trim=f.near(300)
  trim.quad([x-.04,c,.095],[x+.04,c,.095],[x+.04,d,.095],[x-.04,d,.095],cream)
  trim.quad([a-.1,c-.09,.095],[b+.1,c-.09,.095],[b+.1,c,.095],[a-.1,c,.095],cream)
}

function building(b,w,d,color,type){
  const barn=type==='barn',home=!type
  const h=home?(w>14?5.3:3.7):barn?5.8:2.7
  const slope=home?.58:.42,peak=h+slope*d/2,r=d/2+.38
  const roof=home&&color===cream?0x8c503e:slate
  b.box(0,-2.5,0,w+.05,5,d+.05,{layer:concrete,color:0x918d84})
  for(const s of [-1,1]){
    const side=b.local(0,0,s*d/2,s<0?Math.PI:0)
    const end=b.local(s*w/2,0,0,s*Math.PI/2)
    for(const [wall,a] of [[side,w/2],[end,d/2]]){
      const boards=wall.finish(wood,[4,0,0],[0,4,0])(color)
      wall.quad([-a,0,0],[a,0,0],[a,h,0],[-a,h,0],boards)
      if(wall===end)wall.tri([-a,h,0],[a,h,0],[0,peak,0],boards)
      if(home){
        for(const t of [-1,1]){
          pane(wall,t*a*.57,1.54,wall===end?1.25:1.93,1.38)
          if(h>5)pane(wall,t*a*.57,4.04,1.25,1.2)
        }
        if(wall===end)pane(wall,0,h+.6,.93,1.14)
      }
    }
    const finish=b.finish(home?tiles:zinc,[4,0,0],[0,0,s*4])(roof)
    b.box(0,peak-r*slope/2+.055,s*r/2,w+.82,.17,r*Math.hypot(1,slope)+.03,finish,0,s*Math.atan(slope))
    b.near(300).box(0,peak-r*slope-.03,s*r,w+.85,.19,.11,cream)
    if(home){
      side.box(0,1.09,.08,1.15,2.18,.17,0x574739)
      side.near(300).box(0,2.46,.55,2.2,.16,1.4,roof,0,.12)
    }else{
      const gate=barn?4.1:2.31
      end.box(0,gate/2,.05,4.5,gate,.14,barn?0x67332a:cream)
      if(barn)for(let x=-w/2+2;x<w/2;x+=3.4)pane(side,x,3.45,1.55,.81)
    }
  }
  if(home)b.near(520).box(-w*.24,peak+.1,.56,.7,1.93,.74,0x665b51)
}

export function build({g,height}){
  const village=g.near(1200)
  for(const [x,z,w,d,yaw,color,type] of lots){
    const site=village.local(x,0,z,yaw)
    let low=height(x,z),high=low
    for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
      const y=height(x+u*site.c+v*site.s,z-u*site.s+v*site.c)
      low=Math.min(low,y)
      high=Math.max(high,y)
    }
    if(low<=0||high-low>5)continue
    building(site.local(0,Math.min(low+4.8,(high+low)*.5+.55),0),w,d,color,type)
  }
  const field=g.near(520)
  for(const [x,z,count] of [[3623,26502,7],[3621,26505,5],[3536,26285,4]]){
    for(let i=0;i<count;i++){
      const u=x+1.17*i,v=z-1.08*i
      field.local(u,height(u,v)+.63,v,.75).rod([0,0,-.63],[0,0,.63],.7,0xdfe1da,10)
    }
  }
}
