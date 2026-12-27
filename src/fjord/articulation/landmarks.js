import {profiles} from '../../species/index.js'
// Rest coordinates in thousandths of the sculpt's length. Station u increases
// aft from the snout, Y is up. Values refer to the refined asset, including
// blåstål, rupestris and both curved eel bodies.
//
//   eye       [u, y, horizontal radius, vertical radius]
//   mouth     [first u, y there, hinge u, hinge y, arch at half gape]
//   gill      [rear u, lower y, upper y, forward sweep of rim, half width]
//   movement  [breaths/s, jaw angle in mrad, lateral gill excursion]
//
// Movement settings are animation choices. Slit spacing is used in place of
// the single raised margin on fish with five exposed gill slits.
function rig(eye,mouth,gill,movement,spacing=0){
 return {eye,mouth,gill,movement,spacing}
}
function gadoid(eye,mouth,depth,width,movement){
 return {...rig(eye,mouth,[244,-62*depth,50*depth,60,width],movement),depth}
}
const fish={
 cod:gadoid([109,16,18.5,18],[6,-10,134,-29.6],1,76,[.77,64,5.1]),
 saithe:gadoid([117,10.7,17,16],[6,-1.8,111,-21.8],.89,59,[.92,49,3.6]),
 pollack:gadoid([121,8.3,22,21],[12,1.9,119,-27.1],.92,58,[.83,58,4]),
 haddock:gadoid([94,13.9,24,23],[8,-13.9,85,-28.2],.99,57,[.89,68,4.1]),
 whiting:gadoid([116,2.4,22,21],[6,-8,107,-20.4],.80,50,[1.02,50,3.3]),

 herring:rig([86,23,21,21],[0,18.5,84,-18.5,-3.8],[202,-53,55,50,46],[1.15,48,3.1]),
 mackerel:rig([93,15,19,19],[0,1,109,-25],[202,-49,55,50,57],[.96,35,2.5]),
 salmon:rig([87,9,11.5,11.5],[0,-6,104,-28,10],[191,-62,51,50,59],[.80,51,3.6]),
 'sea-trout':rig([76,11,14,14],[0,-5.5,132,-31.5,10],[199,-60,56,50,59],[.87,50,3.7]),

 'ballan-wrasse':rig([152,33,21,20],[6,-10.7,73,-29.7,-3.2],[311,-114,74,82,95],[.97,98,6]),
 'cuckoo-wrasse':rig([167,26.5,22,21.5],[0,-16.7,112,-46.2,-2.4],[318,-105,73,58,68],[1.12,78,5.1]),
 'red-wrasse':rig([160,23.5,24,23],[6,-16.2,112.5,-43.2,-3.2],[329,-94,61,88,73],[1.17,79,5.2]),
 goldsinny:rig([145.5,26,28,27],[6,-5.5,87,-13.8,-3.2],[295,-102,66,88,81],[1.33,82,5.4]),
 lumpsucker:rig([141,39,26,24],[6,6,91,-40.2,-3.2],[259,-157,101,52,147],[.81,90,7]),

 tusk:rig([88,16,18,16],[0,-10,132,-31],[235,-57,43,65,77],[.66,62,4.8]),
 ling:rig([73,8,13,12],[0,-1,83,-22],[179,-33,23,52,46],[.63,61,3.3]),
 wolffish:rig([71,26,15,14],[0,-19,111,-54],[216,-70,58,64,86],[.62,73,5.4]),
 redfish:rig([129,25,41,37],[0,-20,119,-90],[312,-102,80,82,92],[.73,74,5.8]),
 'blue-ling':rig([81,11,18,16],[3,-1,89,-29],[189,-37,24,69,44],[.68,57,3.4]),
 'glacial-eelpout':rig([88,28,12.2,11.4],[2,-7,116,-29],[222,-54,31,48,66],[.65,59,4.6]),
 eel:rig([39,5.3,6.5,5.8],[0,-2.2,62,-6.5],[129,-10,8,5,25],[.72,47,2.1]),
 conger:rig([52,5.9,10.4,9],[0,-6.6,78,-17.6],[155,-20,12,5,42],[.54,59,3.2]),
 gurnard:rig([151,41,32,29],[0,-34.3,124,-50],[268,-65,56,51,82],[.91,58,5.3]),

 'glacier-lanternfish':rig([65,15,42,41],[0,1,132,-59],[194,-93,66,67,55],[1.31,57,4.5]),
 'greater-argentine':rig([107,6,39,38],[0,-2,57,-23],[217,-55,45,70,51],[.87,67,3.7]),
 'silvery-lightfish':rig([128,22,48,47],[2,20,156,-44,-13],[261,-85,58,28,58],[1.45,48,3.8]),
 grenadier:rig([63,13,22.2,21.2],[23,-42,89,-44],[157,-62,31,35,57],[.54,73,3.6]),
 rabbitfish:rig([88,19,21.8,19.5],[27,-28,72,-31,-1],[151,-51,11,11,53],[.61,85,3.4]),
 'blackmouth-catshark':rig([72,5,15.5,13.8],[61,-29,89,-21],[149,-24,0,0,50],[.69,82,2.2],8.4),
 'velvet-lanternshark':rig([96,-1,19,16.1],[81,-37,139,-27,3],[185,-26,2,0,57],[.77,53,2.5],8),
 spurdog:rig([75,9,14.1,11.8],[65,-29,112,-26,3],[169,-26,2,0,45],[.72,50,2.1],9)
}
fish.eel.curve=43
fish.conger.curve=32
// In these models the lower edge turns forward under the chin much
// further than the upper edge turns towards the eye.
for(const id of ['ballan-wrasse','cuckoo-wrasse','red-wrasse','goldsinny',
 'lumpsucker','blue-ling','glacial-eelpout'])fish[id].hooked=true

// The simplified gadoid builder uses a different section through the head.
const medium={}
for(const [id,u,end] of [['cod',108,140],['saithe',105,108],['pollack',101,130],['haddock',102,95],['whiting',101,108]]){
 const {eye,depth,gill}=fish[id]
 medium[id]={...fish[id],eye:[u,id==='cod'?22:19*depth,eye[2],eye[2]],
  mouth:[0,-10,end,-30*depth,2],gill:[240,-61*depth,40*depth,50,gill[4]],simple:true}
}

export const landmarks=(id,level)=>level==='medium'&&medium[id]||fish[id]||profiles[id]?.rig
