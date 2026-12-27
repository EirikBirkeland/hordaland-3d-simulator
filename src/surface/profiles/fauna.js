import {profiles} from '../../species/index.js'

// Convert longitudinal distance from the nose to the model's signed X.
// One set of orbit measurements drives the wet cornea and the moving pupil.
export const faunaEyes={}
for(const profile of Object.values(profiles)){
 if(!profile.rig)continue
 const [u,y,rx,ry]=profile.rig.eye
 faunaEyes[profile.id]=[500-u,y,rx,ry]
}

export function faunaRecipes(fish,skin,dyes){
 // Pelagic scutes and silvered flanks. Keep a smaller ripple on the
 // fine scales of the garfish than on the laterally compressed sprat.
 fish('herring',0xecfff9,0x344857,.91,.09,.66,{
  sprat:[4.24,.94],garfish:[8.3,.55,{...dyes(0xe6feff,0x134954),bump:.68}],
  'horse-mackerel':[5.55,.76,{pearl:.57}]
 })
 fish('cod',0xe1eafa,0x324358,1.03,.082,.37,{
  'norway-pout':[4.27,.87,dyes(0xe9e2cd,0x4b3b2f)],
  hake:[6.38,.85], 'blue-whiting':[5.03,.89,{pearl:.48}]
 })
 fish('shark',0xc8d5de,0x152130,.84,.046,.047,{
  'basking-shark':[11.9,.93,dyes(0xbdb6a0,0x27251f)],porbeagle:[8.44,.74]
 })
 fish('wrasse',0xfed79a,0x542d1d,1.05,.094,.22,{
  corkwing:[3.58,.91,dyes(0xa8e6d4,0x703722)],
  'rock-cook':[3.67,.87], 'two-spotted-goby':[3.91,.65,{pearl:.39}],
  'black-goby':[4.52,.74,dyes(0xab9c82,0x231d16)]
 })
 // Rows of armour are modelled explicitly on the syngnathids and
 // stickleback. A fine cuticle grain leaves their raised edges readable.
 fish('slick',0xe7d8aa,0x363119,.83,.11,.126,{
  pipefish:[9.42,.66], 'greater-pipefish':[7.92,.79,dyes(0xc8cb9e,0x332816)],
  stickleback:[3.24,.62,{...dyes(0xd6e6ea,0x243228),pearl:.37}],
  butterfish:[5.21,.85,dyes(0xf0c379,0x43261e)],
  shanny:[4.34,.74],dragonet:[4.02,.71,dyes(0xf7dc90,0x69482b)]
 })
 fish('monk',0xe4cbab,0x342622,1.02,.10,.046,{'sea-scorpion':[4.17,.84]})
 fish('redfish',0xdcd8bc,0x3b3125,.96,.12,.25,{'greater-weever':[5.3,.77]})

 skin('chalk',0xffece2,0x61293a,1.08,.055,.085,{'queen-scallop':[3.29,.97]})
 skin('polyp',0xf6dcd5,0x723621,.85,.29,.026,{
  'violet-slug':[3.33,.56,dyes(0xffd6ff,0x59395a)],
  'sea-hare':[4.01,.83,dyes(0xe7cb9f,0x2f2117)],
  'dahlia-deep':[4.51,.72,dyes(0xfedad1,0x681813)],
  'fireworks-anemone':[5.83,.45,dyes(0xfff4db,0x674e48)],
  'burrowing-anemone':[4.71,.5,dyes(0xf8ebce,0x523326)]
 })
 skin('sponge',0xffdac1,0x6b2d20,.93,.2,.014,{
  'sea-pen':[5.18,.77], 'sea-fan':[7.59,.81,dyes(0xeed5ab,0x36251a)]
 })
 skin('stars',0xffefce,0x522a1c,1.02,.091,.017,{
  'blood-star':[5.26,.96,dyes(0xffbc95,0x841f17)], 'sand-star':[6,.94]
 })
 skin('echino',0xffedd3,0x463527,1.12,.064,.016,{
  'heart-urchin':[4.69,.78], 'hatpin-urchin':[6.02,.88,dyes(0xffeabb,0x6b3120)]
 })
}
