in vec2 corner;
in vec4 first;
uniform vec2 view;
out vec2 v, luck;

void main() {
  v = corner * 2. - 1.;
  luck = first.zw;
  gl_Position = vec4((first.xy + v * first.w) / view * 2. - 1., 0., 1.);
}
