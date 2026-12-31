// Commercial Market. The light rings are courses of individual stones.
// Local metres keep the pattern centred under the arches.
export const market = /* glsl */`
vec3 marketPavers(vec2 p, vec2 dl, float grain, float dust, float night) {
  float pitch = 4.40;
  float bay = floor(p.y/pitch);
  vec2 d = vec2(p.x + .27*(mod(bay,2.)*2.-1.), mod(p.y,pitch)-pitch*.5);
  float radius = length(d), row = radius/.12;
  float px = max(.002,.5*length(dl));
  // Stagger the rectangular stones outside each circle.
  vec2 tile = p / vec2(.12,.20);
  tile.y += .5*mod(floor(tile.x),2.);
  vec2 size = vec2(.12,.20);
  vec2 id = floor(tile);
  if (row < 14.) {
    float count = 4.*floor(row)+2.;
    float sector = (atan(d.y,d.x+.00001)/6.2831853+.5)*count + .5*mod(floor(row),2.);
    tile = vec2(row,sector);
    id = vec2(floor(row)+bay*17.,mod(floor(sector),count));
  }
  vec2 joint = (.5-abs(fract(tile)-.5))*size;
  float grout = (1.-smoothstep(.004-px,.004+px,min(joint.x,joint.y)))*min(1.,.008/px);
  float light = 1.-smoothstep(.058-px,.058+px,abs(mod(radius,.48)-.18));
  light *= 1.-smoothstep(1.68-px,1.68+px,radius);
  float fade = 1.-smoothstep(.025,.14,px);
  vec3 stone = mix(vec3(.409,.405,.391),vec3(.658,.65,.63),light);
  stone *= 1.+(.19*(h21(id)-.5)-.47*grout)*fade;
  // Flat stone channels beside the arches (comm3_02 at 02:00).
  // Estimate the width and grate spacing. Keep the shop walks level.
  float edge = abs(abs(p.x)-4.8);
  if (edge < .20+px && p.y > 6.) {
    float seam = abs(mod(p.y,.8)-.4);
    float cut = min(abs(edge-.185),seam);
    vec3 drain = vec3(.36,.35,.33) * (1.-.38*(1.-smoothstep(.003,.012+px,cut))*fade);
    float end = abs(mod(p.y,12.8)-6.4);
    if (end < .32+px) {
      float slot = 1.-smoothstep(.009,.024+px,abs(mod(p.x,.08)-.04));
      vec3 iron = vec3(.135,.124,.115) * (1.-.8*slot*fade);
      drain = mix(drain,iron,1.-smoothstep(-px,px,max(edge-.15,end-.27)));
    }
    stone = mix(stone,drain,1.-smoothstep(.20-px,.20+px,edge));
  }
  return stone*(.71+.16*grain+.25*dust)*mix(1.,.56,night);
}`;

