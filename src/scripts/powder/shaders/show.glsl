/** يعرض رسمة مخبوزة: burnt كم احترق منها، وink ما بقي من حبرها، وember الجمر على حافة الاحتراق بدل الحبر. */
in vec2 v;
out vec4 color;
uniform sampler2D art;
uniform float burnt, ink;
uniform bool ember;

void main() {
  vec4 x = texture(art, v);
  float at = x.a, front = burnt * 1.16 - .02;
  if (!ember) {
    float here = ease(at, at + .1, front);
    if (ink < 1.) {
      float n = grain(v * 34.) * .55 + grain(v * 9.) * .45;
      here *= ease(n - .35, n + .35, ink * 1.7 - .35);
    }
    color = vec4(mix(vec3(1.), x.rgb, here), 1.);
    return;
  }
  float d = 1. - min(x.r, min(x.g, x.b));
  float hot = ease(at - .03, at + .03, front) * ease(at + .2, at + .05, front) * min(1., d * 1.7);
  color = vec4(mix(vec3(1., .32, .02), vec3(1., .86, .4), ease(at + .1, at, front) * d) * hot, hot);
}
