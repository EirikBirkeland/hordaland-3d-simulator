import {bergenURL} from '../assets.js'
import {grow as oak} from './oak.js'
import {grow as beech} from './beech.js'
import {grow as birch} from './birch.js'
import {grow as spruce} from './spruce.js'
import {woodBuilder} from './wood.js'
import {drawAtlas,randomSource} from './atlas.js'

const speciesGrowth={oak,beech,birch,spruce}
const assets=new Map(),forms=new Map(),jobs=new Map()
let worker,serial=0
function imageFor(species,foliage) {
    if(worker===undefined && typeof OffscreenCanvas==='function') {
        try {
            worker=new Worker(bergenURL('trees/atlas.js','text/javascript'),{type:'module'})
            worker.onmessage=({data:{id,image}})=>{
                jobs.get(id)?.(image)
                jobs.delete(id)
            }
            worker.onerror=()=>{
                worker?.terminate()
                worker=null
                for(const done of jobs.values()) done()
                jobs.clear()
            }
        } catch { worker=null }
    }
    return new Promise(resolve=>{
        const done=image=>resolve(image || drawAtlas(species,foliage))
        if(!worker) return done()
        const id=++serial
        jobs.set(id,done)
        worker.postMessage({species,foliage,id})
    })
}
async function texture(T,species,foliage) {
    const image=await imageFor(species,foliage)
    const map=new T.CanvasTexture(image)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    if(!foliage) map.wrapS=map.wrapT=T.RepeatWrapping
    return map
}
async function materials(T,species) {
    const [bark,leaves]=await Promise.all([texture(T,species,false),texture(T,species,true)])
    return {
        wood:new T.MeshLambertMaterial({map:bark,vertexColors:true}),
        crown:new T.MeshLambertMaterial({map:leaves,vertexColors:true,side:T.DoubleSide,alphaTest:.32})
    }
}

function skeleton(T,species,seed) {
    const wood=woodBuilder(T,randomSource(seed+190),species)
    const random=randomSource(seed+4141)
    const pos=[],colors=[],uv=[],idx=[]
    const axis=new T.Vector3(),across=new T.Vector3(),normal=new T.Vector3()
    function spray([x,y,z],[ex,ey,ez],width,shade=1,roll=0) {
        axis.set(ex-x,ey-y,ez-z).normalize()
        across.set(axis.z,0,-axis.x)
        if(across.lengthSq()<1e-7) across.set(1,0,0)
        across.normalize().applyAxisAngle(axis,roll)
        normal.crossVectors(across,axis)
        const base=pos.length/3, tile=random()*4|0, bend=(random()-.5)*.37*width
        const green=shade*(.91+.2*random()),warm=.89+.24*random()
        // Fold along the central vein. The twig base stays pinned to its branch.
        for(let end=0;end<2;end++) for(let i=-1;i<=1;i++) {
            const side=i*width*.5,depth=Math.abs(i)*bend
            pos.push((end?ex:x)+side*across.x+depth*normal.x,
                (end?ey:y)+side*across.y+depth*normal.y,
                (end?ez:z)+side*across.z+depth*normal.z)
            uv.push((tile&1)*.5+.25+i*.248,(tile>>1)*.5+.002+.496*end)
            const value=green*(end?1.34:.74)
            colors.push(value*warm,value,value*(2-warm))
        }
        for(let i=base;i<base+2;i++) idx.push(i,i+1,i+3,i+3,i+1,i+4)
    }
    speciesGrowth[species]({branch:wood.branch,spray,random:randomSource(seed)})
    const crown=new T.BufferGeometry()
    for(const [name,data,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
        crown.setAttribute(name,new T.Float32BufferAttribute(data,n))
    crown.setIndex(idx)
    crown.computeVertexNormals()
    return {wood:wood.finish(),crown}
}

export async function createTree(T,r) {
    const random=randomSource(Math.floor((r.seed??0)*10007+r.x*2339+r.z*3509))
    const species=r.conifer?'spruce':r.silvery?'birch':r.copper?'beech':random()<.47?'oak':'beech'
    const variant=Math.floor(random()*3),key=species+variant
    if(!assets.has(species)) assets.set(species,materials(T,species))
    const mat=await assets.get(species)
    if(!forms.has(key)) forms.set(key,skeleton(T,species,4501+variant*773))
    const form=forms.get(key),group=new T.Group(),leaf=mat.crown.clone()
    leaf.color.set(r.tint??(r.conifer?0x477156:0x738944)).multiplyScalar(1.45)
    leaf.emissive.copy(leaf.color).multiplyScalar(.063)
    group.name='Nygårdsparken · '+species+' '+variant
    group.position.set(r.x,r.ground,r.z)
    const w=r.width/(r.conifer?2.8:3.9)
    group.scale.set(w,r.h/12,w)
    group.rotation.y=random()*Math.PI*2
    group.add(new T.Mesh(form.wood,mat.wood),new T.Mesh(form.crown,leaf))
    for(const mesh of group.children) mesh.castShadow=mesh.receiveShadow=true
    return group
}

// Geometry, bark and atlases are shared between visits. Only the tint belongs to this tree.
export function releaseTree(group) {
    group.removeFromParent()
    group.children[1].material.dispose()
}
