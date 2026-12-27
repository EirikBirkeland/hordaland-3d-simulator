import {readFileSync,writeFileSync} from 'node:fs'
import {records} from '../src/sites.js'
import {ids,family} from '../src/library.js'
import {locations} from '../src/locations.js'
import {sites} from '../src/sites.js'
const directory=process.argv[2]??'dist/Hordaland-GLB'
globalThis.fetch=async f=>({ok:true,json:async()=>JSON.parse(readFileSync(f))})
const list=await records(), out=[], rows=[], totals={}
for(const id of ids){
 let s=list.find(s=>s.id===(id==='red-wrasse'?'cuckoo-wrasse':id))
 const item={...s,id,no:id==='cuckoo-wrasse'?'Blåstål':id==='red-wrasse'?'Rødnebb':s.no}
 for(const detail of ['master','high','medium','low']){
  const b=readFileSync(directory+'/'+detail+'/'+id+'.glb')
  if(b.toString('ascii',0,4)!=='glTF'||b.length!==b.readUInt32LE(8))throw Error(id)
  const doc=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
  let t=0;for(const m of doc.meshes)for(const p of m.primitives)t+=doc.accessors[p.indices].count/3
  if(!t)throw Error('No triangles '+id)
  item[detail]=t;totals[detail]=(totals[detail]||0)+t
  if(detail==='master')item.size=doc.nodes[0].extras.size
 }
 item.sites=locations[id]?.map(i=>sites[i].title).join(' / ')??'Guide only'
 if(id==='red-wrasse')item.note='Look for three dark spots near the rear of the dorsal fin. This is a different colour form of the same species as blåstål.'
 out.push(item)
}
out.sort((a,b)=>list.findIndex(x=>x.latin===a.latin)-list.findIndex(x=>x.latin===b.latin))
const header=['id','no','en','latin','category','size','master','high','medium','low','sites','habitat','note','source']
rows.push(header.join(','));for(const item of out)rows.push(header.map(h=>'"'+(''+item[h]).replaceAll('"','""')+'"').join(','))
for(const dest of ['research/index.csv',directory+'/index.csv'])writeFileSync(dest,'\ufeff'+rows.join('\r\n'))
const notes='research/field/photos'
const studies={'edible-crab':'../taskekrabbe',grenadier:'../skolest',anglerfish:'../breiflabb',lobster:'lobster'}
const natural=out.filter(item=>item.category!=='fiction')
const counts=natural.map(item=>item.master)
const fmt=n=>n.toLocaleString('en-US')
const index=[
 '# Hordaland · photographic references',
 '',
 'The links open notes on the photographs and the features they informed. Some studies cover several related species. Search the study for the file stem to find an individual model. The geometry and colours are procedural. The photographs remain with their original owners.',
 '',
 `The ${natural.length} natural-history masters range from ${fmt(Math.min(...counts))} to ${fmt(Math.max(...counts))} triangles. The [catalogue](../../index.csv) lists counts for all four detail levels. In the viewer, open the field guide with **G** and search by name to inspect a master.`,
 '',
 'Kvikksølvmonsteret is a fictional creature. Its design combines features of several species and has no single photographic reference.',
 '',
 '| Norwegian name | Scientific name | File stem | Master triangles | Reference notes |',
 '| --- | --- | --- | ---: | --- |'
]
for(const item of natural.sort((a,b)=>a.no.localeCompare(b.no,'nb'))){
 const {id,no,latin,master}=item
 const path=item.edition===2?'../../fauna.md':(studies[id]??family(id))+'.md'
 const study=readFileSync(notes+'/'+path,'utf8')
 if(!studies[id]&&!study.includes(id))throw Error('Missing photo study for '+id)
 const extra=id==='cuckoo-wrasse'?' · [First study](../blastal.md)':id==='lobster'?' · [Anatomy](../lobster.md)':''
 index.push(`| ${no} | *${latin}* | \`${id}\` | ${fmt(master)} | [Photographs](${path})${extra} |`)
}
writeFileSync(notes+'/README.md',index.join('\n')+'\n')
console.log(totals,out.length,out.sort((a,b)=>b.master-a.master).slice(0,5).map(s=>[s.id,s.master]))
