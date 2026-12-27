// Keep the measured stations and clearances of the finished road. The
// construction rows with their temporary material attributes can then go.
const sections=new WeakMap()
export const section=road=>sections.get(road)

export function registerSection(rows,rails){
 const n=rows.length
 const s=new Float32Array(n),width=new Float32Array(n),mask=new Uint8Array(n)
 for(let i=0;i<n;i++){
  s[i]=rows[i].s
  width[i]=rows[i].w
  mask[i]=+rows[i].open|(rails[1][i]>=0?2:0)|(rails[-1][i]>=0?4:0)
 }
 sections.set(rows[0].road,{s,width,mask,markers:[],signs:[]})
}

export function isOpen(road,i){
 const data=section(road)
 if(data)return i<0||i>=data.mask.length||!!(data.mask[i]&1)
}

export function registerMarker(road,s,side){
 section(road)?.markers.push(side*s)
}

export function registerSign(road,s,side,width){
 section(road)?.signs.push({s,side,r:Math.max(1,width*.5)})
}
