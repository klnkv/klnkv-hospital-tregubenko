import { kit, type Point } from "./setKit";
import type { ExpansionId } from "./cityCoverage";

// Concept geometry only: local metres, not survey data or locked shooting plans.
// Each call creates exactly one set; the existing viewer owns disposal.
export const expansionCameras: Record<ExpansionId, { eye: Point; aim: Point }> = {
  7: { eye: [0, 1.65, 9], aim: [-5, 3, -7] },
  8: { eye: [2, 1.65, 10], aim: [-3, 2, -7] },
  10: { eye: [0, 1.65, 10], aim: [0, 2.8, -7] },
  17: { eye: [0, 3.05, 13], aim: [0, 3, -10] },
  18: { eye: [3.5, 3.05, 10], aim: [1, 3, -10] },
  19: { eye: [0, 1.65, 10], aim: [-5, 2, -7] },
  25: { eye: [0, 1.65, 8], aim: [-6, 0.3, -8] },
};

export function buildExpansion(id: ExpansionId) {
  const k = kit(), { box: b, tube: c, ball: sphere } = k;
  const stone = 0x898984, iron = 0x5b6263, asphalt = 0x505252, glass = 0x495759;
  let seed = id * 371;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const slab = (w: number, d: number, color = asphalt) =>
    b("stone", color, 0, -0.2, 0, w, 0.4, d);
  function wall(x: number, z: number, w: number, h: number, d: number, color = stone) {
    b("stucco", color, x, h/2, z, w, h, d);
    b("stone", 0x555754, x, h+0.15, z, w+0.28, 0.3, d+0.28);
  }
  function windows(x: number, z: number, w: number, h: number, d: number, step = 2.5) {
    for(let y=1.7;y<h-.5;y+=2.8)
      for(let u=-w/2+step/2;u<w/2-.2;u+=step) {
        b("iron", iron, x+u,y,z+d/2+.03,step*.62,1.46,.06);
        b("shine",glass,x+u,y,z+d/2+.07,step*.55,1.32,.04);
        b("iron",iron,x+u,y,z+d/2+.10,.045,1.4,.04);
      }
  }
  function pole(x:number,z:number,h=4,y=0) {
    c("iron",iron,x,y+h/2,z,.07,h);
    b("iron",iron,x+.35,y+h,z,.8,.07,.09);
    b("lamp",0xdedbd2,x+.65,y+h-.06,z,.3,.1,.23);
  }
  function railing(x:number,z:number,len:number,y=0) {
    for(let i=0;i<=len;i+=1.5)c("iron",iron,x,y+.55,z-len/2+i,.035,1.1);
    for(const h of [.52,1.05])b("iron",iron,x,y+h,z,.065,.065,len);
  }
  if(id===7) {
    // Industrial zone: factory/workshop shells, loading yard and storage.
    slab(48,48);
    for(const x of [-13,13]) {
      wall(x,-6,17,8,23,0x87827b);
      windows(x,-6,17,8,23,3.5);
      for(let j=-2;j<=2;j++) b("iron",iron,x+j*2.7,1.8,5.56,2.4,3.6,.13);
      for(let j=0;j<3;j++) {
        b("iron",0x777b79,x-5+j*5,8.8,-10,2,1.6,4);
        c("iron",iron,x-5+j*5,9.8,-10,.24,3);
      }
    }
    for(let x=-3;x<=3;x+=3)for(let z=-20;z<=-11;z+=3)
      b("oak",0x857662,x,.5,z,2.1,1,2.1);
    for(const x of [-5,5])for(const z of [-17,1,18])pole(x,z,5);
  } else if(id===8) {
    // Railway station: station facade, platform, track and sleepers.
    slab(48,56,0x77756d);
    wall(-11,-8,14,6,18,0xaaa59c); windows(-11,-8,14,6,18);
    b("stone",stone,-11,.22,5,17,.44,7);
    b("stone",stone,3,.22,0,4,.44,48);
    for(const x of [9,17]) {
      for(let z=-26;z<26;z+=.7)b("oak",0x625b50,x,.035,z,2.35,.13,.24);
      for(const s of [-.76,.76]) b("iron",iron,x+s,.14,0,.07,.17,53);
    }
    for(let z=-20;z<=20;z+=5) {
      c("iron",iron,2,1.72,z,.07,3);
      c("iron",iron,4,1.72,z,.07,3);
      b("iron",0x767b7c,3,3.32,z,4,.18,5);
    }
    for(const z of [-16,0,16])pole(5.6,z,4);
  } else if(id===10) {
    // Old-town street and stone courtyards; market/church remain separate scenes.
    slab(38,42,0x77736b);
    for(let z=-20;z<20;z+=.65)for(let x=-5;x<5;x+=.65)
      b("stone",0x7b7870+Math.floor(rand()*16)*0x010101,x,.012,z,.62,.024,.62);
    for(const side of [-1,1])for(let j=0;j<4;j++) {
      const h=5.6+(j%3)*1.4,x=side*10,z=-16+j*10;
      wall(x,z,8,h,8,0xaaa095-(j%2)*0x101010);
      for(let y=1.8;y<h-.5;y+=2.5)for(let v=-2.5;v<=2.5;v+=2.5) {
        b("iron",iron,x-side*4.04,y,z+v,.08,1.55,1.1);
        b("shine",glass,x-side*4.09,y,z+v,.045,1.35,.9);
      }
      b("oak",0x62594e,x-side*4.1,1.05,z,.13,2.1,1.1);
    }
    for(const z of [-13,1,13])pole(-4.5,z,3.2);
  } else if(id===17||id===18) {
    // Two bridge studies, with distinct deck widths and pedestrian bands.
    const w=id===17?8:12, length=52, deck=1.4;
    b("shine",0x535e62,0,-.6,0,60,.12,58);
    for(const z of [-23,-12,0,12,23])
      b("stone",stone,0,.25,z,w-1,2.3,1.5);
    b("stone",stone,0,deck-.2,0,w,.4,length);
    b("stone",asphalt,0,deck+.015,0,w-2,.03,length);
    for(const x of [-w/2+.5,w/2-.5]){
      b("stone",0x97958f,x,deck+.1,0,1,.2,length);
      railing(x,0,length,deck+.2);
      for(const z of [-18,0,18])pole(x,z,3.5,deck);
    }
    for(let z=-23;z<25;z+=4)b("enamel",0xd1d0c6,0,deck+.04,z,.075,.014,1.7);
    if(id===17) {
      for(const x of [-3.25,3.25])for(const z of [-18,18])
        b("iron",iron,x,deck+3,z,.24,6,.24);
      for(const z of [-18,18])b("iron",iron,0,deck+6,z,7,.2,.2);
    } else {
      for(const x of [-7,7]) b("stone",stone,x,-.05,0,.65,.5,48);
    }
  } else if(id===19) {
    // Bus station: covered bays and passenger concourse.
    slab(44,44);
    wall(-10,-10,17,4.6,12,0xaaa69e);
    windows(-10,-10,17,4.6,12,2.5);
    b("stone",stone,-10,.17,0,18,.34,7);
    for(let x=-14;x<=14;x+=7) {
      b("stone",0x838681,x,.075,9,2.2,.15,12);
      for(const z of [4,14])c("iron",iron,x,1.75,z,.085,3.4);
      b("iron",0x737778,x,3.48,9,2.4,.18,12);
      for(let z=4;z<15;z+=1.5)
        b("enamel",0xc2c0b8,x+3.2,.014,z,.07,.025,.8);
      b("oak",0x8a7a65,x,.53,7,1.75,.12,.42);
      for(const u of [-.7,.7])b("iron",iron,x+u,.26,7,.065,.5,.38);
    }
    for(const x of [-19,19])pole(x,0,5);
  } else if(id===25) {
    // Beach: river edge, sand and sparse vegetation. No unrelated set loaded.
    b("stone",0xa49a82,5,-.2,0,32,.4,40);
    b("shine",0x59686c,-20,-.25,0,18,.08,40);
    b("stone",0x77796d,-10,-.06,0,2,.12,40);
    for(let i=0;i<50;i++) {
      const x=-8+rand()*25,z=-19+rand()*38;
      b("stone",0x827d70,x,.025,z,.2+rand()*.7,.04,.2+rand()*.8);
    }
    for(const x of [13,18])for(const z of [-15,-5,7,17]) {
      c("oak",0x655e52,x,1.3,z,.13,2.6);
      sphere("cloth",0x63705b,x,3.5,z,1.3,1.8,1.2);
    }
    for(const z of [-12,5,16]) {
      b("oak",0x807565,8,.51,z,1.8,.1,.48);
      for(const x of [7.3,8.7])b("iron",iron,x,.25,z,.06,.5,.38);
    }
  }
  const model=k.finish();
  model.name="LR-city-blockout-"+id;
  model.userData.townId=id;
  model.userData.stage="blockout";
  return model;
}
