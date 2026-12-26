/* The look of the ground and of the wind: shader parts for the land, and the painter that tells the ground what it is made of. */
const LAND = {
  /* gusts roll across the whole dish in long uneven fronts, so grass, ferns and trees all answer the same wind */
  wind: `uniform float uGust,uNear;
float gust(vec2 p){if(uNear<.01)return .3*uGust;float s=dot(p,vec2(.24,.15))-uT*1.25+1.8*sin(dot(p,vec2(-.10,.17))+uT*.13);return mix(.3,smoothstep(-.4,1.,sin(s)),min(1.,uNear*4.))*uGust;}`,
  /* wide drier and greener stretches, worked out once for each point of the ground: dryness, light, large blotches, dark tufts.
     The lawn uses the same ones, so it melts into the ground where it ends */
  country: 'vec3 country(vec4 q){return mix(vec3(.84,.91,.74),vec3(1.17,1.02,.82),q.x)*(.88+.24*q.y);}',
  stretch(L, x, z) { const f = (s, o) => clamp(.5 + .5 * L.noise(x * s + o, z * s - o)), s = (v, a, b) => smooth01((v - a) / (b - a)), b = f(.15, 9); return [s(f(.055, 3.3) * .6 + b * .4, .34, .70), b, f(.16, 40) * .6 + f(.47, 70) * .4, f(.75, 11)]; },
  /* nx is noise without the tiny steps of a filtered picture, for bumps. ce2 is a flat pattern of cells: nearest, second nearest, a number for each cell */
  noise: `float nx(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);ivec2 p=ivec2(i.xy+vec2(37.,17.)*i.z);vec2 g=mix(mix(texelFetch(uNz,p&255,0).yx,texelFetch(uNz,(p+ivec2(1,0))&255,0).yx,f.x),mix(texelFetch(uNz,(p+ivec2(0,1))&255,0).yx,texelFetch(uNz,(p+1)&255,0).yx,f.x),f.y);return mix(g.x,g.y,f.z);}
vec3 ce2(vec2 p){vec2 i=floor(p),f=p-i;vec3 r=vec3(9.,9.,0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec4 h=texelFetch(uNz,ivec2(i+g)&255,0);float d=length(g+h.zw*.8+.1-f);if(d<r.x){r.y=r.x;r.x=d;r.z=h.x;}else if(d<r.y)r.y=d;}return r;}
/* fallen leaves lying over each other, three layers: how much leaf, its colour, its height */
vec3 fallen(vec2 p){vec3 r=vec3(0.);for(int k=0;k<3;k++){vec2 q=k==0?p:k==1?vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8)*1.13+5.3:vec2(p.x*.28+p.y*.96,p.y*.28-p.x*.96)*.91+11.7,i=floor(q),f=q-i-.5;vec4 h=texelFetch(uNz,(ivec2(i)+k*61)&255,0);vec2 a=normalize(h.zw-.497);f+=(h.xy-.5)*.3;f=vec2(f.x*a.x+f.y*a.y,f.y*a.x-f.x*a.y);float m=smoothstep(0.,.07,.19*(1.-6.5*f.x*f.x)-abs(f.y))*step(.2,h.x);r=mix(r,vec3(1.,h.y*(.8+.4*smoothstep(0.,.04,abs(f.y))),float(k)*.4+.2),m);}return r;}`,
  /* vM4: turf, fallen leaves, mud, sand. vW: running water. vK: lava above 0, cold below 0 */
  ground: R => `float gH=0.,wetR=0.,rivr=0.,snowy=0.,dist0=length(vViewPosition);if(length(vG.xz)>${(R * .985).toFixed(2)})discard;
 float nr=1.-smoothstep(3.,16.,dist0),md=1.-smoothstep(18.,60.,dist0),up0=vG.y-uSea,big=vN.z,gn=ns(vG*1.7)*.45+ns(vG*5.3)*.32+ns(vG*17.)*.23,g2=nr>0.?ns(vG*41.)*.6+ns(vG*97.)*.4:.5,gr=(gn-.5)*.9+(big-.5)*.5,low=nx(vG*1.1);
 /* bumps finer than a few pixels turn into square specks, so they fade by how much ground one pixel covers */ float px=length(fwidth(vG)),fin=1.-smoothstep(.008,.034,px),mid=1.-smoothstep(.04,.16,px);
 vec3 base=diffuseColor.rgb,land=country(vN);float cold=smoothstep(.55,.9,-vK),dark=1.-smoothstep(.035,.11,base.r);
 /* sand along the water, and edges that follow the grain of the ground instead of a soft smear */
 float beach=smoothstep(.62,.24,up0+gr*.4)*smoothstep(-.9,-.3,up0)*(1.-vM4.z)*(1.-cold)*(1.-dark*.8);base=mix(base,vec3(.70,.53,.32),beach*.85);
 vec4 M=smoothstep(.22,.78,vM4+gr*.6);M.xy*=1.-beach;M.w=max(M.w,beach);
 vec3 c=base*(.62+.76*gn)*mix(vec3(.90,.96,1.02),vec3(1.09,1.02,.92),smoothstep(.3,.7,big))*mix(vec3(1.),land,.35);
 gH=low*.12*mid+(fin>0.?nx(vG*6.5)*.045*fin:0.)+g2*.010*nr*fin;
 /* pebbles and grit up close */ if(nr>0.){float pb=smoothstep(.70,.80,ns(vG*11.))*(1.-M.x)*(1.-M.w*.75)*nr;c=mix(c,(c*.9+vec3(.045,.042,.038)*(1.-.75*dark))*(.75+.6*g2),pb*.5);gH+=pb*.012;c*=1.+(g2-.5)*.5*nr;}
 /* wet ground of a swamp: slick in the hollows, cracked where it has dried */
 if(M.z>.01){float dr=smoothstep(.40,.62,low*.7+gn*.3+up0*.10-.04)*smoothstep(-.05,.12,up0);vec3 mud=mix(vec3(.075,.058,.034),vec3(.215,.165,.10),dr*.7+gn*.4)*(.8+.4*gn);mud=mix(mud,vec3(.085,.115,.035),smoothstep(.5,.72,big+gr*.3)*.6);
  float fl=md*smoothstep(.74,.92,vUp)*smoothstep(.40,.62,vN.w*.55+gn*.45)*(1.-M.x*.75);if(fl>0.){vec3 e=ce2(vG.xz*2.7+low*.9);float ck=(1.-smoothstep(.0,.05+.09*gn,e.y-e.x))*dr*fl;mud*=(1.-.50*ck)*(.9+.2*e.z);gH+=M.z*(smoothstep(0.,.3,e.y-e.x)*.030*dr-ck*.02)*fl;}
  c=mix(c,mud,M.z*.9);wetR=M.z*(1.-dr)*.85*step(0.,up0);}
 /* turf: tufts with dark roots, dry stretches and cool damp ones, brightened where a gust lays it over */
 if(M.x>.01){float tf=ns(vec3(vG.x*9.,vG.y*3.,vG.z*9.)),bl=nr>0.?ns(vec3(vG.x*46.+tf*3.,vG.y*9.,vG.z*46.)):.5;vec3 turf=base*land*mix(1.,.48+.62*tf+.40*bl,mix(.5,1.,nr))*(.78+.44*gn);turf=mix(turf,turf*vec3(.74,.84,.70),smoothstep(.50,.62,vN.w*.65+gn*.35)*.75);turf*=1.+.16*vGu*(1.-nr*.5);c=mix(c,turf,M.x*mix(.95,.62,M.z));gH+=tf*.05*nr*M.x;}
 /* fallen leaves under the trees */
 float lf=M.y*smoothstep(.40,.60,ns(vG*.8+5.)*.62+gn*.38)*smoothstep(.62,.82,vUp);if(lf>.01){vec3 le=vec3(.135,.088,.042)*(.6+.8*gn);if(nr>0.){vec3 e=fallen(vG.xz*9.);le=mix(le,mix(le*.55,mix(vec3(.12,.066,.030),vec3(.33,.20,.075),e.y*e.y)*(.75+.5*g2),e.x),nr);gH+=lf*nr*e.x*(.006+.012*e.z);}c=mix(c,le,lf*.72);}
 /* wind ripples on sand, long ones on the dunes and fine ones up close */
 if(M.w>.01&&up0>0.){float wv=nx(vG*.42)*5.5+nx(vG*1.5)*1.1,wa=sin(vG.x*2.2+vG.z*1.2+wv),wb=nr>0.?sin(vG.x*15.+vG.z*8.3+wv*4.):0.,dn=M.w*smoothstep(.25,.7,up0);wb=(1.-abs(wb))*2.-.7;c*=1.+dn*(.05*wa*md+.075*wb*nr);c=mix(c,c*vec3(1.08,.93,.78),dn*smoothstep(.45,.7,big)*.6);gH+=dn*(.045*wa*md*mid+.011*wb*nr*fin);}
 /* cliffs show their layers: thick beds, thin ledges, and cracks that run down */
 float steep=(1.-smoothstep(.56,.80,vUp+(gn-.5)*.22))*step(-1.,up0);if(steep>.01){float wy=vG.y+nx(vG*.26)*1.5+gn*.14,l1=smoothstep(.3,.7,ns(vec3(5.3,wy*1.35,2.7))),l2=smoothstep(.34,.56,ns(vec3(9.1,wy*5.6,4.4))),ck=(1.-smoothstep(0.,.10,abs(ns(vec3(vG.x*2.6+l1*.5,vG.y*.22+floor(wy*1.35)*7.,vG.z*2.6))-.5)))*smoothstep(.42,.58,gn+(l2-.5)*.2);
  vec3 rk=mix(vec3(.125,.108,.092),vec3(.33,.285,.235),l1);rk=mix(rk,mix(vec3(.33,.15,.068),vec3(.62,.40,.215),l1),M.w*(1.-beach));rk=mix(rk,mix(vec3(.13,.14,.155),vec3(.30,.31,.325),l1),cold);rk*=mix(1.,.34,dark);rk*=(.52+.36*mix(.5,l2,mid)+.5*gn)*(1.-.20*ck*md);rk=mix(rk,base*land*(.5+.7*gn),M.x*smoothstep(.5,.75,gn+l2*.2-.1)*.8);c=mix(c,rk,steep*.92);gH+=steep*(l1*.11*mid+(l2*.055-ck*.03)*fin);wetR*=1.-steep;}
 /* the beach darkens where the last wave reached and keeps a line of dry weed above it. The sea bed has ripples and darker weedy patches */
 float edge=up0+.06*sin(uT*.6+vG.x*.25+vG.z*.2),wet=smoothstep(.40,.06,edge)*step(-.2,up0);c*=mix(vec3(1.),vec3(.55,.52,.50),wet);wetR=max(wetR,wet*(1.-steep));c=mix(c,vec3(.13,.10,.055),smoothstep(.07,.0,abs(edge-.46-gr*.35))*smoothstep(.42,.6,gn)*.6*beach);
 if(up0<0.){float w2=sin(vG.x*3.1+vG.z*4.7+nx(vG*.8)*6.);gH+=.03*w2*smoothstep(.0,.6,-up0)*(1.-steep);c*=1.+.07*w2;float wd=smoothstep(.52,.66,ns(vG*.33+20.)*.6+gn*.4)*smoothstep(.5,2.,-up0);c=mix(c,vec3(.085,.115,.052)*(.6+.9*gn),wd*.62);}
 /* streams: a damp stony bank, then moving water */
 rivr=smoothstep(.24,.36,vW+gr*.22)*smoothstep(.0,.25,up0)*(1.-steep*.6);c*=1.-.45*smoothstep(.05,.24,vW+gr*.2)*(1.-rivr)*step(0.,up0);if(rivr>.01){float rp=nx(vec3(vG.x*3.4+uT*.25,vG.z*3.4,uT*.7))*.6+nx(vec3(vG.xz*8.-uT*.3,uT))*.4;vec3 wc=mix(vec3(.085,.15,.13),vec3(.028,.085,.095),smoothstep(.36,.85,vW))*(.75+.5*rp);wc=mix(wc,vec3(.62,.70,.70),smoothstep(.70,.90,rp*.8+(1.-vUp)*1.5)*.5);c=mix(c,wc,rivr);gH=mix(gH,rp*.035*md,rivr);wetR=mix(wetR,1.,rivr);}
 /* snow lies on what is flat, breaks up over the rocks, and is blue in its hollows */
 float snow=smoothstep(.0,.35,uIce-.12+up0*.02+gn*.2-.12)*step(.03,uIce)*step(0.,up0)*max(smoothstep(.25,.6,-vK+(gn-.5)*.5),smoothstep(.75,.95,uIce)),pale=smoothstep(.62,.90,-vK)*step(0.,up0),lie=smoothstep(.38,.54,max(snow,pale)*(1.-steep*.80)+gr*.34);
 if(lie>.01){float dw=nx(vec3(vG.x*.9,vG.y,vG.z*2.6)+low);c=mix(c,mix(vec3(.40,.51,.68),vec3(.74,.79,.85),smoothstep(.25,.66,low*.6+dw*.4))*(.9+.16*gn),lie);gH=mix(gH,low*.13+dw*.07*md+g2*.004*nr,lie);wetR*=1.-lie;}snowy=lie;
 /* slow cloud shadows */ c*=mix(1.,.74+.26*smoothstep(.62,.38,vCl),(1.-uNight)*.8*step(-2.,up0)); diffuseColor.rgb=c;`,
  glow: `roughnessFactor=mix(mix(roughnessFactor,.34,wetR*.8),.10,rivr); if(rivr>.01)totalEmissiveRadiance+=mix(uHaze,vec3(.30,.50,.70),.55)*(.03+.38*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.))*rivr*(1.-uNight*.85); if(snowy>.5&&dist0<14.){float gl=hh(floor(vG*vec3(90.,60.,90.)));totalEmissiveRadiance+=vec3(.6,.7,.8)*smoothstep(.996,1.,gl)*pow(ns(vG*3.+normalize(vViewPosition)*6.),3.)*2.*(1.-uNight*.7)*nr;} if(vG.y<uSea)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.2,1.05)*caus(vG.xz+vG.y*.35,uT)*exp(-(uSea-vG.y)*.28)*(1.-uNight)*1.5; if(vK>.5){float lv=ns(vec3(vG.xz*1.3,uT*.25))*.7+ns(vec3(vG.xz*4.,uT*.5))*.3;vec3 hot=mix(vec3(1.,.16,.02),vec3(1.,.72,.2),smoothstep(.45,.75,lv));totalEmissiveRadiance+=hot*smoothstep(.3,.6,lv)*min(1.,(vK-.5)*4.)*.95;}`,

  /* colour, then turf, fallen leaves, mud and sand, for each kind of place */
  PLACES: { abyss: ['#3b3a4a', 0, 0, .2, .1], sea: ['#a99471', 0, 0, 0, .6], reef: ['#dfc193', 0, 0, 0, .8], kelp: ['#7a7a56', 0, 0, 0, .3], vent: ['#6a4a42', 0, 0, 0, 0], swamp: ['#575634', .55, .1, 1, 0], ice: ['#8ba0aa', 0, 0, 0, 0], shore: ['#dcbd8b', 0, 0, 0, .8], ash: ['#3b3331', 0, 0, 0, 0], forest: ['#5a6c3a', .85, 1, 0, 0], meadow: ['#6c8341', 1, 0, 0, 0], jungle: ['#526a38', .95, .6, 0, 0], desert: ['#cf9f66', 0, 0, 0, 1], tundra: ['#77766a', .1, 0, 0, 0], peak: ['#8a7f78', 0, 0, 0, 0], lava: ['#2c2322', 0, 0, 0, 0] },
  /* Each frame does one strip: first what stands in each cell of the map, then a wide smooth blend of it, then the points of the ground.
     Every value slides to its new one, so the land greens and freezes gradually. */
  C: 10,
  paint(v, all) {
    const L = v.life, n = L.N, N = v.N, C = LAND.C, P = LAND.lut ||= (() => { const o = {}; for (const k in LAND.PLACES) { const [c, ...m] = LAND.PLACES[k], q = new T3.Color(c).convertSRGBToLinear(); o[k] = [q.r, q.g, q.b, ...m, COLD[k] || 0]; } return o; })(), bare = LAND.bare ||= new T3.Color('#94765a').convertSRGBToLinear();
    if (v.cellN !== n) { v.cellN = n; v.cellA = new Float32Array(n * n * C); v.cellB = new Float32Array(n * n * C); } const A = v.cellA, B = v.cellB, s = v.pq = all ? 0 : ((v.pq || 0) + 1) % 160, r0 = all ? 0 : Math.floor(n * s / 160), r1 = all ? n : Math.floor(n * (s + 1) / 160), sp = 2 * L.R / (n - 1), gr = L.green, R2 = (L.R + 3) ** 2;
    for (let j = r0; j < r1; j++) for (let i = 0; i < n; i++) {
      const id = j * n + i, x = i * sp - L.R, z = j * sp - L.R; if (x * x + z * z > R2) continue; const h = L.H[id], b = L.biome(x, z, h), p = P[b], o = id * C, dry = h > L.sea, g = p[3] > 0 && dry ? .9 * (1 - gr) : 0;
      A[o] = p[0] + (bare.r - p[0]) * g; A[o + 1] = p[1] + (bare.g - p[1]) * g; A[o + 2] = p[2] + (bare.b - p[2]) * g; A[o + 3] = dry ? p[3] * Math.min(1, gr * 1.4) : 0; A[o + 4] = p[4] * clamp((gr - .3) * 1.6); A[o + 5] = p[5]; A[o + 6] = p[6]; A[o + 7] = p[7]; A[o + 8] = L.WET && dry ? clamp((L.WET[id] - .2) * 2.2) : 0; A[o + 9] = L.LV[id]; }
    const W = LAND.W ||= [.09, .24, .34, .24, .09], T = LAND.T ||= new Float32Array(C); /* one row at a time: down the columns, then along */
    const row = LAND.row && LAND.row.length === n * C ? LAND.row : LAND.row = new Float32Array(n * C);
    for (let j = r0; j < r1; j++) {
      row.fill(0); for (let q = -2; q <= 2; q++) { const o = clamp(j + q, 0, n - 1) * n * C, w = W[q + 2]; for (let k = 0; k < row.length; k++) row[k] += A[o + k] * w; }
      for (let i = 0; i < n; i++) { const o = (j * n + i) * C, a = Math.max(0, i - 2) * C, b = Math.max(0, i - 1) * C, c = i * C, d = Math.min(n - 1, i + 1) * C, e = Math.min(n - 1, i + 2) * C; for (let k = 0; k < 8; k++) B[o + k] = (row[a + k] + row[e + k]) * .09 + (row[b + k] + row[d + k]) * .24 + row[c + k] * .34; /* water and lava keep a narrower blend */ B[o + 8] = (row[b + 8] + row[d + 8]) * .3 + row[c + 8] * .7; B[o + 9] = A[o + 9]; } }
    const g = v.ground.attributes, Y = g.position.array, K = g.color.array, M = g.aM.array, Q = g.aK.array, F = g.aW.array, S = g.aN.array, v0 = r0 * 2, v1 = Math.min(N, r1 * 2), q = all ? 1 : .5, vs = 2 * L.R / (N - 1);
    for (let j = v0; j < v1; j++) for (let i = 0; i < N; i++) {
      const id = j * N + i, x = i * vs - L.R, z = j * vs - L.R; if (x * x + z * z > R2) continue; /* borders wander a little, so no line of the map shows */
      const u = clamp((x + .55 * Math.sin(z * 1.31 + 1.7 * Math.sin(x * .57)) + .3 * Math.sin(x * 2.3 - z * 1.9) + L.R) / sp, 1, n - 2), w = clamp((z + .55 * Math.sin(x * 1.17 + 1.9 * Math.sin(z * .63)) + .3 * Math.sin(z * 2.7 + x * 1.6) + L.R) / sp, 1, n - 2), a = Math.round(u), b = Math.round(w), fx = u - a, fz = w - b, o = (b * n + a) * C, x0 = .5 * (.5 - fx) ** 2, x1 = .75 - fx * fx, x2 = .5 * (.5 + fx) ** 2, z0 = .5 * (.5 - fz) ** 2, z1 = .75 - fz * fz, z2 = .5 * (.5 + fz) ** 2, nC = n * C;
      for (let k = 0; k < C; k++) T[k] = (B[o - nC - C + k] * x0 + B[o - nC + k] * x1 + B[o - nC + C + k] * x2) * z0 + (B[o - C + k] * x0 + B[o + k] * x1 + B[o + C + k] * x2) * z1 + (B[o + nC - C + k] * x0 + B[o + nC + k] * x1 + B[o + nC + C + k] * x2) * z2;
      const c = id * 3, m = id * 4; if (all) { const e = LAND.stretch(L, x, z); for (let k = 0; k < 4; k++) S[m + k] = e[k] * 255; } for (let k = 0; k < 3; k++) K[c + k] += (T[k] - K[c + k]) * q; for (let k = 0; k < 4; k++) M[m + k] += (T[3 + k] * 255 - M[m + k]) * q; F[id] += (T[8] - F[id]) * q; const dry = Y[c + 1] > L.sea; Q[id] = dry ? T[9] > .12 ? T[9] * 1.5 : -T[7] : 0; }
    for (const [k, m] of LAND.up ||= [['color', 3], ['aM', 4], ['aK', 1], ['aW', 1]]) { if (!all) { const r = g[k].updateRange; r.offset = v0 * N * m; r.count = (v1 - v0) * N * m; } g[k].needsUpdate = true; }
  },

  leafy: new Set(['broadleaf', 'mangrove', 'shrub']),
  /* stone up close: grain, thin beds, lichen on top, and earth where it meets the ground */
  stone: `float q1=ns(vP0*7.+vI*40.),q2=ns(vP0*23.),q3=ns(vP0*71.),bd=ns(vec3(vI*30.,vP0.y*15.+q1*2.,3.)),up1=(vec4(normalize(vNormal),0.)*viewMatrix).y;diffuseColor.rgb*=mix(vec3(.80,.86,.94),vec3(1.16,1.04,.90),vI)*(.62+.34*q1+.26*q2+.22*q3)*(.86+.24*smoothstep(.3,.6,bd));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.22,.095)*(.6+.8*q3),smoothstep(.54,.66,q1*.6+q2*.4+(up1-.6)*.12)*.55*step(uSea,vWY)*step(.12,diffuseColor.r)*step(diffuseColor.r,.6));`,
  stoneBump: 'normal=bumped(normal,-vViewPosition,(nx(vP0*7.+vI*40.)*.05+nx(vP0*19.)*.022+ns(vP0*71.)*.004)*(1.-smoothstep(14.,40.,length(vViewPosition))));',

  /* a boulder: a ball with softly cut faces, wide at the foot so that it rises out of the ground */
  boulder: s => { const r = i => { const v = Math.sin((i + s * 17.3) * 127.1) * 43758.5453; return v - Math.floor(v); }, F = Array.from({ length: 9 }, (_, i) => { const y = r(i) * 1.5 - .45, a = i * 2.39996 + r(i + 20), q = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * q, y, Math.sin(a) * q, .66 + .34 * r(i + 40)]; }); return (x, y, z) => { let t = .4; for (const [a, b, c, d] of F) { const k = (a * x + b * y + c * z) / d; if (k > 0) t += k ** 13; } return t ** (-1 / 13) * (1 + .035 * Math.sin(x * 9 + s) * Math.sin(z * 8 + y * 7)) * (y < 0 ? 1 + .12 * Math.min(1, -y * 3) : 1); }; }
};
