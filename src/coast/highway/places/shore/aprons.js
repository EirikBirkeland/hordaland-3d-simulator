import {concrete} from '../../../village/finishes.js'

// Connect the office stairs to the road on the south of the former
// ferry queue. On the mainland approach preserve the triangular turn
// between the bridge and inlet. Both surfaces follow the actual ground.
const office=[
 [-29,-10,-30.9,14.45],[-27,-9.55,-28.65,14.06],[-23,-8.2,-24.5,12.76],
 [-18,-6.18,-20.1,11.41],[-14,-4.1,-17.48,10.6],[-12,-3.21,-15.63,7.3]
]
const turn=[
 [14,-3.58,14.87,-2.71],[17,-5.39,18.9,-.29],[20,-7.32,22.8,.12],
 [24,-10,26,-1.76],[27,-12.18,29,-5.81],[31,-15.25,33,-10.88],
 [35,-18.31,36.37,-15.92],[39,-21.15,39.7,-20.31]
]
export function apron({name,x,z,g,height}){
 const ferry=name==='Mjåneset'
 const rows=ferry?turn:office,f=g.local(x,0,z)
 const stone=f.finish(concrete,[2.8,0,0],[0,0,2.8])(ferry?0x898783:0x928f87)
 let prev
 const sub=([a,y,b])=>[a,y-.2,b]
 for(let i=0;i<=(rows.length-1)*6;i++){
  const k=Math.min(rows.length-2,Math.floor(i/6)),t=i/6-k
  const [a,b,c,d]=rows[k].map((v,j)=>v*(1-t)+rows[k+1][j]*t)
  const row=[]
  for(let j=0;j<=26;j++){
   const u=j/26,X=a+u*(c-a),Z=b+u*(d-b)
   const lift=.062+.014*Math.sin(X*.81+Z*.56)
   const p=[X,height(x+X,z+Z)+lift,Z]
   row.push(p)
   if(prev&&j){
    const shade=.98+.03*Math.cos(X*.9+Z*.6)
    f.quad(prev[j-1],prev[j],p,row[j-1],stone,[shade,shade,shade,shade])
   }
   if(prev&&(j===0||j===26))f.quad(prev[j],sub(prev[j]),sub(p),p,0x66675f)
   if(j&&(i===0||i===(rows.length-1)*6))f.quad(row[j-1],sub(row[j-1]),sub(p),p,0x67685f)
  }
  prev=row
 }
}
