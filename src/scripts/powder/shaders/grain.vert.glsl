/** حبة بارود: موضعها ونصف قطرها، ثم موضعها على طول الخط وحظها ولون خطها. */
in vec2 corner;
in vec4 first;
in vec2 second;
uniform vec2 view;
uniform float top;
out vec2 v, luck;
out float size, along;

void main() {
  v = corner * 2. - 1.;
  size = first.z;
  along = first.w;
  luck = second;
  vec2 p = (vec2(first.x, first.y - top) + v * first.z) / view;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
}
