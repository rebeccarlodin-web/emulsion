/* Emulsion – adjustments, filters, suggestions */
const PDEF={ // key:[label,min,max,group,pro]
 exposure:['Exposure',-4,4,'Light'],contrast:['Contrast',-100,100,'Light'],highlights:['Highlights',-100,100,'Light'],shadows:['Shadows',-100,100,'Light'],whites:['Whites',-100,100,'Light',1],blacks:['Blacks',-100,100,'Light',1],
 temp:['Warmth',-100,100,'Colour'],tint:['Tint',-100,100,'Colour',1],vibrance:['Vibrance',-100,100,'Colour'],saturation:['Saturation',-100,100,'Colour',1],mono:['Black and white',0,100,'Colour'],
 texture:['Texture',-100,100,'Detail',1],clarity:['Clarity',-100,100,'Detail'],dehaze:['Dehaze',-100,100,'Detail'],sharpen:['Sharpen',0,100,'Detail'],denoise:['Reduce noise',0,100,'Detail'],
 hdr:['HDR',0,100,'Effects'],drama:['Drama',0,100,'Effects'],
 glow:['Glow',0,100,'Effects'],fade:['Fade',0,100,'Effects'],vignette:['Vignette',-100,100,'Effects'],vignetteSize:['Vignette size',-100,100,'Effects'],grain:['Grain',0,100,'Effects'],grainSize:['Grain size',0,100,'Effects',1]};
const HUES=[['red','Reds','#e5484d'],['orange','Oranges','#f08a3c'],['yellow','Yellows','#e6c62f'],['green','Greens','#4fb35a'],['aqua','Aquas','#3dbdb8'],['blue','Blues','#4a83e8'],['purple','Purples','#8f63e0'],['magenta','Magentas','#d652b0']];
const newStage=()=>({looks:[],adj:{}});
const newEdit=()=>({...newStage(),layers:[],geo:{x:0,y:0,w:1,h:1,ang:0,rot:0,fh:0,fv:0,px:0,py:0,ratio:'free'},heals:[],overlays:[],texts:[],draws:[]});
const clone=o=>JSON.parse(JSON.stringify(o));
const isPlain=e=>!e||JSON.stringify(e)===JSON.stringify(newEdit());
const F0=(id,name,cat,adj,tags)=>({id,name,cat,adj,tags:tags||''});
/* curves: arrays of [x,y] 0..1; grade: s/m/h = [hue 0-360, amount 0-100] */
const FILTERS=[
 F0('daylight','Clean daylight','Natural',{exposure:.15,contrast:10,highlights:-25,shadows:22,vibrance:18,clarity:8}),
 F0('soft-morning','Soft morning','Natural',{exposure:.2,contrast:-12,highlights:-30,shadows:25,temp:12,vibrance:8,glow:22,fade:12}),
 F0('open-shade','Open shade','Natural',{exposure:.3,shadows:45,highlights:-20,temp:10,vibrance:15,contrast:6}),
 F0('landscape','Wide vista','Natural',{contrast:16,highlights:-45,shadows:30,clarity:28,dehaze:22,vibrance:30,texture:14}),
 F0('portrait','Portrait soft','Natural',{exposure:.12,contrast:-6,highlights:-18,shadows:16,texture:-32,clarity:-10,temp:5,vibrance:10,hsl:{orange:[0,-6,10]}}),
 F0('plate','Fresh plate','Natural',{exposure:.25,contrast:12,temp:8,vibrance:26,clarity:12,highlights:-15,sharpen:20}),
 F0('gold-200','Gold 200','Film',{temp:20,tint:4,contrast:10,fade:22,vibrance:12,grain:16,curves:{b:[[0,.06],[.5,.48],[1,.92]]},grade:{h:[42,14]}}),
 F0('portra','Porcelain 400','Film',{exposure:.18,contrast:-8,highlights:-22,shadows:20,temp:8,saturation:-8,fade:16,grain:10,grade:{s:[190,10],h:[36,10]},hsl:{green:[10,-22,4],orange:[0,-4,8]}}),
 F0('chrome64','Chrome 64','Film',{contrast:28,saturation:10,shadows:-12,clarity:10,temp:4,hsl:{red:[0,14,-6],blue:[-6,16,-14]},grain:8}),
 F0('teal-neg','Pacific negative','Film',{contrast:12,fade:18,grade:{s:[188,26],m:[180,6],h:[34,16]},vibrance:8,grain:14}),
 F0('expired','Expired roll','Film',{fade:46,contrast:-8,temp:10,tint:16,saturation:-12,grain:34,vignette:-18,curves:{g:[[0,.04],[.5,.53],[1,.95]]}}),
 F0('instant','Instant print','Film',{exposure:.2,fade:38,contrast:8,temp:14,saturation:-10,vignette:-24,glow:12,grade:{s:[210,14],h:[50,14]}}),
 F0('silver','Silver gelatin','Mono',{mono:100,contrast:22,clarity:16,grain:18,hsl:{orange:[0,0,10],blue:[0,0,-18]}}),
 F0('noir','Night noir','Mono',{mono:100,contrast:55,blacks:-30,highlights:10,clarity:22,vignette:-42,grain:26}),
 F0('platinum','Platinum','Mono',{mono:100,contrast:-10,shadows:24,fade:22,grade:{s:[34,10],m:[34,6],h:[44,6]},grain:8}),
 F0('red-filter','Red filter sky','Mono',{mono:100,contrast:30,dehaze:24,hsl:{blue:[0,0,-70],aqua:[0,0,-50],red:[0,0,25],orange:[0,0,18]},grain:12}),
 F0('golden','Golden hour','Mood',{temp:34,tint:6,highlights:-18,shadows:12,vibrance:20,glow:18,grade:{s:[18,10],h:[44,24]}}),
 F0('blue-hour','Blue hour','Mood',{temp:-32,exposure:-.15,contrast:12,shadows:14,vibrance:12,grade:{s:[226,28],h:[210,8]}}),
 F0('cinema','Two-tone cinema','Mood',{contrast:20,highlights:-20,saturation:-6,grade:{s:[195,34],h:[32,28]},vignette:-20,fade:10}),
 F0('fog','Low cloud','Mood',{dehaze:-32,contrast:-14,saturation:-30,temp:-8,fade:20}),
 F0('forest','Deep forest','Mood',{exposure:-.12,contrast:14,highlights:-30,hsl:{green:[18,-28,-16],yellow:[24,-30,-10]},grade:{s:[160,14],h:[46,10]},fade:10}),
 F0('pop','Colour pop','Vivid',{contrast:20,vibrance:52,saturation:12,clarity:14,highlights:-15}),
 F0('neon','Neon street','Vivid',{contrast:26,temp:-14,tint:22,vibrance:36,clarity:18,glow:20,grade:{s:[258,30],h:[320,12]}}),
 F0('hdr','High detail','Vivid',{highlights:-60,shadows:60,clarity:42,texture:28,vibrance:22,contrast:10}),
 F0('punch','Punch','Vivid',{exposure:.1,contrast:34,blacks:-14,whites:12,vibrance:24,sharpen:24})];
