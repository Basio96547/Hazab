in vec2 v;
out vec4 color;
uniform sampler2D art;
uniform vec2 view;
uniform float top;

void main() { color = vec4(texture(art, vec2(v.x * view.x, (1. - v.y) * view.y + top) / 384.).rgb, 1.); }
