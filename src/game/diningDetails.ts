// Surface detail for the two WW2 dining sets. vRoomLocal and vRoomSpan use metres.
// Fade fine lines below pixel size, especially in the phone's non-MSAA view.
export const detailFunctions = `
  float fineLine(float d, float halfWidth) {
    float px = max(.0001, fwidth(d));
    return (1. - smoothstep(halfWidth - .55*px, halfWidth + .55*px, abs(d)))
      * min(1., 2.*halfWidth/px);
  }
`;

// Use the face dimensions of the instanced box. Offset each piece in the
// source sheet, keeping the phase identical for colour and all PBR channels.
export function furnitureUV(slot: string, staff: boolean) {
  if (slot !== "walnut" && slot !== "panel" && slot !== "wall") return "";
  const repeat = slot === "wall" ? (staff ? .43 : .58) : (staff ? .54 : .83);
  return `
    vec3 n = abs(normal);
    vec2 face = n.y > .9 ? vRoomSpan.xz : vec2(n.x > .9 ? vRoomSpan.z : vRoomSpan.x, vRoomSpan.y);
    vec2 seed = instanceMatrix[3].xz + instanceMatrix[3].y * vec2(.67, .24);
    vec2 sampleUV = uv * face * ${repeat.toFixed(2)} + fract(seed * vec2(.38197, .73205));
    vMapUv = sampleUV;
    #ifdef USE_NORMALMAP
      vNormalMapUv = sampleUV;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv = sampleUV;
    #endif
    #ifdef USE_METALNESSMAP
      vMetalnessMapUv = sampleUV;
    #endif
  `;
}

// Pair of face mouldings on existing fascia boards. Use local height so
// the moulding follows each shelf and the edge of the table.
export function woodEdge(staff: boolean) {
  return `
    float dy = .5*vRoomSpan.y - abs(vRoomLocal.y);
    float horizontal = step(1., max(vRoomSpan.x,vRoomSpan.z));
    float trim = fineLine(dy-.014,.0025)*horizontal;
    float lip = smoothstep(0.,.014,dy)*(1.-smoothstep(.014,.036,dy));
    diffuseColor.rgb *= .93+lip*.27;
    diffuseColor.rgb += trim*${staff ? "vec3(.037,.044,.031)" : "vec3(.19,.088,.025)"};
  `;
}

const linen = `
  // Turned hem with a woven lozenge band and a pair of narrow gold threads.
  float along = edge.x < edge.y ? p.y : p.x;
  float u = abs(fract(along*14.)-.5);
  float diamond = u*.052 + abs(d-.070);
  float hem = fineLine(d-.024,.0024) + fineLine(d-.115,.002);
  float braid = fineLine(d-.039,.002) + fineLine(d-.101,.002);
  float brocade = fineLine(diamond-.022,.0022);
  float weave = 1. - smoothstep(.003,.012,fwidth(along));
  vec2 thread = cos(35.*(vec2(p.x) + vec2(p.y,-p.y)));
  float jacquard = smoothstep(.52,.96,thread.x*thread.y);
  diffuseColor.rgb *= 1. - .075*jacquard*smoothstep(.116,.14,d);
  float crease = sin(p.x*13. + 1.4*sin(p.y*3.5)) + .65*sin(19.*p.y+3.*p.x);
  diffuseColor.rgb *= 1. + .027*crease + .025*weave*cos(d*620.);
  diffuseColor.rgb *= mix(vec3(1.),vec3(.74,.56,.40),max(hem,brocade));
  diffuseColor.rgb *= mix(vec3(1.),vec3(.60,.31,.095),max(braid,fineLine(diamond,.004)));
  diffuseColor.rgb *= .78 + .22*smoothstep(.0,.015,d);
`;

const steel = `
  // Burnished rim, directional abrasion and two incomplete cup marks.
  float streak = p.y*428. + 2.3*sin(17.*p.y) + .9*p.x;
  float grain = sin(streak) * (1.-smoothstep(.75,2.7,fwidth(streak)));
  vec2 disk = p-vec2(-.31,.20);
  float stain = fineLine(length(disk)-.063,.0028)*smoothstep(-.04,.03,disk.x);
  stain += fineLine(length(p-vec2(.86,.3))-.049,.0023)*smoothstep(.235,.29,p.y);
  float wear = .5 + .5*sin(12.*p.x + sin(p.y*11.));
  float scuff = fineLine(p.y+.19*p.x-.32,.0014)*(1.-smoothstep(0.,.12,abs(p.x-.18)));
  float rim = fineLine(d-.013,.003);
  diffuseColor.rgb *= 1. + .065*grain + .38*rim + .21*scuff;
  diffuseColor.rgb *= 1. - (.11+.08*wear)*(1.-smoothstep(.0,.055,d));
  diffuseColor.rgb *= 1. - stain*vec3(.24,.33,.40);
  vec3 viewDir = normalize(vViewPosition);
  diffuseColor.rgb += .075*pow(max(0.,1.-abs(dot(normalize(vNormal),viewDir))),3.);
`;

