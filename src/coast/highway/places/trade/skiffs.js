import {glass} from '../../../village/finishes.js'

// Local origin at the transom. Each station describes the run, beam
// and sheer. The outer knuckle, rub strip and rolled gunwale turn into
// the cockpit lining, so one set of stations also gives the recess.
const stations=[
 [0,.84,.55],[.24,1,.53],[.52,.99,.56],[.74,.86,.64],
 [.88,.63,.72],[.96,.34,.78],[1,.065,.81]
]
const steel=0xa8b2ad,graphite=0x333d40,screen=glass(0x4d646c)
const finishes=[0xe7e5dc,0xe0ddd0,0xd4dbdb,0xe6e4dc]
const stripes=[0x364d63,0x974438,0x537573,0x243954]

export function skiff(g,length,variant){
 const mid=g.near(180),fine=g.near(80),beam=length*.192
 const white=finishes[variant%4],stripe=stripes[variant%4]
 const walkaround=variant%3!==0
 const colors=[0x6f3c33,white,stripe,white,graphite,white,0xb0b5ad]
 for(const s of [-1,1]){
  let prev
  for(let i=0;i<stations.length;i++){
   const [t,w,h]=stations[i],x=w*beam*s,z=t*length
   const cut=Math.max(0,t-.65)**2*length
   const p=[[0,-.39,z-cut],[x*.77,.015,z-.52*cut],[x*.9,.26,z-.3*cut],
    [x*.92,.324,z-.25*cut],[x,h-.055,z],[x,h,z],[x*.86,h+.006,z],[x*.66,.168,z-.48*cut]]
   if(prev){
    for(let j=0;j<colors.length;j++)g.quad(prev[j],prev[j+1],p[j+1],p[j],colors[j])
    const center=v=>[0,v[1],v[2]]
    g.quad(center(prev[7]),prev[7],p[7],center(p[7]),0x838b88)
    if(i>=4)g.quad(center(prev[6]),prev[6],p[6],center(p[6]),white)
    if(i===4){
     g.quad([0,.17,prev[7][2]],prev[7],prev[6],center(prev[6]),0xbdbdb0)
    }
   }
   prev=p
  }
 }
 // Close the bow and the transom, then drop in the aft bench.
 function end(z,x,h,cut){
  g.tri([0,-.39,z-cut],[-x*.77,.015,z-.52*cut],[x*.77,.015,z-.52*cut],0x6f3c33)
  g.quad([-x*.77,.015,z-.52*cut],[x*.77,.015,z-.52*cut],[x,h,z],[-x,h,z],white)
 }
 end(length,beam*.065,.81,.1225*length)
 end(0,.84*beam,.55,0)
 mid.box(0,.329,.34,1.55*beam,.309,.38,white)
 mid.box(0,.49,.34,1.57*beam,.045,.395,variant%2?0x907759:0x58676f)
 const motor=mid.local(0,0,-.32)
 motor.box(0,.22,.125,.241,.53,.43,graphite)
 motor.box(0,-.086,0,.147,.631,.218,0x393d3b)
 motor.box(0,.688,0,.394,.49,.441,variant%2?graphite:0x616b75,0,-.089)
 motor.box(0,.939,-.019,.337,.056,.383,graphite)
 fine.box(0,.775,-.234,.273,.056,.014,0xc1c3bc)
 if(walkaround){
  const f=g.local(0,0,length*.59),detail=f.near(180),a=beam*.59
  f.box(0,.532,0,a*2,.706,.84,white)
  f.box(0,.914,0,a*2+.03,.071,.862,stripe)
  f.quad([-a,.94,.41],[a,.94,.41],[a*.94,1.421,.11],[-a*.94,1.421,.11],screen)
  detail.box(0,1.428,.11,1.92*a,.039,.046,steel)
  for(const s of [-1,1]){
   f.quad([a*s,.94,-.41],[a*s,.94,.41],[a*.94*s,1.421,.11],[a*.94*s,1.421,-.26],screen)
   detail.rod([a*s,.94,.41],[a*.94*s,1.428,.11],.026,steel)
   detail.rod([a*.94*s,1.428,-.26],[a*.94*s,1.428,.11],.023,steel)
  }
  detail.box(0,.389,-.83,.782,.407,.437,white)
  detail.box(0,.634,-.83,.82,.086,.48,0x5d676d)
  detail.box(0,.771,-1.037,.81,.34,.098,0x737c7c,0,-.19)
  if(variant%3===2){
   for(const s of [-1,1])detail.rod([s*a,.927,-.412],[s*a,1.87,-.71],.032,steel)
   detail.box(0,1.883,-.37,a*2+.3,.109,1.182,white)
   detail.rod([0,1.89,-.67],[0,2.29,-.67],.026,steel)
   detail.box(0,2.272,-.67,.104,.122,.104,0xe1dec7)
   for(const s of [-1,1])detail.rod([s*a,1.428,.11],[s*a,1.86,.07],.03,steel)
  }
 }else{
  mid.box(0,.432,length*.46,beam*1.88,.086,.285,0xbba686)
  mid.box(0,.387,length*.72,beam*1.52,.303,.472,white)
 }
 // Low half rail around the foredeck. A short pennant staff is
 // omitted on the open boats so their sheer reads clearly.
 for(const s of [-1,1]){
  const at=(i,y)=>[s*beam*stations[i][1]*.94,stations[i][2]+y,stations[i][0]*length]
  for(let i=3;i<=5;i++){
   fine.rod(at(i,0),at(i,.236),.018,steel,5)
   mid.rod(at(i,.236),at(i+1,.236),.019,steel,5)
  }
 }
 mid.rod([-.061*beam,1.046,length],[.061*beam,1.046,length],.019,steel,5)
}
