import {build as quarry} from './quarry.js'
import {build as vikanes} from './vikane.js'
import {build as ledges} from './ledges.js'
import {build as farms} from './farms.js'
import {build as church} from './church.js'
import {build as school} from './school.js'
import {build as centre} from './centre.js'
import {build as fuel} from './fuel.js'
import {build as wharf,clear as wharfClear} from './wharf.js'
import {build as aquaculture} from './aquaculture.js'
import {build as eikanger} from './eikanger.js'
import {build as hjelmas} from './hjelmas.js'
import {build as leknes,clear as leknesClear} from './leknes.js'

export function build(site){
  vikanes(site)
  quarry(site)
  ledges(site)
  farms(site)
  church(site)
  school(site)
  centre(site)
  fuel(site)
  wharf(site)
  aquaculture(site)
  eikanger(site)
  hjelmas(site)
  leknes(site)
}

export function clear(x,z){
  if(x<0 || x>19000 || z<9000 || z>28400) return false
  if(z<12400){
    if(x>=13400 && x<13548 && z>=11794 && z<=11955) return true // Quarry
    if(x>=15362 && x<=15495 && z>=12190 && z<=12326) return true
    if(x>=14930 && x<=15035 && z>=12160 && z<=12225) return true
    if(x>=15500 && x<=15625 && z>=12150 && z<=12265) return true
    if(x>=15089 && x<=15121 && z>=12252 && z<=12282) return true
    if(x>=15631 && x<=15671 && z>=12143 && z<=12171) return true
  }
  // Keep the open view from the lakeside stop at Husdalsvatnet.
  if(x>9830 && x<9874 && z>16600 && z<16675){
    const u=.962*(x-9838.39)-.27*(z-16638.88)
    return u>2 && u<31 && Math.abs(.27*(x-9838.39)+.962*(z-16638.88))<28
  }
  if(x>=10108 && x<=10187 && z>=18962 && z<=19022) return true // Bjørsvik
  if(z>=19904 && z<=20485){
    if(x>=9798 && x<=9986 && z<=20098) return true // School
    if(x>=9793 && x<=9930 && z>=20098 && z<=20214) return true // Sports grounds
    if((x-10074.2)**2+(z-20329.3)**2<=900) return true // Church
    if(x>=9240 && x<=9350 && z>=20358){
      if(x>=9274 && x<=9297 && z>=20388 && z<=20411) return true // Fuel
      if(x>=9330 && x<=9349 && z>=20400 && z<=20420) return true // Charging
      const u=-.62*(x-9299)+.785*(z-20423),v=-.785*(x-9299)-.62*(z-20423)
      return u>=-42 && u<=35 && v>=-27 && v<=43
    }
  }
  if(z>=20695 && z<=20895) return wharfClear(x,z)
  if(z>=22362 && z<=22952 && x>=5050 && x<=5242){
    return x>=5168 && z>=22833 ||
      x>=5136 && x<=5179 && z>=22680 && z<=22748 ||
      x<=5149 && z<=22502
  }
  if(z>=23888 && z<=24638 && x>=3153 && x<=3537){
    return x>=3194 && x<=3244 && z<=23984 ||
      x>=3192 && x<=3270 && z>=24095 && z<=24187 ||
      x>=3290 && x<=3418 && z>=24025 && z<=24197 ||
      x<=3240 && z>=24345 && z<=24409 ||
      x>=3400 && x<=3466 && z>=24447 && z<=24584 ||
      x>=3470 && z>=24508 ||
      x>=3166 && x<=3212 && z>=24563 && z<=24614 ||
      x>=3159 && x<=3206 && z>=24469 && z<=24548
  }
  return z>=25250 && z<=26850 && leknesClear(x,z)
}
