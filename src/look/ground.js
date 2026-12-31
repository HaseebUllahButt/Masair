// Materials of the ground: dark smooth asphalt that catches the low sun, and one shared stack of
// textures for kerbs, pavements, concrete and earth.
import { SADDAR_DUST, SHOP_TAR, SHOP_EDGE, WARIS_WALK } from '../core/ground/murree.js';
import { forPieces, withPieces } from '../core/pool.js';
import { concrete, cover, hamilton, market, raja } from './bazaar.js';
import * as THREE from 'three';
import { direct, shine, SHINE } from './film.js';
import { packed, repeated, firstStack, firstPicture } from '../core/pictures.js';

const NOISE = /* glsl */`float h21( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }`;
// sky light reaches a spot only where it can see the sky
// Chandni Chowk and Sixth Road. Project the street below the beams onto the
// straight decks. Use the existing wear map and the lamp fade on both surfaces.
const BELOW = /* glsl */`
  bool sixth = vXZ.y < -4528.0 && vXZ.y > -4708.0 && vXZ.x > 1060.0 && vXZ.x < 1144.0;
  if ( sixth || ( vXZ.y < -3250.0 && vXZ.y > -3555.0 && vXZ.x > 570.0 && vXZ.x < 754.0 ) ) {
    vec2 delta = vXZ - (sixth ? vec2(1070.08,-4535.07) : vec2(581.19,-3256.74));
    vec2 axis = sixth ? vec2(.3071,-.9517) : vec2(.471,-.8821);
    float run = dot(delta,axis);
    float across = dot(delta,vec2(-axis.y,axis.x)) + .044 * max(run-288.0,0.0);
    float elevation = cameraPosition.y + SEEN.y;
    if ( run > 0.0 && run < (sixth ? 176.0 : 328.0) && across > -5.2 && across < 17.0 && elevation < (sixth ? 12.9 : 6.6+.0047*run) ) {
      vec2 spill = mod(vec2(run,across)+vec2(1.4,3.0),vec2(7.3,4.8))-vec2(3.65,2.4);
      float oilPatch = (1.0-smoothstep(.1,.58,length(spill*vec2(.67,1.1)) + .43*(w0.b-.45))) * smoothstep(.35,.63,w1.b);
      diffuseColor.rgb *= (1.0-.78*oilPatch);
      gR = mix(gR,.21,oilPatch);
      // Tube centres lie 1 m past a multiple of 20 m on each carriageway.
      vec2 phase = sixth ? vec2(1.,3.) : vec2(13.,17.);
      float spacing = sixth ? 11.10+.0054*run : 11.6;
      vec2 bulb = vec2(mod(run-(across<5.8?phase.x:phase.y)+10.0,20.0)-10.0,across-(across<5.8?-2.8:spacing+2.8));
      totalEmissiveRadiance += lamps*vec3(1.0,.73,.41)*diffuseColor.rgb*4.2*exp(-.16*dot(bulb,bulb));
    }
  }
`;
// Between the houses the street lamps are far stronger than the moon: its light and its hard shadows are gone from the ground of the
// lit city (and the card saves the look at the shadow), and the sky above the lamps is a dull warm grey, not deep blue. The lake keeps its moon.
const MOONLESS = /* glsl */`
  #define SUN_WANTED receiveShadow && dot( normal, directionalLights[ 0 ].direction ) > 0.0 && ( lamps < 0.999 || vXZ.y < -7300.0 )
  #define SUNLESS lamps >= 1.0 && vXZ.y >= -7300.0`;
const NIGHT = /* glsl */`
  if ( lamps > 0.0 ) { float lit = lamps * smoothstep( -8300.0, -7300.0, vXZ.y ); reflectedLight.directDiffuse *= 1.0 - lit; reflectedLight.directSpecular *= 1.0 - lit;
    reflectedLight.indirectDiffuse *= mix( vec3( 1.0 ), vec3( 1.52, 0.98, 0.62 ), lit ); reflectedLight.indirectSpecular *= mix( vec3( 1.0 ), vec3( 1.30, 1.0, 0.70 ), lit ); }`;
const AO = /* glsl */`
  // the open sky and the sunlit walls across the street both light the shade
  // The town and the terrain estimate sky exposure from different buildings.
  // Keep the bounce from the pale shop fronts continuous across their join.
  float sky = mix(vSky, .66, stone * .94);
  reflectedLight.indirectDiffuse *= mix( sky * sky * 0.45 + sky * 0.55, 1.0, 0.12 ) * vec3( 2.20, 2.08, 1.98 );
  reflectedLight.indirectSpecular *= smoothstep( 0.10, 0.85, sky ) * 0.85 + 0.15;
  reflectedLight.directDiffuse *= mix( 1.25, 2.5, smoothstep( 0.3, 0.9, FACES.y ) ); // a low sun still warms the ground, as the eye remembers it`;

