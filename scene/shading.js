// Shared look: stone grain, water tint and caustics, added to standard materials.
import * as THREE from 'three';

export const U = { uLoop: { value: 0 }, uNight: { value: 0 } };

const NOISE = /* glsl */`
uniform float uLoop, uNight;
varying vec3 vWp;
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
// light net on the seabed: cell edges whose centres wander in whole turns, so the loop closes exactly
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float net(vec2 p){vec2 g=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=vec2(x,y),r=h22(g+c);
    vec2 o=.5+.42*sin(6.2831853*(uLoop*(r.x>.5?1.:-1.)*(r.y>.5?1.:2.)+r));float d=length(c+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return b-a;}
float caustic(vec2 p){p+=.55*vec2(vn(vec3(p*1.4,1.)),vn(vec3(p*1.4,4.)))+.12*vec2(vn(vec3(p*4.,2.)),vn(vec3(p*4.,6.)));float a=smoothstep(.20,.0,net(p)),b=smoothstep(.16,.0,net(p*1.6+3.));return a*a*.62+b*b*.42;}
`;

// grain: how bumpy, joints: brick pattern, mode: extra colour code
export function surface(params, { grain = 1, bump = .5, scale = 1, extra = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, ...params });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wet;varying float vWet;varying vec3 vWp;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wq=instanceMatrix*wq;
        #endif
        vWp=(modelMatrix*wq).xyz;vWet=wet;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWet;\n' + NOISE + `
      float hgt(vec3 p){return fbm(p*${(3.1 * scale).toFixed(2)})+.35*fbm(p*${(11 * scale).toFixed(2)});}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gr=fbm(vWp*${(2.2 * scale).toFixed(2)}), fi=fbm(vWp*${(13 * scale).toFixed(2)});
        diffuseColor.rgb*=mix(1.,.62+.5*gr+.42*fi,${grain.toFixed(2)});
        ${extra}
        float dp=max(0.,-vWp.y)*step(vWp.x,4.95)*step(vWp.z,4.95)*smoothstep(.2,.8,vWet);   // cut faces and closed joints stay dry
        if(dp>0.){
          float k=1.-exp(-dp*.5);
          vec3 sea=mix(vec3(.002,.115,.115),vec3(.003,.040,.085),uNight);
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.42,.92,.80),sea,k*.88);
          float up=.35+.65*smoothstep(-.2,.7,normalize(cross(dFdx(vWp),dFdy(vWp))).y);
          diffuseColor.rgb+=vec3(.20,.62,.44)*caustic(vWp.xz*1.25+vWp.y*.45)*exp(-dp*.24)*up*mix(1.,.16,uNight);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${bump > 0 ? `{float h0=hgt(vWp);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
          vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
          vec3 gd=sign(dt)*(dFdx(h0)*r1+dFdy(h0)*r2);
          normal=normalize(abs(dt)*normal-${(bump * .09).toFixed(4)}*gd);}` : ''}`);
  };
  m.customProgramCacheKey = () => [grain, bump, scale, extra].join('|');
  return m;
}

export function waterTop(shore) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...U, shore: { value: shore }, rip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -1, 0)) },
      sun: { value: new THREE.Vector3(-.45, .75, .5).normalize() } },
    vertexShader: 'varying vec3 vWp;void main(){vec4 w=modelMatrix*vec4(position,1.);vWp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: NOISE + /* glsl */`
      uniform sampler2D shore;uniform vec4 rip[6];uniform vec3 sun;
      float wave(vec2 p){float T=6.2831853*uLoop,h=0.;
        h+=sin(dot(p,vec2(1.9,1.1))+T*2.)*.30;h+=sin(dot(p,vec2(-1.3,2.7))+T*3.+1.)*.22;h+=sin(dot(p,vec2(3.9,-2.2))-T*3.+2.)*.13;
        h+=sin(dot(p,vec2(5.1,4.3))+T*4.+.5)*.09;h+=sin(dot(p,vec2(-7.7,6.1))+T*5.)*.05;h+=sin(dot(p,vec2(9.3,8.1))-T*6.)*.035;
        h+=(vn(vec3(p*3.,sin(T)*.6))-.5)*.25;return h;}
      float rings(vec2 p){float h=0.;for(int i=0;i<6;i++){float a=rip[i].z;if(a<0.)continue;float d=length(p-rip[i].xy);
        h+=sin((d-a*2.2)*15.)*exp(-abs(d-a*2.2)*4.5)*(1.-a)*rip[i].w;}return h;}
      void main(){
        vec2 p=vWp.xz;float e=.02;
        float h=wave(p)+rings(p)*1.1;
        vec3 n=normalize(vec3((h-wave(p+vec2(e,0.))-rings(p+vec2(e,0.))*1.1)/e*.075,1.,(h-wave(p+vec2(0.,e))-rings(p+vec2(0.,e))*1.1)/e*.075));
        vec3 v=normalize(cameraPosition-vWp);
        float d=texture2D(shore,(p+5.)/10.).r*2.5;
        if(d<.04&&max(p.x,p.y)>4.1)discard;
        vec3 deep=mix(vec3(.001,.070,.082),vec3(.003,.030,.062),uNight),lite=mix(vec3(.010,.27,.235),vec3(.008,.095,.145),uNight);
        vec3 c=mix(lite,deep,smoothstep(.0,1.7,d));
        float fr=pow(1.-max(dot(n,v),0.),3.);
        vec3 sky=mix(vec3(.42,.70,.74),vec3(.045,.09,.18),uNight);
        c=mix(c,sky,.035+.55*fr);
        vec3 hv=normalize(sun+v);
        c+=mix(vec3(1.,.93,.78)*1.2,vec3(.45,.6,.9)*.7,uNight)*pow(max(dot(n,hv),0.),190.);
        c+=lite*.35*smoothstep(.15,.6,h);
        float w=.5+.5*sin(6.2831853*(uLoop*2.-d*1.6)+vn(vec3(p*2.2,1.))*5.);
        float foam=smoothstep(.26,.0,d+.13*vn(vec3(p*7.,2.)))+smoothstep(.75,.98,w)*smoothstep(.75,.15,d)*.55*smoothstep(.35,.7,vn(vec3(p*6.,5.)));
        c=mix(c,mix(vec3(.93,.98,.96),vec3(.28,.38,.52),uNight),clamp(foam,0.,.9));
        gl_FragColor=vec4(c,mix(.50,.74,smoothstep(0.,1.7,d))+foam*.35);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return m;
}

export function waterSide() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'varying vec3 vWp;void main(){vec4 w=modelMatrix*vec4(position,1.);vWp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: NOISE + /* glsl */`
      void main(){float d=-vWp.y,along=vWp.x+vWp.z;
        vec3 a=mix(vec3(.012,.36,.29),vec3(.010,.15,.22),uNight),b=mix(vec3(.001,.075,.082),vec3(.002,.032,.068),uNight);
        vec3 c=mix(a,b,smoothstep(0.,2.6,d));
        float ray=vn(vec3(along*1.6+d*.8,d*.25,sin(6.2831853*uLoop)*.8));
        c+=a*.6*smoothstep(.45,.95,ray)*exp(-d*.7);
        float edge=smoothstep(.055,.0,d);
        c=mix(c,mix(vec3(.75,1.,.95),vec3(.22,.45,.55),uNight),edge*.85);
        gl_FragColor=vec4(c,mix(.30,.52,smoothstep(0.,2.8,d))+edge*.45);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
