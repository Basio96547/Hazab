/** دوائر المسافات: [أفقي، عمودي، نصف القطر] */
uniform int ringCount;
uniform vec3 ring[5];
uniform vec3 ringColor[5];

void rings(vec2 p, vec2 v, inout vec3 paper, inout float time) {
  for (int i = 0; i < ringCount; i++) {
    vec2 g = p - vec2(ring[i].x * ratio, ring[i].y);
    float turn = atan(g.y, g.x), size = ring[i].z, away = abs(length(g) - size);
    float edge = .004 + .05 * power(grain(vec2(turn * 14. + 30., size * 40.)), 2.6);
    float n = grain(vec2(turn * 70. + 200., size * 20.));
    paper *= dye(ringColor[i], ease(edge * 1.5, 0., away) * (.3 + 1.4 * n) * 1.3);
    paper *= dye(SOOT, ease(.0055, .0015, away) * (.5 + 1.2 * n)) * dye(SCORCH, exp(-away * 70.) * .35);
    if (away < edge * 1.5) time = min(time, size * 1.5 + .1 * n);
  }
}
