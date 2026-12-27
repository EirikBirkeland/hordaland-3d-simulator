import * as T from '../vendor/three/three.module.js'
export const categories={fish:'Coastal fish',deep:'Shelf & deep fish',crabs:'Crabs',crustaceans:'Lobsters & shrimp',cnidarians:'Jellies & corals',echinoderms:'Stars & urchins',flora:'Kelp & plants',molluscs:'Molluscs',mammals:'Marine mammals',fiction:'Fiction'}
export const sites=[
 {id:'bergen',title:'Vågen',region:'Bergen',kind:'Harbour',start:[0,5,0,-8],caption:'The outer harbour off Nordnes. Kartverket contours and soundings shape this slope. The Grisetang rock, vegetation and animals are an interpretation.',spots:[['Kelp garden',0,5,0,-8],['Shell bed',-27,29,15,-27,0.85],['Outer channel',33,-22,60,-14,2.9],['Grisetang',-28.68,45,-90,-14,0,.55]]},
 {id:'duesund',title:'Duesund',region:'Masfjorden',kind:'Fjord',start:[36,-38,-139,-13],caption:'A shallow ledge west of Duesundøyna drops nearly a hundred metres. Depths are interpolated between chart contours. The tidal rock, caves and exposed cliffs are artistic additions.',spots:[['Shallow ledge',36,-38,-139,-13],['Fjord wall',7,4,54,-17,3.7],['Deep wall',-34,37,-23,-12,8.2],['Quartz cleft',-22,-27,71,-12,5.15],['Herring shoal',-10,12,0,0,0,12],['Monkfish shelf',-39,48,0,-28,1.4],['Shell drift',-22,-26,0,-42,.86],['Blæretang',41.43,-45.35,-90,-12,0,.57]]},
 {id:'trench',title:'Norskerenna',region:'Open sea',kind:'Imagined',start:[0,12,0,-9],caption:'An imagined pockmark west of Sognefjorden, inspired by MAREANO surveys. Follow the broken carbonate ledges into the basin or meet the whales high above.',spots:[['Basin rim',0,12,0,-9],['Carbonate ledge',2,-6,98,-26,1.1],['Twilight zone',0,0,0,0,0,145],['Whale passage',0,10,0,4,0,11],['Kvikksølvmonsteret',27.45,-14.15,-61.4,-7.2,0,58.05]]},
 {id:'hola',title:'Hola',region:'Vesterålen',kind:'ROV survey',start:[30,23,-40,-26],caption:'Measured terrain at Node 7 in the Norwegian Sea. The survey photographs cover part of this square. Beyond their footprint the sediment is procedural. Animals are illustrative.',spots:[['ROV transect',30,23,-40,-26,2.8],['Second strip',-6,-12,-38,-36,3.4],['Survey overview',0,8,0,-66,17]]}
]
export const imageUrl=path=>globalThis.__pack?.[path]??path
export const getJSON=async path=>globalThis.__pack?.[path]??fetch(path).then(r=>{if(!r.ok)throw Error(path);return r.json()})
export function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export async function records(){
 const all=(await Promise.all(Object.keys(categories).map(async category=>(await getJSON('research/'+category+'.json')).map(s=>({...s,category}))))).flat()
 const aliases={saithe:'Sei / pale',redfish:'Uer / rødfisk','lions-mane':'Rød brennmanet', 'edible-crab':'Taskekrabbe'}
 return all.map(s=>({...s,no:aliases[s.id]||s.no,id:s.id==='northern-stone-crab'?'troll-crab':s.id}))
}
export function trenchGrid(){
 const n=201,depths=[]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/2-50,z=j/2-50,r=Math.hypot(x*.98,z*1.04)+Math.sin(z*.3)+1.2*Math.cos(x*.18+z*.2)
  const pit=1-T.MathUtils.smoothstep(r,8,26)
  depths.push(319+pit*6.5+.44*Math.cos(.23*x+.18*z)+.36*Math.cos(x*.47-z*.22)+.08*Math.sin(x*1.3+z*1.7))
 }
 return {width:100,height:100,cols:n,rows:n,depths,source:'MAREANO · Troll i Norskerenna',url:'https://www.mareano.no/nyheter/nyheter-2024/troll-i-norskerenna'}
}
export function heightField(data){
 const {cols,rows,depths,width,height}=data
 if(cols*rows!==depths.length||!depths.every(d=>Number.isFinite(d)&&d>0))throw Error('Bad depth grid')
 // Same two triangles as the indexed floor, including the edges.
 function floor(x,z){
  const u=T.MathUtils.clamp(x/width+.5,0,1)*(cols-1),v=T.MathUtils.clamp(z/height+.5,0,1)*(rows-1)
  const i=Math.min(cols-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v)),a=u-i,b=v-j,p=j*cols+i
  return a+b<=1? -depths[p]*(1-a-b)-a*depths[p+1]-b*depths[p+cols] :
    -depths[p+cols+1]*(a+b-1)-(1-b)*depths[p+1]-(1-a)*depths[p+cols]
 }
 function normal(x,z){return new T.Vector3(floor(x-.24,z)-floor(x+.24,z),.48,floor(x,z-.24)-floor(x,z+.24)).normalize()}
 return {data,floor,normal}
}
// The regional Bergen road mesh already occupies public/data/bergen.json.
export const depthPath=site=>'public/data/'+(site.id==='bergen'?'bergen-dive':site.id)+'.json'
export async function loadSite(index){
 const site=sites[index],grid=index===2?trenchGrid():await getJSON(depthPath(site))
 return {...site,index,...heightField(grid)}
}
// Both coordinate systems use Y up, X increasing grid east, Z increasing grid south.
export function modernOffset(grid,meta){
 if(grid.crs!=='EPSG:25833'||grid.crs!==meta.origin.crs)throw Error('Grid mismatch')
 return new T.Vector3(grid.east-meta.origin.E,meta.waterLevel,meta.origin.N-grid.north)
}