// World coordinates carry the same pour and cracks across the road, the shoulder
// and the ground under the stalls. Wear channels: old repairs, cracks, mottling.
export const concrete = /* glsl */`
vec3 concreteAt( vec2 p, float stone, float grain, float night, float grey ) {
  vec3 slow = texture2D( tW, p / 43.7 ).rgb;
  vec2 q = mat2(.8,.6,-.6,.8) * p;
  vec3 dirt = texture2D( tW, q / 8.2 ).rgb;
  vec3 grit = texture2D( tW, p / 1.71 ).rgb;
  vec2 chip = vec2(dirt.b,grit.b) - .5;
  vec2 bend = vec2(slow.b-.5,chip.x) * vec2(.28,.11) + chip.y * .034;
  vec3 scar = texture2D( tW, (p+bend) / vec2(19.3,12.6) ).rgb;
  vec3 forks = texture2D( tW, (q+bend.yx) / 14.9 ).rgb;
  float dust = .49*slow.b + .34*forks.b + .17*dirt.b;
  // July 2024, Jamia Masjid Road. The dust has the grey of the asphalt.
  // Break up the boundary of the yard with fine grit and broader dusty patches.
  float dustEdge = grey + 4.*grey*(1.-grey)*dot(chip,vec2(.64,.34));
  float jamia = smoothstep(.03,.97,dustEdge);
  vec3 tint = mix( vec3(.174,.163,.15), vec3(.47,.39,.292), stone );
  tint *= (.90 + .20*dust + .14*chip.y) * (.76 + .24*grain);
  // Asghar Mall and Jamia Masjid roads. Keep the road darker than the walk
  // in low sun. The night tint below still sets the response to lamps.
  vec3 asphalt = mix(vec3(.204,.206,.202),vec3(.386,.365,.326),night)
    * (.977+.046*dust+.052*chip.y) * (.952+.048*grain);
  tint = mix(tint,asphalt,jamia);
  float speck = h21(floor(p*134.))-.5;
  tint *= 1.+.23*speck*(1.-smoothstep(.005,.025,length(fwidth(p))));
  // The saw cuts are in world metres so a repair can cross a lane edge.
  vec2 tile = q/2.43;
  float id = h21(floor(tile));
  vec2 centre = .19+.62*fract(vec2(13.7,34.2)*id);
  vec2 local = abs(fract(tile)-centre)*2.43;
  float sd = max(local.x,local.y) - (.14+.14*fract(id*7.3)) + .013*chip.y;
  float fill = 1.-smoothstep(-.006,.008,sd);
  float lip = 1.-smoothstep(.004,.017,abs(sd));
  tint *= 1.-mix(step(.58,id),step(.97,id),jamia)*(.39*lip+(.21+.24*dirt.b)*fill);
  // Long broken splits follow the old pour. Chips break up the edges and
  // smaller cracks fork away across it. Thin lines fade in the distance.
  float split = p.y + .16*p.x + 1.24*slow.b + .27*dirt.b + .04*grit.b;
  float d = abs(mod(split,3.17)-1.585);
  float px = max(.004, .55*fwidth(split));
  float seam = (1.0-smoothstep(.006-px,.011+px,d)) * min(1.,.019/px);
  seam += .26*(1.0-smoothstep(.0,.062,d));
  seam *= smoothstep(.23,.68,forks.b+.18*chip.x);
  if (jamia > 0.) {
    // No regular concrete joints. Only short stretches of fine cracks show.
    seam *= 1.-jamia;
    float wear = mix(1.,.55 * smoothstep(.38,.74,slow.b),jamia);
    scar.g *= wear;
    forks.g *= wear;
  }
  float cracks = max( seam, max(scar.g*(.55+.6*forks.b),forks.g*(.25+.64*slow.b)) );
  // August and September 2026. Only faint, short cracks show through
  // the dust in Banni Chowk, including the concrete outside the shops.
  float square = 1. - smoothstep(36., 62., length(p - vec2(-275.2,-2392.78)));
  cracks *= mix(1., .23 * smoothstep(.38,.74,slow.b), square);
  // At night a dark grey, near the tar of the big roads: the lamps of the shops lie on it as warm pools.
  return tint * (1.0 - mix(.62,.26,jamia)*min(1.,cracks)) * mix(vec3(1.),mix(vec3(.46),vec3(.21,.235,.28),stone),night);
}`;

// Dingi Khoi looking west in August 2026. Use one surface on the lane,
// both sides of the gate and the open forecourt. Grates sit flush with it.
export const hamilton = /* glsl */`
float grate(vec2 d, vec2 halfSize, float px) {
  vec2 edge = abs(d)-halfSize;
  float rim = max(edge.x,edge.y);
  float bars = 1.-smoothstep(.020-px,.028+px,abs(mod(d.y,.092)-.046));
  float ties = 1.-smoothstep(.012-px,.021+px,abs(mod(d.x,.22)-.11));
  float slots = mix(max(bars,ties),.55,smoothstep(.012,.055,px));
  return (1.-smoothstep(-px,px,rim))*(.31+.53*slots*(1.-smoothstep(-.06,-.04,rim)));
}
vec3 hamiltonRoad(vec2 world, vec3 base, float night, inout float stone, inout vec2 normalXY) {
  if (world.x < -1011. || world.x > -857. || world.y < -1841. || world.y > -1808.) return base;
  vec2 p = mat2(-.99778,.0667,-.0667,-.99778)*(world+vec2(882.01,1824.70));
  float corner = smoothstep(113.,118.,p.x);
  float edge = max(-20.-p.x,p.x-129.);
  edge = max(edge,max(p.y-mix(5.6,3.75,corner),-mix(13.6,3.75,corner)-p.y));
  float apron = 1.-smoothstep(-.15,mix(1.65,.05,corner),edge);
  // Give the road and the shop forecourt the same sky light and grain.
  stone = mix(stone,1.,apron);
  normalXY = mix(normalXY,vec2(.5),.92*apron);
  vec3 sand = texture2D(tW,world/5.3).rgb;
  vec3 grit = texture2D(tW,world/1.27).rgb;
  float px = max(.002,.5*length(fwidth(p)));
  // Dust settles at the sides. Break up the stains with finer grit.
  vec3 wear = texture2D(tW,(world+grit.bg*.18)/17.3).rgb;
  float stain = smoothstep(.57,.86,sand.b*.63+grit.b*.37+.26*wear.r);
  float dust = smoothstep(2.,5.,abs(p.y+2.8))*(.42+.58*wear.b);
  vec3 slab = mix(vec3(.182,.182,.179),vec3(.238,.222,.195),dust);
  slab *= .96+.25*(grit.b-.5)+.16*(wear.b-.5)-.21*stain-.065*sand.r-.23*grit.g;
  // The tracks turn from the gate into the lane and converge on Tyre Bazaar.
  float lane = p.y+2.8*(1.-smoothstep(89.,119.,p.x))+.22*max(0.,-p.x)
             + .38*sin(.094*p.x)+.09*(wear.b-.5)+.04*(grit.b-.5);
  float d = abs(abs(lane)-.79);
  float blur = min(.45,.5*fwidth(lane));
  float track = 1.-smoothstep(.04-blur,.17+blur,d);
  float path = 1.-smoothstep(.08,.58,d);
  slab *= 1.-(.22*track+.12*path)*(.21+.83*sand.b+.43*wear.b);
  float iron = grate(p-vec2(-17.,-9.6),vec2(.52,.92),px)
             + grate(p-vec2(-6.6,-1.4),vec2(.37,.61),px);
  slab *= 1.-iron*(.94-.37*grit.b);
  return mix(base,slab*mix(vec3(1.),vec3(.21,.235,.28),night),apron);
}`;

