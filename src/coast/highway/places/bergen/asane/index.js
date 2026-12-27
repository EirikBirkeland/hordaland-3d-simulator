import {build as streets,clear as streetClear} from './streets.js'
import {build as hylkje, clear as hylkjeClear} from './hylkje.js'
import {build as breistein} from './breistein.js'
import {build as ikea} from './ikea.js'
import {build as nyborg} from './nyborg.js'
import {build as gull} from './gull.js'
import {build as horisont} from './horisont.js'
import {build as arena} from './arena.js'
import {build as senter} from './senter.js'
import {build as church} from './church.js'
import {build as terminal} from './terminal.js'
import {build as estate, clear as estateClear} from './estate.js'
import {build as rolland} from './rolland.js'
import {build as ervik} from './ervik.js'

export function build(scene){
  for(const landmark of [streets,hylkje,breistein,ikea,nyborg,gull,horisont,arena,senter,
    church,terminal,estate,rolland,ervik]) landmark(scene)
}

// Keep the woodland between developments. Bound each group by latitude
// before checking individual commercial plots on the forest hot path.
export function clear(x,z){
  if(z<32800 || z>41900 || x<100 || x>4700)return false
  if(z<36500)return hylkjeClear(x,z) ||
    (x>3976 && x<4055 && z>36085 && z<36188) ||
    (x>4040 && x<4149 && z>35449 && z<35510)
  if(z>39200)return x>1181 && x<1260 && z>40923 && z<41048 // Ervik
  if(streetClear(x,z))return true
  if(z<37600)return (x>1420 && x<1675 && z>37030 && z<37275) || // IKEA
    (x>2040 && x<2410 && z>36925 && z<37065) || // Nyborg
    (x>1878 && x<1980 && z>37085 && z<37185) ||
    (x>1607 && x<1710 && z>37417 && z<37528) // Gullgruven
  if(z<38580 && (
    (x>500 && x<845 && z>37630 && z<37870) || // Åsane Arena
    (x>720 && x<840 && z>37840 && z<37960) || // Vestlandshallen
    (x>1020 && x<1210 && z>37660 && z<37900) || // Horisont
    (x>1045 && x<1115 && z>38069 && z<38140) || // church
    (x>1030 && x<1240 && z>38145 && z<38410) || // Storsenter
    (x>1106 && x<1185 && z>38075 && z<38145) ||
    (x>996 && x<1062 && z>38473 && z<38571) // terminal
  ))return true
  return estateClear(x,z) ||
    (x>1405 && x<1465 && z>38700 && z<38805) ||
    (x>1415 && x<1535 && z>38880 && z<39145)
}
