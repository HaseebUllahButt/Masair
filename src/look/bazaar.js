// World coordinates carry the same pour and cracks across the road, the shoulder
// and the ground under the stalls. Wear channels: old repairs, cracks, mottling.
export const concrete = /* glsl */`
vec3 concreteAt( vec2 p, float stone, float grain, float night ) {
  vec3 slow = texture2D( tW, p / 43.7 ).rgb;
  vec2 q = mat2(.8,.6,-.6,.8) * p;
  vec3 dirt = texture2D( tW, q / 8.2 ).rgb;
  vec3 grit = texture2D( tW, p / 1.71 ).rgb;
  vec2 chip = vec2(dirt.b,grit.b) - .5;
  vec2 bend = vec2(slow.b-.5,chip.x) * vec2(.28,.11) + chip.y * .034;
  vec3 scar = texture2D( tW, (p+bend) / vec2(19.3,12.6) ).rgb;
  vec3 forks = texture2D( tW, (q+bend.yx) / 14.9 ).rgb;
  float dust = .49*slow.b + .34*forks.b + .17*dirt.b;
  vec3 tint = mix( vec3(.174,.163,.15), vec3(.47,.39,.292), stone );
  tint *= (.74 + .51*dust + .11*chip.y) * (.76 + .24*grain);
  float speck = h21(floor(p*134.))-.5;
  tint *= 1.+.23*speck*(1.-smoothstep(.005,.025,length(fwidth(p))));
  float repair = max( scar.r * (.43 + .52*dirt.b), forks.r * (.24+.45*slow.b) );
  float stain = smoothstep(.69,.97, .6*scar.b + .4*dirt.b + .15*chip.y);
  tint *= 1.0 - .51*repair - .30*stain;
  // Long broken splits follow the old pour. Chips break up the edges and
  // smaller cracks fork away across it. Thin lines fade in the distance.
  float split = p.y + .16*p.x + 1.24*slow.b + .27*dirt.b + .04*grit.b;
  float d = abs(mod(split,3.17)-1.585);
  float px = max(.004, .55*fwidth(split));
  float seam = (1.0-smoothstep(.006-px,.011+px,d)) * min(1.,.019/px);
  seam += .26*(1.0-smoothstep(.0,.062,d));
  seam *= smoothstep(.23,.68,forks.b+.18*chip.x);
  float cracks = max( seam, max(scar.g*(.55+.6*forks.b),forks.g*(.25+.64*slow.b)) );
  return tint * (1.0 - .62*min(1.,cracks)) * mix(1.,.46,night);
}`;

// One drain per stretch, with a variable setback, side, rust and iron ribs.
// Use local metres only on the actual lane. Crossing polygons have no distance along a lane.
export const cover = /* glsl */`
vec3 drain( vec3 base, vec4 road, float aa ) {
  float cell = floor(road.y/15.);
  float seed = h21(vec2(cell,19.));
  float rust = h21(vec2(cell,63.));
  vec2 d = vec2(road.x - sign(seed-.5)*(road.z-.42-.32*rust), mod(road.y,15.)-2.-11.*seed);
  float r = rust > .67 ? max(abs(d.x)*1.26,abs(d.y)) : length(d);
  if (r < .44 && aa < .17) {
    float ring = smoothstep(.25-aa,.25+aa,r) * (1.-smoothstep(.275-aa,.275+aa,r));
    float slot = (1.-smoothstep(.19,.215,r)) * (1.-smoothstep(.013-aa,.014+aa,abs(mod(d.y,.069)-.0345))) * (1.-smoothstep(.01,.06,aa));
    vec3 iron = mix(vec3(.11,.107,.10),vec3(.16,.095,.055),rust) * (1.-.82*slot-.76*ring);
    base *= 1.-.38*(1.-smoothstep(.31,.415,r))*(1.-smoothstep(.04,.17,aa));
    base = mix(base,iron, (1.-smoothstep(.31-aa,.31+aa,r))*(1.-smoothstep(.04,.17,aa)));
  }
  return base;
}`;
