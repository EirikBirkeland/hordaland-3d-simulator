// Skyss, Flatøy terminal plan 11 Nov 2024. The island sits between the
// southbound ramp and Rosslandsvegen. Shelters and parked vehicles estimated.
const dark=0x343e42,pale=0xd4d4ca,glass=0x364954

function coach(f){
 const red=0xbf3039
 f.box(0,.9,0,2.53,1.17,13,red)
 f.box(0,2.19,0,2.5,1.42,12.96,glass)
 f.box(0,3.02,0,2.54,.25,13,red)
 f.box(0,3.23,1,2.1,.26,6.4,0xbcbdb7)
 for(const z of [-4.1,3.65])f.rod([-1.32,.49,z],[1.32,.49,z],.5,0x232629,9)
 const d=f.near(250)
 for(const sign of [-1,1]){
  d.box(0,1.01,sign*6.5,1.96,.21,.04,sign===1?0x891a19:pale)
  d.box(sign*1.27,1.38,0,.04,.08,12.9,pale)
  for(let i=-5;i<=5;i+=2)d.box(sign*1.25,2.2,i,.045,1.4,.08,dark)
 }
 for(const z of [-5.65,.18])d.box(-1.28,1.52,z,.08,2.56,1.24,dark)
}

function stand(f){
 f.box(0,2.59,0,2.2,.19,7.2,dark)
 f.box(-.87,1.39,0,.06,2.14,6.62,0x7f9da1)
 for(const z of [-3.25,0,3.25])f.box(-.82,1.24,z,.11,2.54,.11,dark)
 f.box(-.41,.49,-1.2,.56,.15,3.25,0x996c4c)
 f.box(-.77,1.46,1.68,.06,1.1,.89,pale)
 f.box(.89,1.6,3.32,.1,3.2,.1,dark)
 f.box(.89,3.02,3.32,.79,.78,.08,0x245ca0)
}

export function build({g,height}){
 const y=Math.max(11.72,height(-2486,30875)+.14)
 const t=g.near(740).local(-2486,y,30875,.34)
 const bed=0x595c5c
 t.box(0,-2,0,28,4,69,bed)
 t.box(0,-1.98,-36,8,3.95,10,bed)
 t.box(0,.075,0,6,.15,48,0xb3b3ab)
 for(const side of [-1,1]){
  t.box(side*2.75,.154,0,.18,.012,47,0xe8cf84)
  for(const z of [-13,13])stand(t.local(side*1.25,.15,z,side===1?0:Math.PI))
  coach(t.local(side*4.9,0,side*11,side===1?0:Math.PI))
 }
 // Park and ride, three banks of 27 bays and a covered cycle rack.
 const lot=t.local(-20,-.04,54,-.34)
 lot.box(0,-2,0,73,4,34,bed)
 lot.box(5,-1.99,-21,7,4,12,bed)
 const cars=lot.near(430),paint=[0xb7bbb9,0x303f52,0xe0e1db,0x8e3737,0x393936]
 for(const z of [-13,0,13]){
  for(let j=0;j<=27;j++){
   const x=2.54*(j-13.5)
   cars.box(x,.011,z,.08,.02,5,pale)
   if(j===27||(j*11+z+17)%7<4)continue
   cars.box(x+1.26,.54,z,1.82,.82,4.34,paint[(j+z+15)%5])
   cars.box(x+1.26,1.19,z+.13,1.67,.53,2.67,glass)
  }
 }
 const bikes=lot.near(330).local(-19,0,-16.3)
 bikes.box(0,2.25,0,14,.17,2.3,dark)
 for(let i=-6;i<=6;i+=3)bikes.box(i,1.11,0,.13,2.25,.13,dark)
}
