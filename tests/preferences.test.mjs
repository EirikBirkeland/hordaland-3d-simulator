import test from 'node:test'
import assert from 'node:assert/strict'
import {preferences} from '../src/preferences.js'

function storage(){
 const records=new Map()
 return {localStorage:{getItem:key=>records.get(key),setItem:(key,value)=>records.set(key,value)}}
}
const open=(scope,s='')=>preferences(new URLSearchParams(s),scope)

test('Dive and live settings survive a second session without storing link overrides',()=>{
 const scope=storage()
 const edits={near:'low',light:0,engines:true,showMap:false,showStats:true,focus:12.5,cinematic:true,supersample:1.5,
  weather:'rain',clarity:43,fov:78,rays:42,particles:85,haze:42,speed:1.6,photo:false,saturation:113}
 const a=open(scope)
 for(const [name,value] of Object.entries(edits))assert.ok(a.save({[name]:value}))
 const b=open(scope,'ss=2&dof=0&weather=clear&stats=0&focus=27')
 assert.equal(b.initial.showMap,false)
 assert.equal(b.initial.weather,'clear')
 assert.equal(b.initial.showStats,false)
 assert.equal(b.initial.cinematic,false)
 assert.equal(b.initial.focus,27)
 assert.equal(b.initial.supersample,2)
 b.save({contrast:113})
 assert.deepEqual(open(scope).initial,{...a.initial,...edits,contrast:113})
})

test('Corrupt, partial and inaccessible browser storage fall back to valid fields',()=>{
 const blocked={get localStorage(){throw Error('blocked')}}
 const a=open(blocked)
 assert.equal(a.save({showStats:true}),false)
 assert.equal(a.initial.near,'high')
 assert.deepEqual(a.initial,open({localStorage:{getItem:()=>'{bad'}}).initial)
 const scope=storage()
 open(scope).save({near:'broken',light:12,supersample:64,showMap:'off',clarity:109,weather:'unlisted',fov:53})
 assert.deepEqual(open(scope).initial,{...a.initial,clarity:100,fov:53})
})
