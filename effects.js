/* Small signs of life around the animals near the camera: dust, footprints, ripples, bubbles, leaves, mist and breath.
   A particle is written once, when it is born. The graphics chip then works out where it is from its age, so nothing is
   moved on the processor. Four draw calls: marks on the ground, things under water, marks on the water, things in the air. */
const FXK = { dust: 0, drop: 1, mist: 2, breath: 3, leaf: 4, seed: 5, fluff: 6, bubble: 7, silt: 8, spray: 9 };
const FX_POINT = `
attribute float aB,aL;attribute vec3 aV;attribute vec4 aC,aK;uniform float uE,uPx,uSide,uFade,uSea,uUnder,uNight,uTop;uniform vec3 uDeep;varying vec4 c;varying vec4 s;varying vec3 e;
void main(){float k=aK.x,t=uE-aB,u=t/aL,low=step(6.5,k)*step(k,8.5);if(t<0.||u>=1.||low!=uSide){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
 vec3 p=position;float sd=aK.z,g=1.,a=1.,dr=1.6;vec3 wind=vec3(.30,0.,.12);float w1=sin(t*1.3+sd*40.),w2=cos(t*1.1+sd*63.);
 if(k<.5){p+=wind*t*.5+vec3(0.,.05*t,0.);g=1.+1.9*sqrt(u);a=min(1.,u*12.)*pow(1.-u,1.5);}
 else if(k<1.5){dr=.35;p.y-=2.6*t*t;a=1.-u*u;}
 else if(k<2.5){dr=.2;p+=wind*t*.35+vec3(w1,.25*w2,w2)*.22;g=1.+.4*u;a=smoothstep(0.,.3,u)*smoothstep(1.,.6,u);}
 else if(k<3.5){dr=2.4;p+=wind*t*.4+vec3(0.,.10*t,0.);g=1.+2.6*sqrt(u);a=min(1.,u*7.)*(1.-u)*(1.-u);}
 else if(k<4.5){p+=wind*t*.8+vec3(w1*.24,-.42*t,w2*.24);a=min(1.,u*10.)*smoothstep(1.,.85,u);}
 else if(k<5.5){dr=.4;p+=wind*t*.9+vec3(sin(t*.7+sd*50.)*.3,sin(t*.5+sd*30.)*.22,cos(t*.6+sd*44.)*.3);a=smoothstep(0.,.15,u)*smoothstep(1.,.7,u);}
 else if(k<6.5){dr=3.;p+=wind*t*.4+vec3(w1*.10,-.20*t,w2*.10);a=min(1.,u*12.)*smoothstep(1.,.7,u);}
 else if(k<7.5){float up=.45+3.2*sqrt(aK.y);p+=vec3(sin(t*5.+sd*40.),0.,cos(t*4.3+sd*40.))*.035*min(1.,t*2.);p.y+=up*t;g=1.+.25*u;a=min(1.,u*14.)*smoothstep(uSea-.01,uSea-.07,p.y);}
 else if(k<8.5){p.y+=.03*t;g=1.+1.9*sqrt(u);a=min(1.,u*7.)*(1.-u)*(1.-u);}
 else{dr=1.1;p.y-=.9*t*t;g=1.+1.7*sqrt(u);a=min(1.,u*12.)*(1.-u)*(1.-u);}
 p+=aV*(1.-exp(-dr*t))/dr;if(k>3.5&&k<6.5||k==1.)p.y=max(p.y,aK.w+.015);
 vec4 q=viewMatrix*vec4(p,1.);float z=max(.05,-q.z),wd=aK.y*g,px=wd*uPx/z;gl_Position=projectionMatrix*q;
 /* a soft puff leans a little towards the eye, so the ground does not slice through it */ float soft=k<.5||k==2.||k==3.||k>7.5?1.:0.;if(soft>.5){vec4 b=projectionMatrix*vec4(q.xy,min(q.z+wd*.45,-.06),1.);gl_Position.z=b.z/b.w*gl_Position.w;}
 float full=clamp(px,1.6,uTop);gl_PointSize=full;a*=min(1.,px/1.6)*mix(smoothstep(.10,.5,z),smoothstep(wd*.35,wd*1.15+.2,z),soft)*smoothstep(uTop*2.2,uTop,px)*uFade;
 vec3 rgb=aC.rgb;if(low>.5){float d=max(0.,uSea-p.y),f=1.-exp(-d*.085*(1.-uUnder)-uUnder*z*.034);rgb=mix(rgb,uDeep*1.6,min(.85,f));a*=1.-f*.6;}else a*=1.-uUnder;
 c=vec4(rgb*(1.-uNight*.80),aC.a*a*(1.-uNight*.35));s=vec4(k,sd*6.283+t*(k<4.5&&k>3.5?(sd-.5)*5.:k>5.5&&k<6.5?(sd-.5)*2.5:(sd-.5)*.25),cos(t*(2.+sd*2.5)+sd*30.),(aK.w-p.y)/wd);e=vec3(sd,u,wd/full);}`;
