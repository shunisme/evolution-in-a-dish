/* The finishing of every picture. The scene is first drawn off screen, solid things before water, so the water can bend and mirror
   what is already there. Then come soft contact shadows, a gentle blur far behind the watched animal, a glow round bright light, and colour. */
Object.assign(U, { uCol: { value: null }, uDep: { value: null }, uPx: { value: new T3.Vector2(1, 1) }, uPj: { value: new T3.Matrix4() }, uPi: { value: new T3.Matrix4() }, uMir: { value: 0 } });
const DEPTH = `uniform sampler2D uCol,uDep;uniform mat4 uPj,uPi;uniform vec2 uPx;
float vz(float d){return -uPj[3][2]/(d*2.-1.+uPj[2][2]);}
`;
/* water: what lies below, bent by the ripples, and what stands above, mirrored in them */
const MIRROR = `uniform float uMir;
vec3 below(vec3 w,vec3 n,float thick,float ds){vec2 uv=gl_FragCoord.xy*uPx;float z=(viewMatrix*vec4(w,1.)).z;vec2 o=n.xz*min(thick,1.6)*.11/(1.+ds*.16);vec2 q=clamp(uv+o,uPx,1.-uPx);if(vz(texture2D(uDep,q).x)>z)q=uv;return texture2D(uCol,q).rgb;}
vec4 mirror(vec3 w,vec3 r,float ds){vec3 p=(viewMatrix*vec4(w,1.)).xyz,d=normalize((viewMatrix*vec4(r,0.)).xyz);float st=.05+ds*.035,t=st*(.4+.6*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))),was=0.;
 for(int i=0;i<16;i++){vec3 q=p+d*t;vec4 c=uPj*vec4(q,1.);if(c.w<=0.)break;vec2 uv=c.xy/c.w*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)break;float dp=textureLod(uDep,uv,0.).x,dz=vz(dp)-q.z;
  if(dz>0.&&dp<1.&&dz<st*2.2+.1){float a=was,b=t;for(int j=0;j<4;j++){float m=(a+b)*.5;vec3 k=p+d*m;vec4 e=uPj*vec4(k,1.);vec2 u2=e.xy/e.w*.5+.5;if(vz(textureLod(uDep,u2,0.).x)>k.z){b=m;uv=u2;}else a=m;}
   vec2 g=smoothstep(vec2(0.),vec2(.10),uv)*smoothstep(vec2(0.),vec2(.10),1.-uv);return vec4(textureLod(uCol,uv,0.).rgb,g.x*g.y);}
  was=t;t+=st;st*=1.28;}
 return vec4(0.);}
`;
class Finish {
  constructor(r) {
    this.r = r; this.ok = r.capabilities.isWebGL2 && !!T3.WebGLMultisampleRenderTarget; this.level = 2; this.tick = 0; { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), name = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; this.fine = /NVIDIA|GeForce|RTX|Radeon RX|Radeon Pro|Apple M|Arc/i.test(name) ? 4 : 2; } if (!this.ok) return; this.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new T3.Scene(); this.quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc.add(this.quad); this.sc.autoUpdate = false;
    const v = value => ({ value }), pass = (uni, fs) => new T3.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...U, ...uni }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 q;\n' + DEPTH + fs });
    /* contact shadows: how much of the sky above each point is covered by its neighbours */
    this.ao = pass({ uRad: v(.3), uCw: v(new T3.Matrix4()), uFar: v(60) }, `uniform float uRad,uSea,uUnder,uFar;uniform mat4 uCw;
vec3 P(vec2 u){vec4 a=uPi*vec4(vec3(u,texture2D(uDep,u).x)*2.-1.,1.);return a.xyz/a.w;}
void main(){float d=texture2D(uDep,q).x;if(d>=1.){gl_FragColor=vec4(1.);return;}vec3 p=P(q);vec2 ex=vec2(uPx.x,0.),ey=vec2(0.,uPx.y);vec3 a=P(q+ex)-p,b=p-P(q-ex),c=P(q+ey)-p,e=p-P(q-ey);vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
 float R=uRad*(1.+.012*-p.z/uRad*.2),s=clamp(R*uPj[1][1]*.5/-p.z,.003,.11),o=0.;vec2 c4=mod(floor(gl_FragCoord.xy),4.);float j=(4.*mod(c4.x+2.*c4.y,4.)+c4.y)/16.;
 for(int i=0;i<9;i++){float k=(float(i)+.3+j*.7)/9.,g=float(i)*2.39996+j*6.28318;vec3 w=P(q+vec2(cos(g)*uPx.x/uPx.y,sin(g))*s*k)-p;float l=dot(w,w);o+=max(0.,dot(w,n)/sqrt(l+1e-6)-.13-.0006*-p.z/R)*max(0.,1.-l/(R*R*1.4));}
 float y=(uCw*vec4(p,1.)).y,k=clamp(o/9.*2.7,0.,.85);k*=exp(-max(0.,-p.z-uFar*.4)/uFar);if(uUnder<.5)k*=exp(-max(0.,uSea-y)*.9);gl_FragColor=vec4(1.-k);}`);
    /* far background, gathered small. Near things carry no weight, so their colour never smears outwards */
    this.farm = pass({ uFoc: v(3), uTx: v(new T3.Vector2()) }, `uniform float uFoc;float blur(float z){return smoothstep(1.8,6.,z/uFoc);}
void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 u=q+vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*uPx;float w=blur(-vz(texture2D(uDep,u).x))*.98+.02;s+=vec4(texture2D(uCol,u).rgb*w,w);}gl_FragColor=s*.25;}`);
    this.disc = pass({ tA: v(null), uTx: v(new T3.Vector2()) }, `uniform sampler2D tA;uniform vec2 uTx;void main(){vec4 s=texture2D(tA,q);for(int i=1;i<14;i++){float a=float(i)*2.39996,r=sqrt(float(i)/13.)*2.6;s+=texture2D(tA,q+vec2(cos(a),sin(a))*r*uTx);}gl_FragColor=s/14.;}`);
    this.bright = pass({}, `void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 c=texture2D(uCol,q+vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*uPx).rgb;float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(.80,1.02,l);}gl_FragColor=vec4(s*.25,1.);}`);
    this.down = pass({ tA: v(null), uTx: v(new T3.Vector2()) }, `uniform sampler2D tA;uniform vec2 uTx;void main(){vec3 s=texture2D(tA,q).rgb*4.;s+=texture2D(tA,q+uTx).rgb+texture2D(tA,q-uTx).rgb+texture2D(tA,q+vec2(uTx.x,-uTx.y)).rgb+texture2D(tA,q+vec2(-uTx.x,uTx.y)).rgb;gl_FragColor=vec4(s/8.,1.);}`);
    this.up = pass({ tA: v(null), tB: v(null), uTx: v(new T3.Vector2()) }, `uniform sampler2D tA,tB;uniform vec2 uTx;void main(){vec3 s=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;s+=texture2D(tA,q+vec2(cos(a),sin(a))*uTx*((i&1)==0?1.6:.9)).rgb;}gl_FragColor=vec4(s/8.+texture2D(tB,q).rgb*.6,1.);}`);
    this.last = pass({ tAo: v(null), tBl: v(null), tFar: v(null), uHalf: v(new T3.Vector2()), uFoc: v(3), uDof: v(0), uAoK: v(0), uGlow: v(0), uSharp: v(.2), uGrade: v(1) }, `uniform sampler2D tAo,tBl,tFar;uniform vec2 uHalf;uniform float uFoc,uDof,uAoK,uGlow,uSharp,uGrade,uNight,uUnder;
void main(){vec3 c=texture2D(uCol,q).rgb;
 if(uSharp>0.){vec3 a=texture2D(uCol,q+vec2(uPx.x,0.)).rgb,b=texture2D(uCol,q-vec2(uPx.x,0.)).rgb,d=texture2D(uCol,q+vec2(0.,uPx.y)).rgb,e=texture2D(uCol,q-vec2(0.,uPx.y)).rgb;vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));/* soften stair steps along hard edges, sharpen everything else a little */ const vec3 W=vec3(.3,.6,.1);float la=dot(a,W),lb=dot(b,W),ld=dot(d,W),le=dot(e,W);vec2 g=vec2(la-lb,ld-le);float k=length(g),ed=smoothstep(.10,.28,k);vec3 sh=clamp(c+(c*4.-a-b-d-e)*uSharp*.25,mix(c,lo,.6),mix(c,hi,.6));if(ed>0.){vec2 t=vec2(-g.y,g.x)/k*uPx;vec3 s=(texture2D(uCol,q+t*.6).rgb+texture2D(uCol,q-t*.6).rgb+texture2D(uCol,q+t*1.6).rgb+texture2D(uCol,q-t*1.6).rgb)*.25;c=mix(sh,s,ed*.8);}else c=sh;}
 if(uAoK>0.){vec2 m=(floor(q/uHalf-.5)+1.)*uHalf;float o=(texture2D(tAo,m+uHalf).x+texture2D(tAo,m-uHalf).x+texture2D(tAo,m+vec2(uHalf.x,-uHalf.y)).x+texture2D(tAo,m+vec2(-uHalf.x,uHalf.y)).x)*.25;o=mix(1.,o,uAoK);float l=dot(c,vec3(.3,.6,.1));c*=mix(vec3(o),pow(vec3(o),vec3(.82,.95,1.05)),.8);c=mix(c,c/max(o,.3),smoothstep(.75,1.,l)*.4);}
 if(uDof>0.){float k=smoothstep(1.8,6.,-vz(texture2D(uDep,q).x)/uFoc)*uDof;if(k>.01){vec4 f=texture2D(tFar,q);c=mix(c,f.rgb/max(f.a,.004),k);}}
 if(uGlow>0.){vec3 g=texture2D(tBl,q).rgb*uGlow;c=1.-(1.-c)*(1.-min(g,.9));}
 if(uGrade>0.){float l=dot(c,vec3(.2627,.678,.0593));c=mix(vec3(l),c,1.09);vec3 s=c*c*(3.-2.*c);c=mix(c,s,.20);c+=(vec3(.018,.008,-.014)*smoothstep(.35,.95,l)+vec3(-.008,.001,.012)*smoothstep(.4,.0,l))*(1.-uNight)*(1.-uUnder);}
 if(uGrade>.5)c=mix(c,pow(max(c,0.),vec3(.80,.77,.70)),uNight*.9); /* eyes get used to the dark */
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`);
    this.sz = new T3.Vector2(); this.t = {}; }
  fit() { const s = this.r.getDrawingBufferSize(this.sz), W = Math.max(8, s.x), H = Math.max(8, s.y); if (W === this.W && H === this.H) return; this.W = W; this.H = H; for (const k in this.t) { this.t[k].depthTexture?.dispose(); this.t[k].dispose(); } const o = { minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, format: T3.RGBAFormat, encoding: T3.sRGBEncoding }, small = (n, m = {}) => { const t = new T3.WebGLRenderTarget(Math.max(2, Math.ceil(W / n)), Math.max(2, Math.ceil(H / n)), { ...o, depthBuffer: false, ...m }); t.texture.generateMipmaps = false; return t; };
    const m = new T3.WebGLMultisampleRenderTarget(W, H, o); m.samples = Math.min(this.fine, this.r.capabilities.maxSamples || 4); m.texture.generateMipmaps = false; m.depthTexture = new T3.DepthTexture(W, H, T3.UnsignedIntType); m.depthTexture.minFilter = m.depthTexture.magFilter = T3.NearestFilter; this.t = { main: m, ao: small(2), f1: small(4), f2: small(4), b4: small(4), b8: small(8), b16: small(16), b32: small(32), u16: small(16), u8: small(8), u4: small(4) }; U.uCol.value = m.texture; U.uDep.value = m.depthTexture; U.uPx.value.set(1 / W, 1 / H); }
  run(m, to, from) { if (from) { m.uniforms.tA.value = from.texture; m.uniforms.uTx.value.set(1 / from.width, 1 / from.height); } this.quad.material = m; this.r.setRenderTarget(to || null); this.r.render(this.sc, this.cam); }
  /* o: rad size of contact shadows, foc distance of the watched animal, dof how much blur, plain for stages without water */
  draw(scene, cam, o) {
    const r = this.r; if (!this.ok) return r.render(scene, cam); this.fit(); const t = this.t, L = this.level, au = r.shadowMap.autoUpdate, ac = r.autoClear;
    if (this.tick++ % 15 === 0) scene.traverse(q => { if (q.isLight) q.layers.enable(1); else if (q.renderOrder >= 3 && q.layers.mask === 1) q.layers.set(1); });
    cam.layers.set(0); r.setRenderTarget(t.main); r.render(scene, cam);
    U.uPj.value.copy(cam.projectionMatrix); U.uPi.value.copy(cam.projectionMatrixInverse); U.uMir.value = L > 0 ? 1 : 0; /* weak graphics chips give up the blur first, then the shadows and mirrors */
    const ao = L > 0 ? o.ao ?? 1 : 0, dof = L > 1 ? o.dof || 0 : 0, glow = o.glow ?? .5; r.shadowMap.autoUpdate = false; r.autoClear = false;
    if (ao > .01) { const u = this.ao.uniforms; u.uRad.value = o.rad; u.uFar.value = o.far || 60; u.uCw.value.copy(cam.matrixWorld); this.run(this.ao, t.ao); }
    if (!o.plain) { const was = scene.autoUpdate; scene.autoUpdate = false; cam.layers.set(1); r.setRenderTarget(t.main); t.main.depthBuffer = false; r.render(scene, cam); t.main.depthBuffer = true; scene.autoUpdate = was; cam.layers.set(0); }
    if (dof > .01) { this.farm.uniforms.uFoc.value = o.foc; this.run(this.farm, t.f1); this.run(this.disc, t.f2, t.f1); }
    if (glow > .01) { this.run(this.bright, t.b4); this.run(this.down, t.b8, t.b4); this.run(this.down, t.b16, t.b8); this.run(this.down, t.b32, t.b16); const U1 = this.up.uniforms; U1.tB.value = t.b16.texture; this.run(this.up, t.u16, t.b32); U1.tB.value = t.b8.texture; this.run(this.up, t.u8, t.u16); U1.tB.value = t.b4.texture; this.run(this.up, t.u4, t.u8); }
    const u = this.last.uniforms; u.tAo.value = t.ao.texture; u.tBl.value = t.u4.texture; u.tFar.value = t.f2.texture; u.uHalf.value.set(1 / t.ao.width, 1 / t.ao.height); u.uFoc.value = o.foc || 1; u.uDof.value = dof > .01 ? dof : 0; u.uAoK.value = ao > .01 ? ao : 0; u.uGlow.value = glow > .01 ? glow : 0; u.uGrade.value = o.grade ?? 1; u.uSharp.value = o.sharp ?? .35; this.run(this.last, null); r.autoClear = ac; r.shadowMap.autoUpdate = au; }
}
