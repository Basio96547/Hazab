/** جبال وكثبان: بارود مضغوط حافته محروقة. [الخط، العلو، التردد، الحدّة] */
uniform int hillCount;
uniform vec4 hill[3];
uniform vec3 hillColor[3];

void hills(vec2 p, vec2 v, inout vec3 paper, inout float time) {
  for (int i = 0; i < hillCount; i++) {
    vec4 g = hill[i];
    float x = p.x * g.z + float(i) * 7.3;
    float dune = .5 + .5 * sin(x * 2.1 + sin(x * 1.3));
    float peak = (1. - abs(2. * grain(vec2(x * 1.15, 3. + g.x * 20.)) - 1.)) * .8 + .42 * (cloud(vec2(x * 3.4, g.x * 30.)) - .3);
    float y = g.x + (mix(dune, peak, g.w) - .5) * g.y - p.y + (cloud(p * 9.) - .5) * .02;
    float n = cloud(vec2(p.x * 7., p.y * 22.) + g.x * 9.);
    float body = ease(0., .012, y) * exp(-max(y, 0.) * 5.5) * (.45 + 1.5 * n);
    float edge = .002 + .022 * power(grain(vec2(p.x * 46., g.x * 50.)), 3.);
    paper *= dye(hillColor[i], body * 1.5) * dye(SOOT, ease(edge, 0., abs(y)) * (.6 + n));
    if (body > .02 || abs(y) < edge) time = min(time, .15 + v.x * .35 + max(y, 0.));
  }
}
