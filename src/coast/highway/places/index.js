import {junction} from './austfjord/junction.js'
import {hamlets} from './austfjord/hamlets.js'
import {lakes as austfjordLakes} from './austfjord/lakes.js'
import {bergen} from './bergen/index.js'
import {water} from './romarheim/water.js'
import {shore as lakeShore} from './romarheim/shore.js'
import {tunnels} from './romarheim/tunnels.js'
import {village as romarheim} from './romarheim/village.js'
import {pass} from './romarheim/pass.js'
import {rest} from './romarheim/rest.js'
import {camp} from './romarheim/camp.js'
import {matre} from './matre/index.js'
import {build as centre} from './hosteland/index.js'
import {build as hotel} from './brekkestranda/index.js'
import {village} from './masfjordnes/village.js'
import {church} from './masfjordnes/church.js'
import {quay} from './masfjordnes/quay.js'
import {waterfront} from './masfjordnes/waterfront.js'
import {shore as villageShore} from './masfjordnes/shore.js'
import {batch} from '../../village/batch.js'
import {localSite} from './site.js'
import {build as strait} from './strait/index.js'
import {build as ferry} from './ferry/index.js'
import {build as coast} from './coast/index.js'
import {build as shore} from './shore/index.js'
import {build as trade} from './trade/index.js'
import {build as inland} from './inland/index.js'
import {build as highland} from './highland/index.js'
import {build as valley} from './valley/index.js'

const builders=new Map()
for(const [build,names] of [
 [strait,['Hosteland','Haugsvær','Matre']],
 [ferry,['Ytre Oppedal','Rutledal','Sløvåg']],
 [coast,['Byrknes','Mjømna','Skjerjehamn']],
 [shore,['Brandanger','Skipavik','Mjåneset']],
 [trade,['Dalsøyra','Eivindvik','Dingja']],
 [inland,['Ånneland','Sleire','Risnes','Eikemo']],
 [highland,['Brekke','Takle','Instefjord']],
 [valley,['Leversund','Nordgulen','Austgulen','Kringla']]
])for(const name of names)builders.set(name,build)

export function buildPlace(site){
 builders.get(site.name)?.(site)
}

export function places(ctx,destinations,height,objects,network){
 const {g,finish,update}=batch(ctx)
 for(const pin of destinations)buildPlace({...localSite(pin,g,height,objects,network),ctx})
 matre({g:g.near(1550),height,network,ctx})
 const e39={ctx,g:g.near(1750),height,network}
 for(const add of [water,lakeShore,tunnels,rest,camp,romarheim,pass])add(e39)
 bergen({ctx,g:g.near(1600),height,network})
 centre({g:g.near(940),height})
 hotel({g:g.near(1650),height,x:7780,z:-24087})
 const south={g:g.near(1600),height,ctx}
 for(const build of [church,quay,waterfront,villageShore,village])build(south)
 const road=network.find(r=>r.id===663)
 if(road){
  const corridor={ctx,road,g:g.near(1450),height,bergen:network.find(r=>r.id===662)}
  water(corridor,austfjordLakes,1.5)
  hamlets(corridor)
  junction(corridor)
 }
 finish()
 return {update}
}
