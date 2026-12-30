/* Emulsion – GPU develop engine. Every edit is computed per pixel from the untouched original. */
const MAXS=9,PK=14;
const VS=`#version 300 es
in vec2 p;out vec2 t;uniform vec4 R;void main(){vec2 u=p*.5+.5;t=mix(R.xy,R.zw,u);gl_Position=vec4(p,0,1);}`;
const FS_DEV=`#version 300 es
precision highp float;precision highp sampler2DArray;in vec2 t;out vec4 o;
uniform sampler2D B,A1,A2,A3,LUT;uniform sampler2DArray MK;uniform mat3 M;uniform vec2 S;uniform int N;uniform float raw,dn,px;uniform vec4 P[${MAXS*PK}];
const vec3 Y=vec3(.2126,.7152,.0722);
vec3 li(vec3 c){return mix(c/12.92,pow((max(c,0.)+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 ga(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 hsv(vec3 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),d=a-b;float h=0.;if(d>1e-5){if(a==c.r)h=mod((c.g-c.b)/d,6.);else if(a==c.g)h=(c.b-c.r)/d+2.;else h=(c.r-c.g)/d+4.;}return vec3(h/6.,d/max(a,1e-5),a);}
vec3 rgb(vec3 c){vec3 q=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(q-1.,0.,1.),c.y);}
float curve(float x,int s,int ch){float v=clamp(x,0.,1.);vec4 q=texture(LUT,vec2((v*255.+.5)/256.,(float(s)+.5)/${MAXS}.));float r=ch==0?q.r:ch==1?q.g:q.b;return r+max(x-1.,0.);}
void main(){
 vec3 q=M*vec3(t,1.);vec2 uv=q.xy/q.z;
 if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){o=vec4(0);return;}
 vec4 s=texture(B,uv);vec3 c0=s.rgb;vec2 e=1./S*max(1.,px);
 vec3 a1=texture(A1,uv).rgb;vec4 a2=texture(A2,uv);
 float L0=lu(c0),LA=lu(a1),LB=lu(a2.rgb);
 float hp=0.;{vec3 n=texture(B,uv+vec2(e.x,0)).rgb+texture(B,uv-vec2(e.x,0)).rgb+texture(B,uv+vec2(0,e.y)).rgb+texture(B,uv-vec2(0,e.y)).rgb;hp=L0-lu(n)*.25;}
 vec3 D=vec3(0);
 if(dn>0.){vec3 z=vec3(0);float w=0.;for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){vec3 k=texture(B,uv+vec2(x,y)*e*1.35).rgb;vec3 f=k-c0;float g=exp(-dot(f,f)*90.-float(x*x+y*y)*.09);z+=k*g;w+=g;}D=z/w-c0;}
 vec3 c=c0;
 for(int i=0;i<N;i++){int b=i*${PK};vec4 p0=P[b],p1=P[b+1],p2=P[b+2],p3=P[b+3],p4=P[b+4];
  float m=p4.z;if(i>0){float k=texture(MK,vec3(uv,abs(p4.w)-1.)).r;m*=p4.w<0.?1.-k:k;}
  if(m<=.001)continue;
  vec3 v=c;
  if(p3.z>0.){vec3 dd=D;float dl=lu(dd);v+=mix(dd,vec3(dl),0.)*p3.z;}
  vec3 l=li(v);
  if(p1.z!=0.||p1.w!=0.){vec3 g=vec3(exp2(p1.z*.62+p1.w*.18),exp2(-p1.w*.38),exp2(-p1.z*.72+p1.w*.18));l*=g/dot(g,Y);}
  float ev=exp2(p0.x);l*=ev;
  if(p3.x!=0.){float h=p3.x>0.?p3.x*.78:p3.x*.5;float dc=pow(clamp(a2.a,0.,1.),2.2)*ev;float tr=max(1.-h*dc*.95-max(h,0.)*.04,.25);float y0=max(dot(l,Y),1e-5),ai=.9*(1.-tr);vec3 pc=(l-ai)/tr;float yk=max((y0-ai)/tr,y0*.3)/y0;l=max(mix(l*yk,max(pc,l*.3),.4),0.);}
  v=ga(l);
  float L=max(lu(v),1e-4),Lo=L,loc=clamp(LB*pow(ev,.45),0.,1.2),mm=mix(L,loc,.55);
  if(p0.w!=0.){float w=1.-smoothstep(.02,.62,mm);L=p0.w>0.?mix(L,pow(min(L,1.),1./(1.+p0.w*1.05)),w):L*(1.+p0.w*.55*w);}
  if(p0.z!=0.){float w=smoothstep(.38,.98,mm);L*=1.+p0.z*(p0.z<0.?.36:.24)*w;if(p0.z<0.&&L>.8){float k=1.-.6*(-p0.z);L=mix(L,.8+(L-.8)*k,w);}}
  if(p1.x!=0.)L*=1.+p1.x*.3*smoothstep(.3,1.,L);
  if(p1.y!=0.)L+=p1.y*.16*(1.-smoothstep(0.,.45,L));
  if(p0.y!=0.){float x=clamp(L,0.,1.),h=L-x;float y=p0.y>0.?mix(x,x<.46?.46*pow(x/.46,1.9):1.-.54*pow((1.-x)/.54,1.7),p0.y*.78):mix(x,.48,-p0.y*.6);L=y+h;}
  float det=p2.z*(L0-LA)*1.5+p2.w*(L0-LB)*.62*(1.-pow(abs(clamp(L,0.,1.)*2.-1.),3.))+p3.y*hp*2.4;
  L=max(L+det,0.);
  float hd=P[b+6].w,dr=P[b+7].w;
  if(hd>0.||dr>0.){ // edge-aware tone mapping: even out the light, then bring back fine and medium detail without halos
   vec4 ab=texture(A3,uv);float b1=clamp(ab.x*L0+ab.y,0.,1.),b2=clamp(ab.z*L0+ab.w,0.,1.),Lc=clamp(L,0.,1.),sh=Lc-L0,mb=clamp(b1+sh,0.,1.);
   float med=b2-b1,fin=L0-b2,nz=smoothstep(.015,.09,mb);
   if(hd>0.){float t=mb+hd*(.62*mb*pow(1.-mb,2.6)*1.55-.30*pow(mb,3.2)*(1.-.35*mb));float d=med*(1.+hd*1.35)+fin*(1.+hd*.95*nz);L=max(t+d*mix(1.,.72,hd*mb*mb),0.);}
   if(dr>0.){float m1=hd>0.?clamp(L-med-fin,0.,1.):mb,cv=m1*m1*(3.-2.*m1),t=mix(m1,cv*.93-.012,dr*.62)+dr*(b1-LB)*.55;float d=med*(1.+dr*2.5)+fin*(1.+dr*1.25*nz);L=max(t+d,0.);}
   if(L>.92)L=.92+.08*(1.-exp(-(L-.92)/.08));}
  v*=clamp((L+.006)/(Lo+.006),0.,16.);
  if(hd>0.||dr>0.){float g=lu(v);v=max(mix(vec3(g),v,1.+hd*.2-dr*.34),0.);}
  if(i==0&&raw>.5){float k=.82;vec3 z=max(v-k,0.);v=min(v,k)+(1.-k)*(1.-exp(-z/(1.-k)));}
  if(p4.y>0.){vec3 g=mix(a1,a2.rgb,.6);g*=g;v=1.-(1.-clamp(v,0.,1.))*(1.-g*p4.y*.62);}
  bool hs=false;for(int k=8;k<14;k++)if(any(notEqual(P[b+k],vec4(0))))hs=true;
  if(hs){vec3 z=hsv(max(v,0.));float h=z.x*360.;float ct[9]=float[9](0.,30.,60.,120.,180.,225.,275.,320.,360.);vec3 ad=vec3(0);
   for(int k=0;k<8;k++)if(h>=ct[k]&&h<=ct[k+1]){float f=smoothstep(0.,1.,(h-ct[k])/(ct[k+1]-ct[k]));int a=k*3,d=((k+1)%8)*3;
     vec3 u=vec3(P[b+8+a/4][a%4],P[b+8+(a+1)/4][(a+1)%4],P[b+8+(a+2)/4][(a+2)%4]),w=vec3(P[b+8+d/4][d%4],P[b+8+(d+1)/4][(d+1)%4],P[b+8+(d+2)/4][(d+2)%4]);ad=mix(u,w,f);break;}
   float sw=smoothstep(.03,.22,z.y);vec3 y=v;z.x=fract(z.x+ad.x*.095*sw);z.y=clamp(z.y*(1.+ad.y),0.,1.);v=rgb(z);float a=lu(y),d=lu(v);v*=mix(1.,a/max(d,1e-4),.8)*(1.+ad.z*.62*sw);}
  float g=lu(v);
  if(p2.x!=0.||p2.y!=0.){float mx=max(v.r,max(v.g,v.b)),mn=min(v.r,min(v.g,v.b)),st=(mx-mn)/max(mx,1e-4);float skin=smoothstep(0.,.12,v.r-v.b)*step(v.b,v.g)*step(v.g,v.r);float k=1.+p2.y+p2.x*(1.-st)*(p2.x>0.?1.15-.4*skin:.9);v=max(mix(vec3(g),v,max(k,0.)),0.);}
  if(p4.x>0.)v=mix(v,vec3(g),p4.x);
  {vec4 q5=P[b+5],q6=P[b+6],q7=P[b+7];float x=clamp(lu(v),0.,1.),bl=q5.w*.25;float ws=1.-smoothstep(0.,.62+bl,x),wh=smoothstep(.38+bl,1.,x),wm=max(1.-ws-wh,0.)+.15;vec3 gd=q5.rgb*ws*.42*(.12+min(1.,x*2.4))+q6.rgb*wm*.26*min(1.,.1+x*2.)+q7.rgb*wh*.34;v=max(v+gd-lu(gd)*.8,0.);}
  if(p3.w>0.)v=mix(v,v*.78+.115,p3.w);
  v=vec3(curve(v.r,i,0),curve(v.g,i,1),curve(v.b,i,2));
  c=mix(c,max(v,0.),m);
 }
 o=vec4(c,s.a);}`;
