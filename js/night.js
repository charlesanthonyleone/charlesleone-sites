/* Living night scene: fixed WebGL backdrop — starry sky, Milky Way, moon, rippling water, seasonal layer. */
(() => {
  const CFG = window.SITE_CONFIG || {};
  // One value switches the seasonal layer: winter | holiday | spring | summer | fall
  //   drift: 0 none, 1 snow, 2 blossom petals, 3 fireflies, 4 falling leaves
  //   multi: 1 = multicoloured holiday bulbs
  const SEASONS = {
    winter:  { drift: 1, amount: 1.0, lights: 1.0,  multi: 0, glow: [1.0, .72, .38], horizon: [0, 0, 0] },
    holiday: { drift: 1, amount: 1.0, lights: 1.15, multi: 1, glow: [1.0, .70, .36], horizon: [0, 0, 0] },
    spring:  { drift: 2, amount: .9,  lights: .45,  multi: 0, glow: [1.0, .80, .66], horizon: [.05, .02, .05] },
    summer:  { drift: 3, amount: 1.0, lights: .7,   multi: 0, glow: [1.0, .80, .45], horizon: [.0, .02, .05] },
    fall:    { drift: 4, amount: .9,  lights: .8,   multi: 0, glow: [1.0, .60, .26], horizon: [.05, .025, .0] },
  };
  const season = SEASONS[CFG.season] || SEASONS.winter;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c = document.createElement('canvas');
  c.className = 'night'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const gl = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { document.documentElement.classList.add('no-webgl'); return; }

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform float uCam; uniform vec3 uGlow; uniform float uDrift; uniform float uAmount; uniform float uLights; uniform float uMulti; uniform vec3 uHorizon;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 moonAt(float asp){return vec2((mix(.80,.76,step(1.,asp))-.5)*asp, mix(.36,.30,step(1.,asp)));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
// star layer: grid cells, one star each, twinkle
vec3 stars(vec2 uv,float scale,float thr,float t,float seed){
  vec2 g=uv*scale;vec2 id=floor(g),f=fract(g)-.5;
  float h=hash(id+seed); if(h<thr) return vec3(0.);
  vec2 off=vec2(hash(id+seed+3.1),hash(id+seed+7.7))-.5; off*=.7;
  float d=length(f-off);
  float mag=pow((h-thr)/(1.-thr),3.);
  float tw=.65+.35*sin(t*(1.2+hash(id+seed+1.3)*2.5)+h*40.);
  float s=smoothstep(.10+.12*mag,0.,d)*(.25+1.6*mag);
  // tiny cross sparkle on bright stars
  s+=mag*mag*.25*(smoothstep(.5,0.,abs(f.x-off.x))*smoothstep(.08,0.,abs(f.y-off.y))+smoothstep(.5,0.,abs(f.y-off.y))*smoothstep(.08,0.,abs(f.x-off.x)));
  vec3 tint=mix(vec3(.75,.82,1.),vec3(1.,.9,.72),hash(id+seed+5.5));
  return tint*s*tw;
}
vec3 skyBase(vec2 p,float t,float asp,float moonK){
  // p: x aspect-corrected, y up from horizon (0 at horizon)
  float h=clamp(p.y,0.,1.5);
  vec3 zenith=vec3(.012,.018,.045), low=vec3(.05,.07,.13);
  vec3 col=mix(low,zenith,smoothstep(0.,.9,h));
  // horizon airglow (+ seasonal tint)
  col+=(vec3(.06,.055,.07)+uHorizon)*exp(-h*7.);
  // Milky Way band, diagonal
  vec2 q=mat2(.8,-.6,.6,.8)*p;
  float band=exp(-pow(q.y*2.6,2.));
  float n=fbm(q*2.2+vec2(t*.004,0.));
  float n2=fbm(q*5.5+3.1);
  float dust=fbm(q*3.1+vec2(7.3,1.1));
  vec3 mw=mix(vec3(.22,.24,.38),vec3(.42,.36,.40),n2);
  col+=mw*band*(.25+.9*n)*smoothstep(.25,.7,n+.15);
  col-=vec3(.05,.05,.06)*band*smoothstep(.45,.75,dust); // dark dust lanes
  col+=vec3(.9,.9,1.)*band*pow(n2,3.)*.25;
  // moon
  vec2 m=p-moonAt(asp);
  float md=length(m);
  float disc=smoothstep(.062,.058,md);
  float craters=fbm(m*40.+2.)*0.35+fbm(m*90.)*0.15;
  vec3 moon=vec3(.95,.93,.86)*(1.-craters*.5);
  // limb shading
  moon*=.8+.2*smoothstep(.062,.02,md);
  col=mix(col,moon,disc*moonK);
  col+=vec3(.55,.58,.7)*exp(-md*9.)*.28*moonK;
  col+=vec3(.8,.82,.9)*exp(-md*40.)*.35*moonK;
  return col;
}
vec3 skyStars(vec2 p,float t){
  vec3 col=vec3(0.);
  col+=stars(p+vec2(t*.0015,0.),38.,.90,t,1.);
  col+=stars(p+vec2(t*.003,0.),20.,.86,t,2.);
  col+=stars(p+vec2(t*.006,0.),10.,.80,t,3.);
  return col;
}
vec3 sky(vec2 p,float t,float asp){return skyBase(p,t,asp,1.)+skyStars(p,t);}
// shooting stars
vec3 shoot(vec2 p,float t){
  vec3 col=vec3(0.);
  for(int i=0;i<2;i++){
    float fi=float(i);
    float period=9.+fi*5.;
    float k=floor(t/period+fi*.37);
    float lt=fract(t/period+fi*.37)*period; // 0..period
    float dur=1.1;
    if(lt<dur){
      float pr=lt/dur;
      vec2 start=vec2(hash(vec2(k,fi))*1.4-.4, .55+hash(vec2(k,fi+9.))*.5);
      vec2 dir=normalize(vec2(.9,-.45-hash(vec2(k,fi+4.))*.3));
      vec2 head=start+dir*pr*1.3;
      vec2 d=p-head;
      float along=dot(d,-dir); float perp=length(d+dir*along);
      float tail=smoothstep(0.,.02,along)*exp(-along*9.)*step(along,0.+.35);
      float line=exp(-perp*perp*9000.);
      float fade=smoothstep(0.,.15,pr)*smoothstep(1.,.7,pr);
      col+=vec3(.9,.95,1.)*line*tail*fade*1.4;
    }
  }
  return col;
}
float waveH(vec2 q,float t){
  // q: x across, z distance (larger = farther)
  float h=0.;
  h+=sin(q.x*3.1+q.y*1.7+t*.9)*.5;
  h+=sin(q.x*-2.3+q.y*4.1-t*1.2)*.3;
  h+=sin(q.x*7.7+q.y*5.3+t*1.7)*.12;
  h+=noise(q*3.+vec2(t*.15,-t*.1))*.5;
  h+=noise(q*9.+vec2(-t*.3,t*.2))*.18;
  return h;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  float asp=uRes.x/uRes.y;
  // camera: 0 = looking at sky (horizon low), 1 = looking down at water (horizon high)
  float hor=mix(.30,.66,uCam);
  vec2 p=vec2((uv.x-.5)*asp, uv.y-hor);
  float t=uTime;
  vec3 col;
  if(p.y>=0.){
    col=sky(p,t,asp);
    col+=shoot(p,t);
  } else {
    // water: perspective
    float d=-p.y;                      // depth below horizon on screen
    float z=1./(d+.02);                // distance
    vec2 q=vec2(p.x*z*.35, z*.12);
    float e=.01*z*.12+.002;
    float hx=waveH(q+vec2(e,0.),t)-waveH(q-vec2(e,0.),t);
    float hz=waveH(q+vec2(0.,e),t)-waveH(q-vec2(0.,e),t);
    // reflection sample: mirror y, distorted by waves, stronger distortion far away shimmer
    float persp=clamp(z*.06,0.,1.);
    vec2 rp=vec2(p.x + hx*.05*(.4+persp), d*.92 + hz*.10*(.3+persp));
    vec3 refl=skyBase(rp,t,asp,.12);
    // a few soft, vertically stretched star glints, blurred by the ripples
    vec2 sp=vec2(p.x + hx*.08, d*1.6 + hz*.25);
    refl+=skyStars(sp,t*.3)*.10*smoothstep(0.,.25,d);
    // moon glitter path: broken horizontal glints in a column under the moon, widening toward the viewer
    vec2 mpos=vec2(moonAt(asp).x,0.);
    float widen=.03+d*.26;
    float mx=p.x + hx*.05;
    float path=exp(-pow((mx-mpos.x)/widen,2.));
    // shimmer: soft, elongated glints; wave phase stretched along distance so strokes run horizontally
    float zc=1./(d+.03);
    float rip=sin(d*95. - t*1.3 + mx*4. + hx*6.)*.55 + sin(d*41. + t*.6 - mx*7.)*.45;
    float stroke=noise(vec2(mx*14.+hz*2., d*26. - t*.35));
    float glit=smoothstep(.1,.95,rip)*smoothstep(.3,.75,stroke);
    float calm=.4+.6*smoothstep(1.,.15,d);
    refl+=vec3(1.,.94,.78)*path*glit*1.1*calm*smoothstep(0.,.03,d);
    refl+=vec3(.75,.72,.64)*path*.08;
    vec3 water=vec3(.008,.014,.03);
    float fres=pow(1.-clamp(d*1.6,0.,1.),1.5); // more reflective near horizon
    col=mix(water,refl*(.55+.35*fres), .45+.5*fres);
    // subtle wave shading
    col*=1.+hz*.12;
    // horizon line haze
    col+=vec3(.05,.06,.09)*exp(-d*30.);
  }
  // ---- seasonal layer: winter = snow + warm string lights along a pier ----
  if(uDrift>.5 && uAmount>0.){
    vec3 sn=vec3(0.);
    bool fire=uDrift>2.5&&uDrift<3.5;
    bool petal=uDrift>1.5&&uDrift<2.5;
    bool leaf=uDrift>3.5;
    for(int L=0;L<3;L++){
      float fl=float(L);
      float sc=fire?7.+fl*5.:(leaf?6.+fl*4.:(petal?6.+fl*4.:14.+fl*16.));
      float sp=fire?-.006-fl*.004:(leaf?.035+fl*.03:(petal?.03+fl*.025:.022+fl*.028));
      vec2 su=vec2(uv.x*asp,uv.y);
      su.y+=t*sp;
      float sway=(leaf?.09:(petal?.06:.03))*(1.+fl*.5);
      su.x+=sin(t*.3+fl*2.+uv.y*3.)*.03*(1.+fl*.5)+t*.004+sin(t*.7+su.y*4.+fl)*sway*.5;
      vec2 g=su*sc; vec2 id=floor(g), f=fract(g)-.5;
      float h=hash(id+fl*11.);
      float thr=(fire||petal||leaf)?.84:.70;
      if(h>thr){
        vec2 off=vec2(hash(id+fl+2.),hash(id+fl+5.))-.5; off*=.6;
        vec2 dd=(f-off);
        float ang=t*(.4+hash(id+3.)*0.8)+h*20.;
        float ca=cos(ang),sa=sin(ang);
        vec2 rd=vec2(ca*dd.x-sa*dd.y,sa*dd.x+ca*dd.y);
        float r=.05+fl*.05;
        if(fire){
          float pulse=pow(.5+.5*sin(t*(.8+hash(id+9.)*1.2)+h*30.),3.);
          float core=smoothstep(.05,0.,length(dd));
          float halo=exp(-dot(dd,dd)*180.);
          sn+=vec3(1.,.86,.42)*(core*1.2+halo*.5)*pulse*(.5+fl*.25);
        } else if(petal||leaf){
          // flat oval, tumbling: squash along one axis with time
          float tum=.35+.65*abs(sin(t*.9+h*25.));
          vec2 e=vec2(rd.x/(r*1.9), rd.y/(r*.9*tum+(leaf?r*.4:0.)));
          float m=smoothstep(1.,.35,length(e));
          m*=.75+.25*sin(rd.x*40.+rd.y*20.);
          vec3 pc=petal?mix(vec3(1.,.72,.82),vec3(1.,.88,.92),hash(id+4.)):mix(vec3(.85,.36,.10),vec3(.95,.66,.20),hash(id+4.));
          if(leaf&&hash(id+6.)>.6) pc=vec3(.62,.16,.08);
          sn+=pc*m*(.45+fl*.25);
        } else {
          float m=smoothstep(r,r*.2,length(dd));
          sn+=vec3(.92,.95,1.)*m*(.30+fl*.30);
        }
      }
    }
    col+=sn*uAmount;
  }
  if(uLights>0.){
    float hb=hor;
    float ps=min(asp,1.);   // portrait: shrink the pier so it stays a pier, not a wall of light
    vec3 lc=vec3(0.);
    // depth: 0 at the horizon, 1 at the bottom edge of the screen
    float depth=clamp((hb-uv.y)/(hb+.02),0.,1.3);
    float pw_=pow(min(depth,1.),.8);
    float cx=mix(mix(.665,.80,1.-ps),mix(1.04,.965,1.-ps),pw_);
    float hw=(.0025+pw_*.075)*mix(.55,1.,ps);
    float inDeck=step(abs(uv.x-cx),hw)*step(uv.y,hb-.0015);
    float pl=fract(pow(min(depth,1.),1.5)*30.);
    float plank=smoothstep(.0,.10,pl)*smoothstep(1.,.90,pl);
    vec3 deckCol=mix(vec3(.022,.017,.013),vec3(.060,.044,.030),plank);
    // subtle grain
    deckCol*=.9+.2*noise(vec2(uv.x*300.,pow(min(depth,1.),1.5)*400.));
    float postMask=0.;
    for(int i=0;i<6;i++){
      float dd=1.-float(i)/7.;          // near 1 .. far
      float dd2=1.-float(i+1)/7.;
      for(int sd=0;sd<2;sd++){
        float side=sd==0?1.:-1.;
        float py=hb-(hb+.02)*pow(dd,.8), py2=hb-(hb+.02)*pow(dd2,.8);
        float pcx=mix(mix(.665,.80,1.-ps),mix(1.04,.965,1.-ps),pow(dd,.8)), pcx2=mix(mix(.665,.80,1.-ps),mix(1.04,.965,1.-ps),pow(dd2,.8));
        float phw=(.0025+pow(dd,.8)*.075)*mix(.55,1.,ps), phw2=(.0025+pow(dd2,.8)*.075)*mix(.55,1.,ps);
        float px=pcx+side*phw, px2=pcx2+side*phw2;
        float postH=(.035+.15*dd)*mix(.7,1.,ps);
        float pwid=(.0016+.0045*dd)*mix(.6,1.,ps)/max(asp,1.)*max(asp,1.);
        // post stands on the deck edge and rises; its base meets the water just below the deck line
        float m=step(abs(uv.x-px),pwid)*step(uv.y,py+postH)*step(py-postH*.35,uv.y);
        postMask=max(postMask,m);
        vec2 A=vec2(px,py+postH), B=vec2(px2,py2+.035+.15*dd2);
        float sag=.006+.022*dd;
        for(int k=0;k<8;k++){
          float sN=(float(k)+.5)/8.;
          vec2 bp=mix(A,B,sN); bp.y-=sag*4.*sN*(1.-sN);
          vec2 q=(uv-bp)*vec2(asp,1.);
          float dist=length(q);
          float size=(.0012+.0026*dd)*mix(.75,1.,ps);
          float flick=.86+.14*sin(t*1.3+float(i)*2.3+float(k)*1.1+side);
          vec3 bc=mix(uGlow,vec3(1.,.95,.80),.35);
          if(uMulti>.5){
            float ci=mod(float(k)+float(i)*3.+side*2.,4.);
            bc=ci<.5?vec3(1.,.22,.16):ci<1.5?vec3(.25,1.,.38):ci<2.5?vec3(1.,.78,.32):vec3(.30,.55,1.);
          }
          lc+=bc*smoothstep(size,size*.25,dist)*1.4*flick;
          lc+=bc*exp(-dist*dist/pow((.006+.014*dd)*mix(.55,1.,ps),2.))*.26*flick;
          // reflection: mirrored below the waterline (approx deck base), stretched vertically
          float wy=py-postH*.35;
          vec2 rp=vec2(bp.x,2.*wy-bp.y);
          if(uv.y<wy){
            vec2 rq=(uv-rp)*vec2(asp,1.);
            rq.x+=sin(uv.y*300.+t*2.0+bp.x*60.)*.002*dd+sin(uv.y*97.-t*1.3)*.0015;
            float rx=abs(rq.x)/((.002+.005*dd)*mix(.6,1.,ps));
            float ryv=abs(rq.y)/(.012+.035*dd);
            // broken by ripples along the streak
            float brk=.45+.55*noise(vec2(uv.x*40., uv.y*26.-t*.7));
            lc+=bc*exp(-rx*rx)*exp(-ryv*1.6)*brk*.42*flick;
          }
        }
        // wire
        float xmin=min(A.x,B.x), xmax=max(A.x,B.x);
        float tt=clamp((uv.x-xmin)/(xmax-xmin+1e-5),0.,1.);
        float sN=A.x<B.x?tt:1.-tt;
        vec2 wp=mix(A,B,sN); wp.y-=sag*4.*sN*(1.-sN);
        float wire=smoothstep(.0009*dd+.00035,0.,abs(uv.y-wp.y))*step(xmin,uv.x)*step(uv.x,xmax);
        col=mix(col,vec3(.04,.035,.03),wire*.55);
      }
    }
    col=mix(col,deckCol,inDeck*.97);
    // deck edge highlight from lights
    float edge=smoothstep(.003,0.,abs(abs(uv.x-cx)-hw))*step(uv.y,hb);
    col+=uGlow*edge*.12*uLights;
    col=mix(col,vec3(.020,.015,.011),postMask*.96);
    col+=lc*uLights*mix(.5,1.,ps);
  }
  // vignette
  vec2 vc=uv-.5; col*=1.-dot(vc,vc)*.55;
  // dithering to avoid banding
  col+=(hash(gl_FragCoord.xy+fract(t))-.5)/255.*1.5;
  gl_FragColor=vec4(col,1.);
}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uTime = U('uTime'), uCam = U('uCam'), uGlow = U('uGlow'), uDrift = U('uDrift'), uAmount = U('uAmount'), uLights = U('uLights'), uMulti = U('uMulti'), uHorizon = U('uHorizon');
  gl.uniform3fv(uGlow, season.glow); gl.uniform1f(uDrift, season.drift); gl.uniform1f(uAmount, season.amount); gl.uniform1f(uLights, season.lights);
  gl.uniform1f(uMulti, season.multi); gl.uniform3fv(uHorizon, season.horizon);
  document.documentElement.dataset.season = SEASONS[CFG.season] ? CFG.season : 'winter';

  const mobile = () => innerWidth <= 900;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, mobile() ? 1.25 : 1.5);
    const scale = mobile() ? .8 : 1; // render slightly under native on phones for 60fps
    c.width = Math.round(innerWidth * dpr * scale); c.height = Math.round(innerHeight * dpr * scale);
    gl.viewport(0, 0, c.width, c.height); gl.uniform2f(uRes, c.width, c.height);
  };
  addEventListener('resize', resize); resize();

  // camera sinks as the page scrolls from the hero through the work
  const camFor = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const hero = document.querySelector('.hero');
    const first = document.querySelector('.world');
    const end = first ? Math.max(innerHeight, first.offsetTop - innerHeight * .15) : (hero ? hero.offsetHeight * 1.6 : innerHeight * 2);
    return Math.min(1, scrollY / end);
  };
  let cam = 0, target = 0, t0 = performance.now(), last = 0, running = false;
  const frame = now => {
    if (document.hidden) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    target = camFor(); cam += (target - cam) * (1 - Math.pow(.001, dt));
    gl.uniform1f(uTime, reduce ? 12 : (now - t0) / 1000);
    gl.uniform1f(uCam, cam);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (reduce) { running = false; return; }
    requestAnimationFrame(frame);
  };
  const start = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', start);
  if (reduce) addEventListener('scroll', () => { target = camFor(); cam = target; gl.uniform1f(uCam, cam); gl.drawArrays(gl.TRIANGLES, 0, 3); }, { passive: true });
  start();
})();