FILTERS.push(
 F0('hdr-natural','HDR, natural','HDR',{hdr:52,vibrance:8}),
 F0('hdr-scape','HDR, landscape','HDR',{hdr:78,dehaze:10,vibrance:16,sharpen:12}),
 F0('hdr-people','HDR, people','HDR',{hdr:42,texture:-26,temp:4,vibrance:6}),
 F0('hdr-fine','HDR, fine detail','HDR',{hdr:60,texture:30,sharpen:22}),
 F0('hdr-strong','HDR, strong','HDR',{hdr:100,clarity:24,texture:18,vibrance:20,saturation:6}),
 F0('drama-1','Drama','Drama',{drama:62}),
 F0('drama-2','Drama, full','Drama',{drama:100,contrast:8}),
 F0('drama-bright','Drama, bright','Drama',{drama:66,exposure:.45,highlights:-12}),
 F0('drama-dark','Drama, dark','Drama',{drama:74,exposure:-.5,vignette:-26}),
 F0('drama-storm','Storm','Drama',{drama:88,temp:-14,dehaze:18,saturation:-18,vignette:-18}),
 F0('drama-mono','Drama, black and white','Drama',{drama:86,mono:100,contrast:14,grain:8}));
const CATS=['HDR','Drama','Natural','Film','Mono','Mood','Vivid'];
/* Enhance: worked out for each photo from its own light, colour, noise and skin */
function enhanceAdj(a,ex){const c=(v,l,h)=>Math.round(Math.max(l,Math.min(h,v))),o=autoAdj(a),skin=Math.min(1,a.skin*4),iso=ex?.iso||0;
 o.exposure=Math.round(Math.max(-.3,Math.min(1,(o.exposure||0)*.8))*20)/20;const range=Math.max(0,Math.min(1,(a.clipHi*6+a.clipLo*3)*.6+(a.low-.55)*1.1));o.hdr=c(22+range*34-skin*10,14,56);o.highlights=c((o.highlights||0)*.7,-55,0);o.shadows=c((o.shadows||0)*.45,0,30);o.contrast=c((o.contrast||0)*.8+7,2,26);
 o.vibrance=c((.5-a.color)*52+6,4,30);if(a.color>.62)o.saturation=-4;o.clarity=c(10-skin*8,0,14);o.texture=c(skin>.35?-14*skin:8,-14,8);o.sharpen=c(iso>1600?12:24,10,24);o.denoise=c(iso>400?Math.log2(iso/400)*14:0,0,60);
 if(a.sky>.35&&a.skin<.12)o.dehaze=c(8+(.6-a.low)*20,4,16);const cast=Math.abs(a.cast[0])+Math.abs(a.cast[1]);delete o.temp;if(cast>.1&&a.color<.45&&a.sky<.3&&a.blue<.25)o.temp=c(-a.warm*45,-16,16);for(const k in o)if(!o[k])delete o[k];return o}