const FX_SPOT = `
uniform sampler2D uNz;varying vec4 c;varying vec4 s;varying vec3 e;
float nz(vec2 p){vec2 i=floor(p),f=fract(p);p=i+f*f*(3.-2.*f);return textureLod(uNz,(p+.5)/256.,0.).x;}
void main(){vec2 p=gl_PointCoord-.5;p.y=-p.y;float d=length(p),k=s.x;if(d>.5)discard;float n=cos(s.y),m=sin(s.y);vec2 r=vec2(p.x*n-p.y*m,p.x*m+p.y*n)*2.;vec3 q=c.rgb;float a=c.a;
 bool fog=k>1.5&&k<2.5;if(k<.5||k>7.5||fog||k>2.5&&k<3.5){ /* billows, thinner at the rim and lit from above. They fade out where they reach the ground */
  vec2 o=r+e.x*61.;float b=nz(o*1.9)*.62+nz(o*4.3+9.)*.38;float x=smoothstep(1.,.05,d*2.+(b-.5)*.75);a*=x*(fog?1.:.55+.75*b);q*=.84+.42*p.y+.30*b;if(!fog)a*=smoothstep(-.10,.16,p.y-s.w);}
 else if(k<1.5){a*=smoothstep(.5,.2,d);q*=.8+.9*smoothstep(.28,.02,length(p-vec2(-.1,.12)));}
 else if(k<4.5){float w=.10+.34*abs(s.z),x=r.x,y=r.y+.12*(1.-x*x)*s.z;float l=w*(1.-x*x)*(1.-.35*x);a*=smoothstep(0.,.10,l-abs(y))*step(abs(x),1.);q*=(.80+.35*s.z*s.z)*(1.-.28*smoothstep(.06,.0,abs(y)));}
 else if(k<5.5){float h=smoothstep(.5,.0,d);a*=h*h*.55+smoothstep(.17,.06,d);}
 else if(k<6.5){float x=r.x,y=r.y+.45*(x*x-.35)*(.4+e.x);float l=mix(.05,.24,step(.5,fract(e.x*7.)))*(1.-x*x);a*=smoothstep(0.,.09,l-abs(y))*(.65+.35*nz(vec2(x*9.,y*22.)+e.x*50.));q*=.8+.4*s.z*s.z;}
 else{float g=smoothstep(.5,.45,d)*smoothstep(.26,.46,d);float h=smoothstep(.13,.03,length(p-vec2(-.15,.17)));a*=g*.62+h*.95+.10;q=mix(q,vec3(1.),h*.8);}
 if(a<.004)discard;gl_FragColor=vec4(q,a);}`;
/* flat marks. On the ground they follow the slope, on the water they ride the surface */
const FX_FLAT = `
attribute vec4 aP,aQ,aS;attribute vec3 aT;uniform float uE,uFade,uSea,uUnder,uNight;varying vec2 q;varying vec4 s;varying vec3 tint;varying float yw;
void main(){float t=uE-aP.w,u=t/aS.w;if(t<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 q=position.xy;vec2 h=q*aQ.yz;
#ifdef WATER
 h=q*(aQ.y+aQ.z*(1.-exp(-t*.55))/.55);
#endif
 float sn=sin(aQ.x),cs=cos(aQ.x);vec2 o=vec2(h.x*cs+h.y*sn,-h.x*sn+h.y*cs);vec3 p=vec3(aP.x+o.x,aP.y+o.x*aS.x+o.y*aS.y,aP.z+o.y);
#ifdef WATER
 p.y=uSea+.012;
#endif
 vec4 v=viewMatrix*vec4(p,1.);float z=-v.z;v.xyz*=.992;gl_Position=projectionMatrix*v;float a=aS.z*uFade*smoothstep(.15,.6,z);
#ifdef WATER
 a*=min(1.,t*5.)*(1.-uNight*.45)*(1.-uUnder*.55);
#else
 a*=min(1.,t*9.)*(1.-u*u)*(1.-uNight*.4)*(1.-uUnder)*smoothstep(26.,11.,z);
#endif
 s=vec4(aQ.w,u,a,max(h.x,h.y)/max(z,.1));tint=aT;yw=aQ.x;}`;
const FX_PRINT = `
uniform float uNight;varying vec2 q;varying vec4 s;varying vec3 tint;varying float yw;
float el(vec2 p,vec2 c,vec2 r){return smoothstep(1.15,.72,length((p-c)/r));}
float bar(vec2 p,vec2 a,vec2 b,float r){vec2 v=b-a;float t=clamp(dot(p-a,v)/dot(v,v),0.,1.);return smoothstep(1.2,.55,length(p-a-v*t)/(r*(1.-.45*t)));}
float foot(vec2 p){float k=s.x,x=abs(p.x);
 if(k<.5)return max(el(p,vec2(0.,-.30),vec2(.50,.40)),max(el(vec2(x,p.y),vec2(.24,.52),vec2(.19,.26)),el(vec2(x,p.y),vec2(.62,.24),vec2(.18,.25))));
 if(k<1.5){float o=el(vec2(x,p.y),vec2(.34,.0),vec2(.33,.86));return o*smoothstep(.02,.12,x);}
 if(k<2.5)return max(bar(p,vec2(0.,-.55),vec2(0.,.92),.17),max(bar(vec2(x,p.y),vec2(0.,-.42),vec2(.66,.52),.15),el(p,vec2(0.,-.5),vec2(.24,.28))));
 if(k<3.5)return max(el(p,vec2(0.,-.06),vec2(.84,.84)),max(el(p,vec2(0.,.82),vec2(.20,.14)),el(vec2(x,p.y),vec2(.45,.70),vec2(.18,.15))));
 if(k<4.5)return max(el(p,vec2(0.,-.35),vec2(.36,.42)),max(bar(p,vec2(0.,-.1),vec2(0.,.9),.10),max(bar(vec2(x,p.y),vec2(.1,-.15),vec2(.48,.72),.10),bar(vec2(x,p.y),vec2(.15,-.3),vec2(.86,.25),.10))));
 if(k<5.5)return el(p,vec2(0.),vec2(.8,.98));
 if(k>6.5)return el(p,vec2(0.,.06),vec2(.80,.88))*(1.-el(p,vec2(0.,-.62),vec2(.20,.72))*.8);
 return max(el(p,vec2(0.,-.52),vec2(.46,.42)),max(el(p,vec2(.02,.38),vec2(.60,.44)),el(p,vec2(-.02,.0),vec2(.36,.6))));}
void main(){if(max(abs(q.x),abs(q.y))>.995)discard;float cs=cos(yw),sn=sin(yw);vec2 l=vec2(.84*cs-.54*sn,.84*sn+.54*cs)*.13;/* the wall towards the sun lies in shade, the far wall and rim catch it */
 float m=foot(q),a=foot(q+l),b=foot(q-l);float dk=m*.42+max(0.,m-a)*.55,li=max(0.,a-m)*.5+max(0.,b-m)*.18;float al=(dk+li)*s.z;if(al<.006)discard;gl_FragColor=vec4(mix(tint*.42,min(vec3(1.),tint*1.35),li/(dk+li+.001))*(1.-uNight*.82),al);}`;
