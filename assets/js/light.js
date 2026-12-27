/* The light that stands on the dock: one column for every icon. Columns bend towards the pointer, swing like strings
   when you brush through them, and carry a pulse upwards when you play one.
   A small shader, drawn at a third of the screen's size, and only while it can be seen. */
window.Light = (() => {
  const canvas = document.getElementById("light"), MAX = 10;
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) { canvas.classList.add("plain"); return null; }

  const vertex = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fragment = `precision highp float;
uniform vec2 size; uniform float scale,time,base,wide,level; uniform int edge;
uniform vec4 lamps[${MAX}]; uniform float spot[${MAX}],bow[${MAX}],pulse[${MAX}]; uniform vec3 hand;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 c=gl_FragCoord.xy/scale;
  float along=c.x,up=c.y-base,tall=size.y;
  if(edge==1){along=size.y-c.y;up=c.x-base;tall=size.x;}
  if(edge==2){along=size.y-c.y;up=size.x-c.x-base;tall=size.x;}
  float h=max(up,0.)/tall;
  float sway=(noise(vec2(h*2.2-time*.05,time*.07))-.5)*wide*1.1*h;
  float level2=(h-hand.y)/.2, atHand=exp(-level2*level2)*hand.z;
  vec3 sum=vec3(0);
  for(int i=0;i<${MAX};i++){
    vec4 l=lamps[i]; if(l.a<=0.) continue;
    float n=float(i)*7.3, off=hand.x-spot[i], near=exp(-off*off/(wide*wide*3.2));
    float bend=off*near*atHand*.62 + bow[i]*wide*(sin(min(h*2.6,3.14))+.3*sin(h*11.+time*9.)*min(h*3.,1.));
    float x=(along-spot[i]-bend-sway*(1.+.4*sin(n)))/(wide*(.44+h*1.05)*(1.-.35*near*atHand));
    float body=exp(-x*x*1.7), core=exp(-x*x*16.);
    float power=l.a+near*hand.z*.3;
    float reach=(.5+.42*noise(vec2(n,time*.16)))*(.62+.62*power);
    float fall=exp(-pow(h/reach,1.25)*2.3);
    float grain=.66+.34*noise(vec2(along*.055+n+time*.05,h*1.6-time*.1))+.12*noise(vec2(along*.35,h*5.-time*.2));
    float shot=0.;
    if(pulse[i]>=0.){float q=(h-pulse[i]*.95)/(.05+pulse[i]*.06);shot=exp(-q*q)*exp(-pulse[i]*2.1)*1.7;}
    vec3 paint=l.rgb*l.rgb;
    sum+=paint*(body*1.35+core*1.5*exp(-h*6.))*fall*grain*power;
    sum+=mix(paint,vec3(1),.12)*shot*(body*.7+core);
  }
  sum*=(up<0.?exp(up/64.):1.)*level;
  sum=pow(1.-exp(-sum*1.2),vec3(.86));
  sum+=(hash(c+fract(time))-.5)/255.*1.6;
  gl_FragColor=vec4(sum,1);
}`;
  const make = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = gl.createProgram();
  try {
    gl.attachShader(program, make(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, make(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link");
  } catch (e) { canvas.classList.add("plain"); return null; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = {};
  for (const name of ["size", "scale", "time", "base", "wide", "level", "edge", "lamps", "spot", "bow", "pulse", "hand"]) at[name] = gl.getUniformLocation(program, name);

  let w = 0, h = 0, scale = 1;
  const lamps = new Float32Array(MAX * 4), spot = new Float32Array(MAX), bow = new Float32Array(MAX), pulse = new Float32Array(MAX);
  const fit = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    scale = Math.min(0.4, 620 / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  addEventListener("resize", fit);
  fit();
  /* list: [{at, r, g, b, on, bow, pulse}] in CSS pixels along the dock's edge. hand: where the pointer is, along and up (0 to 1), and how much it counts. */
  const draw = ({ list, base, wide, edge, level, time, hand }) => {
    lamps.fill(0); pulse.fill(-1);
    list.slice(0, MAX).forEach((l, i) => { lamps.set([l.r, l.g, l.b, l.on], i * 4); spot[i] = l.at; bow[i] = l.bow; pulse[i] = l.pulse; });
    gl.uniform2f(at.size, w, h); gl.uniform1f(at.scale, scale); gl.uniform1f(at.time, time); gl.uniform1f(at.base, base);
    gl.uniform1f(at.wide, wide); gl.uniform1f(at.level, level); gl.uniform1i(at.edge, edge); gl.uniform3f(at.hand, hand.x, hand.y, hand.on);
    gl.uniform4fv(at.lamps, lamps); gl.uniform1fv(at.spot, spot); gl.uniform1fv(at.bow, bow); gl.uniform1fv(at.pulse, pulse);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); canvas.classList.add("plain"); });
  return { draw };
})();