const FS_COMP=`#version 300 es
precision highp float;precision highp sampler2DArray;in vec2 t;out vec4 o;uniform sampler2D X,O;uniform sampler2DArray MK;uniform mat3 M,Q;uniform vec2 rg0,rg1;uniform float op,fe;uniform int bm,mi;
vec3 bl(vec3 b,vec3 s){
 if(bm==1)return 1.-(1.-b)*(1.-s);if(bm==2)return b*s;if(bm==3)return mix(2.*b*s,1.-2.*(1.-b)*(1.-s),step(.5,b));
 if(bm==4)return mix(b-(1.-2.*s)*b*(1.-b),b+(2.*s-1.)*(sqrt(max(b,0.))-b),step(.5,s));if(bm==5)return max(b,s);if(bm==6)return min(b,s);if(bm==7)return abs(b-s);if(bm==8)return min(b+s,1.);
 if(bm==9){float a=dot(b,vec3(.299,.587,.114)),d=dot(s,vec3(.299,.587,.114));return clamp(s+(a-d),0.,1.);}
 return s;}
void main(){vec2 r=(t-rg0)/(rg1-rg0);vec4 b=texture(X,r);vec3 k=Q*vec3(t,1.);vec2 u=k.xy;vec4 s=vec4(0);
 if(u.x>=0.&&u.y>=0.&&u.x<=1.&&u.y<=1.){s=texture(O,u);if(s.a>0.)s.rgb/=s.a;if(fe>0.){vec2 d=min(u,1.-u);s.a*=smoothstep(0.,fe,d.x)*smoothstep(0.,fe,d.y);}}
 float a=s.a*op;if(mi!=0){vec3 q=M*vec3(t,1.);float m=texture(MK,vec3(q.xy/q.z,float(abs(mi)-1))).r;a*=mi<0?1.-m:m;}
 if(bm>=20){float m=a;m=smoothstep(.2,.8,m);vec3 q=M*vec3(t,1.);vec2 z=q.xy/q.z;if(z.x<0.||z.y<0.||z.x>1.||z.y>1.)m=0.;o=bm==20?vec4(b.rgb,b.a*m):vec4(mix(s.rgb,b.rgb,m*b.a),1.);return;}
 vec3 c=mix(s.rgb,bl(clamp(b.rgb,0.,1.),s.rgb),b.a);o=vec4(mix(b.rgb,c,a),max(b.a,a));}`;
