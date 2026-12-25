// smoothstep وpow وsqrt الأصلية غير معرّفة بحدّين معكوسين أو أساس سالب، وبعض البطاقات تعيد
// منها «ليس رقماً» فتختفي الألوان. هذه بدائلها، ولا تُستعمل الأصلية في أي ملف هنا.
float ease(float a, float b, float x) {
  x = clamp((x - a) / (b - a), 0., 1.);
  return x * x * (3. - 2. * x);
}
float power(float x, float y) { return pow(max(x, 0.), y); }
float root(float x) { return sqrt(max(x, 0.)); }

float hash(vec2 p) {
  p = fract(p * vec2(.1031, .1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x * 97.);
}
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float cloud(vec2 p) {
  float sum = 0., size = .5;
  for (int i = 0; i < 5; i++) {
    sum += size * grain(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7;
    size *= .5;
  }
  return sum;
}

const vec3 MAGENTA = vec3(.9, .06, .42), ORANGE = vec3(1., .4, .03), YELLOW = vec3(1., .77, .06);
const vec3 CYAN = vec3(.02, .62, .86), VIOLET = vec3(.36, .13, .85);
const vec3 SOOT = vec3(.075, .065, .085), SCORCH = vec3(.55, .35, .2);

/** صباغ يُضرب في الورق: كلما زاد مقداره غمق. */
vec3 dye(vec3 color, float amount) { return amount <= 0. ? vec3(1.) : pow(max(color, 0.), vec3(amount)); }
vec3 tone(float k) { return k < .24 ? MAGENTA : k < .44 ? ORANGE : k < .6 ? YELLOW : k < .8 ? CYAN : VIOLET; }