// One drain per stretch, with a variable setback, side, rust and iron ribs.
// Use local metres only on the actual lane. Crossing polygons have no distance along a lane.
export const cover = /* glsl */`
vec3 drain( vec3 base, vec4 road, float aa, float grit, bool lane, bool jamia, inout float rough ) {
  // July 2024 views of Jamia Masjid Road show a dry cover every 30 to 40 m.
  float spacing = jamia ? 35. : 15.;
  float cell = floor(road.y/spacing);
  float seed = h21(vec2(cell,19.));
  float rust = h21(vec2(cell,63.));
  vec2 d = vec2(road.x - sign(seed-.5)*(road.z-.42-.32*rust), mod(road.y,spacing)-(jamia ? 15. : 2.)-(jamia ? 5. : 11.)*seed);
  // Runoff starts at this grate and narrows along the gutter.
  if (lane && !jamia && abs(d.y) < 2.) {
    float t = abs(d.y-.48)/(1.12+.28*rust);
    float width = (.074+.081*rust)*max(0.,1.-t*t);
    float gap = abs(d.x+.035*d.y+.037*(grit-1.));
    float wet = (1.-smoothstep(width-.012,width+.018,gap))*(1.-smoothstep(.78,1.,t));
    base *= 1.-.54*wet;
    rough = mix(rough,.34,wet);
  }
  float r = rust > .67 ? max(abs(d.x)*1.26,abs(d.y)) : length(d);
  if (r < .44 && aa < .17) {
    float ring = smoothstep(.25-aa,.25+aa,r) * (1.-smoothstep(.275-aa,.275+aa,r));
    float slot = (1.-smoothstep(.19,.215,r)) * (1.-smoothstep(.013-aa,.014+aa,abs(mod(d.y,.069)-.0345))) * (1.-smoothstep(.01,.06,aa));
    vec3 iron = mix(vec3(.11,.107,.10),vec3(.16,.095,.055),rust) * (1.-.82*slot-.76*ring);
    if (jamia) iron = base * (.81-.17*slot-.24*ring);
    else base *= 1.-.38*(1.-smoothstep(.31,.415,r))*(1.-smoothstep(.04,.17,aa));
    base = mix(base,iron, (1.-smoothstep(.31-aa,.31+aa,r))*(1.-smoothstep(.04,.17,aa)));
  }
  return base;
}`;

