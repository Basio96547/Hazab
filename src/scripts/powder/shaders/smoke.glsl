/** أعمدة دخان ملوّن: [أفقي، عمودي، الارتفاع، العرض] */
uniform int smokeCount;
uniform vec4 column[6];
uniform vec3 smokeColor[6];

void smoke(vec2 p, vec2 v, inout vec3 paper, inout float time) {
  for (int i = 0; i < smokeCount; i++) {
    vec4 s = column[i];
    float k = float(i), y = (p.y - s.y) / s.z, x = p.x - s.x * ratio;
    if (y < -.14 || y > 1.2) continue;
    vec2 foot = vec2(x, y);
    float up = max(y, 0.);
    foot.x -= .13 * up * up + .05 * sin(up * 6. + k * 2.) * up;
    float wide = (.018 + .17 * power(up, .72)) * s.w;
    vec2 q = vec2(foot.x, up) * 5. + k * 7., bend = vec2(cloud(q + 1.), cloud(q + 5.)) * 2.;
    float soft = cloud(q * 1.3 + bend * 1.5), fine = cloud(q * 3.4 + bend * 2.4);
    float d = ease(1.15, .05, abs(foot.x) / wide + (soft - .42) * 1.9) * ease(1.02, .45, up + (soft - .5) * .5);
    d *= .35 + 1.5 * soft + .8 * power(1. - abs(2. * fine - 1.), 7.);
    paper *= dye(smokeColor[i], d * 1.5);
    paper *= dye(SOOT, exp(-length(foot * vec2(1., .7)) * 54.) * 2.2 * (.4 + cloud(p * 50.)));
    paper *= dye(SCORCH, exp(-length(foot) * 17.) * .7 * cloud(p * 24.));
    if (abs(foot.x) < wide * 1.6 + .05) time = min(time, up * .8 + .12 * cloud(p * 7.));
  }
}
