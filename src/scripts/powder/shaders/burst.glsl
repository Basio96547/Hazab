uniform float ratio;

/** كثافة البارود في انفجار نصف قطره size وعدد أشعته rays: ثلاث طبقات أشعة، ورأس عند آخر كل شعاع، وقلب محترق. */
float burst(vec2 g, float size, float rays, float seed) {
  float r = length(g) / size, turn = atan(g.y, g.x) / 6.28318 + .5, d = 0.;
  if (r > 1.25) return 0.;
  float tip = clamp(size / .3, .35, 1.);
  for (int layer = 0; layer < 3; layer++) {
    float l = float(layer), count = floor(rays * (1. + l * .37));
    float x = turn * count + l * .33, i = mod(floor(x), count), across = fract(x) - .5;
    float luck = hash(vec2(i + seed, l * 17. + 3.)), body = hash(vec2(i * 3. + 7., seed + l * 5.));
    float reach = .32 + .68 * root(luck);
    across += (body - .5) * .5;
    float ray = ease((.09 + .24 * body) * (1.06 - r / reach), 0., abs(across)) * step(r, reach);
    d += ray * (.3 + .8 * body) * ease(.02, .2, r) * (.45 + .9 * grain(vec2(r * 46., i * 7.)));
    vec2 head = vec2((r - reach) * size, across * r * size * 6.28 / count) / vec2(1.5, 1.);
    d += 1.5 * ease(.016 * tip, .006 * tip, length(head) * (.7 + .7 * body));
  }
  d += exp(-r * 3.4) * (.25 + 1.7 * cloud(g / size * 5. + seed)) * .8;
  d += ease(.66, .86, grain(mat2(.8, .6, -.6, .8) * g * 290. + seed)) * exp(-r * 2.1) * 1.1;
  return d * ease(1.22, .86, r);
}
/** ذرّات متناثرة. */
float specks(vec2 p, float density, float chance) {
  vec2 i = floor(p * density), c = fract(p * density) - .5;
  float luck = hash(i + 3.);
  c -= (vec2(hash(i + 7.), hash(i + 11.)) - .5) * .7;
  return step(1. - chance, luck) * ease(.05 + .2 * hash(i), .0, length(c));
}