const FX_WET = `
uniform sampler2D uNz;uniform float uNight,uUnder;uniform vec3 uDeep;varying vec2 q;varying vec4 s;varying vec3 tint;varying float yw;
float sz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/256.,0.).x;}
void main(){float r=length(q),u=s.y;if(r>1.)discard;vec3 foam=vec3(.93,.97,.96)*(1.-uNight*.78);
 if(s.x>1.5){ /* foam: lace that opens into holes and goes */ vec2 o=q*tint.x+tint.yz*50.;float n1=sz(o*3.9),n2=sz(o*4.4+31.),n3=sz(o*11.+7.);float net=1.-abs(n1-n2)*2.2-(1.-n3)*.34;float a=smoothstep(.52+.34*u,.98,net+.22*(1.-r))*smoothstep(1.,.35,r)*pow(1.-u,1.3)*s.z*(.55+.45*n3);if(a<.006)discard;gl_FragColor=vec4(foam,a);return;}
 float x=r-.80,w=cos(x*mix(26.,38.,u))*exp(-x*x*mix(26.,42.,u));float a=abs(w)*pow(1.-u,1.4)*smoothstep(1.,.9,r)*s.z;vec2 d=q/max(r,.01);
 if(s.x>.5){ /* a bow wave: only the two sides, swept back from the heading */ a*=smoothstep(.30,.75,abs(d.x))*smoothstep(.85,.1,d.y)*smoothstep(-1.02,-.65,d.y);}
 float cs=cos(yw),sn=sin(yw);vec2 g=vec2(d.x*cs+d.y*sn,-d.x*sn+d.y*cs);float lit=.62+.38*dot(g,vec2(.84,.54))*sign(w);if(a<.005)discard;gl_FragColor=vec4(w>0.?foam*lit:uDeep*mix(1.6,.6,uNight),a*(w>0.?.85:.36));}`;

