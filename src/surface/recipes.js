import {faunaRecipes} from './profiles/fauna.js'

// In object space. One unit is the nominal body length, shell diameter or frond height.
// The tints below are linear reflectances. Each tile carries signed pigment strength.
const recipes=new Map()
function surface(tile,bright,dark,bump,scatter,pearl,axis,entries){
 for(const [id,params] of Object.entries(entries)){
  const [repeats,strength=1,override={}]=params
  if(recipes.has(id))throw Error('Duplicate surface '+id)
  recipes.set(id,{tile,repeats,strength,bump,bright,dark,scatter,pearl,axis,...override})
 }
}
surface('edible_crab',[.85,.61,.36],[.1,.032,.018],1.15,.10,.023,'all',{'edible-crab':[3.25]})
export const recipe=id=>recipes.get(id)
export const skinTiles=()=>[...new Set([...recipes.values()].map(r=>r.tile))]

// Palettes in the individual studies are in sRGB. Keep lighting math linear.
function tint(hex){
 return [16,8,0].map(s=>{
  const x=((hex>>s)&255)/255
  return x<=.04045?x/12.92:((x+.055)/1.055)**2.4
 })
}
const dyes=(a,b)=>({bright:tint(a),dark:tint(b)})
const fish=(tile,a,b,bump,scatter,pearl,entries)=>surface(tile,tint(a),tint(b),bump,scatter,pearl,'fish',entries)
const skin=(tile,a,b,bump,scatter,pearl,entries)=>surface(tile,tint(a),tint(b),bump,scatter,pearl,'all',entries)

// Scale pitch follows the spacing near the middle of each sculpted flank.
fish('cod',0xdce8e9,0x364854,1.10,.085,.22,{
 cod:[4.9,.66,{...dyes(0xe4ddbd,0x3d3925),bump:1.03,pearl:.145}],saithe:[4.64,.95],whiting:[4.64,1,{pearl:.34}],
 pollack:[4.64,1,dyes(0xebdbb1,0x52452e)],haddock:[4.64],tusk:[5.55,.82,dyes(0xfcd39e,0x593c21)],
 ling:[6.8,.80], 'blue-ling':[6.92,.8]
})
fish('wrasse',0xb5e6f8,0x692e18,1,.104,.24,{
 'ballan-wrasse':[4.36], 'cuckoo-wrasse':[6.21,.92,{...dyes(0x27b9fa,0x201b3f),pearl:.34}],
 'red-wrasse':[5.29,1,dyes(0xffe2d0,0x843f41)],goldsinny:[3.71,1,dyes(0xffe2ae,0x704127)]
})
fish('herring',0xedf9f4,0x3d5669,.92,.075,.68,{herring:[6.31]})
fish('salmon',0xd6eef4,0x183744,1.12,.095,.51,{salmon:[7.14],'sea-trout':[7.22,1,dyes(0xe3eadc,0x303f31)]})
fish('mackerel',0xcef0ff,0x3c689f,.9,.07,.60,{mackerel:[4.17]})
fish('redfish',0xffd89c,0x7e281e,1.17,.15,.20,{redfish:[4],gurnard:[4,1,dyes(0xf3e2c8,0x351c19)]})
fish('grenadier',0xd5cfc2,0x443d40,1.05,.06,.15,{grenadier:[4.5]})
fish('delicates',0xe7f7ff,0x48566f,.96,.15,.50,{
 'glacier-lanternfish':[3.95],'greater-argentine':[4.7,1,{pearl:.65}],'silvery-lightfish':[3.75]
})
fish('shark',0xc9d8d8,0x20282d,.76,.055,.07,{
 spurdog:[5], 'blackmouth-catshark':[5.17,.9], 'velvet-lanternshark':[4.8,.92,{bright:tint(0xc9b69d)}]
})
fish('slick',0xcacdd0,0x1d2631,1.12,.10,.16,{
 conger:[8],eel:[8.4,.94,dyes(0xc7bf88,0x33351c)],wolffish:[5.5,1.12],
 'glacial-eelpout':[6.5],rabbitfish:[4.66,.76,{...dyes(0xe5eee9,0x394455),pearl:.42}]
})
skin('monk',0xe1d8bf,0x291e18,1.16,.102,.026,{kvikksolvmonsteret:[11.72,1.16,dyes(0xb0aba2,0x261428)],anglerfish:[3.25,1.07],lumpsucker:[3.5,.81,dyes(0xb8d7ba,0x1e3944)]})
skin('ray',0xeadab4,0x382219,1.10,.08,.043,{'thornback-ray':[3.2],'arctic-skate':[3,1,dyes(0xba9c7c,0x2f1c15)]})
fish('flatfish',0xe6dfc7,0x3a2a19,1.05,.085,.092,{
 plaice:[4],halibut:[4.55,1,dyes(0xcfd1c1,0x252629)],flounder:[4.1,1,dyes(0xd4d0b7,0x241e17)],dab:[4.3]
})

