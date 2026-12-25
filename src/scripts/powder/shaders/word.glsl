/**
 * اسم «هضاب» محترقاً في الورق. near يحمل أقرب نقطة على حافة الحرف وبُعدها، وmask الحرف نفسه.
 * part من 0 إلى 5 انفجار ملوّن خلف الاسم، و6 الاسم وحده.
 */
in vec2 v;
out vec4 color;
uniform sampler2D near, mask;
uniform float high;
uniform vec4 bounds;
uniform int part;

void main() {
  vec2 p = vec2(v.x * ratio, v.y);
  vec4 s = texture(near, v);
  float letter = texture(mask, v).r, d = s.b / high, time;
  vec3 paper = vec3(1.);
  if (part < 6) {
    float k = float(part);
    vec2 g = p - vec2(mix(bounds.x, bounds.z, .03 + .188 * k) * ratio, bounds.y + (.5 + .27 * sin(k * 2.4 + 1.)) * (bounds.w - bounds.y));
    vec3 tint = part == 0 ? VIOLET : part == 2 ? YELLOW : part == 3 ? ORANGE : part == 4 ? MAGENTA : CYAN;
    paper *= dye(tint, burst(g, high * (.6 + .2 * sin(k * 5.)), 44. + k * 5., k * 13. + 2.) * (.12 + .8 * ease(.02, .3, d)));
    time = min(length(g), .6) * 1.35;
  } else {
    vec2 q = p + s.rg, n = normalize(p - q + 1e-5);
    float outside = ease(.6, .3, letter);
    float ray = .03 + .5 * power(grain(q * 11. / high + n * 2.2), 3.2);
    float strand = grain(vec2(dot(q, vec2(57., 31.)), dot(q, vec2(-23., 71.))) / high + n * 26.);
    strand = strand * strand * 1.5;
    paper *= dye(tone(grain(q * 2.6 / high + 9.)), outside * ease(ray, ray * .05, d) * (.06 + 1.3 * strand) * 1.25);
    float burn = .006 + .11 * power(grain(q * 30. / high + n * 9.), 3.2);
    paper *= dye(SOOT, outside * ease(burn, 0., d) * (.35 + .9 * strand)) * dye(SCORCH, outside * exp(-d * 24.) * .7 * cloud(p * 14.));
    paper *= dye(SOOT, ease(.3, .62, letter) * (1.15 + 1.6 * cloud(p * 13. / high)));
    paper = mix(paper, paper + vec3(.34, .24, .17), ease(.5, .9, letter) * ease(.62, .8, grain(p * 150.)) * .35);
    paper *= dye(SOOT, outside * specks(p, 52., .05 * exp(-d * 3.5) * 4.) * 1.5);
    time = clamp((bounds.z - v.x) / (bounds.z - bounds.x), -.2, 1.2) * .62 + .1 + min(d, .6) * .36 + .05 * grain(p * 20.);
  }
  vec2 edge = min(v, 1. - v) * vec2(ratio, 1.);
  paper = mix(vec3(1.), paper, ease(.0, .17, min(edge.x, edge.y) + (cloud(p * 5.) - .5) * .12));
  color = vec4(paper, clamp(time, 0., .98));
}
