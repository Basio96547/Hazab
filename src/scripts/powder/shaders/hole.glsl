/** الورق يحترق من نقطة ويتسع الثقب، فيظهر ما تحته. ember الجمر على الحافة. */
in vec2 v;
out vec4 color;
uniform vec2 view, center;
uniform float top, open, now, size;
uniform bool ember;

void main() {
  vec2 p = vec2(v.x * view.x, (1. - v.y) * view.y + top);
  float n = cloud(p * .0052) * .62 + cloud(p * .027) * .11 + grain(p * .13) * .018;
  float away = length((p - center) / size) * 1.15 + n - open * 2.;
  if (ember) {
    float hot = min(exp(-abs(away - .003) * 150.) * (.35 + 1.1 * grain(p * .05 + now * vec2(1.3, -2.))), 1.);
    color = vec4(mix(vec3(1., .25, .02), vec3(1., .85, .45), hot * hot) * hot, hot * .9);
    return;
  }
  float solid = ease(.0, .004, away);
  vec3 paper = mix(vec3(.05, .04, .045), vec3(1.), ease(.0, .05, away + (cloud(p * .05) - .5) * .05));
  paper *= mix(vec3(.62, .4, .22), vec3(1.), ease(.01, .2, away));
  color = vec4(paper * solid, solid);
}
