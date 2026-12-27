import * as helsehus from './helsehus.js'
import * as church from './church.js'
import * as mall from './mall.js'
import * as parking from './parking.js'
import * as transit from './transit.js'
import * as petrol from './petrol.js'
import * as stadium from './stadium.js'
import * as school from './school.js'
import * as quay from './quay.js'
import * as retail from './retail.js'
import * as homes from './homes.js'
import * as hordvik from './hordvik.js'
import * as marine from './marine.js'
import * as streets from './streets.js'

const town=[streets,helsehus,church,mall,parking,transit,petrol,stadium,school,quay,retail,homes]
const south=[marine,hordvik]
const townPlots=town.filter(site=>site.clear)
const southPlots=south.filter(site=>site.clear)

export function clear(x,z){
 if(z<26800||z>33500||x< -1900||x>1750)return false
 if(z>31400){
  for(const site of southPlots)if(site.clear(x,z))return true
 }else if(z<30050){
  // Shopping district between Kvernhusmyrane and Kvassnesvegen.
  if(x> -1000&&x< -486&&Math.abs(z-28825+x*.5)<137)return true
  for(const site of townPlots)if(site.clear(x,z))return true
 }
 return false
}

export function build(scene){
 for(const site of town)site.build(scene)
 for(const site of south)site.build(scene)
}
