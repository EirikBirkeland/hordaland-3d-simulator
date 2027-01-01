import {paint as bark} from './bark.js'
import {paint as broadleaf} from './leaves.js'
import {paint as needles} from './needles.js'

export function randomSource(seed) {
    let n=seed|0
    return () => {
        n=(n+0x6D2B79F5)|0
        let t=Math.imul(n^(n>>>15),1|n)
        t=(t+Math.imul(t^(t>>>7),61|t))^t
        return ((t^(t>>>14))>>>0)/4294967296
    }
}

export function drawAtlas(species,foliage) {
    const size=foliage?1024:512
    const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document.createElement('canvas')
    c.width=c.height=size
    const paint=foliage?(species==='spruce'?needles:broadleaf):bark
    const random=randomSource(species.charCodeAt(1)*7523+(foliage?8017:921))
    paint(c.getContext('2d'),size,random,species)
    return c
}

// Paint independently of the live render loop. ImageBitmap ignores WebGL UNPACK_FLIP_Y.
if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope) {
    self.onmessage=async ({data:{id,species,foliage}})=>{
        try {
            const image=await createImageBitmap(drawAtlas(species,foliage),{imageOrientation:'flipY',premultiplyAlpha:'none'})
            self.postMessage({id,image},[image])
        } catch(error) {
            self.postMessage({id,error:String(error)})
        }
    }
}
