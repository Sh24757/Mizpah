// WebGL layer: atmosphere, Milky Way, stars and landscape. Directions are horizontal: x north, y west, z up.
// makeSky returns null where WebGL is missing; app.js then draws a plainer sky on its 2D canvas.
function makeSky(canvas, stars, milkyURL) {
  const gl = canvas.getContext('webgl', {alpha: false, antialias: false});
  if (!gl) return null;
  const common = `precision highp float;
uniform vec2 res,mid; uniform float k; uniform vec3 F,R,U; uniform float red;
vec3 toRed(vec3 c){float l=dot(c,vec3(.3,.5,.2));return mix(c,vec3(l*1.1,l*.16,l*.1),red);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
  const quad = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  // Undo the stereographic projection for this pixel
  const unproject = `vec3 look(){vec2 q=(gl_FragCoord.xy-vec2(mid.x,res.y-mid.y))/k;float r2=dot(q,q)/4.;
 return normalize((R*q.x+U*q.y+F*(1.-r2))/(1.+r2));}`;
  const skyF = common + unproject + `
uniform vec3 zen,hor,glow,sun,moon; uniform float moonLit,milky,town; uniform mat3 toEq; uniform sampler2D mw;
void main(){vec3 d=look();float h=max(d.z,0.);
 float t=pow(1.-h,3.2);vec3 c=mix(zen,hor,t);
 vec2 a=normalize(d.xy+1e-5),b=normalize(sun.xy+1e-5);
 float side=pow(.5+.5*dot(a,b),3.);c=mix(c,glow,side*pow(1.-h,7.)*.85);
 float near=max(dot(d,sun),0.);if(sun.z>-.03)c+=vec3(1.,.9,.7)*(pow(near,900.)*.8+pow(near,24.)*.16)+vec3(1.)*smoothstep(.99994,.99997,near);
 c+=vec3(.30,.24,.17)*town*(.12+.9*pow(1.-h,6.));
 if(moon.z>-.1){float m=max(dot(d,moon),0.);c+=vec3(.55,.66,.75)*moonLit*(pow(m,700.)*.4+pow(m,30.)*.10+.022);}
 vec3 e=toEq*d;vec2 uv=vec2(atan(e.y,e.x)/6.2831853,.5-asin(clamp(e.z,-1.,1.))/3.14159265);
 float g=texture2D(mw,vec2(fract(uv.x),uv.y)).r;
 g=g*g*1.2+g*.32;c+=mix(vec3(.30,.40,.50),vec3(.62,.54,.46),g)*g*milky*smoothstep(-.02,.35,d.z+.02*step(d.z,0.)+(d.z<0.?.4:0.));
 c+=(hash(gl_FragCoord.xy)-.5)/200.;gl_FragColor=vec4(toRed(c),1.);}`;
  const groundF = common + unproject + `
uniform vec3 hor;uniform float dusk;
float n1(float x,float per){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(vec2(mod(i,per),per)),hash(vec2(mod(i+1.,per),per)),f);}
float trees(float az,float per){float x=az*per,i=mod(floor(x),per),f=abs(fract(x)-.5)*2.;float s=hash(vec2(i,per+3.));float t=1.-f;
 return s*(t*.55+.45*fract(t*3.+.001)*t+.15*t);}
void main(){vec3 d=look();float alt=degrees(asin(clamp(d.z,-1.,1.)));if(alt>9.)discard;
 float az=fract(atan(-d.y,d.x)/6.2831853+1.);float e=57.3/k*1.2;
 float a=1.4+4.6*n1(az*14.,14.)*n1(az*5.+.4,5.)+1.1*n1(az*47.,47.);
 float b=.7+2.2*n1(az*9.,9.)+.5*n1(az*31.,31.);
 float c=-1.2+2.2*n1(az*7.,7.)+max(trees(az,420.),trees(az+.0011,267.)*1.25)*2.1*smoothstep(.25,.6,n1(az*18.,18.));
 vec3 far=mix(hor*.72,vec3(.03,.07,.095),.35),midc=mix(hor*.42,vec3(.02,.048,.064),.5),nearc=mix(hor*.13,vec3(.010,.026,.034),.7);
 float A=smoothstep(a+e,a-e,alt),B=smoothstep(b+e,b-e,alt),C=smoothstep(c+e,c-e,alt);
 vec3 col=far;col=mix(col,midc*(1.+.25*smoothstep(-3.,3.,alt)),B);
 // observatory on the middle ridge
 float x=mod(az*360.-OBS+540.,360.)-180.,y=alt-3.1;float O=0.;vec3 oc=midc;
 if(abs(x)<4.){float r=length(vec2(x,y));float dome=smoothstep(1.7+e,1.7-e,r)*step(0.,y);float wall=smoothstep(1.55+e,1.55-e,abs(x))*step(y,0.);
  O=max(dome,wall);oc=mix(far*1.7+.06*(1.-dusk*.3),midc*1.3,smoothstep(-1.4,1.5,x));
  float slit=smoothstep(.2+e,.2-e,abs(x+.45-y*.25))*dome*step(.35,y);oc=mix(oc,vec3(.004,.01,.014),slit);
  float win=smoothstep(.17+e,.17-e,abs(x-.75))*smoothstep(.22+e,.22-e,abs(y+.75));oc=mix(oc,vec3(1.,.36,.26),win*dusk);
  oc=mix(oc,midc*.7,smoothstep(.09+e,.09-e,abs(y))*wall);}
 col=mix(col,oc,O);float cover=max(max(A,B),O);
 col=mix(col,nearc*mix(1.,.35,smoothstep(0.,-25.,alt)),C);cover=max(cover,C);
 gl_FragColor=vec4(toRed(col),cover);}`.replace('OBS', '151.');
  const starV = common + `attribute vec3 pos,tint;attribute float mag;uniform mat3 toHor;uniform float lim,dpr,time,ground;varying vec4 v;varying float s;
