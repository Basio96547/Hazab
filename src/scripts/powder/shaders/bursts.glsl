/** انفجارات: [أفقي، عمودي، نصف القطر، الأشعة]، واللون ومعه سواد القلب، واللون الداخلي ومعه بذرة الشكل. */
uniform int burstCount;
uniform vec4 blast[16], blastColor[16], blastInner[16];

void bursts(vec2 p, vec2 v, inout vec3 paper, inout float time) {
  for (int i = 0; i < burstCount; i++) {
    vec4 b = blast[i], color = blastColor[i], inner = blastInner[i];
    vec2 g = p - vec2(b.x * ratio, b.y);
    float r = length(g), seed = inner.a;
    if (r > b.z * 1.25) continue;
    paper *= dye(color.rgb, burst(g, b.z, b.w, seed) * (color.a > .5 ? 1.05 : .6));
    if (inner.r + inner.g + inner.b < 2.99) paper *= dye(inner.rgb, burst(g, b.z * .62, floor(b.w * .75), seed + 4.) * .95);
    if (color.a > .5) {
      paper *= dye(SOOT, exp(-r / b.z * 17.) * 2.4 * (.5 + cloud(g * 40.)) + burst(g, b.z * .26, 24., seed + 9.) * .36);
      paper *= dye(SCORCH, exp(-r / b.z * 3.8) * .6 * cloud(g * 18.));
    }
    time = min(time, (i == 0 ? 0. : .28 + .16 * hash(vec2(seed, 3.))) + min(r, .6) * 1.35);
  }
}
