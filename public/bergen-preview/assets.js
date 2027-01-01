// The standalone file stores each city asset separately so that streaming a
// neighbourhood only decodes the requested tiles. Hosted builds use HTTP.
// Resolve hosted files from the game document, including its project subdirectory.
const hosted='public/bergen-preview/'
function embedded(path){
 if(!globalThis.__pack)return null
 const element=document.getElementById('bergen-'+path)
 if(!element)throw Error('Missing packaged Bergen asset: '+path)
 return element.textContent
}

export function bergenURL(path,mime){
 const data=embedded(path)
 return data===null?hosted+path:'data:'+mime+';base64,'+data
}

export async function bergenAsset(path,options){
 const data=embedded(path)
 if(data===null)return fetch(hosted+path,options)
 options?.signal?.throwIfAborted()
 if(Uint8Array.fromBase64)return new Response(Uint8Array.fromBase64(data))
 const decoded=atob(data),bytes=new Uint8Array(decoded.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=decoded.charCodeAt(i)
 return new Response(bytes)
}
