/** ما حول الرسمة: ذرّات متناثرة، وأطراف تذوب في الورق. margin عرض الذوبان، وwide رسمة بعرض الصفحة لا يذوب جانباها. */
in vec2 v;
out vec4 color;
uniform float margin, wide;

vec4 finish(vec2 p, vec3 paper, float time) {
  paper *= dye(SOOT, specks(p, 60., .014) * 1.2);
  vec2 edge = min(v, 1. - v) * vec2(ratio, 1.);
  float inside = min(mix(edge.x, 1., wide), edge.y) + (wide > .5 ? 0. : (cloud(p * 5.) - .5) * .05);
  return vec4(mix(vec3(1.), paper, ease(0., margin, inside)), clamp(time + .03 * grain(p * 30.), 0., .98));
}