const FS_FIN=`#version 300 es
precision highp float;in vec2 t;out vec4 o;uniform sampler2D X;uniform vec2 rg0,rg1,OS;uniform float vg,gr,gs,flat_,vz;uniform vec2 vc;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 b=texture(X,(t-rg0)/(rg1-rg0));vec3 c=b.rgb;
 if(vg!=0.){vec2 d=(t-vc)*2.;float r=length(d*mix(vec2(1.),OS/max(OS.x,OS.y),.35))/1.25*exp2(-vz);float w=smoothstep(.28,1.12,r);c=vg<0.?c*(1.+vg*w*.92):mix(c,vec3(1.),vg*w*.85);}
 if(gr>0.){vec2 p=t*OS/max(OS.x,OS.y)*1500./gs;float g=n(p)*.5+n(p*2.03+7.)*.32+n(p*4.1+19.)*.18-.5;float L=dot(c,vec3(.3,.59,.11));c+=g*gr*.42*(1.-.65*abs(L*2.-1.));}
 c=clamp(c,0.,1.);if(flat_>.5)c=mix(vec3(1.),c,b.a);
 o=vec4(c,flat_>.5?1.:b.a);}`;
const FS_BLUR=`#version 300 es
precision highp float;in vec2 t;out vec4 o;uniform sampler2D X;uniform vec2 d;uniform float sg;uniform int mode;
void main(){if(mode==1){vec3 c=min(texture(X,t).rgb,1.);o=vec4(c,min(c.r,min(c.g,c.b)));return;}
 vec4 s=vec4(0);float w=0.;for(int i=-14;i<=14;i++){float x=float(i)*sg/5.6,g=exp(-.5*x*x/(sg*sg));s+=texture(X,t+d*x)*g;w+=g;}o=s/w;}`;

