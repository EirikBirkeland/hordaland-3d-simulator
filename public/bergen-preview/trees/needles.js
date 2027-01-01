// Norway spruce. Work in a 512 px tile, with the attachment at (256,508).
export function paint(ctx, size, random, species) {
  const range = (a,b) => a + random() * (b-a);
  const tones = Array.from({length: 160}, (_,i) => {
    const v = 96+i;
    return `rgb(${v},${Math.round(v*.992)},${Math.round(v*.86)})`;
  });
  const tone = v => tones[Math.max(0, Math.min(159, Math.round(v)-96))];

  // Quadratic axes keep the needles aligned with local shoot direction.
  function axis(x,y,X,Y,bow) {
    const dx = X-x, dy = Y-y, length = Math.hypot(dx,dy);
    const cx = (x+X)/2 - dy*bow/length, cy = (y+Y)/2 + dx*bow/length;
    function at(t) {
      const a = 1-t;
      return [a*a*x + 2*t*a*cx + t*t*X, a*a*y + 2*t*a*cy + t*t*Y,
        Math.atan2(a*(cy-y)+t*(Y-cy), a*(cx-x)+t*(X-cx))];
    }
    return {x,y,cx,cy,X,Y,length,at};
  }

  function wood(s, width) {
    ctx.beginPath();
    ctx.moveTo(s.x,s.y);
    ctx.quadraticCurveTo(s.cx,s.cy,s.X,s.Y);
    ctx.strokeStyle = '#554638';
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.strokeStyle = '#a18b69';
    ctx.lineWidth = width*.47;
    ctx.stroke();
  }

  function shoot(s, start, scale, light, width) {
    wood(s,width);
    const count = Math.ceil(s.length*(1-start)*1.15);
    // Backlit fringe, lateral needles, then foreshortened upper needles.
    for (let layer=0; layer<3; layer++) {
      const n = layer===1 ? count : Math.ceil(count*.64);
      for (let i=0; i<n; i++) {
        const t = start + (1-start)*(i+random())/n;
        const [x,y,heading] = s.at(t);
        const side = (i%2 ? 1 : -1);
        const tip = Math.max(0,1-(1-t)*s.length/30);
        const angle = heading + side*(range(.68,1.52) - .54*tip);
        const len = scale*range(17,27)*(layer===2 ? range(.28,.75) : 1);
        const u = Math.cos(angle), v = Math.sin(angle);
        const bend = range(-1,2.7)*side;
        const w = range(.85,1.48);
        const mx = x+u*len*.54-v*bend, my = y+v*len*.54+u*bend;
        const value = light + range(-24,22) + 21*t + 13*tip +
          (layer===0 ? -44 : layer===1 ? -9 : 11) - 9*u;
        ctx.fillStyle = tone(value);
        ctx.beginPath();
        ctx.moveTo(x-v*w*.52,y+u*w*.52);
        ctx.quadraticCurveTo(mx-v*w*1.55,my+u*w*1.55,x+u*len,y+v*len);
        ctx.quadraticCurveTo(mx+v*w*1.55,my-u*w*1.55,x+v*w*.52,y-u*w*.52);
        ctx.closePath();
        ctx.fill();
        // A pale facet catches the light on a few exposed needles.
        if (layer && random()<.25) {
          ctx.strokeStyle = tone(value+40);
          ctx.lineWidth = .64;
          ctx.beginPath();
          ctx.moveTo(x+u*len*.23,y+v*len*.23);
          ctx.lineTo(x+u*len*.84-v*bend*.3,y+v*len*.84+u*bend*.3);
          ctx.stroke();
        }
      }
    }
  }

  function tile(index) {
    const lean = [-27,39,8,-15][index];
    const leader = axis(256,508,256+lean,33,range(-34,34));
    wood(leader,6);
    const arms = [];
    const pairs = [7,6,7,6][index];
    for (const side of [-1,1]) {
      const offset = range(0,.055);
      for (let i=0; i<pairs; i++) {
        const t = .055+offset + i*.74/(pairs-1)+range(-.022,.022);
        const [x,y] = leader.at(t);
        const reach = (1-.66*t*t)*range(180,230);
        const X = Math.max(34,Math.min(478,x+side*reach));
        const Y = Math.max(49,y-range(62,124)*(1-.25*t));
        const arm = axis(x,y,X,Y,side*range(-9,39));
        arms.push({arm, light:range(178,202), scale:range(.91,1.12)});
      }
    }
    for (const {arm,light,scale} of arms) {
      const forks = Math.round(arm.length/48);
      const phase = random()<.5 ? -1 : 1;
      for (let j=0; j<forks; j++) {
        const [x,y,a] = arm.at(.19+.65*(j+random()*.55)/forks);
        const angle = a + phase*(j%2 ? 1 : -1)*range(.53,1.16);
        // Shorten outlying shoots along their own axis to preserve the silhouette.
        const u = Math.cos(angle), v = Math.sin(angle);
        const d = Math.min(range(53,105), ((u>0?480:32)-x)/u, ((v>0?480:32)-y)/v);
        if (d>28) shoot(axis(x,y,x+u*d,y+v*d,range(-9,9)),.04,
          scale*.92,light+range(-14,12),2.4);
      }
      shoot(arm,range(.025,.14),scale,light,3.6);
    }
    shoot(leader,.045,1.05,193,4);
  }

  for (let i=0; i<4; i++) {
    ctx.save();
    ctx.translate((i%2)*size/2, Math.floor(i/2)*size/2);
    ctx.scale(size/1024,size/1024);
    ctx.beginPath();
    ctx.rect(3,3,506,506);
    ctx.clip();
    ctx.lineCap = 'round';
    tile(i);
    ctx.restore();
  }
}