export function tableFinish(staff: boolean) {
  return `
    vec2 p = vRoomLocal.xz;
    vec2 edge = .5*vRoomSpan.xz - abs(p);
    float d = min(edge.x,edge.y);
    ${staff ? steel : linen}
    // Ground the three existing place settings and folded napkins.
    vec2 q = p + vec2(0.,.26);
    q.x -= .92*clamp(floor(q.x/.92+.5),-1.,1.);
    vec2 napkin = max(abs(q+vec2(.20,-.12))-.067,0.);
    diffuseColor.rgb *= .30+.70*smoothstep(.14,.205,length(q));
    diffuseColor.rgb *= .55+.45*smoothstep(.0,.026,length(napkin));
  `;
}

const inlay = `
  // Glazed upper doors, matched veneer and brass stringing below.
  vec3 brass = vec3(.49,.275,.085);
  float inset = smoothstep(.058,.089,d);
  float bead = fineLine(d-.051,.004) + .6*fineLine(d-.089,.0022);
  float bevel = smoothstep(.01,.025,d) * (1.-smoothstep(.045,.062,d));
  float corner = length(edge-vec2(.103));
  float rosette = fineLine(corner-.021,.0027) + fineLine(corner,.005);
  float reflection = exp(-28.*pow(abs(uv.x-.39*uv.y-.20),2.));
  float lattice = abs(p.x)*.76 + abs(p.y);
  float bevelLight = dot(sign(p),vec2(-.15,.21));
  diffuseColor.rgb *= .39 + .56*inset + (.75+bevelLight)*bevel;
  diffuseColor.rgb += brass*(bead + rosette + (1.-upper)*.50*fineLine(lattice-.235,.0028));
  vec3 glazing = vec3(.065,.093,.102)*(.55+reflection+uv.y*.46);
  float etch = fineLine(d-.123,.0018)*smoothstep(.06,.09,corner);
  diffuseColor.rgb += (1.-upper)*vec3(.10,.048,.012)*smoothstep(.17,.23,uv.y)*inset*
    (1.-smoothstep(.23,.24,lattice));
  diffuseColor.rgb = mix(diffuseColor.rgb, glazing + .22*diffuseColor.rgb + .10*etch, upper*inset);
`;

const enamel = `
  // Loss of paint is concentrated at edges and the lower rail, not tiled
  // across the glass. Keep ribbed glass diffused at grazing angles.
  vec2 q = vRoomXZ + vec2(0.,vRoomHeight);
  float patches = sin(16.*q.x + 6.*q.y + 1.7*sin(21.*q.y));
  vec2 flake = floor(q*180.);
  vec3 hash = fract(flake.xyx*vec3(.1031,.1030,.0973));
  hash += dot(hash,hash.yzx + 33.33);
  float fleck = fract((hash.x+hash.y)*hash.z);
  float wear = .29 + .22*patches + .12*sin(67.*q.y-78.*q.x)
    + .25*mix(.5,fleck,1.-smoothstep(.003,.014,fwidth(d)));
  float chip = smoothstep(.55,.74,wear) * (1.-smoothstep(.0,.03,d));
  float ridge = fineLine(d-.034,.005);
  float recess = smoothstep(.035,.057,d);
  diffuseColor.rgb *= (.47 + .51*recess + .84*ridge)*(.82+.18*smoothstep(.02,.23,edge.y));
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.32,.215,.105),chip);
  float rib = cos(164.*p.x) * (1.-smoothstep(.7,3.,fwidth(164.*p.x)));
  vec3 glass = vec3(.129,.175,.159)*(.57+.42*uv.y+.12*rib+.055*wear);
  float putty = fineLine(d-.052,.004);
  diffuseColor.rgb = mix(diffuseColor.rgb,glass + .055*putty,upper*recess);
`;

export function cabinetFinish(staff: boolean) {
  return `
    vec2 uv = vRoomUv;
    vec2 p = (uv-.5)*vRoomSpan.xy;
    vec2 edge = .5*vRoomSpan.xy - abs(p);
    float d = min(edge.x,edge.y);
    float upper = step(1.,vRoomHeight);
    ${staff ? enamel : inlay}
  `;
}

// The plate map used on the common props was also wrapped around the
// vertical faces of each dish. Paint just the lip of the horizontal face.
export function ceramicFinish(staff: boolean) {
  return `
    float radius = length(vRoomLocal.xz / vRoomSpan.xz);
    float band = fineLine(radius-.854,.034);
    float line = fineLine(radius-.714,.013);
    float lidShade = 1.-smoothstep(.44,.81,radius);
    vec3 ink = ${staff ? "vec3(.04,.20,.225)" : "vec3(.70,.385,.085)"};
    diffuseColor.rgb = mix(diffuseColor.rgb,ink, max(band,line*${staff ? ".4" : ".95"}));
    diffuseColor.rgb *= 1. - lidShade*.32;
  `;
}