// The tiled walls of the Committee Chowk underpass, drawn from the number of each tile: p = metres along the road,
// metres above it. Sizes and colours are read from Street View pictures of August 2026, not measured.
// Where a tile gets smaller than a pixel the mean colour of its row takes over, so the wall never flickers.
const TILES = /* glsl */`
      float tileH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      // Notices follow the wall. The paper has no separate face to flicker
      // against the concrete. One group can contain one to three sheets.
      vec3 notices(vec3 wall, vec2 p, vec2 px, float damage, bool rail, bool sixth) {
        float span = sixth ? 13.7 : 6.7;
        float bay = floor(p.x/span), group = tileH(vec2(bay,span));
        float scale = rail ? .42 : .86;
        float x = (mod(p.x,span)-.35-group*(span-3.4*scale))/scale;
        if (x<0. || x>1.+floor(2.99*group) || group<.19 || px.x>.32) return wall;
        float k = tileH(vec2(bay+43.,floor(x)+6.));
        vec2 q = vec2(fract(x)-.5,(p.y-(rail ? .61 : 1.16))/scale-.23*(k-.5));
        q += (k-.5)*.19*vec2(q.y,-q.x);
        vec2 edge = abs(q)-vec2(.41-.09*k,.49+.07*k);
        float aa = .006+max(px.x,px.y)/scale;
        float tear = smoothstep(.47,.93,damage)*(.11+q.y*q.y);
        tear += .035*tileH(floor(q*31.))*(1.-smoothstep(.02,.09,aa));
        float paper = 1.-smoothstep(-aa,aa,max(edge.x,edge.y)+tear);
        vec3 ink = k<.33 ? vec3(.03,.16,.12) : k<.65 ? vec3(.44,.064,.023) : vec3(.04,.09,.22);
        vec3 stock = mix(vec3(.86,.72,.49),vec3(.74,.78,.73),group);
        // Mix seals, portrait blocks and columns of print.
        vec2 stamp = q-vec2((k-.5)*.42,.15);
        float mark = length(stamp);
        float printInk = 1.-smoothstep(.012,.012+aa,abs(mark-.119));
        if (k<.42) printInk = 1.-smoothstep(.084,.084+aa,min(mark,length(stamp*vec2(.62,1.3)+vec2(0.,.18))));
        if (k>.74) printInk = 1.-smoothstep(.069,.069+aa,abs(stamp.y));
        float words = tileH(floor(q*vec2(39.,21.)));
        float line = abs(fract(q.y*18.)-.5);
        if (q.y<.0 && abs(q.x)<.31-.16*tileH(vec2(bay,floor(q.y*18.))))
          printInk = (1.-smoothstep(.09,.18+aa*10.,line))*(.3+.7*words);
        if (q.y<-.36+.11*k || q.y>.31+.08*k) printInk = .55+.45*words;
        vec3 poster = mix(stock,ink,mix(printInk,.45,smoothstep(.04,.23,aa)));
        return mix(wall,poster,paper*(.81-.36*damage)*(1.-smoothstep(.09,.32,px.x)));
      }
      // 47: Sixth Road ribs, 50: inset strip above them.
      // 48: Faizabad parapet, 49: retaining wall below the parapet.
      vec3 bridgeFinish(vec2 p, vec2 px, vec3 base, float runs, float scratch, int code) {
        bool sixth = code==47 || code==50, rail = code==48;
        float span = sixth ? 3.84 : 3.2;
        float slab = floor(p.x/span), u = mod(p.x,span), d = min(u,span-u);
        float age = tileH(vec2(slab,27.));
        float joint = (1.-smoothstep(.009,.024+px.x,d))*.04/(.04+px.x);
        float high = rail ? p.y : vMix.x*10.-(sixth ? .47 : .4);
        vec2 mottling = texture2D(tW,p*vec2(1.57,.83)).gb;
        float drip = smoothstep(.26,.94,.55*runs+.45*mottling.y+.25*exp(-d*5.));
        base *= (.84+.18*age)*(1.-.26*drip)*(.88+.24*mottling.y);
        if (code==50) {
          vec2 gap = vec2(d, min(p.y-.1,.46-p.y));
          vec2 inset = smoothstep(vec2(.02),vec2(.055)+px,gap);
          base = mix(base,vec3(.28,.44,.55)*(.78+.36*age-.28*drip),inset.x*inset.y);
          return base*(1.-.44*joint)*(1.-.46*smoothstep(.43,.51,p.y));
        }
        if (sixth) {
          float rib = fract(p.x/.24);
          float relief = .45+.63*smoothstep(.02,.19,rib)-.27*smoothstep(.85,1.,rib);
          float seam = 1.-smoothstep(.006,.017+px.y,abs(p.y-2.18));
          float start = 1.15+.06*(age-.5);
          base *= mix(1.,relief,smoothstep(start,start+.02,p.y)*(1.-smoothstep(.025,.15,px.x)));
          base *= (1.-.30*seam*.02/(.02+px.y))*(.63+.37*smoothstep(.54,.78,p.y));
        } else {
          float row = rail ? p.y : mod(p.y+.85,1.22);
          float gap = min(row,1.22-row);
          float hole = length(vec2(abs(mod(u,1.6)-.8)-.57,abs(row-.46)-.28));
          float soft = max(px.x,px.y);
          base *= 1.-.58*(1.-smoothstep(.016,.03+soft,hole))*.03/(.03+soft);
          base *= 1.-.35*(1.-smoothstep(.007,.025+px.y,gap))*.03/(.03+px.y);
        }
        base *= 1.-.65*joint;
        float foot = 1.-smoothstep(.0,rail ? .25 : .79,high-.19*(runs+scratch));
        base = mix(base,vec3(.21,.166,.119),.63*foot);
        return notices(base,vec2(p.x,high),px,scratch+.18*runs+.56*mottling.y,rail,sixth);
      }
      // 45: cast concrete with 3 m panels. 46: paper and the dusty base.
      vec3 rampPanel(vec2 p, vec2 px, vec3 tint, vec3 grain, float wear, int panelCode) {
        vec2 cell = vec2(3.,1.35);
        vec2 dist = abs(fract((p-vec2(0.,.54))/cell+.5)-.5)*cell;
        vec2 joint = 1.-smoothstep(vec2(.008),vec2(.024)+px,dist);
        float runs = texture2D(tW,p*vec2(.33,.019)).b;
        float scratch = texture2D(tW,p*vec2(.11,1.2)).g;
        vec3 base = tint * (.49+.11*grain.r+.07*wear);
        base = mix(base,vec3(.41,.357,.30),.5*smoothstep(.5,.8,scratch+.25*grain.r));
        if (panelCode==46) return base;
        if (panelCode>=47) return bridgeFinish(p,px,base*(.49+1.58*grain.r),runs,scratch,panelCode);
        float water = smoothstep(.49,.76,runs+.22*exp(-dist.x*6.));
        float seam = max(joint.x*.026/(.026+px.x),joint.y*.024/(.024+px.y));
        return base*(.91+.13*tileH(floor((p-vec2(0.,.54))/cell)))*(1.-.56*seam)*(1.-.31*water);
      }
      const vec3 T_CREAM = vec3( 0.47, 0.39, 0.27 ), T_WHITE = vec3( 0.52, 0.46, 0.34 ), T_SAND = vec3( 0.42, 0.30, 0.165 ), T_BROWN = vec3( 0.156, 0.102, 0.065 ), T_BLACK = vec3( 0.024, 0.023, 0.025 ), T_BLUE = vec3( 0.014, 0.018, 0.030 ), T_CLAY = vec3( 0.43, 0.215, 0.07 ), T_GREY = vec3( 0.26, 0.25, 0.24 );
      vec3 tiles( vec2 p, vec2 px, out float sheen ) {
        vec2 size, id, q, aa; vec3 c, mean; float r, up = clamp( ( p.y - 1.35 ) / 3.0, 0.0, 1.0 ), bay = mod( p.x, 24.0 ), post = min( min( bay, 24.0 - bay ), abs( bay - 10.0 ) ), from = bay < 10.0 ? 0.225 : 10.225; sheen = 0.45; vec2 at = vec2( p.x, p.y );
        if ( p.y >= 1.35 && post < 0.225 ) { // a column of large plates stands where two patterns meet, so both end with whole tiles
          size = vec2( 0.45 ); at.x = bay < 5.0 ? bay + 0.225 : bay < 12.0 ? bay - 9.775 : bay - 23.775; id = vec2( floor( ( p.x + 0.3 ) / 24.0 ) * 2.0 + step( 5.0, mod( p.x + 0.3, 24.0 ) ), floor( p.y / 0.45 ) ); c = mod( id.y, 2.0 ) < 1.0 ? T_BROWN * 1.25 : T_SAND * 0.95; mean = T_BROWN * 0.62 + T_SAND * 0.47; }
        else if ( p.y < 1.35 ) { size = vec2( 0.45 ); id = floor( p / size ); r = tileH( id ); c = r < 0.52 ? T_WHITE : r < 0.72 ? T_SAND : r < 0.90 ? T_BROWN : T_BLACK; mean = T_WHITE * 0.52 + T_SAND * 0.20 + T_BROWN * 0.18 + T_BLACK * 0.10; }
        else if ( bay < 10.0 ) { size = vec2( 0.43409, 0.20 ); at.x = bay - from; id = floor( at / size ); id.x += 40.0 * floor( p.x / 24.0 ); float k = mod( id.x + 2.0 * mod( id.y, 2.0 ), 4.0 ); c = k < 1.0 ? T_BLACK : k < 2.0 ? T_SAND : k < 3.0 ? T_BROWN * 1.5 : T_CREAM * 0.8; if ( tileH( id + 31.0 ) < 0.14 ) c = T_GREY; mean = ( T_BLACK + T_SAND + T_BROWN * 1.5 + T_CREAM * 0.8 ) * 0.215 + T_GREY * 0.14;
          vec2 e = abs( p - vec2( p.x - bay + 5.0, 2.85 ) ); if ( e.x < 2.5 && e.y < 1.0 ) { // the green panel: rings of ovals, light on dark
            vec2 cell = vec2( 1.667, 1.0 ), q0 = vec2( bay - 2.5, p.y - 1.85 ) / cell, g = ( fract( q0 + vec2( 0.5 * mod( floor( q0.y ), 2.0 ), 0.0 ) ) - 0.5 ) * vec2( 1.25, 1.0 ); float w = max( px.x, px.y ), o = length( g ), an = atan( g.y, g.x );
            float ring = abs( o - 0.33 ), leaf = ring / ( 0.55 + 0.45 * abs( sin( an * 4.0 ) ) ), on_ = max( 1.0 - smoothstep( 0.055, 0.075 + w, leaf ), 1.0 - smoothstep( 0.09, 0.11 + w, o ) ), rim = max( e.x - 2.42, e.y - 0.92 ); sheen = 0.7;
            return mix( vec3( 0.026, 0.050, 0.042 ), vec3( 0.105, 0.185, 0.130 ), rim > 0.0 ? 0.0 : mix( on_, 0.42, smoothstep( 0.12, 0.5, w ) ) ); } }
        else { size = vec2( 0.15056, 0.15 ); at.x = bay - from; id = floor( at / size ); id.x += 100.0 * floor( p.x / 24.0 ); r = tileH( id );
          // dark at the foot, a loose mix of clay, grey and black half way, cream at the top
          vec3 w = vec3( 1.0 - smoothstep( 0.02, 0.62, up ) * 0.92, 0.42 * smoothstep( 0.05, 0.30, up ) * ( 1.0 - smoothstep( 0.45, 0.95, up ) * 0.8 ), 0.16 * smoothstep( 0.1, 0.4, up ) ); w.y = min( w.y, ( 1.0 - w.x ) * 0.6 ); w.z = min( w.z, ( 1.0 - w.x ) * 0.3 );
          if ( tileH( vec2( floor( p.x / 24.0 ), 3.0 ) ) < 0.25 ) w = vec3( ( 1.0 - smoothstep( 0.0, 0.42, up ) ) * 0.88 + 0.03, 0.03, 0.07 ); // the pale parts: cream, with dark dots only near the foot
          c = r < w.x ? T_BLUE : r < w.x + w.y ? T_CLAY : r < w.x + w.y + w.z ? T_GREY : T_CREAM; mean = T_BLUE * w.x + T_CLAY * w.y + T_GREY * w.z + T_CREAM * ( 1.0 - w.x - w.y - w.z );
          vec2 big = vec2( 0.60, 0.45 ); float r2 = tileH( floor( p / big ) + 53.0 ); // from far, groups of tiles still show as larger dots
          mean = mix( mean, r2 < w.x ? T_BLUE : r2 < w.x + w.y ? T_CLAY : r2 < w.x + w.y + w.z ? T_GREY : T_CREAM, 0.38 * ( 1.0 - smoothstep( 0.4, 1.0, max( px.x / big.x, px.y / big.y ) ) ) ); }
        c *= 0.86 + 0.28 * tileH( id + 7.0 ); aa = px / size; q = abs( fract( at / size ) - 0.5 );
        float line = max( smoothstep( 0.5 - 0.012 / size.x - aa.x, 0.5 - 0.006 / size.x, q.x ), smoothstep( 0.5 - 0.012 / size.y - aa.y, 0.5 - 0.006 / size.y, q.y ) ) * ( 1.0 - smoothstep( 0.25, 0.7, max( aa.x, aa.y ) ) );
        return mix( mix( c, vec3( 0.050, 0.044, 0.036 ), line * 0.8 ), mean, smoothstep( 0.45, 1.1, max( aa.x, aa.y ) ) );
      }
      // Walls and roof of the box below Iqbal Road, and its two faces. The codes are listed in landmarks/underpass/shell.js.
      // ca comes in as plain concrete. slow = two values of the wear map, run = the same map drawn out downwards, for rain marks.
      vec3 box( int code, vec2 p, vec2 px, vec3 ca, vec2 slow, float run, bool roof, inout float sheen ) {
        if ( code == 40 ) { float stone = clamp( dot( ca, vec3( 0.8 ) ), 0.55, 1.45 ); ca = tiles( p, px, sheen ); ca *= mix( 1.0, stone, 0.55 * ( 1.0 - smoothstep( 0.01, 0.05, px.y ) ) ); // the ramps: some plates have come off, rain runs down from the coping, road dust sits at the foot
          vec2 id = floor( p / 0.45 ), at = vec2( mod( id.x, 53.0 ), floor( id.x / 53.0 ) ); float w = floor( 18.0 + 22.0 * tileH( vec2( at.y, 5.0 ) ) );
          if ( p.y < 1.35 && tileH( vec2( at.y, 9.0 ) ) < 0.5 && at.x >= w && at.x < w + 2.0 + step( 1.0, id.y ) * step( id.y, 1.0 ) ) { vec2 b = abs( fract( p / 0.45 ) - 0.5 ); float bed = smoothstep( 0.44, 0.47, max( b.x, b.y ) ), comb = 0.5 + 0.5 * sin( p.y * 190.0 + p.x * 9.0 ); ca = vec3( 0.23, 0.21, 0.185 ) * stone * ( 0.62 + 0.3 * slow.x ) * mix( 0.80 + 0.35 * mix( comb, 0.5, smoothstep( 0.006, 0.016, px.y ) ), 1.25, bed ); sheen = 0.9; } // the bed of mortar with the marks of the trowel
          ca *= 1.0 - 0.10 * smoothstep( 0.55, 0.9, run ); return mix( ca, vec3( 0.27, 0.22, 0.165 ), 0.62 * smoothstep( 0.30, 0.0, p.y + 0.16 * stone - 0.16 ) * ( 0.4 + 0.8 * slow.x ) ); }
        if ( code == 43 ) { // stars and flowers in small stones, one to a panel
          vec2 q = vec2( p.x / 1.12, ( p.y - 0.10 ) / 1.20 ), id = vec2( floor( q.x ), 0.0 ), g = vec2( fract( q.x ), q.y ) - 0.5; float a = atan( g.y, g.x ), r = length( g ), w = max( px.x, px.y ), odd = mod( id.x, 2.0 );
          float star = abs( r - 0.30 * ( 0.80 + 0.20 * cos( a * 8.0 ) ) ), petal = abs( r - 0.36 * abs( cos( a * 2.0 + 0.785 * odd ) ) ), rim = max( abs( g.x ), abs( g.y ) );
          float on_ = max( 1.0 - smoothstep( 0.030, 0.045 + w, star ), max( 1.0 - smoothstep( 0.022, 0.040 + w, petal ), 1.0 - smoothstep( 0.05, 0.065 + w, r ) ) ); on_ = max( on_, smoothstep( 0.445 - w, 0.455, rim ) * ( 1.0 - smoothstep( 0.475, 0.485 + w, rim ) ) );
          vec3 dark = mix( vec3( 0.055, 0.068, 0.088 ), vec3( 0.085, 0.088, 0.092 ), odd ), pale = vec3( 0.25, 0.27, 0.285 ); float grit = tileH( floor( p / 0.05 ) );
          ca = mix( dark, pale, mix( on_, 0.30, smoothstep( 0.10, 0.35, w ) ) ) * mix( 0.72 + 0.56 * grit, 1.0, smoothstep( 0.02, 0.07, w ) ); sheen = 0.55; return ca * ( 1.0 - 0.45 * smoothstep( 0.5, 0.85, run ) ); }
        if ( code == 44 ) { sheen = 0.9; return mix( ca, vec3( dot( ca, vec3( 0.33 ) ) ) * vec3( 1.02, 1.0, 0.95 ), 0.5 ) * 1.75 * ( 1.0 - 0.26 * smoothstep( 0.6, 0.95, run ) * smoothstep( 0.1, 1.6, p.y ) ) * ( 1.0 - 0.3 * smoothstep( 0.35, 0.0, p.y ) ); }
        float joint = 1.0 - smoothstep( 0.012, 0.03 + px.x, abs( mod( p.x, 6.0 ) - 0.06 ) );
        if ( code == 42 ) { // the same plates as at the foot of the ramps, all the way up
          vec2 id = floor( p / 0.45 ), aa = px / 0.45, q = abs( fract( p / 0.45 ) - 0.5 ); float r = tileH( id + 3.0 ), far = smoothstep( 0.45, 1.1, max( aa.x, aa.y ) ), up = step( 6.5, id.y );
          vec3 c = r < 0.50 - 0.22 * up ? T_CREAM : r < 0.74 - 0.10 * up ? T_SAND * 1.15 : r < 0.92 ? T_BROWN * 1.2 : T_BLACK; c *= 0.86 + 0.28 * tileH( id + 7.0 );
          float line = max( smoothstep( 0.485 - aa.x, 0.49, q.x ), smoothstep( 0.485 - aa.y, 0.49, q.y ) ) * ( 1.0 - smoothstep( 0.25, 0.7, max( aa.x, aa.y ) ) );
          ca = mix( mix( c, vec3( 0.16, 0.14, 0.12 ), line * 0.8 ), T_CREAM * 0.42 + T_SAND * 0.26 + T_BROWN * 0.22, far ); sheen = 0.40; ca *= 1.0 - 0.42 * smoothstep( 1.6, 4.8, p.y ); }
        else { sheen = 0.9; ca *= roof ? 0.62 : mix( 0.88, 0.60, smoothstep( 1.2, 4.6, p.y ) );
          if ( ! roof ) { float torn = smoothstep( 0.60, 0.66, slow.x * 0.75 + slow.y * 0.35 ) * smoothstep( 0.25, 0.6, p.y ) * smoothstep( 2.4, 1.7, p.y ); ca = mix( ca, vec3( 0.42, 0.41, 0.38 ), torn * 0.7 ); } }
        ca *= 1.0 - 0.55 * joint; ca *= 1.0 - 0.38 * smoothstep( 0.5, 0.86, run ); ca *= mix( 1.0, 0.72, slow.y ); // soot of forty years of exhaust
        return roof ? ca : mix( ca, vec3( 0.21, 0.175, 0.135 ), 0.5 * smoothstep( 0.6, 0.0, p.y ) );
      }
      // the lamps stand in two rows, one lamp every six metres: how much of their light falls on this spot of wall or roof
      float boxGlow( vec2 p, bool roof ) { float x = mod( p.x, 6.0 ) - 3.0, y = roof ? p.y * 0.9 : p.y - 4.45; return 0.95 * exp( - x * x * 0.34 - y * y * ( roof ? 0.30 : 0.16 ) ) + 0.55 * exp( - x * x * 1.6 - y * y * 1.1 ) + 0.13; }`;
