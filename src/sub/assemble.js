import * as T from '../../vendor/three/three.module.js'
import {fleet,batch,crew} from './fleet.js'
import {masfjord,shipRecord} from './masfjord.js'

export const vessels=[{id:'masfjord',name:'DS Masfjord',role:'Coastal steamer · 1924 refit'},...fleet]
export function assemble(spec){
 const ship=spec.id==='masfjord'
 const source=ship?masfjord():crew(spec).group
 const model=new T.Group()
 model.name=spec.name
 model.userData=ship?{...shipRecord}:{crew:1,role:spec.role}
 // Merge by finish for interchange, leaving the pressure canopy separate.
 for(const {geometry,material} of batch(source,o=>o.material)){
  const m=material.clone()
  m.color.set(0xffffff);m.vertexColors=true
  if(!m.transparent)m.side=T.DoubleSide
  geometry.deleteAttribute('finish')
  const part=new T.Mesh(geometry,m)
  part.name=material.name||(m.transparent?'Canopy':m.isMeshBasicMaterial?'Lighting':'Finish '+(model.children.length+1))
  part.castShadow=part.receiveShadow=!m.transparent
  model.add(part)
 }
 return model
}
