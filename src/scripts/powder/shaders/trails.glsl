/** أثر الصعود من الأرض إلى الانفجار: [من، إلى] */
uniform int trailCount;
uniform vec4 trail[8];

void trails(vec2 p, vec2 v, inout vec3 paper, inout float time) {
  for (int i = 0; i < trailCount; i++) {
    vec4 l = trail[i];
    l.xz *= ratio;
    vec2 way = l.zw - l.xy;
    float s = clamp(dot(p - l.xy, way) / dot(way, way), 0., 1.);
    vec2 on = l.xy + way * s + vec2(-way.y, way.x) * (s * (1. - s) * .16 + (grain(vec2(s * 9., l.x * 20.)) - .5) * .02);
    float away = length(p - on), n = cloud(p * 34.);
    float fade = ease(0., .5, s) * ease(.86, .6, s) * .75, broken = ease(.28, .6, grain(vec2(s * 34., l.x * 30.)) + s * .25);
    paper *= dye(SOOT, exp(-away * mix(300., 480., s)) * fade * broken * (.5 + 1.6 * n) * 1.5);
    paper *= dye(ORANGE, exp(-away * 95.) * fade * .9 * n) * dye(SOOT, specks(p, 95., .3 * exp(-away * 70.)) * fade);
    if (away < .03) time = min(time, s * .28);
  }
}
