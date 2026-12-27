// The portal frame looks into the bore. Incoming traffic keeps to -X.
export function arrows({p,half},oneway){
  const offset=half*.5
  for(const x of oneway?[-offset,offset]:[-offset]){
    const sign=p.near(210).local(x,5.7,-.4)
    sign.box(0,0,.13,.42,.19,.38,0x525a5d)
    sign.box(0,0,-.1,.9,.9,.2,0x41494b)
    sign.quad([-.42,-.42,-.21],[-.42,.42,-.21],[.42,.42,-.21],[.42,-.42,-.21],0x0b1012)

    // Three flush strips form a downward arrow facing the approach.
    const green=0x46ff89
    const led=(u,v)=>[u,v,-.225]
    sign.quad(led(-.06,-.1),led(-.06,.32),led(.06,.32),led(.06,-.1),green)
    sign.quad(led(-.32,-.02),led(-.23,.07),led(0,-.16),led(0,-.34),green)
    sign.quad(led(0,-.34),led(0,-.16),led(.23,.07),led(.32,-.02),green)
    sign.tri(led(-.06,-.1),led(.06,-.1),led(0,-.16),green)
  }
}