const FS_GF=`#version 300 es
precision highp float;in vec2 t;out vec4 o;uniform sampler2D X;uniform int mode;
void main(){vec4 s=texture(X,t);if(mode==0){float l=dot(min(s.rgb,1.2),vec3(.299,.587,.114));o=vec4(l,l*l,0,1);return;}
 float v=max(s.g-s.r*s.r,0.);float a=v/(v+.016),b=v/(v+.0012);o=vec4(a,s.r*(1.-a),b,s.r*(1.-b));}`;

class Engine{
 constructor(){const cv=this.cv=document.createElement('canvas');const gl=this.gl=cv.getContext('webgl2',{premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false,alpha:true});
  if(!gl)throw new Error('This browser has no WebGL 2. Open Emulsion in a current Chrome, Edge, Firefox or Safari.');
  this.fl=!!gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');
  this.maxT=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),16384);
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.bindVertexArray(gl.createVertexArray());gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const mk=fs=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
   gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p,u}};
  this.mk=mk;this.dev=mk(FS_DEV);this.comp=mk(FS_COMP);this.fin=mk(FS_FIN);this.blur=mk(FS_BLUR);this.gf=mk(FS_GF);
  this.lut=this.tex(256,MAXS,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT);this.fbo=gl.createFramebuffer();this.pool={};this.txt=null;
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  this.empty=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.empty);gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.R8,1,1,1,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(1))}
 tex(w,h,int,fmt,type,mip){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(w)gl.texImage2D(gl.TEXTURE_2D,0,int,w,h,0,fmt,type,null);this.par(mip);return t}
 par(mip){const gl=this.gl;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
 target(k,w,h){const gl=this.gl;let t=this.pool[k];if(!t||t.w!==w||t.h!==h){if(t)gl.deleteTexture(t.t);const f=this.fl;t=this.pool[k]={w,h,t:this.tex(w,h,f?gl.RGBA16F:gl.RGBA8,gl.RGBA,f?gl.HALF_FLOAT:gl.UNSIGNED_BYTE)}}return t.t}
 to(t,w,h){const gl=this.gl;if(t){gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)}else{gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(this.cv.width!==w||this.cv.height!==h){this.cv.width=w;this.cv.height=h}}gl.viewport(0,0,w,h)}
 bind(u,n,t,arr){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(arr?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D,t);gl.uniform1i(u,n)}
 draw(){this.gl.drawArrays(this.gl.TRIANGLE_STRIP,0,4)}
 /* img: {w,h, bitmap} for 8-bit, {w,h, half:Uint16Array RGBA} for 16-bit/RAW */
 source(img){const gl=this.gl,s={w:img.w,h:img.h,img,raw:!!img.raw,masks:null};s.tex=this.tex(0);this.upload(s);return s}
 upload(s){const gl=this.gl,i=s.img;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.tex);
  if(i.half)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,i.w,i.h,0,gl.RGBA,gl.HALF_FLOAT,i.half);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,i.cpu||i.bitmap);
  this.after(s)}
 patch(s,x,y,w,h,d){const gl=this.gl;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,w,h,gl.RGBA,s.img.half?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,d)}
 after(s){const gl=this.gl;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.generateMipmap(gl.TEXTURE_2D);this.par(true);
  const m=Math.max(s.w,s.h),d=q=>[Math.max(2,Math.round(s.w/m*q)),Math.max(2,Math.round(s.h/m*q))];const[w1,h1]=d(768),[w2,h2]=d(384);
  const f=this.fl,F=f?gl.RGBA16F:gl.RGBA8,T=f?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;for(const k of['A1','A2','A3'])if(s[k])gl.deleteTexture(s[k]);
  const b=this.blur;gl.useProgram(b.p);gl.disable(gl.BLEND);gl.uniform4f(b.u.R,0,0,1,1);
  const run=(w,h,sg)=>{const a=this.tex(w,h,F,gl.RGBA,T),t=this.tex(w,h,F,gl.RGBA,T);gl.useProgram(b.p);const go=(src,dst,mode,dx,dy)=>{this.to(dst,w,h);this.bind(b.u.X,0,src);gl.uniform1i(b.u.mode,mode);gl.uniform2f(b.u.d,dx,dy);gl.uniform1f(b.u.sg,sg);this.draw()};go(s.tex,t,1,0,0);go(t,a,0,1/w,0);go(a,t,0,0,1/h);gl.deleteTexture(a);return t};
  s.A1=run(w1,h1,2.2);s.A2=run(w2,h2,9);
  {const g=this.gf,[w,h]=d(640),mk=()=>this.tex(w,h,F,gl.RGBA,T),a=mk(),c=mk(),pass=(m,src,dst)=>{gl.useProgram(g.p);gl.uniform4f(g.u.R,0,0,1,1);this.to(dst,w,h);this.bind(g.u.X,0,src);gl.uniform1i(g.u.mode,m);this.draw()},bl=(src,dst,x,y)=>{gl.useProgram(b.p);gl.uniform4f(b.u.R,0,0,1,1);this.to(dst,w,h);this.bind(b.u.X,0,src);gl.uniform1i(b.u.mode,0);gl.uniform2f(b.u.d,x,y);gl.uniform1f(b.u.sg,8);this.draw()};
   pass(0,s.tex,a);bl(a,c,1/w,0);bl(c,a,0,1/h);pass(1,a,c);bl(c,a,1/w,0);bl(a,c,0,1/h);gl.deleteTexture(a);s.A3=c}}
 setMasks(s,list,mw,mh){const gl=this.gl;if(s.masks)gl.deleteTexture(s.masks);s.masks=null;if(!list.length)return;s.masks=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D_ARRAY,s.masks);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.R8,mw,mh,list.length,0,gl.RED,gl.UNSIGNED_BYTE,null);list.forEach((m,i)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,mw,mh,1,gl.RED,gl.UNSIGNED_BYTE,m));
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v)}
 updMask(s,i,m,mw,mh){const gl=this.gl;gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D_ARRAY,s.masks);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,mw,mh,1,gl.RED,gl.UNSIGNED_BYTE,m)}
 free(s){const gl=this.gl;if(!s)return;for(const k of['tex','A1','A2','A3','masks'])if(s[k])gl.deleteTexture(s[k])}
 /* job: {stages:[{p:Float32Array(PK*4),lut:Uint16 half [256*4]}], M (mat3 col-major), W,H output size, w,h tile px, rg:[u0,v0,u1,v1], over:[{tex,Q,op,bm,mi,fe}], fin:{vg,gr,gs}, flat, read} */
 render(s,j){const gl=this.gl,{w,h,rg}=j;gl.disable(gl.BLEND);
  const A=this.target('a',w,h);let d=this.dev;gl.useProgram(d.p);this.to(A,w,h);
  const n=Math.min(j.stages.length,MAXS),P=new Float32Array(MAXS*PK*4),L=new Uint16Array(256*4*MAXS);let dn=0;j.stages.forEach((g,i)=>{if(i<n){P.set(g.p,i*PK*4);L.set(g.lut,i*1024);if(g.p[14]>0)dn=1}});
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,this.lut);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,MAXS,gl.RGBA,gl.HALF_FLOAT,L);gl.uniform1i(d.u.LUT,4);
  this.bind(d.u.B,0,s.tex);this.bind(d.u.A1,1,s.A1);this.bind(d.u.A2,2,s.A2);this.bind(d.u.A3,5,s.A3);this.bind(d.u.MK,3,s.masks||this.empty,true);
  gl.uniform4f(d.u.R,...rg);gl.uniformMatrix3fv(d.u.M,false,j.M);gl.uniform2f(d.u.S,s.w,s.h);gl.uniform1i(d.u.N,n);gl.uniform1f(d.u.raw,s.raw?1:0);gl.uniform1f(d.u.dn,dn);gl.uniform1f(d.u.px,j.W/ (w/(rg[2]-rg[0])));gl.uniform4fv(d.u.P,P);this.draw();
  let cur=A,k=0;const c=this.comp;
  for(const v of j.over||[]){const T=this.target(k++%2?'a':'b',w,h);gl.useProgram(c.p);this.to(T,w,h);this.bind(c.u.X,0,cur);this.bind(c.u.O,1,v.tex);this.bind(c.u.MK,3,s.masks||this.empty,true);gl.uniform4f(c.u.R,...rg);gl.uniform2f(c.u.rg0,rg[0],rg[1]);gl.uniform2f(c.u.rg1,rg[2],rg[3]);gl.uniformMatrix3fv(c.u.M,false,j.M);gl.uniformMatrix3fv(c.u.Q,false,v.Q);gl.uniform1f(c.u.op,v.op);gl.uniform1f(c.u.fe,v.fe||0);gl.uniform1i(c.u.bm,v.bm||0);gl.uniform1i(c.u.mi,v.mi||0);this.draw();cur=T}
  const f=this.fin;gl.useProgram(f.p);let dst=null;if(j.read==='f')dst=this.target('f',w,h);this.to(dst,w,h);this.bind(f.u.X,0,cur);
  /* canvas rows run top-down, so flip only when drawing to the canvas */
  if(dst)gl.uniform4f(f.u.R,...rg);else gl.uniform4f(f.u.R,rg[0],rg[3],rg[2],rg[1]);
  gl.uniform2f(f.u.rg0,rg[0],rg[1]);gl.uniform2f(f.u.rg1,rg[2],rg[3]);gl.uniform2f(f.u.OS,j.W,j.H);const q=j.fin||{};gl.uniform1f(f.u.vg,q.vg||0);gl.uniform1f(f.u.vz,q.vz||0);gl.uniform2f(f.u.vc,...(q.vc||[.5,.5]));gl.uniform1f(f.u.gr,q.gr||0);gl.uniform1f(f.u.gs,q.gs||1);gl.uniform1f(f.u.flat_,j.flat?1:0);this.draw();
  if(j.read==='f'){const o=new Float32Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,o);return o}
  return this.cv}
 texFrom(src,old){const gl=this.gl,t=old||this.tex(0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);if(!old){gl.generateMipmap(gl.TEXTURE_2D);this.par(true)}else this.par(false);return t}
}
