/** أثر واحد من آثار الرقم 800. */
in vec2 v, luck;
out vec4 color;

void main() {
  float s = luck.x, r = length(v), rays = 9. + floor(s * 6.), x = (atan(v.y, v.x) / 6.28318 + .5) * rays + s * 9.;
  float k = hash(vec2(mod(floor(x), rays), s * 91.)), reach = .42 + .56 * k;
  float d = ease(.36 * (1.08 - r / reach), 0., abs(fract(x) - .5)) * step(r, reach) * (.6 + .7 * k) + exp(-r * 4.2) * .6;
  vec3 paper = dye(tone(fract(s * 7.13)), d * 1.5) * dye(SOOT, ease(.3, .08, r + .12 * grain(v * 6. + s * 30.)) * 2.6);
  if (1. - min(paper.r, min(paper.g, paper.b)) < .02) discard;
  color = vec4(paper, clamp(fract(s * 31.7) * .9, 0., .98));
}