/* ---------- projects rise out of the reflection ---------- */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const worlds = [...document.querySelectorAll('.world')];
  if (!worlds.length || reduce) return;
  const scenes = [];
  for (const w of worlds) {
    const pin = w.querySelector('.world-pin'); if (!pin) continue;
    // wrap the pin's contents so the lit scene can rise, fade and sink as one piece
    const scene = document.createElement('div'); scene.className = 'world-scene';
    while (pin.firstChild) scene.appendChild(pin.firstChild);
    pin.appendChild(scene);
    if (w.matches('.w-rr,.w-lu')) { const tone = document.createElement('div'); tone.className = 'world-tone'; tone.setAttribute('aria-hidden', 'true'); scene.prepend(tone); }
    // mirrored reflection on the water just below the scene
    const refl = document.createElement('div'); refl.className = 'world-refl'; refl.setAttribute('aria-hidden', 'true');
    const bg = scene.querySelector('.world-bg');
    if (bg) { const cl = bg.cloneNode(true); cl.removeAttribute('style'); cl.style.inset = '0'; refl.appendChild(cl); }
    else {
      const d = document.createElement('div');
      const cs = getComputedStyle(w);
      d.style.background = (cs.backgroundImage && cs.backgroundImage !== 'none') ? cs.backgroundImage : (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : 'radial-gradient(80% 80% at 50% 0%,#16213a,#070b14)');
      refl.appendChild(d);
    }
    scene.appendChild(refl);
    scenes.push({ w, scene });
  }
  const ease = t => 1 - Math.pow(1 - t, 3);
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const upd = () => {
    const vh = innerHeight;
    for (const { w, scene } of scenes) {
      const r = w.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      // in: the world's top travels from the bottom of the viewport up to 30% from the top
      const inn = ease(clamp01((vh - r.top) / (vh * .7)));
      // out: as the world's bottom leaves through the top, the scene sinks back and dims
      const out = ease(clamp01((vh * .55 - r.bottom) / (vh * .55)));
      scene.style.setProperty('--in', inn.toFixed(3));
      scene.style.setProperty('--out', out.toFixed(3));
    }
  };
  let q = false;
  const req = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; upd(); }); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req); upd();
})();
