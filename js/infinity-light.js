/* Infinity: the app's moving light, in a canvas. The shader is the app's own
   (ProLight.swift), by way of Prototypes/pro-light-theme, with Craig's settings. */
window.InfinityLight = (function () {
  var FRAG = `precision highp float;
uniform vec2 size,centre;uniform float scale,time,point,level,fade,drop;uniform vec4 box[8];uniform float cap[8];
vec3 lin(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float loopD(vec2 p){float r2=dot(p,p);float f=r2*r2-(p.x*p.x-p.y*p.y);vec2 g=vec2(4.*p.x*r2-2.*p.x,4.*p.y*r2+2.*p.y);return -f/sqrt(dot(g,g)+.02);}
vec2 rimP(float a){float s=sin(a),c=cos(a),k=1./(1.+s*s);return vec2(c*k,s*c*k);}
float bell(float x){return exp(-x*x);}
float sat(float x){return clamp(x,0.,1.);}
void main(){float t=time;vec2 at=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
float wide=scale*size.x*(1.+.030*sin(t*.23));vec2 p=(at-centre*size)/wide;
p+=vec2(.012*sin(t*.19),.014*sin(t*.27+1.));float tn=.03+.045*sin(t*.17);float c=cos(tn),s=sin(tn);p=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);
float d=loopD(p);float soft=1./(1.+exp(clamp(-d/.006,-60.,60.)));float outside=max(-d,0.);
vec2 w=p+.10*vec2(sin(p.y*6.1+t*.31),sin(p.x*4.3-t*.26));
float flow=.085*sin(w.x*4.6+w.y*8.2+t*.37)+.055*sin(w.y*11.-w.x*3.4-t*.29);float deep=smoothstep(.03,.17,d);float inside=max(d+flow*deep,0.);
vec2 a=p-rimP(.62+.34*sin(t*.21)),b=p-rimP(3.75+.30*sin(t*.18+2.));
float al=exp(-dot(a,a)/.15)+.42*exp(-dot(b,b)/.12);al=al*(1.+.10*sin(t*.5))+.10;
vec3 violet=lin(150.,70.,240.),blue=lin(0.,112.,245.),coral=lin(255.,84.,176.),indigo=lin(70.,60.,250.),cyan=lin(16.,211.,254.);float g=1.3;vec3 l=vec3(0.);
l+=lin(107.,110.,150.)*(1.-soft)*exp(-outside/.085)*al*.55;
l+=violet*(1.-soft)*exp(-outside/.040)*al*.50*g;
l+=coral*soft*bell((inside-.040)/.036)*pow(al,1.2)*.95*g;
l+=violet*soft*bell((inside-.092)/.050)*al*.85*g;
l+=blue*soft*bell((inside-.170)/.080)*pow(al,.75)*.80*g;
l+=indigo*soft*bell((inside-.250)/.090)*pow(al,.6)*.60*g;
float st=sin(w.x*3.2+w.y*13.+2.2*sin(w.x*2.6+t*.22)+t*.18);
l+=lin(190.,60.,190.)*soft*deep*smoothstep(.35,1.,st)*.22*g;
l+=blue*soft*deep*smoothstep(.30,1.,-st)*.42*g;
float core=exp(-pow(abs(d-.004)/.0125,1.35));l+=vec3(1.)*core*pow(al,1.9)*2.;l+=violet*core*al*.55;l+=cyan*exp(-pow(abs(d)/.05,1.2))*al*.10;
float gap=7.*point;vec2 cell=fract(at/gap)-.5;float ds=sat(.62*point-length(cell)*gap+.5);
l+=cyan*ds*soft*sat((inside-.06)/.05)*(pow(al,.6)+.08)*.42;
float hair=.45*point;l+=bell(clamp(loopD(p/.80)*.80*wide/hair,-9.,9.))*.10;l+=bell(clamp(loopD(p/1.22)*1.22*wide/hair,-9.,9.))*.07;
// Melts into the page, and is held down behind words that sit straight on it.
float k=level*(1.-smoothstep(mix(.5,-.1,fade),mix(1.5,.4,fade),at.y/size.y-drop));
for(int i=0;i<8;i++){if(cap[i]<=0.)continue;vec2 o=max(abs(at-box[i].xy)-box[i].zw,0.)/(34.*point);float q=dot(o,o);float lum=dot(l*k,vec3(.2126,.7152,.0722));l*=mix(1.,cap[i]/(cap[i]+lum),exp(-q*q*.6-q*.4));}
l=-log(1.-lin(11.,12.,20.))/1.25+l*k;
vec3 col=pow(clamp(1.-exp(-l*1.25),0.,1.),vec3(1./2.2));col+=(fract(sin(dot(at,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;gl_FragColor=vec4(col,1.);}`;

  /* o: sharp (most pixels per point), wide (the page's width in points, or 0 for its own),
     level, fade, words [[x, y, w, h, limit]…] in points. Returns paint(time), or null. */
  return function (canvas, o) {
    var gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) { return null; }
    var prog = gl.createProgram(), ok = true;
    [[gl.VERTEX_SHADER, 'attribute vec2 q;void main(){gl_Position=vec4(q,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
      var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh);
      ok = ok && gl.getShaderParameter(sh, gl.COMPILE_STATUS); gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog);
    if (!ok || !gl.getProgramParameter(prog, gl.LINK_STATUS)) { return null; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var q = gl.getAttribLocation(prog, 'q');
    gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    var at = {}, DROP = 0.16;
    ['size', 'centre', 'scale', 'time', 'point', 'level', 'fade', 'drop', 'box', 'cap'].forEach(function (n) { at[n] = gl.getUniformLocation(prog, n); });

    return function (time) {
      var r = Math.min(window.devicePixelRatio || 1, o.sharp), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
      if (!w || !h) { return; }
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      // The same framing as InfinityLight.framing in the app: taller pages, then wider ones.
      var f = w > h ? [-0.34, 0.115, 0.70] : [-0.19, 0.100, 0.74];
      var scale = Math.max(0.75, (f[1] - f[0]) * h / (0.354 * w)), point = o.wide ? w / o.wide : r;
      var box = new Float32Array(32), cap = new Float32Array(8);
      (o.words || []).forEach(function (b, i) {
        box.set([(b[0] + b[2] / 2) * point, (b[1] + b[3] / 2) * point, b[2] / 2 * point, b[3] / 2 * point], i * 4); cap[i] = b[4];
      });
      gl.uniform2f(at.size, w, h); gl.uniform2f(at.centre, f[2] - 0.61 * scale, f[0] + DROP);
      gl.uniform1f(at.scale, scale); gl.uniform1f(at.time, time); gl.uniform1f(at.point, point);
      gl.uniform1f(at.level, o.level); gl.uniform1f(at.fade, o.fade); gl.uniform1f(at.drop, DROP);
      gl.uniform4fv(at.box, box); gl.uniform1fv(at.cap, cap);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };
})();
