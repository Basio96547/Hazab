/** موج: [اللون، الخط] */
uniform int waveCount;
uniform vec4 wave[3];

void waves(vec2 p, vec2 v, inout vec3 paper, inout float time) {
  for (int i = 0; i < waveCount; i++) {
    vec4 g = wave[i];
    float y = g.w + .012 * sin(p.x * 13. + g.w * 40.) + .02 * (grain(vec2(p.x * 5., g.w * 30.)) - .5) - p.y;
    float n = cloud(vec2(p.x * 5., p.y * 46.) + g.w * 20.);
    float body = ease(0., .01, y) * exp(-max(y, 0.) * 13.) * (.2 + 1.7 * power(n, 1.3));
    paper *= dye(g.rgb, body * 1.7) * dye(SOOT, ease(.006 * grain(vec2(p.x * 38., g.w * 9.)), 0., abs(y)) * .9);
    if (body > .02) time = min(time, .1 + abs(v.x - .5) * .7 + max(y, 0.) * 2.);
  }
}