const ENH={id:'enhance',name:'Enhance',cat:'Suggested'};
let CUSTOM=[]; // saved combinations {id,name,cat:'Saved',looks,adj,layers:[{kind,...}]}
const filterById=id=>id==='enhance'?ENH:FILTERS.find(f=>f.id===id)||CUSTOM.find(f=>f.id===id);
const looksName=l=>filterById(l.id)?.name||l.name||'Removed filter';

const satPt=(x,a)=>Math.max(-a,Math.min(a,x));
/* merge the filter stack and manual sliders of a stage into one parameter set */
function resolve(st,depth=0){const o={hsl:{},grade:{s:[0,0,0],m:[0,0,0],h:[0,0,0]},bal:0,curves:[]};for(const k in PDEF)o[k]=0;
 const add=(a,k)=>{for(const p in PDEF)if(a[p])o[p]+=a[p]*k;if(a.hsl)for(const h in a.hsl){const z=o.hsl[h]||(o.hsl[h]=[0,0,0]);a.hsl[h].forEach((v,i)=>z[i]+=v*k)}
  if(a.grade)for(const g of['s','m','h'])if(a.grade[g]){const[h,s]=a.grade[g],r=h*Math.PI/180;const c=[Math.cos(r),Math.cos(r-2.0944),Math.cos(r+2.0944)];for(let i=0;i<3;i++)o.grade[g][i]+=c[i]*s/100*k}
  if(a.bal)o.bal+=a.bal*k;if(a.curves)o.curves.push([a.curves,k])};
 for(const l of st.looks||[]){const f=l.src||filterById(l.id);if(!f)continue;const k=(l.amt??100)/100;if(f.looks&&depth<3){const r=f.looks;for(const q of r){const g=q.src||filterById(q.id);if(!g)continue;if(g.adj)add(g.adj,k*(q.amt??100)/100);for(const z of g.looks||[]){const y=z.src||filterById(z.id);if(y?.adj)add(y.adj,k*(q.amt??100)*(z.amt??100)/1e4)}}}if(f.adj)add(f.adj,k)}
 add(st.adj||{},1);for(const p in PDEF){const[,a,b]=PDEF[p];o[p]=Math.max(a,Math.min(b,o[p]))}return o}
function spline(pts){ // monotone cubic
 const p=pts.slice().sort((a,b)=>a[0]-b[0]),n=p.length;if(n<2)return x=>x;const d=[],m=[];for(let i=0;i<n-1;i++)d.push((p[i+1][1]-p[i][1])/Math.max(1e-6,p[i+1][0]-p[i][0]));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
 for(let i=0;i<n-1;i++){if(d[i]===0){m[i]=m[i+1]=0;continue}const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;if(s>9){const t=3/Math.sqrt(s);m[i]=t*a*d[i];m[i+1]=t*b*d[i]}}
 return x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];let i=0;while(x>p[i+1][0])i++;const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*p[i][1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*p[i+1][1]+(t3-t2)*h*m[i+1]}}
