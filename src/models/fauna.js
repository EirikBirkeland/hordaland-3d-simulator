import {build as sprat} from './fauna/sprat.js'
import {build as garfish} from './fauna/garfish.js'
import {build as pipefish} from './fauna/pipefish.js'
import {build as greaterPipefish} from './fauna/greater-pipefish.js'
import {build as stickleback} from './fauna/stickleback.js'
import {build as twoSpottedGoby} from './fauna/two-spotted-goby.js'
import {build as blackGoby} from './fauna/black-goby.js'
import {build as corkwing} from './fauna/corkwing.js'
import {build as rockCook} from './fauna/rock-cook.js'
import {build as dragonet} from './fauna/dragonet.js'
import {build as seaScorpion} from './fauna/sea-scorpion.js'
import {build as butterfish} from './fauna/butterfish.js'
import {build as shanny} from './fauna/shanny.js'
import {build as greaterWeever} from './fauna/greater-weever.js'
import {build as horseMackerel} from './fauna/horse-mackerel.js'
import {build as hake} from './fauna/hake.js'
import {build as blueWhiting} from './fauna/blue-whiting.js'
import {build as norwayPout} from './fauna/norway-pout.js'
import {build as baskingShark} from './fauna/basking-shark.js'
import {build as porbeagle} from './fauna/porbeagle.js'
import {build as violetSlug} from './fauna/violet-slug.js'
import {build as seaHare} from './fauna/sea-hare.js'
import {build as queenScallop} from './fauna/queen-scallop.js'
import {build as seaPen} from './fauna/sea-pen.js'
import {build as seaFan} from './fauna/sea-fan.js'
import {build as dahliaDeep} from './fauna/dahlia-deep.js'
import {build as fireworksAnemone} from './fauna/fireworks-anemone.js'
import {build as burrowingAnemone} from './fauna/burrowing-anemone.js'
import {build as bloodStar} from './fauna/blood-star.js'
import {build as sandStar} from './fauna/sand-star.js'
import {build as heartUrchin} from './fauna/heart-urchin.js'
import {build as hatpinUrchin} from './fauna/hatpin-urchin.js'

export const fauna=[
 ['sprat','swimmers',sprat],
 ['garfish','swimmers',garfish],
 ['pipefish','swimmers',pipefish],
 ['greater-pipefish','swimmers',greaterPipefish],
 ['stickleback','swimmers',stickleback],
 ['two-spotted-goby','swimmers',twoSpottedGoby],
 ['black-goby','swimmers',blackGoby],
 ['corkwing','swimmers',corkwing],
 ['rock-cook','swimmers',rockCook],
 ['dragonet','swimmers',dragonet],
 ['sea-scorpion','swimmers',seaScorpion],
 ['butterfish','swimmers',butterfish],
 ['shanny','swimmers',shanny],
 ['greater-weever','swimmers',greaterWeever],
 ['horse-mackerel','swimmers',horseMackerel],
 ['hake','swimmers',hake],
 ['blue-whiting','swimmers',blueWhiting],
 ['norway-pout','swimmers',norwayPout],
 ['basking-shark','swimmers',baskingShark],
 ['porbeagle','swimmers',porbeagle],
 ['violet-slug','lemon',violetSlug],
 ['sea-hare','lemon',seaHare],
 ['queen-scallop','bivalves',queenScallop],
 ['sea-pen','corals',seaPen],
 ['sea-fan','corals',seaFan],
 ['dahlia-deep','anemones',dahliaDeep],
 ['fireworks-anemone','anemones',fireworksAnemone],
 ['burrowing-anemone','anemones',burrowingAnemone],
 ['blood-star','stars',bloodStar],
 ['sand-star','stars',sandStar],
 ['heart-urchin','benthos',heartUrchin],
 ['hatpin-urchin','benthos',hatpinUrchin]
]
export const ids=fauna.map(([id])=>id)