// The colour of one dot of a tiled wall. Its stains spread over the wall, not in stripes from top to foot
const TILE = /* glsl */`
        int code = int( vL.x + 0.5 ); bool roof = vWN.y < -0.5; const float stone = 0.0; vec4 w0 = texture2D( tW, vU / 11.0 ), w1 = texture2D( tW, vU / 37.0 + 0.2 );
        vec3 ca = texture( tL, vec3( vU * SCALE[ 0 ], 0.0 ) ).rgb, na = texture( tLN, vec3( vU * SCALE[ 0 ], 0.0 ) ).rgb; ca *= vC * mix( 0.80, 1.14, w1.b ) * mix( 0.90, 1.08, w0.b );
        if ( code >= 45 ) { ca = rampPanel(vU,fwidth(vU),vC,ca,w1.b,code); na = vec3(mix(vec2(.5),na.xy,code>=47 ? .27 : .055),.87); }
        else { float sheen = 0.9; vec2 px = fwidth( vU ); ca = box( code, vU, px, ca, vec2( texture2D( tW, vU / vec2( 4.3, 3.1 ) ).b, w0.b ), texture2D( tW, vec2( vU.x / 4.7, vU.y / 60.0 + 0.3 ) ).b, roof, sheen ) * ( 0.82 + 0.36 * w0.b ); na = vec3( code == 41 || code == 44 ? na.xy : vec2( 0.5 ), sheen ); }
        // dirt gathers low on walls and in patches everywhere
        ca *= 1.0 - 0.22 * w0.g; diffuseColor.rgb = ca; gN = na; gR = na.b;
`;

