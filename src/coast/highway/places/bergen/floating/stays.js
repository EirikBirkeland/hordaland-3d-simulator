// Four fans of twelve stays. On the land side three bays fit each 28 m span.
// Keep each cable straight in world space even where the road bends beneath it.
export function stays({g,edge,frame,point}){
  const tower=frame(1418), far=g.near(1600), fittings=g.near(360)
  for(const side of [-1,1]){
    const shaft=edge(1418,side)+side*1.65
    for(const direction of [-1,1]){
      const pitch=direction<0?12:28/3
      let previous
      for(let i=0;i<12;i++){
        const s=1418+direction*pitch*(i+2)
        const x=edge(s,side)-side*.26
        const base=point(s,x,.39)
        const socket=point(1418,shaft)
        socket[0]+=direction*1.85*tower.s
        socket[1]=73.8+2*i
        socket[2]+=direction*1.85*tower.c
        const delta=socket.map((v,j)=>v-base[j])
        const length=Math.hypot(...delta)
        const along=d=>base.map((v,j)=>v+delta[j]*d/length)
        const radius=.085+i*.003
        far.rod(base,socket,radius,0x454e53,6)

        // Upper socket, concrete deck anchor and steel protective sleeve.
        fittings.rod(along(length-.68),along(length+.32),.225,0x626a6d)
        const foot=frame(s).near(360)
        foot.box(x,.17,0,.73,.98,1.44,0xb2b3ac)
        foot.box(x,.64,0,.65,.11,1.17,0x757d7d)
        fittings.rod(base,along(2.85),.185,0x828b8d,8)
        fittings.rod(along(2.72),along(2.93),.205,0x485155,8)

        // Wind ties between neighbouring stays.
        const tie=along(length*.43)
        if(previous)fittings.rod(previous,tie,.029,0x586165,4)
        previous=tie
      }
    }
  }
}
