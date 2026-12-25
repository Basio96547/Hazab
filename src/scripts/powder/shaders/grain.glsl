/** قبل النار ذرّات سوداء، وخلفها أشعة صباغ تنفرش من الخط. fire موضع النار على طوله. */
in vec2 v, luck;
in float size, along;
out vec4 color;
uniform float fire, ink;
uniform bool ember;

void main() {
  float d = length(v), seed = luck.x, past = fire - along, spread = ease(0., 150., past);
  if (ember) {
    float hot = ease(-26., 0., past) * ease(95., 0., past) * (.55 + .45 * fract(sin(seed * 91.7) * 431.));
    float light = hot * (exp(-d * d * 9.) * .95 + exp(-d * 2.6) * .35 * ease(1., .7, d));
    if (light < .01) discard;
    color = vec4(mix(vec3(1., .36, .03), vec3(1., .93, .62), exp(-d * d * 16.) * hot) * light, light);
    return;
  }
  float dust = step(.62 + .34 * d, grain(v * size * .62 + seed * 50.)) * ease(1., .55, d) * (1. - ease(-6., 30., past));
  float rays = 11. + floor(seed * 7.), x = (atan(v.y, v.x) / 6.28318 + .5) * rays + seed * 9., across = fract(x) - .5;
  float k = hash(vec2(mod(floor(x), rays), seed * 91.)), reach = (.35 + .62 * k) * (.25 + .75 * spread);
  float ray = ease(.34 * (1.06 - d / reach), 0., abs(across)) * step(d, reach) * (.5 + .8 * k);
  ray += ease(.13, .05, length(vec2(d - reach, across * d * 6.28 / rays))) * 1.2 + exp(-d * 4.6 / (.3 + .7 * spread)) * .7;
  ray *= step(.001, spread) * ink;
  // اللون من موضع الحبة على الخط: الجارات بلون واحد، فلا تختلط الأصباغ سواداً
  float u = along / 420. + luck.y * 5.;
  vec3 near = tone(fract(floor(u) * .382 + .05)), next = tone(fract(floor(u + 1.) * .382 + .05));
  vec3 paper = dye(mix(near, next, ease(.72, 1., fract(u) + (seed - .5) * .3)), ray * .62);
  paper *= dye(SOOT, dust * 1.7 + ease(.16, .0, d) * spread * ink * .8 * step(.86, seed));
  if (1. - min(paper.r, min(paper.g, paper.b)) < .015) discard;
  color = vec4(paper, 1.);
}