void main(){vec3 d=toHor*pos;float f=1.+dot(d,F);float m=mag;
 if(ground>.5)m+=.22*(1./max(d.z+.03,.04)-1.);
 float br=lim-m;if(f<.12||br<-.4||(ground>.5&&d.z<-.01)){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 vec2 q=mid+vec2(dot(d,R),-dot(d,U))*2.*k/f;gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0.,1.);
 float tw=1.+.26*(1.-clamp(d.z,0.,1.)*.7)*sin(time*(5.+3.*fract(mag*91.7))+pos.x*900.+pos.y*700.);
 s=(1.9+max(br,0.)*.55+pow(max(2.2-m,0.),1.35)*1.25)*dpr;s*=3.;
 v=vec4(tint,clamp(.3+br*.42,0.,1.)*mix(1.,tw,step(.001,time)));gl_PointSize=s;}`;
  const starF = common + `varying vec4 v;varying float s;void main(){float r=length(gl_PointCoord-.5)*2.;
 float core=smoothstep(.42,.12,r),halo=pow(max(1.-r,0.),3.)*.45;
 vec3 c=mix(v.rgb,vec3(1.),core*.55);gl_FragColor=vec4(toRed(c),(core+halo)*v.a);}`;

  const names = 'res mid k F R U red zen hor glow sun moon moonLit milky town toEq mw dusk toHor lim dpr time ground'.split(' ');
  let P, quadBuf, starBuf, tex, ok = false;
  const image = new Image();
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const u = {}; for (const n of names) u[n] = gl.getUniformLocation(p, n);
    return {p, u, a: n => gl.getAttribLocation(p, n)};
  }
  function upload() {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image);
  }
  function init() {
    P = {sky: program(quad, skyF), ground: program(quad, groundF), star: program(starV, starF)};
    quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const f = new Float32Array(stars.length * 7);
    stars.forEach((s, i) => f.set([...s.vec, ...s.rgb, s.mag], i * 7));
    starBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, starBuf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([0]));
    // No mipmaps: they would show a seam where right ascension wraps
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (image.naturalWidth) upload();
    ok = true;
  }
  init();
  image.onload = () => { if (ok) upload(); api.onchange(); };
  image.src = milkyURL;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
  canvas.addEventListener('webglcontextrestored', () => { init(); api.onchange(); });

  function use(q, o) {
    gl.useProgram(q.p);
    for (const n of names) {
      const l = q.u[n], v = o[n];
      if (l === null || v === undefined) continue;
      if (typeof v === 'number') gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2fv(l, v);
      else if (v.length === 3) gl.uniform3fv(l, v);
      else gl.uniformMatrix3fv(l, false, v);
    }
  }
  function fill(q) {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    const a = q.a('p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(a);
  }
  const api = {
    onchange() {},
    draw(o) {
      if (!ok) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      use(P.sky, o); fill(P.sky);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      use(P.star, o); gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      const at = [['pos', 3, 0], ['tint', 3, 12], ['mag', 1, 24]].map(([n, size, off]) => {
        const a = P.star.a(n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 28, off); return a;
      });
      gl.drawArrays(gl.POINTS, 0, stars.length); at.forEach(a => gl.disableVertexAttribArray(a));
      if (o.ground) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        use(P.ground, o); fill(P.ground);
      }
    }
  };
  return api;
}
