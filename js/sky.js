// The Martian evening: butterscotch dust, a small sun with a blue glow, two moons, far volcanoes.
import * as THREE from 'three';
import { TIME } from './kit.js';
export const SUN = new THREE.Vector3(.155, .07, .98).normalize();
export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: TIME, uSun: { value: SUN } },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float uTime; uniform vec3 uSun;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*n(p); p = p*2.03 + 7.; a *= .5; } return s; }
    vec4 moon(vec3 v, vec3 c, float r, float bump, vec3 col){
      vec3 x = normalize(cross(vec3(0,1,0), c)), y = cross(c, x); vec2 q = vec2(dot(v, x), dot(v, y)) / r; if (dot(v, c) < 0.) return vec4(0.);
      float a = atan(q.y, q.x), R = 1. + bump*(n(vec2(a*1.5+9., 1.)) - .5) + bump*.4*(n(vec2(a*4.+3., 5.)) - .5), l = length(q)/R; float m = 1. - smoothstep(.97, 1.0, l); if (m <= 0.) return vec4(0.);
      vec3 N = vec3(q/R, sqrt(max(0., 1.-l*l))); float cr = 0.; for (int i = 0; i < 9; i++) { vec2 k = vec2(h(vec2(float(i), 3.)), h(vec2(float(i), 8.)))*1.7 - .85; float s = .1 + .22*h(vec2(float(i), 1.)); float e = length(q-k)/s; cr += smoothstep(1., .75, e)*-.22 + smoothstep(.2, .0, abs(e-1.))*.07; }
      vec3 L = normalize(vec3(-.8, -.35, .35)); float li = clamp(dot(N, L)*1.25, 0., 1.); return vec4(col*(li*(.8 + cr + .4*(fb(q*4.)-.5)) + .035), m); }
    void main(){
      vec3 v = normalize(d); float y = v.y, az = atan(v.x, v.z); float s = max(dot(v, uSun), 0.);
      vec3 c = mix(vec3(.50,.25,.13), vec3(.26,.125,.095), smoothstep(-.02, .2, y)); c = mix(c, vec3(.075,.045,.065), smoothstep(.12, .55, y)); c = mix(c, vec3(.018,.014,.03), smoothstep(.45, 1., y));
      float st = step(.9972, h(floor(v.xz/(abs(v.y)+.3)*190.))) * smoothstep(.22, .6, y); c += st*vec3(.7,.75,.9)*(.6+.4*sin(uTime*2.+az*90.));
      c += vec3(.06,.16,.30)*pow(s, 14.)*.7 + vec3(.12,.32,.62)*pow(s, 110.)*.34 + vec3(.5,.8,1.)*pow(s, 1800.)*.6; c += vec3(1.,1.3,1.7)*2.2*smoothstep(.99992, .99996, s);
      float cl = fb(vec2(az*3.2 + uTime*.004, y*17. - az*.6)); cl = smoothstep(.48, .82, cl)*smoothstep(.0, .06, y)*(1.-smoothstep(.2,.5,y)); c += cl*mix(vec3(.17,.075,.045), vec3(.13,.27,.42), pow(s, 5.));
      vec4 a = moon(v, normalize(vec3(-.172,.2,.96)), .036, .42, vec3(.86,.62,.5)); c = mix(c, a.rgb*.62 + c*.3, a.a); vec4 b = moon(v, normalize(vec3(.32,.215,.92)), .014, .16, vec3(.75,.86,1.)); c = mix(c, b.rgb*.9 + c*.2, b.a);
      for (int i = 0; i < 3; i++) { float fi = float(i), k = fi == 0. ? .55 : fi == 1. ? -.95 : 2.4, w = fi == 0. ? .62 : .5; float x = abs(az-k)/w; float hh = (.105-fi*.016)*(1.-smoothstep(.12, 1., x)) + .004*n(vec2(az*40., fi)); hh = min(hh, .094-fi*.016 + .003*n(vec2(az*70., 2.))); float mk = 1.-smoothstep(hh-.002, hh+.001, y); c = mix(c, mix(vec3(.30,.16,.105), vec3(.17,.095,.09), smoothstep(0., .1, y)) + vec3(.05,.12,.2)*pow(s, 6.), mk*.82*step(.004, hh)); }
      gl_FragColor = vec4(c, 1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
