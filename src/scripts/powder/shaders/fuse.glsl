/** الفتيل: حبل مجدول أمام النار، وأثر سخام وأصباغ خلفها. */
in vec2 v;
out vec4 color;
uniform float head, wide, total;

void main() {
  float x = v.y * wide, u = v.x;
  vec3 paper = vec3(1.);
  if (u > head) {
    float twist = fract((u + x * 1.5) / 9.);
    vec3 rope = mix(vec3(.2, .14, .12), vec3(.66, .47, .3), ease(.12, .5, twist) * ease(.98, .6, twist)) * (1. - .45 * ease(.5, 3.4, x));
    paper = mix(vec3(1.), rope, ease(3.6, 2.6, abs(x))) * mix(vec3(.86, .86, .88), vec3(1.), ease(0., 7., max(abs(x - 3.5) - 1.5, 0.)));
  } else {
    float side = sign(x), k = grain(vec2(u * .06, side * 3.)), fine = grain(vec2(u * .31, side * 7.));
    float reach = 2.6 + wide * .75 * power(fine, 3.5) * (.4 + k);
    paper *= dye(SOOT, ease(reach, 0., abs(x)) * (.7 + 1.6 * cloud(vec2(u * .09, x * .14))));
    paper *= dye(SCORCH, exp(-abs(x) * .14) * .7 * cloud(vec2(u * .05, x * .05)));
    paper *= dye(tone(grain(vec2(u * .0035, 5.)) * 1.3 - .15), ease(wide * .95 * k * fine * 1.5, 0., abs(x)) * .9 * (.2 + grain(vec2(u * .5, side))));
  }
  color = vec4(mix(vec3(1.), paper, ease(1., .8, abs(v.y)) * ease(0., 14., u) * ease(total, total - 10., u)), 1.);
}
