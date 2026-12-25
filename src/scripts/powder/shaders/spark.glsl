/** الشرارة على رأس الفتيل. */
in vec2 v;
out vec4 color;
uniform float now;

void main() {
  vec2 g = v - .5;
  float r = length(g) * 2., turn = atan(g.y, g.x) / 6.28318 + .5, rays = 0.;
  for (int layer = 0; layer < 3; layer++) {
    float l = float(layer), count = 17. + l * 8., beat = floor(now * 22. + l * .33), x = turn * count + hash(vec2(beat, l)) * count;
    float k = hash(vec2(mod(floor(x), count), beat + l * 9.)), reach = .2 + .8 * k * k;
    rays += ease(.34 * (1.1 - r / reach), 0., abs(fract(x) - .5)) * step(r, reach) * (.5 + k);
  }
  float core = ease(.13, .03, r), light = clamp(rays * .95 + core + exp(-r * 5.5) * .75, 0., 1.);
  vec3 fire = mix(mix(vec3(1., .36, .02), vec3(1., .8, .25), clamp(rays * .5 * (1. - r) + core, 0., 1.)), vec3(1., 1., .92), core);
  light *= ease(1., .75, r);
  color = vec4(fire * light, light);
}
