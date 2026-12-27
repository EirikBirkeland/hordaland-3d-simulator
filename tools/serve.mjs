import {metrics} from './metrics.mjs'
import {createServer} from 'node:http'
import {BlockList} from 'node:net'
import {networkInterfaces} from 'node:os'
import {readFile,realpath} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=await realpath(fileURLToPath(new URL('..',import.meta.url)))
const types={'.bin':'application/octet-stream','.mp3':'audio/mpeg','.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.md':'text/plain','.woff2':'font/woff2'}
const port=Number(process.env.PORT||4873)
// LAN mode binds only the named private interface. Keep metrics and
// project files on loopback, and only accept peers on the same subnet.
function serve(address,peers){
 const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  if(peers){
   if(!peers.check(req.socket.remoteAddress)||!['GET','HEAD'].includes(req.method)){
    res.writeHead(403);res.end();return
   }
   // The field guide loads its species catalogues before the first frame.
   const catalogue=/^\/research\/[a-z]+\.json$/.test(path)
   if(!catalogue&&!['/','/index.html','/style.css'].includes(path)&&!/^\/(public|vendor|src)\//.test(path))throw Error()
  }
  if(path==='/_vestland/performance'){
   const host=req.headers.host
   if(req.method!=='GET'||!['127.0.0.1:'+port,'localhost:'+port].includes(host)||
      req.headers['x-vestland']!=='performance'||
      (req.headers.origin&&req.headers.origin!=='http://'+host)||
      (req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')){
    res.writeHead(403);res.end();return
   }
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'})
   res.end(JSON.stringify(await metrics()))
   return
  }
  const file=await realpath(resolve(root,'.'+(path==='/'?'/index.html':path)))
  if(!file.startsWith(root+sep)||!types[extname(file)])throw Error()
  if(peers&&file!==resolve(root,'.'+(path==='/'?'/index.html':path)))throw Error()
  const content=await readFile(file)
  const headers={'Content-Type':types[extname(file)],'Cache-Control':'no-cache','Content-Length':content.length}
  if(extname(file)==='.mp3'){
   headers['Accept-Ranges']='bytes'
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range??'')
   if(range){
    const start=Number(range[1]),end=Math.min(content.length-1,range[2]?Number(range[2]):Infinity)
    if(start>end){
     res.writeHead(416,{'Content-Range':'bytes */'+content.length})
     res.end()
     return
    }
    res.writeHead(206,{...headers,'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+content.length})
    res.end(content.subarray(start,end+1))
    return
   }
  }
  res.writeHead(200,headers)
  res.end(content)
 }catch{res.writeHead(404);res.end()}
 })
 server.listen(port,address,()=>console.log('Hordaland at http://'+address+':'+port+'/'))
}
if(process.argv.includes('--lan')){
 const address=process.argv[process.argv.indexOf('--lan')+1]
 const local=Object.values(networkInterfaces()).flat().find(n=>n.address===address&&n.family==='IPv4')
 if(!local?.cidr||! /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(address))
  throw Error('Pass --lan followed by the local IPv4 address of your private network')
 const peers=new BlockList()
 peers.addSubnet(address,Number(local.cidr.split('/')[1]))
 serve(address,peers)
}
serve('127.0.0.1')
