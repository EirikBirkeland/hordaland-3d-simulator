import {batch} from '../../../village/batch.js'
import {southRoads,cleared} from './land.js'
import {bridgeAtHope} from './hope-bridge.js'
import {hope} from './hope.js'
import {austfjord} from './austfjord.js'
import {directions} from './directions.js'
import {andvik} from './andvik.js'
import {groves} from './groves.js'

export function southScenery(ctx,height){
 const scene=batch(ctx)
 const g=scene.g.near(1520)
 directions({g,height,roads:southRoads})
 austfjord({g,height,road:southRoads[1]})
 hope({g,height,road:southRoads[1]})
 bridgeAtHope(g)
 andvik({g,height,road:southRoads[2]})
 scene.finish()
 const trees=groves(ctx,height,southRoads,cleared)
 return {update(frame){
  scene.update(frame)
  trees?.update(frame)
 }}
}