// Shells and cuticle. Pore size changes with the animal, separate from the
// material masks on the eyestalks, the joints and the dark claw tips.
skin('lobster',0xfff5d7,0xc6762a,1.01,.06,.045,{lobster:[4]})
skin('prawn',0xfff7e3,0x8c3731,.94,.18,.11,{
 langoustine:[4.1,1,dyes(0xfff5eb,0xa94014)],'northern-shrimp':[4,1,dyes(0xfff5e7,0xc52f24)],
 'brown-shrimp':[4.13,1.07,dyes(0xfffce7,0x36190c)],'striped-shrimp':[4,1,dyes(0xfff7e3,0xa51b11)],
 'rockpool-prawn':[3.7,.88,dyes(0xccedff,0x4a1d15)]
})
skin('shore',0xe9d08b,0x322319,1.04,.083,.04,{
 'shore-crab':[3.1],'harbour-crab':[3.25,1,dyes(0xffe4b9,0x492c25)],'long-clawed-porcelain-crab':[3.4,.93],
 'spiny-squat-lobster':[4,1,dyes(0xffc693,0x601b1a)],'rugose-squat-lobster':[3.65,1,dyes(0xe3d9a4,0x4c2823)]
})
skin('spider',0xede7cb,0x301b14,1.15,.08,.021,{
 'great-spider-crab':[4],'long-legged-spider-crab':[3.88,.88],'toad-crab':[4.1],
 'troll-crab':[4.5,1,dyes(0xeac898,0x48221b)],'prideaux-hermit-crab':[4.1,.83],'hermit-crab':[3.85,.92]
})
skin('nacre',0xb8ad95,0x211817,1.09,.024,.21,{
 mussel:[3.5,1,dyes(0x9babb8,0x161927)],'horse-mussel':[3.8],'common-whelk':[3.52,1,{pearl:.074}],
 'common-periwinkle':[3.35,.98],'dog-whelk':[3.15,1.12,{pearl:.072}]
})
skin('chalk',0xf4ebd9,0x514331,1.06,.052,.038,{
 'flat-oyster':[3.3],scallop:[3.05,.96,dyes(0xffecd8,0x692c29)],limpet:[3.22],
 'common-rock-barnacle':[3.4,1.05],'rough-barnacle':[3.03,1.13]
})
skin('octopus',0xffecc7,0x58150d,1.12,.18,.087,{'curled-octopus':[5.5]})
skin('stars',0xffe6c2,0x572a21,.98,.107,.019,{
 starfish:[5],sunstar:[5.08],'red-cushion-star':[4.5,1,dyes(0xffcf93,0x6e1811)],'spiny-starfish':[5.55],
 'seven-armed-starfish':[5.24],'brittle-star':[5.86,.86],'feather-star':[5.85,.8]
})
skin('echino',0xfff2de,0x401d18,1.15,.04,.01,{
 'green-urchin':[5,.83,dyes(0xe5eec1,0x1c3516)],'edible-urchin':[4.81,.83,dyes(0xc3b3be,0x231423)],'sea-cucumber':[5]
})
skin('sponge',0xfff8e5,0x845122,.92,.22,.01,{'dead-mans-fingers':[4],'reef-coral':[4.2,.89],'cup-coral':[4.25,.95]})
skin('polyp',0xffe7e1,0x642b21,.89,.25,.048,{
 beadlet:[4,.87,dyes(0xff7346,0x400913)],'dahlia-anemone':[4.15],plumose:[4.5,.72],'sea-lemon':[4,.98,dyes(0xffefb3,0x872d13)]
})
surface('bell',[.847,.947,1],[.026,.068,.216],.75,.14,.10,'all',{
 'blue-jelly':[2.5],'moon-jelly':[2.52,.85],'helmet-jelly':[2.5,.96,dyes(0xfebf91,0x550e24)],'lions-mane':[2.63,1,dyes(0xfedac1,0x510e25)]
})
surface('cetacean',[.258,.310,.347],[.016,.022,.028],1.01,.03,.035,'fish',{
 minke:[5.3],orca:[5.2,.77],porpoise:[4.6,.84],'white-beaked-dolphin':[4.89],'white-sided-dolphin':[5.06],
 'pilot-whale':[5.3,.9],'fin-whale':[5.58],humpback:[5.97,1.13]
})
surface('seal',[.578,.578,.527],[.022,.021,.024],1.14,.074,.023,'fish',{'grey-seal':[4.1],'harbour-seal':[4]})
surface('kelp',[.78,.57,.27],[.033,.006,.003],1,.25,.048,'fish',{
 oarweed:[6],'forest-kelp':[6.28],'sugar-kelp':[5.77,1.09],'winged-kelp':[6.13,.91]
})
surface('wrack',[.597,.386,.070],[.038,.017,.006],1.17,.22,.04,'fish',{
 bladderwrack:[4.66,.82,{...dyes(0xffcd57,0x48200a),bump:.84,pearl:.016}],'knotted-wrack':[4.61],'toothed-wrack':[4.18],eelgrass:[5.3,.76,dyes(0xc0d57a,0x202c13)],
 dulse:[3.74,.99,dyes(0xd58570,0x300c1f)],'irish-moss':[4.38,.86,dyes(0xb55753,0x280c1b)]
})
faunaRecipes(fish,skin,dyes)
