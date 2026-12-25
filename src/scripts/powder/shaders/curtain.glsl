/** ستارة شرر تنزل من خط محروق، وتحتها زهور من بارود: [الخط، الطول، من، إلى] */
uniform int curtainCount;
uniform vec4 curtain[2];
uniform vec3 curtainColor[2], curtainSecond[2];

void curtains(vec2 p, vec2 v, inout vec3 paper, inout float time) {
  for (int k = 0; k < curtainCount; k++) {
    vec4 c = curtain[k];
    vec3 first = curtainColor[k], second = curtainSecond[k];
    float side = ease(c.z - .001, c.z + .05, v.x + step(c.z, .001)) * ease(c.w + .001, c.w - .05, v.x - step(.999, c.w));
    float line = c.x + .012 * sin(p.x * 3.) + .006 * (grain(vec2(p.x * 9., 1.)) - .5), y = line - p.y;
    float swell = .55 + .45 * grain(vec2(p.x * 2.6, 4.));
    if (y > 0.) for (int layer = 0; layer < 6; layer++) {
      float l = float(layer), x = p.x * (22. + l * 13.) + l * .37 + (grain(vec2(p.x * 4., p.y * 3. + l)) - .5) * .35 * y * 4.;
      float i = floor(x), across = fract(x) - .5, body = hash(vec2(i * 2. + 5., l + 9.));
      float s = y / (c.y * 1.15 * (.16 + .8 * hash(vec2(i, l * 7. + 1.))) * swell);
      if (s >= 1.) continue;
      float wide = (.1 + .3 * body) * (1. - s * .75);
      float d = side * ease(wide, wide * .15, abs(across + (body - .5) * .4)) * power(1. - s, .45) * (.25 + 1.1 * grain(vec2(i * 9., p.y * 70.)));
      vec3 color = layer == 0 || layer == 2 ? first : layer == 4 ? SCORCH : layer == 5 ? MAGENTA : second;
      paper *= dye(color, d * (layer == 5 ? .55 : 1.25));
      if (layer == 4) paper *= dye(SOOT, d * ease(.35, 0., s) * 1.5);
    }
    paper *= dye(second, side * step(0., y) * exp(-y * 3.2) * 1.1 * cloud(vec2(p.x * 7., p.y * 4.)));
    paper *= dye(first, side * step(0., y) * exp(-y * 8.) * 1.1 * cloud(vec2(p.x * 15., p.y * 9.)));
    float edge = .006 + .05 * power(grain(vec2(p.x * 42., 2.)), 3.);
    paper *= dye(SOOT, side * (ease(edge, 0., abs(y)) * 2.4 + exp(-abs(y) * 60.) * cloud(p * 40.)));
    for (int i = 0; i < 22; i++) {
      float j = float(i), size = .018 + .055 * power(hash(vec2(j, 9.)), 2.);
      vec2 at = vec2(ratio * mix(c.z, c.w, .02 + .045 * j + .03 * hash(vec2(j, 2.))), line - c.y * 1.06 + .09 * hash(vec2(j, 5.)));
      paper *= dye(i % 2 == 0 ? second : first, burst(p - at, size, 14., j + 40.) * .95) * dye(SOOT, exp(-length(p - at) * 190.) * 1.6);
    }
    if (side > .02) time = min(time, max(y, 0.) * .78 + (1. - v.x) * .16 + .05 * grain(p * 24.));
  }
}
