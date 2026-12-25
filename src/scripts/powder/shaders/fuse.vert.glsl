in vec4 first;
uniform vec2 view;
uniform float top;
out vec2 v;

void main() {
  v = first.zw;
  vec2 p = (first.xy - vec2(0., top)) / view;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
}