// Raja Bazaar. Both paths use metres from the south gate. The north gate
// is at 349 m on this axis, about 359 m along street 44.
export const raja = /* glsl */`
vec3 rajaWalk(vec2 p, vec2 dl, vec2 world, vec3 tar, float grain, float age, float night) {
  // July 2026, Fowara. Worn asphalt reaches the gate.
  if (p.y <= 0.) return tar;
  float px = max(.002,.5*max(dl.x,dl.y));
  vec3 base = vec3(.394,.377,.342)*(.67+.18*grain+.31*age)*mix(1.,.57,night);
  if (p.y < 292.) {
    vec2 tile = p * vec2(5.,10.);
    tile.x += .5 * mod(floor(tile.y),2.);
    vec2 joint = (.5-abs(fract(tile)-.5))*vec2(.20,.10);
    float grout = (1.-smoothstep(.003-px,.003+px,min(joint.x,joint.y)))*min(1.,.006/px);
    float fade = 1.-smoothstep(.024,.13,px);
    base *= 1.+fade*(.24*(h21(floor(tile))-.5)-.49*grout);
    base = mix(tar,base,smoothstep(0.,1.2,p.y));
  }
  // August 2026, Dingi Khoi. Dust and cracks continue out to the crossing.
  if (p.y > 286.) {
    vec3 slab = concreteAt(world,1.,grain,night,0.)*vec3(.82,.91,1.07);
    vec3 wear = texture2D(tW,world/5.3).rgb;
    slab *= 1.-.22*wear.r-.11*wear.g;
    // Broken concrete in front of the gate. Keep the chips flat under the tyres.
    vec2 d = p-vec2(-1.7,355.5);
    float radius = length(vec2(.67*d.x,d.y+.16*d.x))+.46*(wear.b-.5);
    float rubble = 1.-smoothstep(.52-px,.82+px,radius);
    float chips = (h21(floor(world*19.))-.5)*(1.-smoothstep(.01,.06,px));
    slab *= mix(1.,.47+.38*chips+.15*(grain-1.),rubble);
    base = mix(base,slab,smoothstep(286.,292.,p.y));
  }
  return base;
}

// A dusty gutter, irregular tide marks and oil where vehicles stand.
// Use the same two wear samples as the asphalt. Keep the litter on the
// ground and fade it before the scraps become smaller than a pixel.
vec3 gutter(vec3 tar, vec2 p, float px, float dirt, float grain, float noise, float stain, bool lane, inout float rough) {
  float bank = 1.-smoothstep(.02,.33+noise,p.x);
  tar += vec3(.134,.098,.054)*bank*dirt*grain;
  if (lane) {
    // A drip on the parking strip. The two sides have different offsets.
    float seed = h21(vec2(floor(p.y*.5),8.));
    vec2 at = vec2(.31+.49*seed, .34+1.32*fract(25.*seed));
    vec2 v = vec2(p.x,mod(p.y,2.))-at;
    float r = .062+.146*fract(9.6*seed);
    float edge = length(v*vec2(1.14,.91)) + .036*clamp(grain-1.,-.65,.65);
    float spot = (1.-smoothstep(r-.012,r+.013,edge))*step(.27,seed);
    tar *= 1.-.72*spot;
    rough = mix(rough,.31,spot);
  } else {
    float water = noise+.27*stain-.59*abs(p.x-.58);
    float slick = smoothstep(.64,.81,water)*dirt;
    float tide = 1.-smoothstep(.004,.037+px,abs(water-.55));
    tar *= 1.-.69*slick-.25*tide*dirt;
    rough = mix(rough,.26,slick);
  }
  if (p.x < .49 && px < .08) {
    float seed = h21(vec2(floor(p.y),floor(p.y*.13)));
    vec2 q = vec2(p.x-.06-.28*seed,fract(p.y)-.22-.55*fract(seed*31.));
    q.y += (seed-.72)*q.x*3.;
    float d = max(abs(q.x)*1.45,abs(q.y))+.012*(grain-1.);
    float paper = (1.-smoothstep(.053-px,.063+px,d))*(1.-smoothstep(.02,.08,px));
    vec3 colour = mix(vec3(.15,.048,.023),vec3(.73,.66,.48),step(.76,seed));
    tar = mix(tar,colour*grain,paper*step(1.-.42*dirt,seed));
  }
  return tar;
}

// A darker repair fills the saw cut. Loose sand catches on its broken edges.
// Reuse the road wear maps and the asphalt grain at their existing scales.
vec3 repairedTar(vec3 tar, vec3 wear, vec3 old, float grain, float sand) {
  float cracks = max(wear.g,.65*old.g);
  float cut = max(wear.r,old.r*.67);
  float lip = cut*(1.-cut);
  tar *= 1.-.47*cracks-.35*cut;
  return tar + vec3(.09,.069,.045)*(.22+.78*grain)*(lip+.32*old.b+.58*sand);
}`;