const _f=new Float32Array(1),_i=new Uint32Array(_f.buffer);
function toHalf(v){_f[0]=v;const x=_i[0],s=x>>>16&0x8000;let e=(x>>>23&255)-112,m=x>>>13&0x3ff;if(e<=0){if(e<-10)return s;m=(x&0x7fffff|0x800000)>>(14-e);return s|m}if(e>=31)return s|0x7bff;return s|e<<10|m}
const fromHalf=h=>{const s=h&0x8000?-1:1,e=h>>10&31,m=h&1023;return e?s*2**(e-15)*(1+m/1024):s*2**-14*(m/1024)};
const HALF8=Uint16Array.from({length:256},(_,i)=>toHalf(i/255));
const curveCache=new Map();
function lutFor(curves){const key=JSON.stringify(curves);let r=curveCache.get(key);if(r)return r;r=new Uint16Array(1024);const fs=curves.map(([c,k])=>({k,rgb:c.rgb&&spline(c.rgb),ch:['r','g','b'].map(q=>c[q]&&spline(c[q]))}));
 for(let i=0;i<256;i++)for(let c=0;c<3;c++){let v=i/255;for(const f of fs){if(f.ch[c])v+=(f.ch[c](v)-v)*f.k;if(f.rgb)v+=(f.rgb(v)-v)*f.k;v=Math.max(0,Math.min(1,v))}r[i*4+c]=toHalf(v)}
 if(curveCache.size>200)curveCache.clear();curveCache.set(key,r);return r}
function pack(st,op=1,mask=0){const r=resolve(st),p=new Float32Array(PK*4),c=x=>x/100;
 p.set([r.exposure,c(r.contrast),c(r.highlights),c(r.shadows),c(r.whites),c(r.blacks),c(r.temp),c(r.tint),c(r.vibrance),c(r.saturation),c(r.texture),c(r.clarity),c(r.dehaze),c(r.sharpen),c(r.denoise),c(r.fade),c(r.mono),c(r.glow),op,mask]);
 p.set([...r.grade.s,r.bal/100,...r.grade.m,c(r.hdr),...r.grade.h,c(r.drama)],20);HUES.forEach(([k],i)=>{const h=r.hsl[k];if(h)for(let j=0;j<3;j++)p[32+i*3+j]=Math.max(-1,Math.min(1,h[j]/100))});
 return{p,lut:lutFor(r.curves),r}}

/* ---------- photo analysis: suggestions and auto ---------- */
function analyse(d,w,h){const H=new Float64Array(256);let R=0,G=0,B=0,sat=0,n=w*h,hue=new Float64Array(8),topB=0,topN=0,skin=0,warm=0,edge=0,rg=0,yb=0,rg2=0,yb2=0;
 for(let i=0;i<n;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],l=.299*r+.587*g+.114*b;H[l|0]++;R+=r;G+=g;B+=b;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),s=mx?(mx-mn)/mx:0;sat+=s;const a=r-g,y=(r+g)/2-b;rg+=a;yb+=y;rg2+=a*a;yb2+=y*y;
  if(s>.15&&mx>30){let q=mx===r?((g-b)/(mx-mn)+6)%6:mx===g?(b-r)/(mx-mn)+2:(r-g)/(mx-mn)+4;hue[Math.floor(q*8/6)%8]++}
  if(r>95&&g>40&&b>20&&r>g&&g>b&&r-g>12&&r-g<90&&s>.15&&s<.62&&l<235)skin++;
  const x=i%w,yy=i/w|0;if(yy<h/3){topN++;if(b>r&&b>g*.94&&l>60||s<.12&&l>150)topB++}if(x&&yy){const k=i-1;edge+=Math.abs(l-(.299*d[k*4]+.587*d[k*4+1]+.114*d[k*4+2]))}}
 const pc=q=>{let s=0;for(let i=0;i<256;i++){s+=H[i];if(s>=q*n)return i/255}return 1};const sd=(a,b)=>Math.sqrt(Math.max(0,b/n-(a/n)**2));
 let mean=0;for(let i=0;i<256;i++)mean+=H[i]*i;mean/=n*255;const hs=hue.reduce((a,b)=>a+b,1);
 return{mean,p1:pc(.01),p5:pc(.05),p50:pc(.5),p95:pc(.95),p99:pc(.99),low:pc(.95)-pc(.05),clipHi:H.slice(250).reduce((a,b)=>a+b)/n,clipLo:H.slice(0,8).reduce((a,b)=>a+b)/n,sat:sat/n,color:(Math.hypot(sd(rg,rg2),sd(yb,yb2))+.3*Math.hypot(rg/n,yb/n))/100,cast:[(R-G)/n/255,(B-G)/n/255],warm:(R-B)/n/255,sky:topB/topN,skin:skin/n,green:(hue[2]+hue[3])/hs*(hs/n),blue:(hue[4]+hue[5])/hs*(hs/n),edge:edge/n/255}}