export async function groundMaterials(ctx) {
  const an = Math.min(ctx.renderer.capabilities.getMaxAnisotropy(), [4, 4, 8, 16][ctx.quality.level]), sz = ctx.quality.level ? 1024 : 512;
  const path = name => (ctx.quality.level ? 'core/' : 'low/') + name;
  const one = (name, srgb) => firstPicture(ctx, path(name), n => repeated(n, ctx.renderer, srgb, an)), four = (end, srgb, looks = an) => firstStack(ctx, sz, srgb, looks, [0, 1, 2, 3].map(i => path('lay' + i + end)));
  const tar = firstPicture(ctx, path('asphalt'), name => Promise.all([
    repeated(name, ctx.renderer, true, 1), repeated(name + '_nr', ctx.renderer, false, 1),
  ]).then(l => packed(ctx.renderer, ...l, an, ctx.shaders)));
  const maps = [tar, one('wear'), four('', true), four('_nr', false, Math.min(an, 2))], [, wear, lay, layN] = maps;

  const road = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0 }); road.name = 'road';
  forPieces(road).onBeforeCompile = s => { withPieces(s);
    Object.assign(s.uniforms, { tA: tar, tW: wear }, direct.on ? shine : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aRoad, aInfo; varying vec4 vRoad; varying vec4 vInfo; varying vec2 vMark; varying float vSky; varying vec2 vXZ; varying float vType;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRoad = aRoad; vSky = aInfo.z; vType = aInfo.w * 255.0 / 32.0; vXZ = ( modelMatrix * vec4( position, 1.0 ) ).xz;
        vInfo = vec4( aInfo.xy, 1.0 - smoothstep(32.,72.,length(vXZ-vec2(-275.2,-2392.78))), abs(vType - 5.0625) < .01 ? 1. : 0. );
        // Blend the same grey into the side roads at the fork and both crossings.
        if (vType >= 2.5 && vType <= 4. && vXZ.x > 10. && vXZ.x < 385. && vXZ.y > -3090. && vXZ.y < -2879.) {
          float corner = min(distance(vXZ,vec2(366.6,-2897.2)),min(distance(vXZ,vec2(249.2,-2961.7)),distance(vXZ,vec2(30.91,-3070.51))));
          vInfo.w = 1.-smoothstep(9.,16.,corner);
        }
        vMark = vec2(1.);
        if (vType < 1.5) {
          vInfo.xy = step(.5, aInfo.xy);
          vMark = max(vec2(0.), 1. - 2.55 * abs(aInfo.xy - vInfo.xy));
        }`)
      // Reserve distinct depth values for the lane, side asphalt and dirt
      // where they meet at a shallow angle. Leave the actual road level alone.
      .replace('#include <project_vertex>', `#include <project_vertex>
        gl_Position.z -= ( vType < 1.5 ? 3.0 : vType < 3.5 ? 2.0 : 1.0 ) * 0.00000024 * gl_Position.w;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec2 vMark;
      ${MOONLESS}
      uniform sampler2D tA, tW; varying vec4 vRoad; varying vec4 vInfo; varying float vSky; varying vec2 vXZ; varying float vType; ${NOISE} ${concrete} ${hamilton} ${cover} ${market} ${raja}
      float band( float x, float c, float w, float aa ) { return 1.0 - smoothstep( w - aa, w + aa, abs( x - c ) ); }
      // soft noise, one value about every metre of p
      float lump( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h21( i + vec2( 0.0, 1.0 ) ), h21( i + 1.0 ), f.x ), f.y ); }
      vec3 gN; float gR, gW; ${direct.on ? `uniform vec4 shineP[ ${SHINE} ]; uniform vec3 shineC[ ${SHINE} ];` : ''}`)
      .replace('#include <map_fragment>', /* glsl */`
        float lat = vRoad.x, along = vRoad.y, hw = vRoad.z, lanes = vRoad.w, route = 1.0 - step( 1.5, vType );
        vec2 dl = vec2( fwidth( lat ), fwidth( along ) );
        // this noise comes first, while the card holds little else: then the road fits its wide way
        float city = vType < .75 || abs(vType-2.25)<.05 ? 0. : smoothstep( -8300.0, -7300.0, vXZ.y ), wavy = 0.0; if ( city > 0.0 ) wavy = 0.35 * ( lump( vXZ * vec2( 0.9, 1.3 ) ) - 0.5 ) * ( 1.0 - smoothstep( 0.05, 0.5, dl.x ) );
        // two looks at the same texture, turned and scaled, mixed by a slow stain map: no visible tiling
        vec4 w0 = texture2D( tW, vXZ / 32.0 ), w1 = texture2D( tW, mat2( 0.6, 0.8, -0.8, 0.6 ) * vXZ / 71.0 + 0.37 );
        // asphalt is grey: one number for its brightness, a fixed tint, and two for its slopes (core/pictures.js, packed)
        vec2 u1 = vXZ / 2.6, u2 = mat2( 0.82, 0.57, -0.57, 0.82 ) * vXZ / 4.7 + 0.21; float k = smoothstep( 0.35, 0.65, w1.b );
        vec4 tar4 = mix( texture2D( tA, u1 ), texture2D( tA, u2 ), k ); vec3 a = tar4.r * vec3( 1.0174, 1.0199, 0.8924 ), n = vec3( tar4.ga * 0.5 + 0.25, 1.0 );
        float bay = vType < .75 ? 0. : route * max(0., hw * 2. - 10.2);
        float lw = ( hw * 2.0 - bay - 0.5 ) / max( lanes, 1.0 ), lp = ( lat + hw - bay - 0.25 ) / lw, lc = abs( fract( lp ) - 0.5 ) * lw; // distance from the lane's middle
        float track = exp( - pow( ( lc - 0.78 ) / 0.34, 2.0 ) ) * ( 0.55 + 0.45 * w1.b ); // tyres polish two strips in each lane
        float oil = exp( - pow( lc / 0.34, 2.0 ) ) * smoothstep( 0.25, 0.8, w0.b );
        float edge = smoothstep( 1.5, 0.05, hw - abs( lat ) ), dust = edge * ( 0.35 + 0.65 * w0.b ) * mix( 1.0, 0.55, route );
        float age = w0.b * 0.6 + w1.b * 0.4;
        vec3 tar = a; if ( city < 1.0 ) { tar = a * mix( vec3( 1.12, 1.08, 1.04 ), vec3( 1.50, 1.42, 1.32 ), age );
        tar *= 1.0 - 0.2 * w0.r; tar *= 1.0 - 0.26 * w0.g * mix( 0.5, 1.0, w1.b ); tar *= 1.0 - 0.13 * track; tar *= 1.0 - 0.30 * oil;
        tar = mix( tar, vec3( 0.150, 0.118, 0.088 ) * ( 0.7 + a * 2.0 ), clamp( dust * 0.62 + ( 1.0 - route ) * 0.10 * age, 0.0, 0.8 ) ); } // in the city the pale colour below takes its place
        // Saddar to Faizabad as in the ride film of November 2026: old asphalt bleached to a pale grey, tyre-dark tracks,
        // dark patches, sand along the kerbs. Only colour changes here: the shine stays. At night the road stays darker,
        // so that the long lamp reflections keep their contrast. The lake road keeps its smooth dark surface
        float sand = 0.0;
        if ( city > 0.0 ) {
          float grain = dot( a, vec3( 8.0 ) );
          vec3 pale = mix( vec3( 0.093, 0.095, 0.098 ), vec3( 0.143, 0.142, 0.139 ), age ) * mix( 1.0, grain, 0.62 );
          pale *= ( 1.0 - 0.19 * w0.r ) * ( 1.0 - 0.20 * w0.g * smoothstep( 0.24, 0.86, w1.b ) ) * ( 1.0 - 0.24 * track ) * ( 1.0 - 0.16 * oil );
          float side = hw - abs( lat ), drift = 0.55 * w0.b + 0.45 * w1.b + wavy;
          sand = smoothstep( 0.45 + 2.9 * drift, 0.0, side ) * smoothstep( 0.05, 0.42, drift ) * mix( 1.0, 0.8, route );
          pale = mix( pale, vec3( 0.19, 0.164, 0.133 ) * ( 0.62 + 0.38 * grain ), sand * 0.72 );
          // side roads are dustier than the main road, and end in dust instead of a straight cut
          float dim = 0.62; if ( vType > 2.5 && hw > 1.5 ) { float e = smoothstep( 0.05, 0.6 + 1.8 * drift, side ); pale = mix( pale, mix( vec3( 0.205, 0.178, 0.148 ), vec3( 0.16, 0.155, 0.145 ), e ) * ( 0.6 + 0.4 * grain ), mix( 0.94, 0.34, e ) ); dim = mix( 0.8, 0.62, e ); } // in the middle as dark at night as the main road
          // Use one patch of worn tar across each street mouth. The wear map
          // moves the dusty edge and leaves uneven streaks between tyre tracks.
          float across = route > 0.5 ? side : vInfo.x * 8.0;
          float mouth = route > 0.5 ? ( lat < 0.0 ? vInfo.x : vInfo.y )
            : float( vType > 2.5 && abs( vInfo.y - 0.5 ) < 0.01 );
          if ( mouth > 0.0 && across < 6.0 ) {
            float worn = smoothstep( 0.08, 0.93, drift + 0.26 * ( w0.g - w0.r ) );
            float reach = mix( 4.35, 1.08, route ) + 1.4 * ( drift - 0.5 );
            float fade = mouth * ( 1.0 - smoothstep( 0.15, reach, across ) );
            vec3 lip = mix( vec3( 0.109, 0.109, 0.106 ) * ( 1.0 - 0.17 * w0.r ),
              vec3( 0.17, 0.15, 0.127 ), worn ) * ( 0.58 + 0.42 * grain );
            pale = mix( pale, lip, fade );
            dim = mix( dim, 0.66, fade );
            sand = mix( sand, worn, fade );
            dust = mix( dust, worn, fade );
          }
          // Fade shop dust over the outer half to one metre. Leave the
          // centre, lane paint and lamp reflections alone.
          if (vType > .75 && vType < 1. && lat < 0.) {
            float shop = clamp((1.-vType)/(1.-${SHOP_EDGE}),0.,1.);
            float width = .5 + .5*clamp(drift,0.,1.);
            float rimDust = 1. - smoothstep(.02,width,hw + lat);
            vec3 warm = vec3(.243,.216,.184) * (.7 + .3*grain);
            pale = mix(pale, max(pale,warm),shop*rimDust*(.50+.24*w0.b)*(1.-.55*w0.r));
          }
          // Unmarked grey asphalt with dusty margins at Commercial Market.
          if (abs(vType-3.75)<.01) {
            float dirt = smoothstep(0.,1.,sand+.16*w0.b);
            pale = mix(pale*vec3(1.44,1.49,1.53),vec3(.235,.214,.181)*(.7+.3*grain),.54*dirt);
          }
          pale *= mix( 1.0, dim, lamps );
          tar = mix( tar, pale, city );
        }
        float rough = mix( 0.64, 0.76, age ); rough = mix( rough, 0.47, track * 0.75 ); rough = mix( rough, 0.50, w0.r * 0.55 ); rough = mix( rough, 0.42, oil * 0.5 ); rough = mix( rough, 0.92, clamp( dust * 1.2, 0.0, 1.0 ) ); rough += w0.g * 0.2;
        // paint: warm cream lines, a little worn
        float paint = 0.0, rim = 1.0; vec3 pc = vec3( 0.86, 0.79, 0.64 ), aa = vec3( max( dl.x, 0.004 ), max( dl.y, 0.01 ), 0.0 );
        // how far is the nearest line? Nine points in ten have none near them and leave all this out
        float line = ( clamp( floor( lp + 0.5 ), 1.0, max( min( ceil( lanes ) - 1.0, 4.0 ), 1.0 ) ) ) * lw - hw + bay + 0.25, toLine = 9.0;
        if ( vType < 1.5 ) toLine = min( min( lanes > 1.0 ? abs( lat - line ) : 9.0, bay > 0.1 ? abs( lat - bay + hw - 0.25 ) : 9.0 ), min( abs( lat + hw - 0.34 ), abs( lat - hw + 0.30 ) ) ); else if ( ((vType > 2.5 && vType < 3.5) || vType > 7.7) && hw > 3.0 ) toLine = abs( lat );
        if ( toLine < 0.08 + aa.x ) {
        if ( vType < 1.5 ) {
          if(bay>.1) paint=max(paint,band(lat,bay-hw+.25,.062,aa.x)*smoothstep(.2,1.8,bay));
          if ( lanes > 1.0 ) { float d = mod( along, 9.0 ); paint = max( paint, band( lat, line, 0.075, aa.x ) * smoothstep( 0.0, aa.y * 2.0, d ) * ( 1.0 - smoothstep( 3.0, 3.0 + aa.y * 2.0, d ) ) ); if ( paint > 0.0 ) rim = min( 0.075 - abs( lat - line ), 0.16 * min( d, 3.0 - d ) ); }
          float eL = band( lat, -hw + 0.34, 0.075, aa.x ) * max( 1.0 - smoothstep( 0.1, 0.9, vInfo.x ), 0.62 * city * smoothstep( 0.0, aa.y * 2.0, mod( along, 2.0 ) ) * ( 1.0 - smoothstep( 1.1, 1.1 + aa.y * 2.0, mod( along, 2.0 ) ) ) ), eR = band( lat, hw - 0.30, 0.075, aa.x ) * ( 1.0 - smoothstep( 0.1, 0.9, vInfo.y ) );
          eL *= vMark.y; eR *= vMark.y;
          paint *= vMark.x;
          paint = max( paint, eL ); if ( eR > paint ) pc = vec3( 0.88, 0.60, 0.16 ); paint = max( paint, eR ); if ( max( eL, eR ) > 0.0 ) rim = 0.075 - min( abs( lat + hw - 0.34 ), abs( lat - hw + 0.30 ) );
          // cat's eyes sit between the dashes
          float ce = mod( along + 3.0, 9.0 ) - 4.5; if ( lanes > 1.0 ) paint = max( paint, vMark.x * band( lat, line, 0.06, aa.x ) * band( ce, 0.0, 0.055, aa.y ) );
        } else {
          float d = mod( along, 9.0 ); paint = band( lat, 0.0, 0.06, aa.x ) * smoothstep( 0.0, aa.y, d ) * ( 1.0 - smoothstep( 3.0, 3.0 + aa.y, d ) );
        }
        float worn = smoothstep( 0.12, 0.62, a.g * 2.6 + w0.b * 0.55 - track * 0.35 ) * ( 1.0 - w0.g * 0.75 ); paint *= mix( 0.42, 1.0, worn );
        if ( city > 0.0 && paint > 0.0 ) { // old paint: about two thirds is left. Fresh and bad dashes take turns, the edge lines fade for a stretch, all of it is chipped and dusty
          float each = h21( vec2( floor( along / 9.0 ), floor( lp + 0.5 ) ) ), odd = mod( floor( along / 9.0 ), 2.0 ), side = min( abs( lat + hw - 0.34 ), abs( lat - hw + 0.30 ) );
          float left = side < 0.3 ? 0.54 + 0.42 * smoothstep( 0.30, 0.66, lump( vec2( along / 13.0, floor( lat ) ) ) ) : mix( 0.80 + 0.20 * each, 0.48 + 0.40 * each, odd );
          // tyres eat a line from its sides and its ends: it gets thinner and shorter, uneven, and the middle fades. No holes, they look like letters
          float bits = lump( vXZ * 6.0 ), eaten = 0.070 * ( 0.92 - left ) + 0.075 * ( bits * 0.55 + lump( vXZ * 23.0 ) * 0.45 - 0.5 );
          float chip = mix( smoothstep( eaten - aa.x, eaten + 0.014 + aa.x, rim ) * ( 0.70 + 0.30 * smoothstep( 0.25, 0.7, bits ) ), 0.55 + 0.45 * left, smoothstep( 0.03, 0.16, dl.x ) );
          paint *= mix( 1.0, ( 0.35 + 0.65 * left ) * chip * ( 1.0 - 0.8 * sand ), city ); pc = mix( pc, pc * vec3( 0.86, 0.85, 0.84 ), city ); }
        }
        // Asghar Mall Road from the Murree fork. KartaView 9103993.
        // Keep the junctions clear. The red and white studs end at 95 m.
        bool asghar = abs(vType-3.375)<.01;
        if (asghar) {
          float side = abs(lat);
          float stripe = band(side,.18,.063,aa.x);
          float stud = band(lat,0.,.108,aa.x)*band(mod(along,.42),.21,.15,aa.y)
            * (1.-smoothstep(93.,95.,along));
          float dash = along > 720. ? 0. : band(side,2.8,.07,aa.x)*band(mod(along,8.),1.5,1.34,aa.y);
          float edge = along > 720. ? 0. : band(lat,-5.6,.067,aa.x)*smoothstep(148.,151.,along);
          float zebra = band(along,157.,2.,aa.y)*band(mod(side,.8),.4,.21,aa.x)
            * (1.-smoothstep(5.7,5.95,side));
          // KartaView 1999490521: only faint patches of paint remain west of Saidpur.
          float faded = clamp(.28+.28*w0.b-.33*w0.g-.22*w1.r,.09,.43);
          zebra = max(zebra,faded*band(along,754.,2.,aa.y)*band(mod(side,.8),.4,.21,aa.x)
            * (1.-smoothstep(4.6,4.9,side)));
          // Worn crossing at the blue wall (2014036233). Keep the
          // double line between its two rows of white bars.
          zebra = max(zebra,.82*band(along,1135.,1.75,aa.y)*band(mod(side,.8),.4,.21,aa.x)
            * smoothstep(.22,.45,side)*(1.-smoothstep(4.65,4.95,side)));
          // The yellow edge breaks up at the petrol station entrance.
          if (along > 1145. && lat > 0.) {
            float broken = smoothstep(1224.,1228.,along)*(1.-smoothstep(1254.,1258.,along));
            edge = band(lat,4.96,.065,aa.x)*max(smoothstep(1145.,1155.,along)*(1.-smoothstep(1254.,1258.,along)),
              smoothstep(1322.,1327.,along)*(1.-smoothstep(1369.,1375.,along)))
              * mix(1.,band(mod(along,1.8),.45,.36,aa.y),broken);
          }
          // Four lanes return past Pir Choa. The lines part around
          // the planted kerb and stop at the grey brick paving.
          if (along > 1383.) {
            float spread = smoothstep(1706.,1712.,along);
            stripe = band(side,.18+.53*spread,.063,aa.x);
            edge = band(side,hw-.5,.065,aa.x);
            if (lat > 0.) edge *= smoothstep(5.,6.,abs(along-1608.));
            dash = band(side,hw*.47,.07,aa.x)*band(mod(along,8.),1.5,1.34,aa.y)
              * smoothstep(1391.,1400.,along)*smoothstep(2.,3.,abs(along-1425.));
            zebra = band(along,1425.,1.8,aa.y)*band(mod(side,.8),.4,.215,aa.x)
              * smoothstep(.22,.45,side)*(1.-smoothstep(5.7,5.95,side));
          }
          float clear = smoothstep(9.,14.,along)*(1.-smoothstep(1716.,1718.,along))
            * smoothstep(5.,10.,abs(along-1383.))
            * smoothstep(7.,10.,abs(along-954.))
            * smoothstep(10.,13.,abs(along-727.))
            * smoothstep(7.5,9.,abs(along-134.))*smoothstep(5.,7.,abs(along-378.));
          float wear = clamp(.61+.31*w0.b-.36*w0.g-.28*w1.r,.40,.94);
          pc = edge > 0. ? vec3(.91,.62,.11) : stripe > 0. && zebra == 0. ?
            vec3(.87,.78,.61) : vec3(.86,.86,.85);
          if (stud > 0.) pc = mix(pc,mod(along,.84)<.42 ? vec3(.62,.055,.034) : vec3(.83),stud);
          paint = clear*max(stud*.78,wear*max(max(stripe,dash),max(edge,zebra)));
        }
        // Keep the dusty Saidpur line on the median side. The junctions use plain tar.
        if (abs(vType-3.25)<.01 && lat > 0.) {
          float stripe = band(hw-lat,.32,.055,aa.x) * (.69+.22*w0.b-.17*w0.g);
          if (stripe > paint) pc = vec3(.86,.58,.16);
          paint = max(paint,stripe);
        }
        // Banni keeps its wide grey road and centre line. Dust and repairs
        // spread from the island across the junction and its approaches.
        float stone = vType > 7.25 ? 0. : smoothstep(4.02,4.98,vType);
        float banni = vInfo.z;
        float avenue = asghar ? 1. : (vType <= 4. ? vInfo.w : 0.);
        if (avenue > 0.) {
          stone = avenue;
          if (!asghar) paint *= 1.-avenue;
        }
        bool jamia = abs(vType - 5.0625) < .01;
        // Concrete squares store metres from the asphalt in place of
        // distance along the lane. Let the same patched tar show through.
        bool apron = vType > 5.1 && vType < 5.5;
        if (apron) stone *= smoothstep(.06, 2.85 + w0.b, along + min(1.,along)*(.78*wavy + .46*(w0.b-.5) - .36*w0.r));
        if (vType > 7.25 || apron)
          tar = repairedTar(tar,w0.rgb,w1.rgb,24.*a.r,sand);
        if (vType > 7.25) {
          if (vType > 7.7 || (vType > 7.6 && lat > 0.)) {
            float left = smoothstep(.29,.63,w0.b+.25*wavy-.43*w0.g-.31*w1.r);
            float stripe = band(hw-abs(lat),.32,.048,aa.x)*left*.69;
            if (stripe > paint) pc = vec3(.79,.51,.13);
            paint = max(paint,stripe);
          }
        } else if (vType > 6.5) {
          tar = rajaWalk(vRoad.xy,dl,vXZ,tar,24.*a.r,age,lamps);
          rough = .87;
        } else if (vType > 5.5) {
          tar = marketPavers(vRoad.xy,dl,24.*a.r,age,lamps);
          rough = .84;
        } else if (stone > 0.0 || banni > 0.0) {
          float side = hw-abs(lat);
          float inside = smoothstep(.03,.37+.31*w0.b,side);
          vec3 slab = concreteAt(vXZ,stone,mix(1.,24.*a.r,inside),lamps,avenue > 0. ? 1. : vInfo.w);
          // Pale dust collects against the kerb at Banni. A lane has no
          // hard colour break at its edge, just irregular tyre dirt.
          float verge = 1.-smoothstep(.04,.35+w0.b,side);
          slab *= mix(vec3(1.),vec3(1.45,1.32,1.16),banni*(1.-stone)*verge);
          slab *= 1.-.09*stone*inside*verge*smoothstep(.2,.82,w1.b);
          if (avenue == 0. && vInfo.y < .1) {
            float trackLine = abs(abs(lat)-min(.74,hw*.46)+.045*wavy+.026*(w0.b-.5));
            float scuff = 1.-smoothstep(.005,.023,abs(trackLine-.074));
            slab *= 1.-(jamia ? .29 : 1.)*(.17*(1.-smoothstep(.049,.108,trackLine))+.094*scuff)*(.28+w0.b);
          }
          // Bagh Sardaran, KartaView 1999477593. Straight rows of
          // small grey bricks end at the first arm of the crossing.
          if (asghar && along > 1717.) {
            float px = max(.002,.5*length(dl));
            vec2 size = vec2(.11,.21);
            vec2 tile = vRoad.xy/size;
            tile.y += .5*mod(floor(tile.x),2.);
            vec2 joint = (.5-abs(fract(tile)-.5))*size;
            float seam = 1.-smoothstep(.004-px,.004+px,min(joint.x,joint.y));
            float brick = .18*(h21(floor(tile))-.5)-.46*seam*min(1.,.008/px);
            vec3 grey = vec3(.275,.27,.262)*(.80+.15*w0.b+.09*age+brick*(1.-smoothstep(.025,.14,px)));
            slab = mix(slab,grey,smoothstep(1717.8,1718.2,along)*(1.-smoothstep(1739.,1741.,along)));
          }
          tar = mix(tar,slab,max(stone,banni));
          rough = mix(rough,.89,max(stone,banni));
        }
        // Live Sarafa and the expansion share the same concrete lane finish.
        bool lane = vType > 4.99 && vType < 5.5 && vInfo.y < .1;
        if (!jamia && (lane || (vType > 4.99 && vInfo.x < .9)) && hw-abs(lat) < 2.) {
          vec2 p = vec2(hw-abs(lat),along+sign(lat)*67.37);
          tar = gutter(tar,p,max(.003,.55*max(dl.x,dl.y)),lane ? .56 : 1.-vInfo.x,24.*a.r,w0.b+wavy*.42,w1.b,lane,rough);
        }
        if (avenue == 0. && vInfo.y < .1 && (vType > 7.25 || (vType < 5.5 && max(stone,banni) > 0.)))
          tar = mix(tar,drain(tar,vRoad,max(.003,.55*max(dl.x,dl.y)),24.*a.r,lane,jamia,rough),vType > 7.25 ? 1. : max(stone,banni));
        // Tyre Bazaar, July 2024. The edge paint stops before the open
        // square. Carry the same unmarked grey across Bansoon Wala Chowk.
        bool tyre = abs(vType-3.625) < .01;
        float square = 1.-smoothstep(10.,18.,length(vXZ+vec2(880.39,1935.49)));
        if (tyre || square > 0.) {
          float blend = tyre ? 1. : square;
          float grain = clamp(24.*a.r,.55,1.45);
          vec3 grey = vec3(.215,.21,.204)*(.72+.16*grain+.18*age);
          grey *= 1.-.12*w0.g*smoothstep(.44,.74,w1.b)-.05*w0.r;
          if (tyre) {
            float shoulder = 1.-smoothstep(.2,1.25+.32*wavy,hw-abs(lat));
            shoulder *= 1.-smoothstep(146.,153.,along);
            grey = mix(grey,vec3(.265,.244,.213)*(.74+.36*w0.b),shoulder);
            // Round the paint through the bend using the two road tangents.
            vec2 p = vXZ+vec2(992.16,1862.90);
            float left = dot(p,vec2(.844,.5362)), right = dot(p,vec2(.5924,.8058));
            float radius = max(1.-abs(left-right),0.);
            float mark = mix(min(left,right)-.25*radius*radius,lat,smoothstep(5.,10.,abs(along-35.)));
            float stripe = band(hw-abs(mark),mark > 0. ? .85 : .38,.061,aa.x);
            float dash = band(mark,0.,.054,aa.x)*band(mod(along,6.),1.,.86,aa.y);
            float fade = smoothstep(6.,12.,along)*(1.-smoothstep(146.,151.,along));
            float wear = smoothstep(.06,.65,.33+.39*w0.b+.23*wavy-.46*w0.g-.43*w1.r);
            pc = lat > 1. ? vec3(.84,.61,.22) : vec3(.82,.81,.76);
            paint = max(stripe*.55,dash*.38)*fade*wear;
          } else paint *= 1.-blend;
          tar = mix(tar,grey*mix(1.,.55,lamps),blend);
          rough = mix(rough,.83,blend);
          stone *= 1.-blend;
          n.xy = mix(n.xy,vec2(.5),.6*blend);
        }
        diffuseColor.rgb = mix( tar, pc * ( 0.82 + a * 0.8 ), paint ); rough = mix( rough, 0.62, paint );
        // Old rail crossings at Marir. Ways 707559497 and 231307804,
        // KartaView 1999531945 and 1999531881. Flush steel and the groove
        // between the two rails affect only the finish of the asphalt.
        if (vXZ.x > -259. && vXZ.x < -208. && vXZ.y > 48. && vXZ.y < 106.) {
          bool west = vXZ.x < -242.;
          vec4 ends = west ?
            (vXZ.y < 83.7 ? vec4(-257.,74.5,-253.3,83.7) :
             vXZ.y < 93.1 ? vec4(-253.3,83.7,-249.4,93.1) : vec4(-249.4,93.1,-244.6,104.9)) :
            (vXZ.x < -229.3 ? vec4(-240.,49.4,-229.3,58.8) :
             vXZ.x < -222.6 ? vec4(-229.3,58.8,-222.6,64.7) : vec4(-222.6,64.7,-210.,75.8));
          vec2 dir = normalize(ends.zw-ends.xy);
          float rail = abs(dot(vXZ-ends.xy,vec2(-dir.y,dir.x)))-.84;
          float limit = west ? min(vXZ.y-74.5,104.9-vXZ.y) : min(vXZ.x+240.,-210.-vXZ.x);
          float fade = smoothstep(0.,1.4,limit);
          float pixel = max(.002,.5*max(dl.x,dl.y));
          vec3 edge = clamp((vec3(-.095,-.035,.035)-rail)/(2.*pixel)+.5,0.,1.);
          float steel = (edge.z-edge.y)*fade;
          float groove = (edge.y-edge.x)*fade;
          float soil = (1.-smoothstep(.1,1.2+w0.r,hw-abs(lat)))*(1.-smoothstep(.9,1.65,abs(rail)))*fade;
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.21,.158,.112)*(.5+w0.b),.68*soil);
          diffuseColor.rgb *= 1.-.85*groove;
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.37,.36,.34)*(.53+.84*w0.b),steel);
          rough = mix(rough,.29,steel);
        }
        diffuseColor.rgb = hamiltonRoad(vXZ,diffuseColor.rgb,lamps,stone,n.xy);
        gN = n; gR = rough; gW = ( 0.45 + 0.85 * w1.b ) * ( 1.0 - 0.45 * paint ) * ( 1.0 - 0.7 * clamp( dust, 0.0, 1.0 ) );
        ${BELOW}`)
      .replace('#include <emissivemap_fragment>', `if ( vType > 1.01 && vType < 1.6 ) { float z6 = mod( - 1444.5 - vXZ.y, 6.0 ) - 3.0, side = hw - abs( lat ); totalEmissiveRadiance += diffuseColor.rgb * ( 1.0 - 0.85 * paint ) * vec3( 1.0, 0.66, 0.36 ) * ( 0.22 + 1.3 * exp( - z6 * z6 * 0.16 ) * ( 0.3 + 0.7 * exp( - side * side * 0.10 ) ) ) * mix( 0.4, 0.78, lamps ) * smoothstep( 1.02, 1.28, vType ); } // pools below the lamps of the underpass${direct.on ? `
        if ( lamps > 0.01 ) { float d2 = dot( SEEN, SEEN ); if ( d2 < 28900.0 ) { // the asphalt is a dull mirror: small waves draw each lamp out into a long streak towards the eye
          float far = sqrt( d2 ); vec3 P = cameraPosition + SEEN, V = - SEEN / far; float flat_ = length( V.xz ), thin = 1700.0 * clamp( far / 26.0, 0.16, 1.0 ), soft = pow( thin / 1700.0, 0.3 ); vec2 dir = V.xz / flat_, turn = vec2( - dir.y, dir.x ), wob = ( gN.xy * 2.0 - 1.0 ) * 0.055 + ( vec2( w0.b, w1.b ) - 0.5 ) * 0.05; vec3 sum = vec3( 0.0 ); // wide and soft near the rider, bent a little by the worn places
          // half way between lamp and eye, h = lamp / its distance + V, lies the face that mirrors it: t = h.xz / h.y + wob, once along the look and once across it. So a lamp takes one root and two divisions
          float wa = dot( wob, dir ), wc = dot( wob, turn ), tight = - thin * 1.442695;
          for ( int i = 0; i < ${SHINE}; i ++ ) { vec3 L = shineP[ i ].xyz - P; float l2 = dot( L, L ), l = sqrt( l2 ), q = 1.0 / ( L.y + V.y * l ), a = ( dot( L.xz, dir ) + flat_ * l ) * q + wa, c = dot( L.xz, turn ) * q + wc;
            sum += shineC[ i ] * ( shineP[ i ].w * exp2( a * a * - 100.98865 + c * c * tight ) / ( 1.0 + l2 * 0.0011 ) ); }
          totalEmissiveRadiance += sum * soft * gW * mix( 1.0, 0.55 + 0.9 * w1.b, 0.7 ) * lamps * ( 0.045 + 0.95 * pow( 1.0 - max( V.y, 0.0 ), 5.0 ) ) * ( 1.0 - smoothstep( 90.0, 170.0, far ) ); } }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp( gR, 0.2, 1.0 );`)
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec2 b = ( gN.xy * 2.0 - 1.0 ) * vec2( 0.62, -0.62 ) * ( 1.0 - smoothstep( 18.0, 70.0, DEEP ) * 0.75 );
        b += ( texture2D( tW, vXZ / 21.0 + 0.5 ).b - 0.5 ) * vec2( 0.016, 0.022 ); // the slight waves of a real road break up the shine
        normal = normalize( normal + ( viewMatrix * vec4( b.x, 0.0, b.y, 0.0 ) ).xyz ); }`)
      // the pale city road takes less light where the sun falls on it, so that the golden streak stands out. Shade, paint, shine and lamps stay
      .replace('#include <aomap_fragment>', AO + /* glsl */`
        #if NUM_DIR_LIGHTS > 0
          if ( city > 0.0 ) { float calm = 1.0 - 0.34 * city * (1.0 - stone) * ( 1.0 - lamps ) * ( 1.0 - 0.7 * paint ) * clamp( directLight.color.g / max( directionalLights[ 0 ].color.g, 0.0001 ), 0.0, 1.0 ); reflectedLight.directDiffuse *= calm; reflectedLight.indirectDiffuse *= calm; }
        #endif` + NIGHT);
  };

  // The tiled walls and the panels of the ramps are pieces of their own (tilesApart in core/ground/pieces.js). Their shader has the light of the ground, but none of its
  // earth, kerbs and shop fronts: a driver needs half as long to make it
  const ground = tiles => { const hard = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }); hard.name = 'hard'; hard.customProgramCacheKey = () => tiles ? 'ground tiles' : 'ground'; hard.last = 0.6;
  forPieces(hard).onBeforeCompile = s => { withPieces(s);
    Object.assign(s.uniforms, { tL: lay, tLN: layN, tW: wear });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aUV; attribute vec4 aCol, aLay; varying vec2 vU, vXZ; varying vec3 vC; varying float vSky; varying vec3 vMix; flat varying vec2 vL; varying vec3 vWN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvU = aUV; vC = aCol.rgb; vSky = aCol.a; vL = aLay.xy; vMix.xy = aLay.zw / 255.0;
        // Interpolate the asphalt weight separately from the amount of paving.
        vMix.z = aLay.w == 33. ? 1. : 0.;
        // Tint before interpolation. Keep the soil grain and the shade of the viaduct.
        if ( aLay.w == ${SADDAR_DUST}.0 ) {
          vC *= vec3( 1.82, 1.67, 1.45 );
          vMix.y = 0.0;
        }
        vWN = normal; vXZ = ( modelMatrix * vec4( position, 1.0 ) ).xz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      ${MOONLESS}
      uniform mediump sampler2DArray tL, tLN; uniform sampler2D tW; varying vec2 vU, vXZ; varying vec3 vC; varying float vSky; varying vec3 vMix; flat varying vec2 vL; varying vec3 vWN; vec3 gN; float gR;
      const vec4 SCALE = vec4( 0.34, 0.625, 0.40, 0.42 ); ${tiles ? TILES : `${NOISE} ${concrete} ${hamilton}
      vec3 cityDust( vec3 ca ) {
        // Pale dust on the city verge. Keep the grain and the normal map.
        float grain = dot( ca, vec3( 0.30, 0.59, 0.11 ) );
        return vec3( 0.89, 0.935, 0.93 ) * ( 0.85 * grain + 0.082 );
      }`}`)
      .replace('#include <map_fragment>', tiles ? TILE + BELOW : /* glsl */`
        int la = int( vL.x + 0.5 ), lb = int( vL.y + 0.5 ); vec2 ua = vU * SCALE[ la ], ub = vU * SCALE[ lb ];
        vec4 w0 = texture2D( tW, vXZ / 27.0 ), w1 = texture2D( tW, mat2( 0.6, 0.8, -0.8, 0.6 ) * vXZ / 83.0 + 0.2 );
        vec3 ca = texture( tL, vec3( ua, float( la ) ) ).rgb, na = texture( tLN, vec3( ua, float( la ) ) ).rgb;
        // A paving block is 0.1 m. From ten dots high to two it fades to the mean of all blocks: else light and dark blocks join to zigzag rows that swim.
        vec2 fx = dFdx( vU ), fy = dFdy( vU ); float calm = smoothstep( 0.10, 0.60, 10.0 * sqrt( max( dot( fx, fx ), dot( fy, fy ) ) ) );
        const vec3 BLOCKS = vec3( 0.193, 0.152, 0.123 ), FLAT = vec3( 0.5, 0.5, 0.795 );
        if ( la == 1 ) { ca = mix( ca, BLOCKS, calm * 0.9 ); na = mix( na, FLAT, calm ); }
        // Murree Road has dusty grey tiles and bare patches. Reuse both
        // scales of the road wear map, including its small oil spots.
        bool urban = vXZ.y > -7535.0;
        if ( urban && la == 2 ) ca = cityDust( ca );
        if ( urban && la == 1 ) {
          float earth = smoothstep( 0.62, 0.91, w1.b * 0.8 + w0.b * 0.28 );
          float grey = dot( ca, vec3( 0.30, 0.59, 0.11 ) );
          float stain = 0.42 * smoothstep( 0.10, 0.91, w0.r ); // patches only: bricks do not crack in long curls
          // sand fills the joints first, then the low bricks: its edge follows the bricks, and some still show in the middle
          vec3 dust = vec3( 0.23, 0.20, 0.17 ) * ( 0.67 + 0.44*w0.b ) * ( 0.80 + 1.2 * grey );
          earth = 0.92 * smoothstep( -0.06, 0.16, earth * 0.92 - 0.22 - 1.5 * grey );
          ca = mix( vec3( 1.03, 1.05, 1.06 ) * ( grey * 0.91 + 0.10 ), dust, earth );
          ca *= 1.0 - 0.47 * stain;
          na.xy = mix( na.xy, vec2( 0.5 ), 0.26 + 0.55 * earth );
          na.b = mix( na.b, 0.15, stain );
        }
        if ( la != lb && vMix.x > 0.004 ) { vec3 cb = texture( tL, vec3( ub, float( lb ) ) ).rgb, nb = texture( tLN, vec3( ub, float( lb ) ) ).rgb;
          if ( lb == 1 ) { cb = mix( cb, BLOCKS, calm * 0.9 ); nb = mix( nb, FLAT, calm ); }
          if ( urban && lb == 2 && la == 1 ) cb = cityDust( cb );
          float m = smoothstep( 0.30, 0.70, vMix.x + ( w0.b - 0.5 ) * 0.75 * ( 1.0 - abs( vMix.x * 2.0 - 1.0 ) ) + ( ca.g - 0.4 ) * 0.25 ); if ( vMix.x > 0.995 ) m = 1.0; ca = mix( ca, cb, m ); na = mix( na, nb, m ); }
        // Waris Khan (2000078121). Keep the texture of grit and broken
        // concrete, but mute the orange earth under sun and shop lights.
        if (abs(vMix.y - ${WARIS_WALK}./255.) < .001) {
          float grey = dot(ca, vec3(.30,.59,.11));
          ca = vec3(.94,1.02,1.10) * (.86*grey+.018) * (1.-.19*w0.r);
        }
        // Grey hexagons on the south part of the Commercial Market divider.
        // Two staggered rows. Fade the joints before they become smaller than a pixel.
        if ( vMix.y > .24 && vMix.y < .26 && vXZ.y > -3750. && vXZ.y < -3650. ) {
          vec2 period = vec2(.24, .415692);
          vec2 p = mod(vU, period) - period*.5, q = mod(vU + period*.5, period) - period*.5;
          vec2 r = abs(dot(p,p) < dot(q,q) ? p : q);
          float edge = .12 - max(r.x, dot(r, vec2(.5,.866025)));
          float joint = (1. - smoothstep(.001,.005 + calm*.014,edge)) * (1. - calm);
          ca = vec3(.32,.30,.27) * (.74 + .42*w0.b - .38*joint);
          na = FLAT;
        }
        ca *= vC * mix( 0.80, 1.14, w1.b ) * mix( 0.90, 1.08, w0.b );
        if ( vMix.y > 0.8 && vMix.x < .999 ) { // painted kerb: black and yellow blocks, chipped
          // The new Murree blocks are about half a metre long. Keep the concrete grain at its old scale.
          float pair = vU.x * (vMix.x > 0. ? 1. : .5);
          float f = fract(pair), aa = fwidth(pair); float blk = smoothstep( 0.0, aa + 0.004, f ) * ( 1.0 - smoothstep( 0.5, 0.5 + aa + 0.004, f ) ); blk = mix( blk, 0.5, clamp( aa * 1.6 - 0.2, 0.0, 1.0 ) );
          vec3 pk = mix( vec3( 0.045, 0.043, 0.045 ), vec3( 0.80, 0.50, 0.07 ), blk ); float chip = smoothstep( 0.42, 0.60, ca.g + w0.b * 0.32 - w0.g * 0.3 ); float paint = 0.86 * chip + 0.10;
          if (abs(vMix.y - 208./255.) < .001) {
            // At Tyre Bazaar the worn yellow and black give way to grey concrete.
            pk = mix(vec3(.046,.048,.052),vec3(.61,.49,.18),blk);
            ca = vec3(.25,.245,.236)*(.74+.5*w0.b);
            paint = .41+.23*chip-.18*w0.g-.16*smoothstep(.11,.15,vU.y);
            // Bare grey blocks beneath the old wall (2014038345 to 8377).
            float wall = dot(vXZ+vec2(941.89,1899.71),vec2(.8643,-.503));
            if (vXZ.y > -1899.71-.582*(vXZ.x+941.89))
              paint *= 1.-smoothstep(9.,13.,wall)*(1.-smoothstep(22.,29.,wall));
          } else if (abs(vMix.y - 216./255.) < .001) {
            // Haider Road, KartaView 1999535785. Older ochre and charcoal
            // blocks lose paint at the top and along the dusty lower edge.
            float lip = smoothstep(.19,.25,vU.y) + 1. - smoothstep(.0,.065,vU.y);
            float flecks = smoothstep(.28,.52,w0.b - .28*w0.g - .13*lip);
            pk = mix(vec3(.055,.052,.048),vec3(.51,.315,.075),blk);
            paint = .57 + .29*flecks - .19*lip - .12*w0.g;
          } else if (abs(vMix.y - 224./255.) < .001) {
            // Saidpur: dust on the blocks, with paint still visible through it.
            paint = .82 + .16 * chip - .09 * w0.g;
          } else if (abs(vMix.y - 232./255.) < .001) {
            // Asghar Mall Road, KartaView 2014036441 and 2014036473.
            // Only some yellow blocks show the concrete through chipped paint.
            float wear = smoothstep(.65,.9,h21(vec2(floor(pair),7.)));
            pk = mix(vec3(.012,.013,.015),vec3(.98,.65,.015),blk);
            paint = .98 - .04*w0.g - .68*blk*wear*(1.-chip);
          } else if ( urban ) {
            float worn = smoothstep( 0.27, 0.83, 0.7*w1.b + 0.48*w0.b );
            paint *= 0.76 - 0.36*worn;
            pk = mix( pk, vec3( 0.20, 0.17, 0.13 ), (0.22 + 0.25*worn)*(1.-vMix.x) );
            ca *= vec3( 1.0, 0.94, 0.85 );
          }
          paint = mix(paint, .81+.16*chip-.1*w0.g, vMix.x);
          ca = mix( ca * 0.8, pk * ( 0.7 + ca * 0.55 ), paint ); }
        // dirt gathers low on walls and in patches everywhere
        ca *= 1.0 - ( urban && la == 1 ? 0.03 : 0.22 ) * w0.g; diffuseColor.rgb = ca; gN = na; gR = na.b;
        float stone = vMix.y < .13 ? min(1.,vMix.y * (255./32.)) : 0.;
        if (stone > 0.) {
          diffuseColor.rgb = mix(ca, concreteAt(vXZ,1.,1.,lamps,vMix.z), stone);
          gN.xy = mix(na.xy,vec2(.5),stone*.8);
          gR = mix(gR,.85,stone);
        } else if (abs(vMix.y - ${SHOP_TAR}./255.) < .001) {
          // Old asphalt breaks into grit beside the traffic. The joint
          // wanders along the lane and fades beneath the dust.
          float edge = vU.y - .38 + .55*(w0.b-.5) + .24*(w1.b-.5);
          float gap = (1.-smoothstep(.012,.052 + fwidth(edge),abs(edge))) * (1.-calm);
          float sand = smoothstep(-.55,1.45,edge + 1.8*(w0.b-.5) - .5*w1.g);
          vec3 worn = vec3(.125,.119,.113)*(.62+.75*w1.b+.37*w0.b);
          diffuseColor.rgb = mix(worn,ca*vec3(1.67,1.59,1.48),sand)
            * (1.-.38*gap-.32*w0.r-.19*w1.g);
          gR = .86;
        } else if (abs(vMix.y - 48./255.) < .001) {
          // Commercial Market shop fronts. Cars park across the apron.
          // Vary the angle and length of each pair of tyre marks in metres.
          vec2 bay = vec2(7.1, 3.6);
          vec2 cell = floor(vXZ / bay);
          float id = h21(cell);
          vec2 p = mod(vXZ,bay) - .5*bay;
          p.y += (.34*id-.17)*p.x + .42*(w0.b-.5);
          float tyre = 1.-smoothstep(.045,.145,abs(abs(p.y)-.74));
          tyre *= 1.-smoothstep(.45,3.4,abs(p.x)+.86*w0.b);
          vec2 leak = p - vec2(3.*fract(id*5.7)-1.5,id-.5);
          float oil = 1.-smoothstep(.08,.23,length(leak)+.22*(w0.b-.5));
          vec3 slab = concreteAt(vXZ,0.,1.,lamps,0.);
          float wear = smoothstep(.2,.8,id) * (.29*tyre + .57*oil);
          diffuseColor.rgb = mix(slab,ca*mix(1.,.46,lamps),.23) * (1.-wear-.24*w0.r);
          gR = .88;
        }
        if (vWN.y > .85) diffuseColor.rgb = hamiltonRoad(vXZ,diffuseColor.rgb,lamps,stone,gN.xy);
        ${BELOW}`)
      .replace('#include <emissivemap_fragment>', tiles ? 'if ( code == 41 || code == 42 ) totalEmissiveRadiance += diffuseColor.rgb * ( vec3( 1.0, 0.64, 0.33 ) * boxGlow( vU, roof ) * mix( 0.45, 1.5, lamps ) + vec3( 0.050, 0.052, 0.056 ) );'
        : 'if ( vMix.y > 0.3 && vMix.y < 0.7 ) totalEmissiveRadiance += vec3( 5.2, 3.9, 2.3 ) * mix( 0.22, 1.0, lamps );')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp( gR * 0.55 + 0.42, 0.45, 1.0 );`)
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec2 b = ( gN.xy * 2.0 - 1.0 ) * 0.85; vec3 wn = normalize( vWN ), t = abs( wn.y ) > 0.7 ? vec3( 1.0, 0.0, 0.0 ) : normalize( vec3( wn.z, 0.0, -wn.x ) ), bt = abs( wn.y ) > 0.7 ? vec3( 0.0, 0.0, -1.0 ) : vec3( 0.0, 1.0, 0.0 );
        ${tiles ? '' : 'if (wn.y > .9) normal = mix(normal,mat3(viewMatrix)[1],stone);'}
        normal = normalize( normal + ( viewMatrix * vec4( t * b.x + bt * b.y, 0.0 ) ).xyz ); }`)
      .replace('#include <aomap_fragment>', AO + '\n reflectedLight.directSpecular *= mix( 0.45, 0.08, smoothstep( 20.0, 90.0, DEEP ) );' + (tiles ? '' : '\n if ( vXZ.y < -7535.0 && int( vL.y + 0.5 ) == 3 && vWN.y > 0.7 ) reflectedLight.directDiffuse *= mix( vec3( 1.0 ), vec3( 0.66, 0.70, 0.42 ), vMix.x ); // low sun goes through grass instead of bouncing off it like sand') + NIGHT);
  };
    return hard; };
  const hard = ground(false), tiled = ground(true); road.last = 0.5; // land and road are drawn after the houses and the traffic that hide most of them
  road.tiny = hard.tiny = tiled.tiny = 'SKY PLAIN'; ctx.materials.road = road; ctx.materials.hard = hard; ctx.materials.tiled = tiled;
  // The first tiles come 1.2 km after the usual start. Their shader is made and drawn unseen right after Ride is shown, before all others. Until it is ready a piece with tiles has the plain shader
  const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 4], ['aUV', 2], ['aCol', 4], ['aLay', 4]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k)); const sample = new THREE.Mesh(g, tiled); sample.receiveShadow = true;
  let riding = false; ctx.started?.then(() => { riding = true; }); ctx.shaders?.next(sample); const wait = [];
  hard.tiles = m => { const p = riding && ctx.renderer.properties.get(tiled).currentProgram; m.material = tiled; if (!riding || p && ctx.shaders.fit.has(p)) return; m.material = hard; wait.push(m); if (wait.length === 1) ctx.shaders.one(sample).then(() => { for (const w of wait.splice(0)) w.material = tiled; }); };
  for (const m of [road, hard]) ctx.shaders?.soon(m); // the shaders are made while the pictures come
  const ready = Promise.all(maps.map(u => u.ready)); ready.catch(() => {}); return { road, hard, ready }; // ready: the pictures are there too
}

const attr = (a, n, norm) => new THREE.BufferAttribute(a, n, norm);
/** worker data -> mesh */
export function groundMesh(d, mat, isRoad) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(d.pos, 3)); g.setAttribute('normal', attr(d.nor, 4, true));
  if (isRoad) { g.setAttribute('aRoad', attr(d.uv, 4)); g.setAttribute('aInfo', attr(d.col, 4, true)); } else { g.setAttribute('aUV', attr(d.uv, 2)); g.setAttribute('aCol', attr(d.col, 4, true)); g.setAttribute('aLay', attr(d.lay, 4)); }
  g.setIndex(attr(d.idx, 1)); if (d.radius == null) g.computeBoundingSphere();
  else g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), d.radius);
  const m = new THREE.Mesh(g, mat); if (d.tiles) mat.tiles(m);
  m.renderOrder = mat.last ?? 0; m.position.set(...d.at); m.receiveShadow = true; m.castShadow = !isRoad;
  if (!isRoad) { m.onBeforeShadow = () => g.setDrawRange(0, d.walls); m.onAfterShadow = () => g.setDrawRange(0, Infinity); } // flat land casts nothing
  m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); return m;
}
