in vec2 corner;
uniform vec4 box;
uniform vec2 view;
out vec2 v;

void main() {
  v = corner;
  vec2 p = (box.xy + vec2(corner.x, 1. - corner.y) * box.zw) / view;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
}
