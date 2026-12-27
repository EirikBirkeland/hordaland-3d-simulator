// Capture the original adaptive relief and its triangle order for the
// terrain bake. Keep the old strip visible even when rebuilding a patch.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createField} from '../../src/coast/terrain/field.js'
import {horizon} from '../../src/coast/terrain/horizon.js'
import {branches} from '../../src/coast/highway/places/masfjordnes/corridor.js'
import {bergenRoad} from '../../src/coast/highway/places/bergen/route.js'

const work=process.argv[2]
const load=file=>JSON.parse(readFileSync(new URL('../../public/data/'+file+'.json',import.meta.url)))
globalThis.__pack={
 'public/data/masland-horizon.json':load('masland-horizon'),
 'public/data/fv570.json':{remove:{rim:[]}}
}
function add({geometry}){
 writeFileSync(join(work,'rim-xyz.bin'),geometry.attributes.position.array)
 writeFileSync(join(work,'rim-idx.bin'),geometry.index.array)
}
await horizon({coast:{add}},createField(load('masland')))
const adjacent=[branches[0],bergenRoad()].map(({points,ys})=>points.map(([x,z],i)=>[x,z,ys[i]]))
writeFileSync(join(work,'adjacent.json'),JSON.stringify(adjacent))
