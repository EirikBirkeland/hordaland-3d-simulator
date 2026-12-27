import {Cell,Frame} from '../../../village/batch.js'
import {wood,zinc,tiles,concrete,glass} from '../../../village/finishes.js'

const walls=[0xe8dfca,0xd5cdba,0x963b2c,0xd7d3c6,0x9caaab]
const glassBlue=glass(0x425963),glassDark=glass(0x32454e)
const base={layer:concrete,color:0x8c897f},trim=0xf0ecdd,iron=0x41464a

function panel(g,x,y,w,h,color,z=0,tones){
 g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color,tones)
}
function window(g,x,y,w,h,color=glassBlue){
 panel(g,x,y,w,h,color,.042,[.58,.67,1.33,1.24])
}

// One reusable village-material mesh for each group of mapped footprints.
// The exterior envelope is 12 x 8 metres. Recess the walls just enough
// to accommodate the glazing and cladding without enlarging that envelope.
export function template(kind,distant=false){
 const cell=new Cell(0,false)
 const g=new Frame((p,range,color)=>{
  cell.finish=color?.layer?color:null
  cell.tint.set(cell.finish?color.color:color)
  return cell
 })
 const home=kind<2,barn=kind===2,flats=kind===3,hall=kind===4
 const h=[5.64,3.03,3.85,11.6,5.9][kind],rise=[2.64,2.35,2.8,0,0][kind]
 for(let i=0;i<4;i++){
  const end=i%2===1,w=end?8:12,d=end?6:4
  const face=g.local(0,0,0,i*Math.PI/2).local(0,0,d-.06)
  const wall=face.finish(flats?concrete:hall?zinc:wood,[3.65,0,0],[0,3,0])(walls[kind])
  panel(face,0,-5,w-.12,5,base,0,[.47,.47,.92,.92])
  panel(face,0,0,w-.12,h,wall,0,[.82,.82,1,1])
  if(end&&rise)face.tri([-4,h,0],[4,h,0],[0,h+rise,0],wall)
  if(distant)continue
  if(home){
   for(let level=0;level<(kind===0?2:1);level++){
    const y=.83+2.82*level
    if(end)window(face,0,y,1.51,1.33)
    else for(const x of [-3.65,3.65]){
     window(face,x,y,2.25,1.41,x<0?glassBlue:glassDark)
     if(!level&&i===0)panel(face,x,y,.075,1.41,trim,.056)
    }
   }
   if(end)window(face,0,h+.26,1.02,.96,glassDark)
   if(i===0){
    panel(face,0,0,1.15,2.22,0x764c37,.026)
    window(face,0,1.03,.76,.95,glassDark)
   }
   if(!end&&kind===0)window(face,0,3.65,1.12,1.41)
   if(i===2)window(face,0,.83,1.12,1.41)
  }else if(barn){
   if(end){
    panel(face,0,0,4.5,3.45,trim,.018)
    panel(face,0,0,4.2,3.29,0x642f28,.033)
    panel(face,0,0,.073,3.29,iron,.052)
    window(face,0,h+.3,1.15,1.06)
   }else for(const x of [-3.7,0,3.7]){
    panel(face,x,1.72,1.46,1.14,trim,.022)
    window(face,x,1.83,1.24,.92,glassDark)
   }
   for(const s of [-1,1])panel(face,s*(w/2-.15),0,.18,h,trim,.033)
  }else if(flats){
   for(let j=0;j<4;j++){
    if(end)window(face,0,.77+j*2.9,3.24,1.66)
    else for(const s of [-1,1])window(face,s*3.19,.77+j*2.9,3.67,1.66,s<0?glassBlue:glassDark)
   }
   if(i===0)panel(face,0,0,1.76,2.43,glassDark,.048)
  }else{
   window(face,0,4.07,w-1,1.17)
   if(!end){
    panel(face,-2.72,0,4.28,3.76,iron,.018)
    panel(face,-2.72,0,3.96,3.56,0x7c8688,.035)
    window(face,2.57,.85,3.14,2.2)
    panel(face,.11,0,1,2.43,glassDark,.04)
   }
  }
  if(!rise)panel(face,0,h-.27,w,.27,iron,.06)
 }
 const roof=g.finish(home?tiles:zinc,[3.9,0,0],[0,0,3.3])(kind===1?0x864433:0x474f53)
 if(rise){
  for(const s of [-1,1]){
   const f=g.local(0,0,0,s===1?0:Math.PI)
   f.quad([-6,h+rise,0],[-6,h,4],[6,h,4],[6,h+rise,0],roof)
   if(!distant)panel(f,0,h-.13,12,.13,iron,4)
  }
  if(home&&!distant)g.box(-2.96,h+rise+.1,.55,.61,1.49,.55,0x70584e)
 }else{
  g.quad([-6,h,-4],[-6,h,4],[6,h,4],[6,h,-4],roof)
  if(hall&&!distant)g.box(2.4,h+.36,-1.46,2.39,.72,1.59,0x848b89)
 }
 return cell.geometry()
}
