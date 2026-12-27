// Material boundaries for the unposed specimens, in thousandths of nominal
// length (carapace width on Cancer). The painters store linear RGB.
import {BufferAttribute} from '../../vendor/three/three.module.js'
import {recipe} from './recipes.js'
import {faunaEyes} from './profiles/fauna.js'

const {min,max,abs,sqrt,round}=Math
function ramp(a,b,x){
  const t=max(0,min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

// Centre in the XY plane and radii of the lens. Use the sculpted landmarks
// after the builders' snout offsets, bends and other changes of frame.
const fish={
  ...faunaEyes,
  'cuckoo-wrasse':[333,26.5,22,21.5], 'ballan-wrasse':[348,33,20,20],
  'red-wrasse':[340,23.5,23,23], goldsinny:[354.5,26,27,27], lumpsucker:[359,39,24,24],
  grenadier:[437,13,22.2,21.2], anglerfish:[282,96.9,22,19],
  cod:[391,16,18.5,18], saithe:[383,10.7,17,16], haddock:[406,13.9,24,23],
  pollack:[379,8.3,22,21], whiting:[384,2.4,22,21],
  tusk:[412,16,18,16], ling:[427,8,13,12], wolffish:[429,26,15,14], redfish:[371,25,41,37],
  herring:[414,23,21,21], mackerel:[407,15,19,19], salmon:[413,9,11.5,11.5], 'sea-trout':[424,11,14,14],
  eel:[461,5.3,6,5.8], conger:[448,5.9,9.6,9], gurnard:[349,41,32,29],
  'blue-ling':[419,11,18,16], 'glacial-eelpout':[412,28,12.2,11.4], 'blackmouth-catshark':[428,5,15.5,13.8],
  'glacier-lanternfish':[435,15,42,41], 'greater-argentine':[393,6,39,38],
  spurdog:[425,9,15,11.8], rabbitfish:[412,19,21.8,19.5],
  'velvet-lanternshark':[404,-1,21,16.1], 'silvery-lightfish':[372,22,48,47]
}
const mammal={
  'grey-seal':[407,56,10,8], 'white-beaked-dolphin':[378,-2,6.4,4.5], 'white-sided-dolphin':[368,-1,6.4,4.5],
  'harbour-seal':[447,36,11,8], orca:[378,1.3,4.4,3.4], porpoise:[403,4.9,6.3,4.9], minke:[283,-6,3.75,2.9],
  'pilot-whale':[381,-4,4.65,2.4], 'fin-whale':[286,-5,2.65,1.4], humpback:[271,-4,3.36,1.8]
}
// Flatfish look up. Use the two separate sockets on the
// pigmented side and the corneal pole at the end of each concentric loft.
const flat={
  plaice:[390,-38,423,8,16],dab:[396,-46,414,8,18],
  flounder:[409,-38,423,8,16.5],halibut:[379,-35,404,-2,12]
}
// Compound eyes are discrete globes. XYZ centre and radius distinguish
// the lens from its nearly concentric, larger stalk and orbital hood.
const crust={
  'edible-crab':[311,235,90,10], lobster:[378.125,206.25,65.625,20.4],
  'shore-crab':[347,299,200,26], 'harbour-crab':[348,365,211,35],
  'long-clawed-porcelain-crab':[421,380,204,41], 'great-spider-crab':[355,398,201,24],
  'long-legged-spider-crab':[320,578,173,29], 'toad-crab':[306,391,196,24],
  'troll-crab':[497,514,137,28], 'hermit-crab':[300,380,96,22.5], 'prideaux-hermit-crab':[277,363,73,21],
  'spiny-squat-lobster':[231,312,95,30], 'rugose-squat-lobster':[239,323,106,36],
  langoustine:[410,201,65,29], 'northern-shrimp':[315,35,63,23],
  'brown-shrimp':[478,142,26,15], 'striped-shrimp':[286,192,51,21], 'rockpool-prawn':[379,183,55,18]
}
const pelagic=new Set(['herring','mackerel','salmon','sea-trout'])
const silver=new Set([...pelagic,'greater-argentine','silvery-lightfish','glacier-lanternfish','sprat','horse-mackerel','garfish','blue-whiting'])
const polyps=new Set(['beadlet','dahlia-anemone','cup-coral','fireworks-anemone','burrowing-anemone','dahlia-deep'])
const sheetFauna=new Set(['dragonet','sea-scorpion','corkwing','butterfish','sprat'])
const scales=new Set(['cod','wrasse','herring','mackerel','salmon','redfish','grenadier','delicates','flatfish'])
export const hasScales=tile=>scales.has(tile)
const gadoids=new Set(['cod','haddock','pollack','saithe','whiting'])

// The builders emit each web, ray and cheek together. Find cuts crossed
// by no triangle to separate overlapping tissues at either resolution.
// Reuse the four output bytes as scratch space until the bounds of each
// piece have been read.
function boundaries(index,out){
  const reach=new Uint32Array(out.buffer)
  if(!index){reach[0]=reach.length-1;return reach}
  const t=index.array
  for(let k=0;k<t.length;k+=3){
    const a=t[k],b=t[k+1],c=t[k+2],i=min(a,b,c)
    reach[i]=max(reach[i],a,b,c)
  }
  return reach
}

// Red is the strength of the tile, green the gloss override, blue the
// transmitted light and alpha the additional iridescent response.
function put(out,i,detail,wet=0,scatter=0,iridescence=0){
  out[i*4]=round(255*detail)
  out[i*4+1]=round(255*wet)
  out[i*4+2]=round(255*scatter)
  out[i*4+3]=round(255*iridescence)
}

// Regular webs are sampled from root to tip along each ray. The first
// triangle reaches either the next ray or its second point, depending on
// the diagonal. In the latter case no triangle starts at the free tip.
// On closed webs read the second face, beyond the stitched perimeter.
function raySamples(reach,first,count){
  const closed=count>=12&&count%2===0&&reach[first]-first>=count/2
  const start=closed?first+count/2:first
  const jump=reach[start]-start
  if(jump<2||jump>count/2)return 0
  const stride=reach[start+jump-2]===0?jump-1:jump
  return stride>=2&&count%stride===0?stride:0
}

// Keep texture off the whole pupil and iris. A narrow moist fold sits
// between the clear dome and the skin, without a ring of raised scales.
function cornea(out,i,r,skin){
  const glass=ramp(1.15,.91,r),edge=ramp(.98,1.32,r)
  const fold=(1-glass)*(1-edge)
  put(out,i,skin*edge,glass+.22*fold,.13*fold)
}

export function anatomy(id,mesh,size){
  const {index,attributes:{position,color}}=mesh.geometry
  const n=position.count,p=position.array,c=color?.array
  const out=new Uint8Array(n*4),attr=new BufferAttribute(out,4,true)
  const shell=crust[id],eye=fish[id]||mammal[id],sole=flat[id]
  const skate=id==='arctic-skate'||id==='thornback-ray',octo=id==='curled-octopus'
  const polyp=polyps.has(id)
  if(!(shell||eye||sole||skate||octo||polyp)){
    const jelly=id==='moon-jelly'||id==='blue-jelly'||id==='helmet-jelly'||id==='lions-mane'
    const bell=mesh.name?.startsWith('Bell')||mesh.material?.roughness<.4
    for(let i=0;i<n;i++) {
      if(id==='kvikksolvmonsteret'&&mesh.name!=='Mantle')put(out,i,0,1)
      else if(jelly){
        // Bell diameter is the nominal size. The thick central dome thins
        // into the scalloped skirt. Dense internal folds scatter less
        // through-light than the fine, low-alpha tentacles.
        const density=color?.itemSize===4?ramp(.23,.87,c[4*i+3]):0
        if(bell){
          const x=p[3*i]/size,z=p[3*i+2]/size
          const skirt=ramp(.20,.48,sqrt(x*x+z*z))
          put(out,i,.67-.26*skirt,.34-.07*skirt,.56+.31*skirt-.06*density)
        }else put(out,i,.11+.17*density,.17+.06*density,.93-.33*density)
      }
      else out[4*i]=255
    }
    return attr
  }
  const reach=boundaries(index,out)
  // Only the flatfish, skates and octopus leave the unit conversion on
  // the builder's group. Asset parts already have that matrix baked in.
  const unit=1000*(mesh.parent?.userData?.size ? mesh.parent.scale.x : 1)/size
  const crab=id==='edible-crab',lobster=id==='lobster',angler=id==='anglerfish'
  const grenadier=id==='grenadier',male=id==='cuckoo-wrasse',shiny=silver.has(id)
  const eel=id==='eel'||id==='conger',furOrHide=!!mammal[id]
  const whale=id==='pilot-whale'||id==='fin-whale'||id==='humpback'
  const polar=id==='arctic-skate'
  const tile=recipe(id)?.tile,scaled=hasScales(tile),gadoid=gadoids.has(id)
  const cartilage=tile==='shark'||id==='rabbitfish'
  const sculpin=id==='sea-scorpion',dragonet=id==='dragonet'
  const ordered=id!=='blackmouth-catshark'&&(!faunaEyes[id]||sheetFauna.has(id))
  let last
  for(let first=0;first<n;first=last+1){
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
    last=first
    for(let i=first;i<=last;i++){
      last=max(last,reach[i])
      const x=p[i*3]*unit,y=p[i*3+1]*unit,z=p[i*3+2]*unit
      x0=min(x0,x);x1=max(x1,x)
      y0=min(y0,y);y1=max(y1,y)
      z0=min(z0,z);z1=max(z1,z)
    }
    const count=last-first+1,w=x1-x0,h=y1-y0,b=z1-z0
    const X=(x0+x1)*.5,Y=(y0+y1)*.5,Z=abs(z0+z1)*.5
    if(shell){
      const [ex,ey,ez,radius]=shell
      const globe=max(abs(X-ex),abs(Y-ey),abs(Z-ez))<.17*radius &&
        w>1.6*radius&&w<2.4*radius&&h>1.4*radius&&b>1.45*radius
      const glint=lobster&&abs(X-390.4)<1&&abs(Y-221)<1&&abs(Z-71.8)<1
      const hair=crab&&count===5||lobster&&count===8
      const whisker=lobster&&x0>460&&y0>164&&w>120||crab&&x0>290&&x1>352&&x1<450&&b<40
      const jaw=crab&&X>500&&w<68&&Z<280
      const fan=lobster&&x1< -320&&w>100
      for(let i=first;i<=last;i++){
        if(globe||glint){put(out,i,0,1);continue}
        if(hair||whisker){put(out,i,hair?.05:.18,.07,hair?.17:.3);continue}
        const x=p[i*3]*unit,y=p[i*3+1]*unit,z=abs(p[i*3+2]*unit)
        const r=c?.[3*i]??0,g=c?.[3*i+1]??0,blue=c?.[3*i+2]??0
        // Use pigment and location together. Protect the russet stipple on
        // Cancer and leave blue-white flecks on Homarus's back intact.
        const ivory=crab?ramp(.27,.62,g/(r+.001))*ramp(.07,.25,blue)*ramp(280,208,y):
          ramp(.32,.69,r)*ramp(.19,.46,g)*ramp(.65,.96,r/(g+.001))
        const claw=jaw?1:crab?ramp(453,517,x)*ramp(346,273,z)*ramp(.14,.042,r):
          lobster?ramp(718,897,x)*ramp(195,165,y):0
        const smooth=max(ivory,claw)
        put(out,i,(fan?.65:1)*(1-.83*smooth),.18*ivory+.38*claw,fan?.44:.06*ivory)
      }
      continue
    }
    if(octo||polyp){
      const lens=octo&&abs(X-27)<3&&abs(Y-262)<4&&abs(Z-99)<3&&w>40&&w<48
      // Tube anemones droop below the disc, so follow each filament's
      // ordered cross-sections instead of treating height as its taper.
      const tube=id==='burrowing-anemone'&&y1>145
      const arm=polyp&&y0>110&&w<480&&b<480&&max(w,h,b)>105
      for(let i=first;i<=last;i++){
        const tissue=octo?ramp(198,53,p[3*i+1]*unit):
          tube?.35+.65*ramp(.08,.92,(i-first)/max(1,count-1)):
          arm?.38+.62*ramp(y0,y0+max(1,h)*.87,p[3*i+1]*unit):0
        if(lens)put(out,i,0,1)
        else put(out,i,1-(octo?.68:.86)*tissue,.08+.17*tissue,.13+.59*tissue)
      }
      continue
    }

    // Small catchlight patches are separate from the iris in several
    // builders. Reject large pieces of skin passing behind an orbit.
    let lens=false
    if(sole){
      const [a,u,b,v,r]=sole
      const z=(z0+z1)*.5
      lens=w>2.6*r&&w<3.4*r&&min(max(abs(X-a),abs(z-u)),max(abs(X-b),abs(z-v)))<.25*r
    }else if(skate){
      lens=abs(X-(polar?350:376))<6&&abs(Z-(polar?54:33))<7&&Y>35&&w<72
    }else if(angler){
      lens=abs(X-282)<5&&abs(Y-92)<5&&abs(Z-80)<5&&w>55&&w<70
    }else if(sculpin){
      // The concave base of the raised socket extends deep into the head.
      lens=abs(X-eye[0])<9&&y1>80&&Z>45&&((w>85&&w<100)||w<8)
    }else{
      const [ex,ey,rx,ry]=eye
      const near=abs(X-ex)<(whale?1.08:.64)*rx&&abs(Y-ey)<(whale?1.31:.74)*ry
      const catchlight=w<.65*rx&&h<.65*ry&&(c?.[3*first+2]>.14||furOrHide)
      lens=near&&w<(whale?10:4.1)*rx&&h<(whale?12:3.6)*ry&&
        ((w>1.35*rx&&h>1.3*ry&&count>24)||catchlight)
    }
    if(lens){
      for(let i=first;i<=last;i++){
        const x=p[3*i]*unit,y=p[3*i+1]*unit,z=abs(p[3*i+2]*unit)
        let u,v
        if(angler){
          // Inverse of the turret's tilted basis in piscatorius. Discard
          // depth so the convex pupil and the flatter iris share a radius.
          const dx=x-282,dy=y-96.9,dz=z-79.75
          u=.038746*dx-.001911*dy-.026581*dz
          v=-.014493*dx+.044971*dy-.024692*dz
        }else if(sculpin){
          u=(x-eye[0])/26
          v=(.917*(y-70)-.4*(z-88))/24.44
        }else if(dragonet){
          // The dragonet looks upward. Chord distance from the outward
          // pole keeps the buried rear half of its globe matte.
          const depth=.5*(y-eye[1])+.8660254*(z-27)
          u=sqrt(max(0,2*(1-depth/eye[3])));v=0
        }else if(sole){
          const dx=x-p[3*last]*unit,dy=y-p[3*last+1]*unit,dz=z-abs(p[3*last+2]*unit)
          u=sqrt(dx*dx+dy*dy+dz*dz)/sole[4];v=0
        }else if(skate){
          u=(x-(polar?350.5:376.6))/(polar?11.3:13.3)
          v=(z-(polar?56.6:36.7))/(polar?4.6:9.5)
        }else{
          u=(x-eye[0])/eye[2];v=(y-eye[1])/eye[3]
        }
        cornea(out,i,sqrt(u*u+v*v),gadoid?.04:eye&&!furOrHide?.66:1)
      }
      continue
    }
    if(skate){
      const disc=w>430&&b>490, sail=x1< -285&&w<80&&h>8
      const pelvic=x1<100&&x0> -120&&b>65&&w>55
      for(let i=first;i<=last;i++){
        const z=abs(p[3*i+2]*unit),y=p[3*i+1]*unit
        // The shoulders are muscular, with thin, flexible wing tips.
        const wing=disc?ramp(80,335,z):pelvic?.63*ramp(25,110,z):0
        const thin=sail?ramp(y0,y1,y):wing
        put(out,i,1-.39*thin,.11*thin,.47*thin)
      }
      continue
    }
    if(furOrHide){
      for(let i=first;i<=last;i++)put(out,i,1)
      continue
    }
    // The raised edge of the gill cover and the tapering chin barbel
    // are separate from the surrounding scale rows on the gadoid models.
    if(gadoid&&x0>420&&y1< -22&&Z<5&&b<14&&h>12){
      for(let i=first;i<=last;i++){
        const tip=ramp(y1,y0,p[3*i+1]*unit)
        put(out,i,0,.16+.06*tip,.19+.42*tip)
      }
      continue
    }
    const cover=gadoid&&x0>230&&x1<350&&h>85&&w>60&&Z>25
    let fin=false
    const tail=x0< -393&&x1< -265
    const adipose=(tile==='salmon'||tile==='delicates')&&x1< -172&&x0> -345&&Y>22&&Z<9&&w<89
    if(angler){
      // The branched fringe is made of 5×3 or 9×5 leaf grids, plus
      // 11×6 capped stems. Exclude those and individual skin granules
      // from the overlapping cone-shaped teeth near the jaw corners.
      const leaf=count===15||count===45||count===68
      const teeth=!leaf&&count>25&&x0>300&&w<30&&b<25&&abs(Y)<25&&h>2
      const lure=y1>185&&x0>320
      if(teeth||leaf||lure){
        for(let i=first;i<=last;i++){
          if(teeth)put(out,i,.08,.44,.13)
          else put(out,i,lure?.18:.26,.14,lure?.65:.81)
        }
        continue
      }
      fin=(x1< -45&&w>22&&b<20)||(b>54&&x1<100&&y1<15)||(x0>90&&x1<220&&y1< -30&&w>58)
    }else if(sole){
      fin=(h<27&&b>120&&w>450)||(x1<305&&w>54&&w<170&&Y>34&&h>13&&b>40)||
        (x0>140&&x1<340&&w>54&&w<150&&y1<0&&b>20)
    }else if(id==='butterfish'){
      fin=(Z<5&&w>50&&x1<395)||(x0>300&&x1<398&&w>10&&Y<0)
    }else if(grenadier){
      fin=(b<12&&Z<6&&w>12&&h>4)||(x1<337&&x0>182&&w>17&&(Z>61||Y< -70))
    }else if(eel){
      fin=(w>450&&w<850&&h>28)||(w>40&&w<95&&h>25&&b>18&&X>255&&X<380)
    }else{
      const median=b<23&&Z<11&&w>38&&w<805&&h>15&&x1<385
      // Exclude the upright opercular flaps, and the redfish's bony jaw.
      const paired=Z>18&&b>16&&w>46&&w<280&&h>17&&Y<26&&(
        (X<253&&h<1.18*w)||(X<284&&b>42&&w>83&&h<1.17*w)||(Y< -63&&X<269))
      const finlet=id==='mackerel'&&x0> -325&&x1< -150&&w>20&&w<32&&Z<4
      fin=median||(paired&&(!sculpin||x1<250))||finlet||adipose||(dragonet&&b>115&&x1<370)
    }
    // The flatfish builders close the trunk with two poles *after* adding
    // the tail sheet, so this web lies inside the trunk's index range.
    let webStart=first,webEnd=last
    if(sole&&w>900&&x0< -445){
      webEnd=last-2
      webStart=webEnd+1
      while(webStart>first&&p[3*(webStart-1)]*unit< -330)webStart--
      fin=webStart<=webEnd
    }
    const webCount=webEnd-webStart+1
    // Wrapped fin sections and the additional species use the measured
    // span where the sculpt does not guarantee a regular ray layout.
    const stride=fin&&ordered?raySamples(reach,webStart,webCount):0
    const transposed=sole&&stride*stride>webCount
    const coverWidth=cover?raySamples(reach,first,count):0
    const finRoot=tail?-x1:Z>18?Z-.5*b:abs(Y)-.5*h
    const finSpan=max(1,tail?w:Z>18?b:h)
    // The pelagic master joins both lips across the snout, enclosing the
    // far eye in the same index span. Its disc starts exactly on the
    // pupil axis and ends before the nares, beyond its outermost ring.
    const bridge=pelagic.has(id)&&w>190&&w<877&&x1>498&&z0<0&&z1>0
    let disc=false
    for(let i=first;i<=last;i++){
      const x=p[3*i]*unit,y=p[3*i+1]*unit,z=abs(p[3*i+2]*unit)
      if(bridge){
        const dx=x-eye[0],dy=y-eye[1]
        if(abs(dx)+abs(dy)<.001&&p[3*i+2]<0)disc=true
        if(disc){
          const radius=sqrt(dx*dx+dy*dy)/eye[2]
          if(radius<1.4){
            cornea(out,i,radius,.66)
            continue
          }
          disc=false
        }
      }
      const r=c?.[i*3]??0,g=c?.[i*3+1]??0,blue=c?.[i*3+2]??0
      const flash=male?.91*ramp(.035,.63,blue-max(r,.66*g)):
        shiny?.57*ramp(.085,.46,min(g,blue))*ramp(405,267,x):0
      if(fin&&i>=webStart&&i<=webEnd){
        const dist=tail?-x:Z>18?z:abs(y)
        const j=i-webStart
        const along=!stride?(dist-finRoot)/finSpan:
          transposed?Math.floor(j/stride)/(webCount/stride-1):(j%stride)/(stride-1)
        const thin=ramp(.01,.93,along)
        // Ray relief and pigment are modelled directly in the web. Even
        // a weak normal map from the flank reveals scales on the membrane.
        const detail=scaled?0:cartilage?.78-.33*thin:.38-.21*thin
        const scatter=cartilage||adipose?.19+.42*thin:.39+.52*thin
        put(out,i,detail,.09+.12*thin,scatter,flash*(.29+.35*thin))
      }else if(angler){
        const gum=ramp(260,355,x)*ramp(43,20,abs(y))*ramp(1.55,2.65,r/(g+.001))
        put(out,i,1-.84*gum,.32*gum,.09+.24*gum)
      }else{
        const snout=eye?ramp(eye[0]-120,eye[0]+40,x):0
        // On cod and its close relatives, end the scale field over the
        // operculum. The curved margin reaches furthest back at mid-height.
        const detail=gadoid ? 1-.96*ramp(211,303,x-.006*(y+6)**2) : 1-.48*snout
        const fold=coverWidth?ramp(.36,.03,abs(((i-first)%coverWidth)/(coverWidth-1)-.55)):0
        put(out,i,detail*(1-.83*fold),.08*snout+.21*fold,.28*fold,flash)
      }
    }
  }
  return attr
}
