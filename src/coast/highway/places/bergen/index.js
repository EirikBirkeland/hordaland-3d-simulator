import * as lakes from './lakes/index.js'
import * as bores from './bores/index.js'
import * as ostereidet from './ostereidet/index.js'
import * as knarvik from './knarvik/index.js'
import * as hagelsund from './hagelsund/index.js'
import * as floating from './floating/index.js'
import * as asane from './asane/index.js'
import * as sandviken from './sandviken/index.js'
import * as quay from './quay/index.js'

const sections=[lakes,bores,ostereidet,knarvik,hagelsund,floating,asane,sandviken,quay]
const clearings=sections.map(section=>section.clear).filter(Boolean)

export function bergenClear(x,z){
 if(z<9280)return false
 for(const clear of clearings)if(clear(x,z))return true
 return false
}

export function bergen(site){
 const road=site.network.find(r=>r.id===662)
 if(!road)return
 const region={...site,road}
 for(const section of sections)section.build(region)
}