class EffectsView {
  constructor(view) { this.v = view; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; this.legs = {}; this.e = 0; this.wh = []; this.tint = [0, 0, 0]; this.spots = []; }
  /* a ring of records on the graphics chip. New ones overwrite the oldest, and only those are sent. They count as sent once they have been drawn */
  ring(n, size) { const b = new Float32Array(n * size); for (let i = 0; i < n; i++) b[i * size + 3] = -1e4; return { b, n, size, i: 0, from: 0, new: 0, until: -1, buf: null }; }
  send(r) { if (!r.new) return; const B = r.buf; if (r.new >= r.n || r.from + r.new > r.n) { B.updateRange.offset = 0; B.updateRange.count = -1; } else { B.updateRange.offset = r.from * r.size; B.updateRange.count = r.new * r.size; } B.needsUpdate = true; }
  world(life) {
    if (this.all) for (const o of this.all) { o.parent?.remove(o); o.geometry.dispose(); o.material.dispose(); }
    this.life = life; this.e = 0; this.scan = this.airT = this.mistT = 0; this.spots = []; const uni = { ...U, uE: { value: 0 }, uPx: { value: 1 }, uFade: { value: 1 }, uTop: { value: 400 } }; this.uni = uni;
    const P = this.P = this.ring(700, 16), g = new T3.BufferGeometry(), pb = P.buf = new T3.InterleavedBuffer(P.b, 16); pb.setUsage(T3.DynamicDrawUsage); const at = (k, s, o) => g.setAttribute(k, new T3.InterleavedBufferAttribute(pb, s, o)); at('position', 3, 0); at('aB', 1, 3); at('aV', 3, 4); at('aL', 1, 7); at('aC', 4, 8); at('aK', 4, 12);
    const flat = n => { const r = this.ring(n, 15), q = new T3.InstancedBufferGeometry(), b = r.buf = new T3.InstancedInterleavedBuffer(r.b, 15, 1); b.setUsage(T3.DynamicDrawUsage); q.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aP', new T3.InterleavedBufferAttribute(b, 4, 0)); q.setAttribute('aQ', new T3.InterleavedBufferAttribute(b, 4, 4)); q.setAttribute('aS', new T3.InterleavedBufferAttribute(b, 4, 8)); q.setAttribute('aT', new T3.InterleavedBufferAttribute(b, 3, 12)); q.instanceCount = n; r.geo = q; return r; }, G = this.G = flat(320), W = this.W = flat(220);
    const mat = (vs, fs, side, defines) => new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, defines, uniforms: { ...uni, uSide: { value: side } }, vertexShader: vs, fragmentShader: fs });
    this.mark = new T3.Mesh(G.geo, mat(FX_FLAT, FX_PRINT, 0, {})); this.mark.renderOrder = 1; this.deep = new T3.Points(g, mat(FX_POINT, FX_SPOT, 1, {})); this.deep.renderOrder = 2; this.wet = new T3.Mesh(W.geo, mat(FX_FLAT, FX_WET, 0, { WATER: 1 })); this.wet.renderOrder = 3.5; this.air = new T3.Points(g, mat(FX_POINT, FX_SPOT, 0, {})); this.air.renderOrder = 4;
    this.all = [this.mark, this.deep, this.wet, this.air]; for (const o of this.all) { o.frustumCulled = false; o.visible = false; this.v.scene.add(o); const r = o === this.mark ? G : o === this.wet ? W : P; o.onAfterRender = () => { r.from = r.i; r.new = 0; }; } this.lowT = this.highT = -1; for (const m of life.meat || []) m.fxd = true;
  }
  /* one particle: kind, place, speed, size, seconds, colour, strength, and the ground it may land on */
  put(k, x, y, z, vx, vy, vz, size, sec, r, g, b, a, floor = -99) { const P = this.P, B = P.b, o = P.i * 16; B[o] = x; B[o + 1] = y; B[o + 2] = z; B[o + 3] = this.e; B[o + 4] = vx; B[o + 5] = vy; B[o + 6] = vz; B[o + 7] = sec; B[o + 8] = r; B[o + 9] = g; B[o + 10] = b; B[o + 11] = a; B[o + 12] = k; B[o + 13] = size; B[o + 14] = Math.random(); B[o + 15] = floor; P.i = (P.i + 1) % P.n; P.new++; if (k === 7 || k === 8) this.lowT = Math.max(this.lowT, this.e + sec); else this.highT = Math.max(this.highT, this.e + sec); }
  flat(R, x, y, z, yaw, w, l, kind, sx, sz, a, sec, r, g, b) { const B = R.b, o = R.i * 15; B[o] = x; B[o + 1] = y; B[o + 2] = z; B[o + 3] = this.e; B[o + 4] = yaw; B[o + 5] = w; B[o + 6] = l; B[o + 7] = kind; B[o + 8] = sx; B[o + 9] = sz; B[o + 10] = a; B[o + 11] = sec; B[o + 12] = r; B[o + 13] = g; B[o + 14] = b; R.i = (R.i + 1) % R.n; R.new++; R.until = Math.max(R.until, this.e + sec); }
  ripple(x, z, size, grow, a, sec) { this.flat(this.W, x, 0, z, 0, size, grow, 0, 0, 0, a, sec, 0, 0, 0); }
  bow(x, z, yaw, size, grow, a, sec) { this.flat(this.W, x, 0, z, yaw, size, grow, 1, 0, 0, a, sec, 0, 0, 0); }
  foam(x, z, size, grow, a, sec) { this.flat(this.W, x, 0, z, Math.random() * 6.283, size, grow, 2, 0, 0, a, sec, clamp(size * 1.9, .9, 3.4), Math.random(), Math.random()); }
  /* the colour of the ground at a place, as it looks in sunlight */
  soil(x, z) { const v = this.v, a = v.ground.attributes.color.array, N = v.N, R = v.R, o = (clamp(Math.round((z / R + 1) / 2 * (N - 1)), 0, N - 1) * N + clamp(Math.round((x / R + 1) / 2 * (N - 1)), 0, N - 1)) * 3, t = this.tint; for (let i = 0; i < 3; i++) t[i] = Math.pow(clamp(a[o + i]), .4545); return t; }
  /* what a foot meets: 0 firm, 1 sand, 2 snow, 3 mud. dry says how much dust there is */
  ground(x, z, h) { const L = this.life, up = h - L.sea, b = L.biome(x, z, h), river = L.WET ? L.WET[L.cellAt(x, z)] : 0; this.dry = 0; if (b === 'lava') return 0; if (b === 'tundra' || L.chill > .3) { this.dry = .75; return 2; } if (river > .25 || b === 'swamp' || up < .32) return b === 'shore' || b === 'desert' ? 1 : 3; this.dry = { desert: 1, ash: .9, shore: .7, peak: .55, meadow: .42, forest: .2, jungle: .08 }[b] || 0; return b === 'desert' || b === 'shore' || b === 'ash' ? 1 : 0; }
  /* where the feet of a body are, read once from the finished mesh */
  feet(t, geo) { const got = this.legs[t.form]; if (got) return got; if (this.dug === this.v.tick) return null; this.dug = this.v.tick; const A = geo.attributes.aA.array, G = geo.attributes.aG.array, F = geo.attributes.aF.array, V = geo.attributes.position.array, M = new Map(); for (let i = 0, n = A.length / 4; i < n; i++) { if (A[i * 4] !== 1 || G[i * 3 + 1] >= 0 || Math.abs(A[i * 4 + 2]) < .5) continue; const k = Math.round(G[i * 3] * 400) * 1e4 + Math.round(F[i * 4 + 1] * 400); let l = M.get(k); if (!l) M.set(k, l = { x: G[i * 3], z: F[i * 4 + 1], len: G[i * 3 + 2], front: A[i * 4 + 2] < 0, ph: A[i * 4 + 3], x0: 9, x1: -9, z0: 9, z1: -9, floor: G[i * 3 + 1] }); if (V[i * 3 + 1] < l.floor + l.len * .10) { const x = V[i * 3], z = V[i * 3 + 2]; if (x < l.x0) l.x0 = x; if (x > l.x1) l.x1 = x; if (z < l.z0) l.z0 = z; if (z > l.z1) l.z1 = z; } }
    const out = [...M.values()].filter(l => l.x1 > l.x0).slice(0, 10); for (const l of out) { l.w = clamp((l.x1 - l.x0) / 2, l.len * .05, l.len * .30); l.l = clamp((l.z1 - l.z0) / 2, l.len * .06, l.len * .34); l.cx = (l.x0 + l.x1) / 2; l.cz = (l.z0 + l.z1) / 2; } return this.legs[t.form] = out; }
  shoe(t) { const as = t.as, w = wayOf(t); return t.fxs ??= w.n > 4 || w.stiff ? -1 : /horse|hippus|zebra|donkey|\bass\b/i.test(t.name) ? 7 : t.is === 'hoofed' || t.is === 'pig' || as === 'horse' || as === 'horse1' ? 1 : t.is === 'elephant' || w.heavy ? 3 : as === 'austral' || t.is === 'primate' ? 6 : w.biped || t.is === 'bird' ? 2 : w.sprawl || as === 'frog' || t.is === 'reptile' || t.is === 'amphibian' ? 4 : 0; }
  dust(x, y, z, size, n, a, vx, vz, snow) { const c = this.tint, k = .16 + .40 * c[1], l = .95; for (let i = 0; i < n; i++) { const an = Math.random() * 6.283, s = size * (.4 + .9 * Math.random()); this.put(0, x + Math.cos(an) * size * .25, y + size * .14, z + Math.sin(an) * size * .25, vx + Math.cos(an) * s, .25 * size + Math.random() * size * .9, vz + Math.sin(an) * s, size * (.7 + .6 * Math.random()), .9 + Math.random() * .9 + size * .3, snow ? .93 : mix(c[0], l, k), snow ? .96 : mix(c[1], l * .93, k), snow ? .99 : mix(c[2], l * .84, k), a, y); } }
  splash(x, z, size, n, push, sx, sz) { if (!this.pay(n * .3)) return; const s = this.life.sea, g = Math.sqrt(size); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (.35 + Math.random() * .8) * g * push; this.put(1, x + Math.cos(a) * size * .2, s + .02, z + Math.sin(a) * size * .2, sx + Math.cos(a) * v, (.9 + Math.random() * 1.3) * g * push, sz + Math.sin(a) * v, (.022 + Math.random() * .042) * (.5 + g), .45 + .35 * Math.random() * g, .88, .95, .97, .75, s - .02); } if (push > .8 && size > .4) for (let i = 0; i < 2; i++) this.put(9, x, s + size * .1, z, sx + (Math.random() - .5) * g, .8 * g * push, sz + (Math.random() - .5) * g, size * .5, .7, .92, .96, .97, .34, s); }
  /* one animal close enough to see */
  animal(c, d, dt) {
    const s = c.slot, p = c.p, t = c.tax, L = this.life, mo = c.mo, sea = L.sea, big = p.S * c.young * (c.grow ?? 1), sn = Math.sin(c.ryaw), cs = Math.cos(c.ryaw), x = c.rx, z = c.rz, v = c.rs, geo = s.geometry, fx = c.fxm ||= { n: new Float64Array(10), seen: -9, go: 0, trail: 0, still: 0, wet: null, br: 0, bub: Math.random() }; const fresh = this.e - fx.seen > .3; fx.seen = this.e; const h = L.h(x, z), deep = sea - h, swim = c.medium === 'water', go = v * dt, eff = clamp(v / (.4 + p.S * .5)), vx = sn * v, vz = cs * v; if (go > big + 1) return;
    /* each foot that comes down leaves something behind */
    const legs = p.legs > 0 && !p.fly && !(swim && t.hab !== 'bottom' && t.hab !== 'shallow' && t.hab !== 'amph') ? this.feet(t, geo) : null;
    if (legs && (!swim || c.ry - h < big * .6)) { const S0 = mo.stride, F = S0.foot, sc = s.scale, kind = this.shoe(t), pace = v / (1.5 * Math.sqrt(Math.max(.02, geo.b.H * big))); let done = 0;
      for (let i = 0; i < legs.length; i++) { const l = legs[i], q = Math.floor((c.ph + (F[0] > -50 ? 6.28318 * F[l.front ? l.x > 0 ? 2 : 3 : l.x > 0 ? 0 : 1] : l.ph)) / 6.28318); if (q === fx.n[i]) continue; fx.n[i] = q; if (fresh || done > 2 || !swim && S0.step < .03 || swim && v < .06) continue; done++;
        const lx = l.cx * sc.x, lz = (l.cz + (swim ? 0 : S0.step * l.len)) * sc.z, X = x + lx * cs + lz * sn, Z = z - lx * sn + lz * cs, y = L.h(X, Z), dp = sea - y, r = Math.max(l.w * sc.x, l.l * sc.z), len = l.len * sc.y;
        if (dp > .015) { if (dp < len * .8 && d < 26) { this.ripple(X, Z, r * 1.3, .22 + .5 * Math.sqrt(len), .62 + .3 * eff, 1.6 + len * .5); if (pace > .7) { this.splash(X, Z, len * .5, 2 + Math.round(Math.min(5, pace * 2.4)), Math.min(1.15, .35 + pace * .32), vx * .5, vz * .5); if (len > .3) this.foam(X, Z, r * 1.6, .3, .5 * eff, 1.4); } } else if (dp > .3 && d < 16 && eff > .25 && Math.random() < .3) this.silt(X, y, Z, r * 2.4 + .04, 1, .3); continue; }
        if (d > 32) continue; const what = this.ground(X, Z, y), c3 = this.soil(X, Z), snow = what === 2;
        if (what && kind >= 0 && r * 900 / d > 5) { const e = .2, gx = (L.h(X + e, Z) - L.h(X - e, Z)) / (2 * e), gz = (L.h(X, Z + e) - L.h(X, Z - e)) / (2 * e); this.flat(this.G, X, y + .006, Z, c.ryaw + (l.x > 0 ? .10 : -.10), l.w * sc.x * 1.15, l.l * sc.z * 1.15, kind, gx, gz, what === 1 ? .85 : what === 2 ? .8 : .7, what === 3 ? 22 : 15, snow ? .72 : c3[0] * .92, snow ? .80 : c3[1] * .88, snow ? .92 : c3[2] * .84); }
        /* a walk hardly stirs the ground, a gallop throws it up */ const f = clamp((pace - .75) / 1.4) * this.dry; if (f > .03 && this.pay(1)) { const n = f > .45 && big > .8 ? 2 : 1; this.dust(X, y, Z, Math.min(1.5, len * (.34 + .40 * f)), n, .34 + .46 * f, vx * .22, vz * .22, snow); if (f > .35 && d < 16) for (let j = 0; j < 2; j++) { const a = Math.random() - .5; this.put(1, X, y + .02, Z, -vx * .15 + a, .7 + Math.random() * 1.1 * Math.sqrt(len + .2), -vz * .15 - a, .014 + .03 * Math.random() * Math.min(1.4, len), .55, c3[0] * .8, c3[1] * .8, c3[2] * .8, .8, y); } } } }
    fx.go += go; /* a body that slides leaves a soft track */
    if (!p.legs && !swim && !p.fly && deep < 0 && d < 18 && p.stage === 2 && (fx.trail += go) > big * .11) { fx.trail = 0; const w = this.ground(x, z, h), c3 = this.soil(x, z); if (w) this.flat(this.G, x - sn * big * .3, h + .006, z - cs * big * .3, c.ryaw, big * .035, big * .085, 5, 0, 0, .5, 12, w === 2 ? .72 : c3[0] * .92, w === 2 ? .8 : c3[1] * .88, w === 2 ? .92 : c3[2] * .84); }
    if (deep < .05 || p.stage < 2) { fx.wet = false; return; }
    const bb = geo.boundingBox, top = s.position.y + bb.max.y * s.scale.y - sea, bot = s.position.y + bb.min.y * s.scale.y - sea, L2 = geo.b.L * big, wide = Math.max(.05, Math.min(bb.max.x, geo.b.L * .16) * s.scale.x), inn = bot < 0;
    if (fx.wet !== null && fx.wet !== inn && !fresh && d < 28 && (p.fly || v > .5)) { this.splash(x, z, Math.min(1.6, L2 * .4), 5 + Math.round(Math.min(8, L2 * 3)), .75, vx * .3, vz * .3); this.ripple(x, z, L2 * .15, .35 + L2 * .3, .7, 2.2); } fx.wet = inn;
    if (p.fly) { if (bot < .28 && bot > 0 && v > .3 && d < 24 && (fx.trail += go) > .5 + L2 * .5) { fx.trail = 0; this.ripple(x, z, .04 + wide * .2, .28, .5, 1.5); this.splash(x, z, .10 + L2 * .06, 2, .6, vx * .3, vz * .3); } return; }
    if (swim && top > -.16 && d < 32) { const near = clamp((top + .16) / .2), still = v < .12; /* rings, a bow wave and a foamy tail where a swimmer meets the surface */
      if (still) { if ((fx.still -= dt) < 0) { fx.still = 1.6 + Math.random() * 2; this.ripple(x, z, L2 * .22, .22 + .1 * L2, .30 * near, 2.4); } }
      else if ((fx.trail += go) > .14 + L2 * .20) { fx.trail = 0; const f = clamp(v / 2.2), hx = x + sn * L2 * .22, hz = z + cs * L2 * .22; this.bow(hx, hz, c.ryaw, wide * .7 + .03, .16 + v * .26, near * (.28 + .45 * f), 1.3 + L2 * .25); if (top > .01 && eff > .3) { this.foam(x - sn * L2 * .38, z - cs * L2 * .38, wide * (.9 + .5 * f), .10 + .16 * v, near * (.25 + .5 * f), 1.4 + f); if (f > .5 && d < 20) this.splash(hx, hz, Math.min(1, L2 * .22), 2, .55 + .3 * f, vx * .6, vz * .6); } } }
    if (swim && d < 20) { /* air slips out of a swimmer now and then, more when it works hard. Those that crawl stir the mud */
      if (t.hab !== 'float' && top < -.12 && (fx.bub -= dt * (.10 + .55 * eff * eff)) < 0) { fx.bub = .5 + Math.random(); const hd = geo.b.head, k = hd[2] * s.scale.z, n = 1 + (Math.random() * (1.5 + Math.min(3, L2)) | 0); for (let i = 0; i < n; i++) this.bubble(x + sn * k + (Math.random() - .5) * .08 * L2, s.position.y + hd[1] * s.scale.y + i * .03, z + cs * k + (Math.random() - .5) * .08 * L2, (.012 + .022 * Math.random()) * Math.sqrt(.4 + L2)); }
      if ((t.hab === 'bottom' || t.hab === 'shallow') && s.position.y - h < big * .5 && v > .12 && (fx.go > .30 + L2 * .5)) { fx.go = 0; this.silt(x - sn * L2 * .3, h, z - cs * L2 * .3, .10 + L2 * .22, 1 + (eff > .5 ? 1 : 0), .32 + .34 * eff); } } }
  breath(c, d) { const mo = c.mo, fx = c.fxm, p = c.p, tx = c.tax.tex, s = c.slot, L = this.life; if (!fx || p.stage < 2 || p.fly || c.medium === 'water' || p.S * c.young < .9 || !(tx === 'fur' || tx === 'feather' || ['elephant', 'hoofed', 'mammal', 'pig', 'primate'].includes(c.tax.is)) || d > 24) return; const q = Math.floor(mo.br / 6.28318); if (q === fx.br) return; fx.br = q; if (c.mode === 'eat' || L.temp(c.rx, c.rz) > .3) return; const b = s.geometry.b, sn = Math.sin(c.ryaw), cs = Math.cos(c.ryaw), q3 = (this.q3 ||= new T3.Vector3()).set(0, b.head[1] - .02 * b.L, b.head[2] + .06 * b.L).applyMatrix4(s.matrixWorld), r = Math.min(.5, .10 + .07 * p.S), v = c.rs; for (let i = 0; i < 3; i++) this.put(3, q3.x, q3.y, q3.z, sn * (v + .22 + i * .18) + (Math.random() - .5) * .2, .02, cs * (v + .22 + i * .18) + (Math.random() - .5) * .2, r * (.7 + .3 * i), 1.3 + .3 * i, .97, .985, 1, .60); }
  bubble(x, y, z, size) { const far = Math.max(.1, this.life.sea - y); this.put(7, x, y, z, 0, 0, 0, size, Math.min(9, far / (.45 + 3.2 * Math.sqrt(size)) + .4), .80, .95, .97, .75); }
  silt(x, y, z, size, n, a) { const c = this.soil(x, z), l = [.62, .58, .48]; for (let i = 0; i < n; i++) { const an = Math.random() * 6.283; this.put(8, x + Math.cos(an) * size * .3, y + size * .2, z + Math.sin(an) * size * .3, Math.cos(an) * size * .5, size * .5, Math.sin(an) * size * .5, size * (.8 + .5 * Math.random()), 1.8 + Math.random() * 1.6, mix(c[0], l[0], .35) * .78, mix(c[1], l[1], .35) * .92, mix(c[2], l[2], .35) * .98, a, y); } }
  /* a hunt that ended in a catch: dust, and a little fur or a few feathers drifting off */
  caught(m) { const c = m.body, L = this.life, s = c.slot, x = m.x, z = m.z, h = L.h(x, z), big = clamp(c.p.S * c.young, .2, 3); if (L.sea - h > .3) { this.silt(x, Math.max(h, m.y - big * .3), z, .25 + big * .3, 3, .32); for (let i = 0; i < 7; i++) this.bubble(x + (Math.random() - .5) * big * .5, m.y + (Math.random() - .3) * big * .2, z + (Math.random() - .5) * big * .5, .02 + Math.random() * .035); if (L.sea - m.y < big * .6) this.ripple(x, z, big * .3, .6, .6, 2.4); return; }
    const w = this.ground(x, z, h); this.soil(x, z); this.dust(x, h, z, .25 + big * .32, 5, .22 + .40 * Math.max(.25, this.dry), 0, 0, w === 2); const tx = c.tax.tex, f = tx === 'feather' || tx === 'fur'; if (!f || !s) return; const A = s.material.u.uA.value, B = s.material.u.uB.value, e = tx === 'feather' ? 1 : .6; for (let i = 0; i < (e === 1 ? 12 : 9); i++) { const q = i % 3 ? A : B, a = Math.random() * 6.283, v = .5 + Math.random() * 1.1; this.put(6, x, h + big * .25, z, Math.cos(a) * v, .9 + Math.random() * 1.5, Math.sin(a) * v, (.07 + .07 * Math.random()) * e * Math.sqrt(.4 + big), 3.2 + Math.random() * 2, Math.min(1, Math.pow(q.r, .4545) * 1.05), Math.min(1, Math.pow(q.g, .4545) * 1.05), Math.min(1, Math.pow(q.b, .4545) * 1.05), .85, h); } }
  pay(n) { if (this.purse < n) return false; this.purse -= n; return true; }
  /* places near the camera where waves break on rock, looked up again every second or so */
  shores() { const L = this.life, v = this.v, H = L.H, N = L.N, R = L.R, ax = v.at.x, az = v.at.z, r = clamp(v.dist * 1.3, 8, 20), st = 2 * R / (N - 1), sp = this.spots; sp.length = 0; const add = (x, z, s) => { if (sp.length < 30 && (x - ax) ** 2 + (z - az) ** 2 < r * r && x * x + z * z < R * R * .9) sp.push({ x, z, s }); };
    for (const k of ['rock', 'dark', 'snowrock']) { const q = v.D?.[k]?.src; if (q) for (let i = 0; i < q.n; i++) { const o = i * 16, s = q.m[o + 5], up = q.m[o + 13] - L.sea; if (up < -.05 && up > -.45 * s) add(q.m[o + 12], q.m[o + 14], s * .8); } }
    const i0 = clamp(Math.floor(((ax - r) / R + 1) / 2 * (N - 1)), 1, N - 2), i1 = clamp(Math.ceil(((ax + r) / R + 1) / 2 * (N - 1)), 1, N - 2), j0 = clamp(Math.floor(((az - r) / R + 1) / 2 * (N - 1)), 1, N - 2), j1 = clamp(Math.ceil(((az + r) / R + 1) / 2 * (N - 1)), 1, N - 2); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * N + i, h = H[o] - L.sea; if (h > 0 || h < -.7) continue; const gx = (H[o + 1] - H[o - 1]) / (2 * st), gz = (H[o + N] - H[o - N]) / (2 * st); if (gx * gx + gz * gz > .5 && (i * 7 + j * 13) % 3 === 0) add((i / (N - 1) * 2 - 1) * R, (j / (N - 1) * 2 - 1) * R, .8); } }
  wave(q) { const L = this.life, x = q.x, z = q.z, e = .5, gx = L.h(x + e, z) - L.h(x - e, z), gz = L.h(x, z + e) - L.h(x, z - e), l = Math.hypot(gx, gz) || 1, s = q.s * (.7 + .5 * Math.random()), ox = -gx / l, oz = -gz / l; this.splash(x + ox * .1, z + oz * .1, s * .9, 10, 1.15, ox * .25, oz * .25); for (let i = 0; i < 2; i++) this.put(9, x + (Math.random() - .5) * s * .7, L.sea + .06, z + (Math.random() - .5) * s * .7, ox * .3, 1 + Math.random() * .8, oz * .3, s * .6, 1.1, .94, .97, .98, .55, L.sea); this.foam(x + ox * .25, z + oz * .25, s * .85, .25, .95, 2.8); this.ripple(x, z, s * .4, .45, .3, 2.2); }
  /* the place itself: leaves, seeds, spray, mist and bubbles from the bed */
  place(dt) {
    const L = this.life, v = this.v, e = v.cam.position, near = clamp(v.dist * .9, 5, 18), under = U.uUnder.value > .5, R = L.R * .95; const spot = (r, o) => { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r; o.x = v.at.x + (e.x - v.at.x) * .25 + Math.cos(a) * q; o.z = v.at.z + (e.z - v.at.z) * .25 + Math.sin(a) * q; o.h = L.h(o.x, o.z); return o.x * o.x + o.z * o.z < R * R; }, o = this.o ||= { x: 0, z: 0, h: 0 };
    if ((this.scan -= dt) < 0) { this.scan = 1.3; this.shores(); }
    /* bubbles seep from fixed holes in the bed, in short strings */ if ((this.seepT = (this.seepT || 0) - dt) < 0) { this.seepT = .12; if (this.seep?.n > 0) { this.seep.n--; const q = this.seep; this.bubble(q.x + (Math.random() - .5) * .05, q.h + .03, q.z + (Math.random() - .5) * .05, .014 + Math.random() * .03); } else if (Math.random() < .14 && spot(near * .8, o)) { const x = Math.round(o.x / 2.7) * 2.7 + .4, z = Math.round(o.z / 2.7) * 2.7 - .3, h = L.h(x, z); if (L.sea - h > .7 && Math.sin(x * 12.99 + z * 78.2) > .1) this.seep = { x, z, h, n: 4 + Math.random() * 7 | 0 }; } }
    if (!under) { this.airT += dt * 9; while (this.airT > 1) { this.airT--; if (!spot(near, o) || o.h < L.sea) continue; const b = L.biome(o.x, o.z, o.h);
      if (b === 'forest' || b === 'jungle' || b === 'swamp') { if (Math.random() > .62) continue; /* a leaf lets go of a tree that is really there */ const list = L.fg[L.cell(o.x, o.z)], f = list[Math.random() * list.length | 0]; if (!f || f.type !== 'tree' || f.e < f.max * .15) continue; const k = v.plantFor(f, L.ago); if (k === 'moss' || k === 'scaletree') continue; const q = Math.random(), H = (f.high * 1.25 + .6) * (.7 + .3 * Math.random()), a = Math.random() * 6.283, w = H * (.12 + .24 * Math.random()), y = f.h + H * .82, c = k === 'conifer' ? [.45, .36, .20] : q < .35 ? [.80, .62, .22] : q < .6 ? [.70, .40, .18] : [.48, .60, .24]; this.put(4, f.x + Math.cos(a) * w, y, f.z + Math.sin(a) * w, 0, 0, 0, k === 'conifer' ? .06 : .12 + .08 * Math.random(), Math.min(22, H * .82 / .42 + 7), c[0], c[1], c[2], .95, f.h); }
      else if ((b === 'meadow' || b === 'forest') && L.ago < 360 && L.green > .4) { const fluffy = L.ago < 125 && Math.random() < .3; this.put(5, o.x, o.h + .15 + Math.random() * 1.1, o.z, 0, .06, 0, fluffy ? .085 : .045 + .025 * Math.random(), 7 + Math.random() * 3, fluffy ? 1 : .98, fluffy ? 1 : .90, fluffy ? .96 : .58, fluffy ? .75 : .8, o.h); } } }
    if (!under && this.spots.length && (this.waveT = (this.waveT || 0) - dt) < 0) { this.waveT = .5 + Math.random() * 1.1; const q = this.spots[Math.random() * this.spots.length | 0]; if (this.e > (q.next || 0)) { q.next = this.e + 3; this.wave(q); } }
    /* mist lies in the swamps, and comes over the water in calm spells */ if (!under && v.dist > 2.5 && (this.mistT -= dt) < 0) { this.mistT = 1.5; const calm = smooth01((Math.sin(this.e * .045 + 1.2) - .1) / .6) * (L.dustT ? 0 : 1); for (let i = 0; i < 5; i++) { if (!spot(near * 1.25, o)) continue; const wet = L.sea - o.h, sw = L.biome(o.x, o.z, o.h) === 'swamp'; if (!(sw && wet > -1.4 || wet > .25 && Math.random() < calm)) continue; const s = 3 + Math.random() * 2.4; this.put(2, o.x, Math.max(o.h, L.sea) + s * .16, o.z, 0, 0, 0, s, 13, .86, .91, .92, sw ? .38 : .28); break; } } }
  frame(dt) {
    const L = this.life, v = this.v; if (!L || !this.all) return; dt = Math.min(dt, .1); this.e += dt; const u = this.uni, fade = 1 - smooth01((v.dist - 28) / 12), calm = v.calm ?? this.calm; const M = L.meat;
    if (fade <= 0) { for (const o of this.all) o.visible = false; for (let i = M.length - 1; i >= 0 && !M[i].fxd; i--) M[i].fxd = true; return; }
    this.purse = Math.min(24, (this.purse ?? 24) + dt * (calm ? 14 : 45)); const e = v.cam.position; for (let i = M.length - 1; i >= 0 && !M[i].fxd; i--) { const m = M[i]; m.fxd = true; if (m.body?.dead === 'eaten' && Math.hypot(m.x - e.x, m.y - e.y, m.z - e.z) < 32) this.caught(m); }
    const P = L.pop; for (let i = 0; i < P.length; i++) { const c = P[i], s = c.slot; if (!s || !s.visible || !s.has || !c.mo || c.p.stage < 2 || c.egg > 0) continue; const x = c.rx - e.x, y = c.ry - e.y, z = c.rz - e.z, d = Math.sqrt(x * x + y * y + z * z); if (d > 34) continue; this.animal(c, d, dt); if (!calm) this.breath(c, d); }
    if (!calm) this.place(dt); this.send(this.P); this.send(this.G); this.send(this.W);
    u.uE.value = this.e; u.uFade.value = fade; const H = v.r.domElement.height; u.uPx.value = H / 2 * v.cam.projectionMatrix.elements[5]; u.uTop.value = H * .5; const under = U.uUnder.value, t = this.e; this.mark.visible = this.G.until > t && under < .95; this.deep.visible = this.lowT > t; this.wet.visible = this.W.until > t; this.air.visible = this.highT > t && under < .95;
  }
}
if (typeof module !== 'undefined') module.exports = { EffectsView };