function suggest(a){const o=[],p=(id,s,why)=>o.push({id,s,why}),c=x=>Math.max(0,Math.min(1,x));
 p('open-shade',c((.42-a.mean)*3.2)*1.05,'Lifts a dark exposure');p('hdr-natural',c(a.clipHi*6+a.clipLo*4)*c(a.low*1.3)*.95,'Recovers bright and dark areas');p('drama-1',c(a.sky*.9)*c(a.edge*14)*c(1-a.skin*4)*.7,'Adds weight to clouds and texture');
 p('landscape',c(a.sky*1.2-.25)*c(1.2-a.skin*3),'Brings out sky and distance');p('red-filter',c(a.sky-.35)*c(a.blue*2.2)*.82,'Turns blue sky dramatic in black and white');
 p('fog',c((.42-a.low)*2)*.6,'Leans into a low-contrast scene');p('punch',c((.62-a.low)*2.4)*.92,'Adds contrast to a flat photo');
 p('portrait',c(a.skin*3.2)*.95,'Kind to skin tones');p('portra',c(a.skin*2.4)*.8,'Film look that keeps skin natural');
 p('golden',c(a.warm*4)*.85,'Deepens the warm light already there');p('gold-200',c(a.warm*3)*.72,'Warm, nostalgic film');p('blue-hour',c(-a.warm*4)*c(1.1-a.mean)*.9,'Builds on the cool tones');
 p('neon',c((.3-a.mean)*3)*c(a.color*1.6)*.9,'Made for night colour');p('noir',c((.34-a.mean)*2.4)*c(1.1-a.color*1.5)*.75,'Dark scene with little colour');
 p('silver',c(.32-a.color)*2*.7,'Little colour to lose, strong tones');p('pop',c((.3-a.color)*2)*c(a.sat*4)*.75,'Wakes up muted colour');
 p('forest',c(a.green*1.8)*.85,'Calms bright greens');p('plate',c(a.warm*2.5)*c(a.mean*1.4)*c(1-a.sky*2)*.7,'Good for food and close-ups');
 p('soft-morning',c((a.mean-.5)*2.6)*.75,'Suits bright, airy light');p('cinema',.38+c(a.low-.6)*.25,'Balanced scene that takes grading well');p('daylight',.36,'A safe, natural lift');p('chrome64',c(a.color-.2)*.62+.1,'Rich slide-film colour');
 o.sort((x,y)=>y.s-x.s);const out=[],cat={};for(const s of o){const f=filterById(s.id);if((cat[f.cat]||0)>=2)continue;cat[f.cat]=(cat[f.cat]||0)+1;out.push(s);if(out.length===5)break}return out}
function autoAdj(a){const c=(v,l,h)=>Math.round(Math.max(l,Math.min(h,v)));const o={};const ev=Math.log2(Math.pow(.46,2.2)/Math.pow(Math.max(.06,a.p50*.6+a.mean*.4),2.2))*.42;o.exposure=Math.round(Math.max(-1.2,Math.min(1.4,ev))*20)/20;
 o.contrast=c((.78-a.low)*55,-10,32);o.highlights=c(-(a.clipHi*300+Math.max(0,a.p95-.82)*160),-70,0);o.shadows=c((.24-a.p5)*70+(.4-a.mean)*60,0,55);o.whites=c((.96-a.p99)*60,-10,30);o.blacks=c(-(a.p1-.02)*130,-30,8);
 o.vibrance=c((.42-a.color)*55,0,28);o.clarity=c((.72-a.low)*26+6,0,18);if(Math.abs(a.cast[0])+Math.abs(a.cast[1])>.16&&a.color<.32)o.temp=c(-a.warm*70,-22,22);for(const k in o)if(!o[k])delete o[k];return o}
