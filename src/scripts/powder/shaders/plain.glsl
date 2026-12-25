/** ينقل ما رُسم على ورقة بيضاء كما هو، أو شفافاً (lift) فيظهر ورق الصفحة تحته. */
in vec2 v;
out vec4 color;
uniform sampler2D art;
uniform bool lift;

void main() {
  vec3 paper = texture(art, v).rgb;
  float alpha = lift ? 1. - min(paper.r, min(paper.g, paper.b)) : 1.;
  color = vec4(paper - (1. - alpha), alpha);
}
