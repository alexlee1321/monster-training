// 場景、鵜鶘機甲與追兵機甲（取自自家遊戲「鵜鶘機甲大逃亡」的畫面程式，只留繪圖部分）
import * as T from 'three';
const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos, abs=Math.abs, min=Math.min, max=Math.max, PI=Math.PI;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, map=(v,a,b,c,d)=>lerp(c,d,clamp((v-a)/(b-a)));
let _seed=(Date.now()%1e9)|0;
const rnd=()=>{_seed=(_seed*1664525+1013904223)|0;return((_seed>>>8)&0xffffff)/0x1000000;};
const R=(a,b)=>a+(b-a)*rnd(), pick=a=>a[(rnd()*a.length)|0], chance=p=>rnd()<p;
function rng(s){return()=>{s=(s*1664525+1013904223)|0;return((s>>>8)&0xffffff)/0x1000000;};}
const ease={out:t=>1-(1-t)*(1-t),out3:t=>1-Math.pow(1-t,3),in2:t=>t*t,io:t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,
  back:t=>{const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);},
  elastic:t=>t<=0?0:t>=1?1:Math.pow(2,-10*t)*sin((t*10-.75)*TAU/3)+1};
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));

const C=h=>new T.Color(h);
const U={t:{value:0},off:{value:0},rim:{value:new T.Color('#5fb8ff')}};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
// 頂點屬性 aM＝(金屬, 粗糙, 發光倍數, 花紋種類)；aO＝縫隙陰影
// 花紋：0 素面 1 裝甲接縫 2 大片艦體 3 岩石 4 大樓窗戶 5 警示斜紋 6 能量流 7 刮痕鋼鐵 8 跟著能量亮
function armorMat(o={}){const m=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1});const u={uFlash:{value:0},uRage:{value:0},uEn:{value:1},uRimK:{value:o.rim===undefined?.55:o.rim},uPs:{value:o.ps||1}};m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uTm:U.t,uRim:U.rim});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aM;attribute float aO;varying vec4 vM;varying float vO;varying vec3 vLP,vLN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvM=aM;vO=aO;vLP=position;vLN=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vM;varying float vO;varying vec3 vLP,vLN;uniform float uTm,uFlash,uRage,uEn,uRimK,uPs;uniform vec3 uRim;
${NOISE}
// 不規則裝甲片：大塊反覆對切，切角＋導角＋螺栓。回傳 (離邊距離, 編號, 傾斜方向)
vec4 pan(vec2 p){vec2 c=floor(p*.5),a=c*2.,b=a+2.;for(int i=0;i<3;i++){vec2 z=b-a;float r=h21(a*1.71+b*.37+float(i)*3.1);float k=floor((.34+.32*r)*16.)/16.;if(z.x>z.y*(.75+r*.5)){float m=mix(a.x,b.x,k);if(p.x<m)b.x=m;else a.x=m;}else{float m=mix(a.y,b.y,k);if(p.y<m)b.y=m;else a.y=m;}}
 float id=h21(a+b*.37);vec2 u=p-a,v=b-p;float d=u.x;vec2 g=vec2(1.,0.);if(v.x<d){d=v.x;g=vec2(-1.,0.);}if(u.y<d){d=u.y;g=vec2(0.,1.);}if(v.y<d){d=v.y;g=vec2(0.,-1.);}
 vec2 q=vec2(id<.5?u.x:v.x,fract(id*7.)<.5?u.y:v.y);float ch=(q.x+q.y)*.707-.11;if(ch<d&&id>.25){d=ch;g=vec2(id<.5?.707:-.707,fract(id*7.)<.5?.707:-.707);}return vec4(d,id,g);}
uniform mat3 normalMatrix;vec2 tlt;float cloudy;
float seam,win,strp;`)
    .replace('#include <color_fragment>',`#include <color_fragment>
 int ty=int(vM.w+.5);vec3 an=abs(normalize(vLN));vec2 uv=an.x>an.y&&an.x>an.z?vLP.zy:an.y>an.z?vLP.xz:vLP.xy;seam=0.;win=0.;strp=0.;float mR=vM.y,mM=vM.x;
 tlt=vec2(0.);cloudy=0.;
 if(ty==1||ty==8||ty==2){float sc=ty==2?.26:uPs*.8;vec2 pp=uv*sc;float aa=fwidth(pp.x)+fwidth(pp.y);float vis=clamp(1.5-aa*7.,0.,1.);vec4 q=pan(pp);float ln=smoothstep(.013+aa*.5,.006,q.x)*vis;float bv=smoothstep(.075,.03,q.x)*smoothstep(.008,.026,q.x)*vis;float wk=uPs<.6?.4:1.;tlt=-q.zw*bv*.62*wk;
  float gr=vn(uv*7.)*.55+vn(uv*23.)*.45;float wr=smoothstep(.52,.74,gr)*smoothstep(.085,.02,q.x)*vis;
  seam=ln;diffuseColor.rgb*=(.9+q.y*.17)*(1.-ln*.6*wk)*(.93+gr*.13);if(ty!=8){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.44,.47),wr*.5*wk);mM=mix(mM,.95,wr*.6*wk);}
  if(q.y>.55&&ty!=8){vec2 f=abs(fract(pp*8.)-.5);float st=step(.82,q.y)*step(.11,q.x)*step(q.x,.2);diffuseColor.rgb*=1.-st*.45*step(.2,f.x)*vis;}
  mR=clamp(mR+(q.y-.5)*.14+ln*.4+(gr-.5)*.22,.08,1.);if(ty==2){vec4 q2=pan(uv*.9+9.);float l2=smoothstep(.012+aa*1.6,.005,q2.x)*clamp(1.3-aa*20.,0.,1.);diffuseColor.rgb*=(.92+q2.y*.12)*(1.-l2*.25*wk);}}
 else if(ty==3){float n=fbm(uv*.9)+.5*fbm(uv*3.7+9.);float la=vn(vec2(vLP.y*2.6+n*1.6,3.));diffuseColor.rgb*=(.5+n*.62)*(.84+la*.3);mR=clamp(mR-.1+n*.2,.2,1.);strp=n+la*.25;}
 else if(ty==9){float n=fbm(vLP.xz*.55),n2=fbm(vLP.xz*2.3+5.),la=vn(vec2(vLP.y*1.5+n*2.,1.));float st=smoothstep(.86,.6,normalize(vLN).y);diffuseColor.rgb*=mix(.66+n*.42+n2*.26,.5+n2*.55+la*.35,st);strp=n2*.8+n*.6+la*st*.7;}
 else if(ty==13){float gr=vn(uv*6.)*.6+vn(uv*21.)*.4;vec2 pp=uv*uPs*2.2;vec4 q=pan(pp);float vis=clamp(1.3-(fwidth(pp.x)+fwidth(pp.y))*5.,0.,1.);float st=step(.8,q.y)*step(.09,q.x)*step(q.x,.3)*step(.3,abs(fract((pp.x+pp.y)*5.)-.5)*2.);diffuseColor.rgb*=(.9+gr*.18)*(1.-st*.5*vis);float sc=smoothstep(.72,.8,vn(uv*vec2(3.,26.)))*smoothstep(.55,.75,vn(uv*2.+8.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5),sc*.28*vis);mR=clamp(mR+(gr-.5)*.25,.08,1.);}
 else if(ty==11){cloudy=1.;float n=fbm(uv*.35);diffuseColor.rgb*=.93+n*.12;}
 else if(ty==12){vec3 q=vLP*.12;float n=fbm(q.xy*2.+q.z*2.),b2=vn(vec2(q.y*7.+n*2.2,n));diffuseColor.rgb*=.55+.75*mix(n,b2,.6);strp=n*.4;}
 else if(ty==4){vec2 g=uv*vec2(1.05,.8);vec2 c=floor(g),f=fract(g);float aa=fwidth(g.x)+fwidth(g.y);float vis=clamp(1.6-aa*1.4,0.,1.);float h=h21(c+floor(vLP.zx*.05)*3.1);float col=h21(vec2(c.x,7.));float on=step(.45,h);float wx=col>.6?.12:.2;float b=smoothstep(wx,wx+.03+aa*.5,f.x)*smoothstep(1.-wx,.97-wx-aa*.5,f.x)*smoothstep(.2,.23+aa*.5,f.y)*smoothstep(.86,.83-aa*.5,f.y);b*=1.-.75*smoothstep(.03,.015,abs(f.x-.5))*vis;float sd=an.y<.5?1.:0.;b*=sd;
  float ins=.35+.65*smoothstep(.1,.9,f.y+h21(c+3.)*.4);win=b*on*(.25+h21(c*1.7)*.75)*ins;float fl=smoothstep(.07,.03,f.y)*sd*vis;diffuseColor.rgb*=(1.-b*.72)*(1.-fl*.45)*(.9+.14*vn(uv*2.));mR=mix(mR,.12,b);mM=mix(mM,.7,b);tlt=vec2(smoothstep(.06,.0,abs(f.x-wx))-smoothstep(.06,.0,abs(f.x-1.+wx)),smoothstep(.06,.0,abs(f.y-.2))-smoothstep(.06,.0,abs(f.y-.86)))*.5*sd*vis;}
 else if(ty==5){float d=fract((uv.x+uv.y)*1.1);float k=smoothstep(.48,.5,d)-smoothstep(.98,1.,d);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025),k);}
 else if(ty==7){float n=fbm(uv*vec2(1.2,9.));diffuseColor.rgb*=.7+n*.55;mR=clamp(mR+(n-.5)*.5,.08,1.);}
 float ao=vO;diffuseColor.rgb*=mix(.5,1.,ao);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=mM;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(tlt.x!=0.||tlt.y!=0.){vec3 o=an.x>an.y&&an.x>an.z?vec3(0.,tlt.y,tlt.x):an.y>an.z?vec3(tlt.x,0.,tlt.y):vec3(tlt.x,tlt.y,0.);normal=normalize(normal+normalMatrix*o);}
 if(ty==3||ty==9||ty==12){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float hx=dFdx(strp),hy=dFdy(strp);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-(ty==9?.55:.32)*clamp(12./length(vViewPosition),.12,1.)*sign(dt)*(hx*r1+hy*r2));}`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float gl=vM.z;if(ty==6)gl*=.55+.9*pow(.5+.5*sin(uTm*5.-vLP.x*2.2-vLP.y*1.7+vLP.z),3.);if(ty==8){float ff=abs(dot(normal,normalize(vViewPosition)));float sw=fbm(vLP.xy*4.+vec2(uTm*1.3,-uTm*.9))*fbm(vLP.yz*5.-uTm);gl*=uEn*(.22+pow(1.-ff,2.)*1.1+smoothstep(.14,.42,sw)*1.5);}
 totalEmissiveRadiance+=vColor.rgb*gl+vec3(1.,.78,.42)*win*mix(vec3(1.),normalize(vColor.rgb+.15)*1.6,.75)*1.5;
 float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=uRim*fr*uRimK*(gl>0.||ty==9?0.:1.)*(.4+.6*ao)*(ty==3?.35:1.);
 totalEmissiveRadiance+=vec3(1.7,.22,.05)*uRage*(seam*1.3+fr*.4)+vec3(1.,.5,.35)*uFlash*(.03+fr*.8);
 if(cloudy>.5)totalEmissiveRadiance+=vColor.rgb*(.12+.3*fr);`)
    .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=mix(.25,1.,ao*ao);reflectedLight.directDiffuse*=mix(.6,1.,ao);');};
  m.customProgramCacheKey=()=>'armor';return m;}
const mToon=armorMat({rim:.3,ps:.5}),mChase=armorMat({rim:.6,ps:.85}),mHero=armorMat({rim:.5,ps:1.9});
const mFar=mToon;
// 樹葉：一團團球面切成小葉片，邊緣鏤空
const mLeaf=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.75,side:T.DoubleSide});mLeaf.onBeforeCompile=s=>{s.uniforms.uTm=U.t;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aO;attribute vec4 aM;varying float vO,vK;varying vec3 vLP,vLN;uniform float uTm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=aO;vK=aM.w;vLP=position;vLN=normal;transformed.x+=sin(uTm*1.7+position.x*.5+position.y)*.05;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vO,vK;varying vec3 vLP,vLN;${NOISE}
vec3 lf;`).replace('#include <color_fragment>',`#include <color_fragment>
 vec3 an=abs(normalize(vLN));vec2 uv=(an.x>an.y&&an.x>an.z?vLP.zy:an.y>an.z?vLP.xz:vLP.xy)*(vK>14.5?vec2(3.4,1.5):vec2(3.3));if(vK<14.5)uv=mat2(.8,.6,-.6,.8)*uv;vec2 bp=vec2(0.);float bd=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=floor(uv)+vec2(i,j);vec2 o=vec2(h21(c),h21(c+31.));vec2 r=uv-c-o;float a=o.x*6.28;r=mat2(cos(a),sin(a),-sin(a),cos(a))*r;float d=length(r*vec2(1.,2.1));if(d<bd){bd=d;bp=c;}}
 float id=h21(bp+7.);lf=vec3(h21(bp+1.)-.5,h21(bp+2.)-.3,h21(bp+3.)-.5);float edge=1.-abs(dot(normalize(normalize(vNormal)),normalize(vViewPosition)));if(vK<13.5||vK>14.5){if(edge+smoothstep(.25,.75,bd)*.5>1.02-id*.12)discard;}else{bd=0.;lf*=.1;id=.7;}
 diffuseColor.rgb*=(.5+id*.75)*mix(.35,1.,vO)*(1.-smoothstep(.45,.8,bd)*.55);`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+lf*.9);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.1*vO;');};mLeaf.customProgramCacheKey=()=>'leaf';
const mFlame=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
const mGlow=new T.MeshStandardMaterial({color:'#9fdcff',transparent:true,opacity:.22,metalness:.1,roughness:.05,depthWrite:false});
// ---- 建模積木 ----
const GEO={};const geo=(k,f)=>GEO[k]||(GEO[k]=f());
function flat(g){const n=g.index?g.toNonIndexed():g;n.computeVertexNormals();return n;}
// 倒角方塊：平面＋斜邊＋斜角。tp:[上面x縮放, 上面z縮放, 上面往x推, 上面往z推]
function cboxGeo(w,h,d,c,tp){c=min(c,w*.49,h*.49,d*.49);const X=w/2,Y=h/2,Z=d/2,V=[];const f=(x,y,z)=>{if(tp){const q=(y+Y)/h;x=x*lerp(1,tp[0],q)+(tp[2]||0)*q;z=z*lerp(1,tp[1],q)+(tp[3]||0)*q;}return[x,y,z];};
  const pt=(sx,sy,sz,a)=>f(sx*(X-(a===0?0:c)),sy*(Y-(a===1?0:c)),sz*(Z-(a===2?0:c)));const tri=(a,b,e,n)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]];const cx=u[1]*v[2]-u[2]*v[1],cy=u[2]*v[0]-u[0]*v[2],cz=u[0]*v[1]-u[1]*v[0];if(cx*n[0]+cy*n[1]+cz*n[2]<0)V.push(...a,...e,...b);else V.push(...a,...b,...e);};
  const quad=(a,b,e,g,n)=>{tri(a,b,e,n);tri(a,e,g,n);};
  for(const s of[1,-1]){quad(pt(s,1,1,0),pt(s,-1,1,0),pt(s,-1,-1,0),pt(s,1,-1,0),[s,0,0]);quad(pt(1,s,1,1),pt(-1,s,1,1),pt(-1,s,-1,1),pt(1,s,-1,1),[0,s,0]);quad(pt(1,1,s,2),pt(-1,1,s,2),pt(-1,-1,s,2),pt(1,-1,s,2),[0,0,s]);
    for(const q of[1,-1]){quad(pt(s,q,1,0),pt(s,q,-1,0),pt(s,q,-1,1),pt(s,q,1,1),[s,q,0]);quad(pt(s,1,q,0),pt(s,-1,q,0),pt(s,-1,q,2),pt(s,1,q,2),[s,0,q]);quad(pt(1,s,q,1),pt(-1,s,q,1),pt(-1,s,q,2),pt(1,s,q,2),[0,s,q]);for(const r of[1,-1])tri(pt(s,q,r,0),pt(s,q,r,1),pt(s,q,r,2),[s,q,r]);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.computeVertexNormals();
  g.userData.f=[];for(const s of[1,-1]){g.userData.f.push([pt(s,1,1,0),pt(s,-1,1,0),pt(s,-1,-1,0),pt(s,1,-1,0)],[pt(1,s,1,1),pt(-1,s,1,1),pt(-1,s,-1,1),pt(1,s,-1,1)],[pt(1,1,s,2),pt(-1,1,s,2),pt(-1,-1,s,2),pt(1,-1,s,2)]);}return g;}
// 把面做成一片片墊高的裝甲板：fs 四邊形、gap 縫寬、hi 墊高、mn 太小的面不做
function plateGeo(fs,gap,hi,mn,ctr){const V=[];const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(...a),mix=(a,b,q)=>a.map((v,i)=>v+(b[i]-v)*q),cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const one=(q,k)=>{const e=[0,1,2,3].map(i=>len(sub(q[(i+1)%4],q[i])));const w=min((e[0]+e[2])/2,9),h=(e[1]+e[3])/2;if(min(e[0],e[2])<mn*.35||min(e[1],e[3])<mn*.35||w<mn||h<mn)return;
    if(k<2&&w>h*2.1&&w>mn*3.4){const t=k?.42:.56;const a=mix(q[0],q[1],t),b=mix(q[3],q[2],t);one([q[0],a,b,q[3]],k+1);one([a,q[1],q[2],b],k+1);return;}if(k<2&&h>w*2.1&&h>mn*3.4){const t=k?.58:.44;const a=mix(q[1],q[2],t),b=mix(q[0],q[3],t);one([q[0],q[1],a,b],k+1);one([b,a,q[2],q[3]],k+1);return;}
    let n=cr(sub(q[1],q[0]),sub(q[3],q[0]));const L=len(n)||1;n=n.map(v=>v/L);const c=[0,1,2].map(i=>(q[0][i]+q[1][i]+q[2][i]+q[3][i])/4);if((c[0]-ctr[0])*n[0]+(c[1]-ctr[1])*n[1]+(c[2]-ctr[2])*n[2]<0)n=n.map(v=>-v);
    const ins=(g,o)=>[0,1,2,3].map(i=>{const u=sub(q[(i+1)%4],q[i]),v=sub(q[(i+3)%4],q[i]);const lu=len(u)||1,lv=len(v)||1,a=min(g/lu,.4),b=min(g/lv,.4);return[0,1,2].map(j=>q[i][j]+u[j]*a+v[j]*b+n[j]*o);});
    const B=ins(gap,-hi*.2),M=ins(gap*1.05,hi*.6),T0=ins(gap+hi*.55,hi);const tri=(a,b,d,m)=>{const x=cr(sub(b,a),sub(d,a));if(x[0]*m[0]+x[1]*m[1]+x[2]*m[2]<0)V.push(...a,...d,...b);else V.push(...a,...b,...d);};
    tri(T0[0],T0[1],T0[2],n);tri(T0[0],T0[2],T0[3],n);for(let i=0;i<4;i++){const j=(i+1)%4;const m=sub(mix(T0[i],T0[j],.5),c);for(const[P,Q]of[[B,M],[M,T0]]){tri(P[i],P[j],Q[j],m);tri(P[i],Q[j],Q[i],m);}}};
  for(const q of fs)one(q,0);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.computeVertexNormals();return V.length?g:null;}
// 放樣裝甲：沿 x 排列斷面 [x, 上高, 下高, 半寬, 切角, y偏移, 上緣半寬比]
function loftGeo(S){const V=[];const ring=s=>{const[x,u,l,w,c=.2,y=0,k=1]=s,cc=min(c,w*.9,(u+l)*.45),wt=w*k;return[[x,y+u,-(wt-cc)],[x,y+u,wt-cc],[x,y+u-cc,wt],[x,y-l+cc,w],[x,y-l,w-cc],[x,y-l,-(w-cc)],[x,y-l+cc,-w],[x,y+u-cc,-wt]].map(p=>[p[0],p[1],p[2]]);};
  const R0=S.map(ring);const t=(a,b,c)=>V.push(...a,...b,...c);for(let i=0;i<R0.length-1;i++){const A=R0[i],B=R0[i+1];for(let j=0;j<8;j++){const k=(j+1)%8;t(A[j],A[k],B[k]);t(A[j],B[k],B[j]);}}
  const cap=(A,fl)=>{for(let j=1;j<7;j++)fl?t(A[0],A[j],A[j+1]):t(A[0],A[j+1],A[j]);};cap(R0[0],0);cap(R0[R0.length-1],1);
  // 方向統一朝外
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));let cx=0,cy=0,n=V.length/3;for(let i=0;i<n;i++){cx+=V[i*3]/n;cy+=V[i*3+1]/n;}
  const P=g.attributes.position;let vol=0;const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(let i=0;i<n;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);vol+=a.dot(b.cross(c));}
  if(vol<0)for(let i=0;i<n;i+=3){const x=P.getX(i+1),y=P.getY(i+1),z=P.getZ(i+1);P.setXYZ(i+1,P.getX(i+2),P.getY(i+2),P.getZ(i+2));P.setXYZ(i+2,x,y,z);}g.computeVertexNormals();g.userData.f=[];for(let i=0;i<R0.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;g.userData.f.push([R0[i][j],R0[i][k],R0[i+1][k],R0[i+1][j]]);}g.userData.c=[(S[0][0]+S[S.length-1][0])/2,cy,0];return g;}
const MT={P:[.45,.3,0,1],F:[.85,.42,0,1],S:[1,.3,0,0],D:[.6,.55,0,0],G:[0,.4,1.7,0],E:[0,.4,2,6],Q:[0,.25,1.5,8],H:[.7,.45,0,2],R:[0,.95,0,3],W:[.4,.5,0,4],Y:[.3,.45,0,5],M:[1,.36,0,7],I:[.1,.08,0,0],B:[0,.8,0,0]};
class Bld{constructor(det){this.p=[];this.n=[];this.c=[];this.m=[];this.o=null;this.a='P';this.det=det||0;}
  // 裝甲板：底色壓暗，上面蓋一層墊高的板子
  arm(g,x,y,z,col,o){const k=o.m||this.a;if(!this.det||!g.userData.f||(k!=='P'&&k!=='H')||o.np)return this.add(g,x,y,z,col,o);const d=this.det;if(g.userData.pl===undefined||g.userData.pd!==d){g.userData.pd=d;g.userData.pl=plateGeo(g.userData.f,d*.075,d*.14,d*1.25,g.userData.c||[0,0,0]);}
    if(!g.userData.pl)return this.add(g,x,y,z,col,o);const dk='#'+C(col).lerp(C('#10141c'),.55).getHexString();this.add(g,x,y,z,dk,{...o,c2:null,m:'F'});return this.add(g.userData.pl,x,y,z,col,{...o,ty:o.ty===undefined?13:o.ty});}
  mt(k){this.a=k;return this;}
  add(g,x,y,z,col,o={}){if(g.index)g=g.userData.ni||(g.userData.ni=g.toNonIndexed());const s=o.s===undefined?[1,1,1]:typeof o.s==='number'?[o.s,o.s,o.s]:o.s,r=o.r||[0,0,0];const M=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(r[0],r[1],r[2],o.ord||'XYZ')),new T.Vector3(...s));if(this.pre)M.premultiply(this.pre);
    this.put(g,M,col,o,1);if(o.mir)this.put(g,M,col,o,-1);return this;}
  put(g,M,col,o,mz){const N=new T.Matrix3().getNormalMatrix(M),P=g.attributes.position,Q=g.attributes.normal,v=new T.Vector3(),c1=C(col),c2=o.c2?C(o.c2):null,m=MT[o.m||this.a],gl=o.g===undefined?m[2]:o.g;
    let y0=0,yh=1;if(c2){g.computeBoundingBox();y0=g.boundingBox.min.y;yh=g.boundingBox.max.y-y0||1;}const flip=(mz<0)!==(M.determinant()<0);const idx=flip?[0,2,1]:[0,1,2];
    for(let i=0;i<P.count;i+=3)for(const k of idx){const j=i+k;v.fromBufferAttribute(P,j);const q=(v.y-y0)/yh;v.applyMatrix4(M);this.p.push(v.x,v.y,v.z*mz);v.fromBufferAttribute(Q,j).applyMatrix3(N).normalize();this.n.push(v.x,v.y,v.z*mz);
      if(c2)this.c.push(lerp(c2.r,c1.r,q),lerp(c2.g,c1.g,q),lerp(c2.b,c1.b,q));else this.c.push(c1.r,c1.g,c1.b);this.m.push(m[0],m[1],gl,o.ty===undefined?m[3]:o.ty);if(this.o)this.o.push(o.o===undefined?1:o.o);}}
  box(w,h,d,x,y,z,col,o={}){const c=o.c===undefined?min(w,h,d)*.16:o.c;return this.arm(geo('b'+[w,h,d,c].map(v=>v.toFixed(3))+(o.tp||''),()=>c<=0?flat(new T.BoxGeometry(w,h,d)):cboxGeo(w,h,d,c,o.tp)),x,y,z,col,o);}
  loft(S,x,y,z,col,o={}){return this.arm(loftGeo(S),x,y,z,col,o);}
  ext(p,d,x,y,z,col,o={}){const be=o.b===undefined?min(.05,d*.3):o.b;const s=new T.Shape();s.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)s.lineTo(p[i],p[i+1]);const g=new T.ExtrudeGeometry(s,{depth:d-be*2,bevelEnabled:be>0,bevelSize:be,bevelOffset:-be,bevelThickness:be,bevelSegments:1});g.translate(0,0,-(d-be*2)/2);return this.add(flat(g),x,y,z,col,o);}
  sph(r,x,y,z,col,o={}){const s=o.s||[1,1,1],q=o.q||[18,12];return this.add(geo('s'+q,()=>new T.SphereGeometry(1,q[0],q[1])),x,y,z,col,{...o,s:[r*s[0],r*s[1],r*s[2]]});}
  dome(r,x,y,z,col,o={}){const s=o.s||[1,1,1];return this.add(geo('do',()=>new T.SphereGeometry(1,20,8,0,TAU,0,PI/2)),x,y,z,col,{...o,s:[r*s[0],r*s[1],r*s[2]]});}
  cyl(r0,r1,h,x,y,z,col,o={}){const n=o.n||16;return this.add(geo('c'+(r0/(r1||1e-3)).toFixed(3)+n+(o.fl||''),()=>{const g=new T.CylinderGeometry(r0/(r1||1),1,1,n);return n<9?flat(g):g;}),x,y,z,col,{...o,s:[r1,h,r1]});}
  // 圓柱沿 x 方向
  cx(r0,r1,h,x,y,z,col,o={}){return this.cyl(r0,r1,h,x,y,z,col,{...o,r:[0,0,-PI/2]});}
  cz(r0,r1,h,x,y,z,col,o={}){return this.cyl(r0,r1,h,x,y,z,col,{...o,r:[PI/2,0,0]});}
  cone(r,h,x,y,z,col,o={}){const n=o.n||12;return this.add(geo('k'+n,()=>{const g=new T.ConeGeometry(1,1,n);return n<9?flat(g):g;}),x,y,z,col,{...o,s:o.s?[r*o.s[0],h*o.s[1],r*o.s[2]]:[r,h,r]});}
  tor(r,q,x,y,z,col,o={}){return this.add(geo('t'+(q/r).toFixed(3)+(o.arc||0)+(o.n||24),()=>new T.TorusGeometry(1,q/r,8,o.n||24,o.arc||TAU)),x,y,z,col,{...o,s:r});}
  tube(pts,r,col,o={}){const cu=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));return this.add(new T.TubeGeometry(cu,o.n||14,r,o.k||8,false),0,0,0,col,o);}
  rock(r,x,y,z,col,o={}){const s=o.s||[1,1,1],k=(((x*7+z*13+y*3)|0)%5+5)%5;return this.add(geo('rk'+k,()=>{const g=new T.IcosahedronGeometry(1,2),P=g.attributes.position,R1=rng(k*77+5),pl=[];for(let i=0;i<11;i++){const y=1-2*(i+.5)/11,q=Math.sqrt(1-y*y),a=i*2.4+R1()*.9;pl.push([cos(a)*q,y,sin(a)*q,.66+R1()*.36]);}const v=new T.Vector3();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).normalize();let d=1.12;for(const p of pl){const c=v.x*p[0]+v.y*p[1]+v.z*p[2];if(c>.05)d=min(d,p[3]/c);}d+=sin(v.x*9+k)*sin(v.y*8)*sin(v.z*10)*.05;P.setXYZ(i,v.x*d,v.y*d,v.z*d);}return flat(g);}),x,y,z,col,{m:'R',...o,s:[r*s[0],r*s[1],r*s[2]],r:o.r||[x,z,y]});}
  crys(r,h,x,y,z,col,o={}){return this.add(geo('cr',()=>flat(new T.LatheGeometry([[0,0],[.7,0],[1,.66],[0,1]].map(p=>new T.Vector2(p[0],p[1])),6))),x,y,z,col,{m:'I',...o,s:[r,h,r]});}
  geo(ao=1){const n=this.p.length/3,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('aM',new T.Float32BufferAttribute(this.m,4));g.setAttribute('aO',new T.BufferAttribute(ao?bakeAO(this.p,this.n,n,ao):this.o?Uint8Array.from(this.o,v=>v*255):new Uint8Array(n).fill(255),1,true));g.computeBoundingSphere();return g;}
}
// 縫隙陰影：把模型切成小方格，看每個點四周被擋住多少
function bakeAO(p,nr,n,k){let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let i=0;i<n*3;i++){const j=i%3;if(p[i]<a[j])a[j]=p[i];if(p[i]>b[j])b[j]=p[i];}
  const sz=max(b[0]-a[0],b[1]-a[1],b[2]-a[2],.01),N=k>1?56:34,cs=sz/N,d=[0,1,2].map(j=>Math.ceil((b[j]-a[j])/cs)+3),X=d[0],XY=d[0]*d[1],occ=new Uint8Array(XY*d[2]),id=(x,y,z)=>((x-a[0])/cs+1|0)+((y-a[1])/cs+1|0)*X+((z-a[2])/cs+1|0)*XY;
  for(let t=0;t<n;t+=3){const i=t*3;const ax=p[i],ay=p[i+1],az=p[i+2],ux=p[i+3]-ax,uy=p[i+4]-ay,uz=p[i+5]-az,vx=p[i+6]-ax,vy=p[i+7]-ay,vz=p[i+8]-az;const L=max(abs(ux)+abs(uy)+abs(uz),abs(vx)+abs(vy)+abs(vz)),m=min(40,Math.ceil(L/cs));for(let q=0;q<=m;q++)for(let r=0;r<=m-q;r++){const s=q/m||0,w=r/m||0;occ[id(ax+ux*s+vx*w,ay+uy*s+vy*w,az+uz*s+vz*w)]=1;}}
  const D=[];for(let i=0;i<14;i++){const y=1-2*(i+.5)/14,r=Math.sqrt(1-y*y);D.push([cos(i*2.4)*r,y,sin(i*2.4)*r]);}
  const out=new Uint8Array(n),mem=new Map();for(let i=0;i<n;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],nx=nr[i*3],ny=nr[i*3+1],nz=nr[i*3+2];const key=((x*50|0)*73856093^(y*50|0)*19349663^(z*50|0)*83492791)+((nx*3|0)*9+(ny*3|0)*3+(nz*3|0))*1e10;let v=mem.get(key);if(v===undefined){let h=0,w=0;for(const e of D){const c=e[0]*nx+e[1]*ny+e[2]*nz;if(c<.15)continue;w+=c;for(let s=2;s<8;s+=1.6){const X1=x+(e[0]*s+nx*.6)*cs,Y1=y+(e[1]*s+ny*.6)*cs,Z1=z+(e[2]*s+nz*.6)*cs;if(X1<a[0]||Y1<a[1]||Z1<a[2]||X1>b[0]||Y1>b[1]||Z1>b[2])break;if(occ[id(X1,Y1,Z1)]){h+=c*(1.1-s*.1);break;}}}v=255*clamp(1-h/w*.95,.12,1);mem.set(key,v);}out[i]=v;}return out;}
let DET=0; // 目前在做的東西要不要蓋裝甲板（數字＝最小板子尺寸）
const bld=(f,ao,det=DET)=>{const b=new Bld(det);f(b);return b.geo(ao);};
const withDet=(d,f)=>(...a)=>{const o=DET;DET=d;try{return f(...a);}finally{DET=o;}};
function mesh(g,{mat=mToon,cast=1,recv=0}={}){const m=new T.Mesh(g,mat);m.castShadow=!!cast;m.receiveShadow=!!recv;return m;}
function part(par,x,y,z,f,opt){const G=new T.Group();G.position.set(x,y,z);if(f)G.add(mesh(bld(f,2,DET),opt));par&&par.add(G);return G;}
const grp=(par,x=0,y=0,z=0)=>part(par,x,y,z);
// ---- 天空 ----
const skyU={a:{value:C('#000')},b:{value:C('#000')},c:{value:C('#000')},sun:{value:new T.Vector3(.5,.25,-1)},sc:{value:C('#fff')},k:{value:0},star:{value:0},cl:{value:0},cc:{value:C('#fff')},tm:U.t};
const mSky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 d;uniform vec3 a,b,c,sun,sc,cc;uniform float k,star,cl,tm;${NOISE}
void main(){vec3 v=normalize(d);float h=v.y;vec3 col=h>0.?mix(b,a,pow(clamp(h*1.5,0.,1.),.62)):mix(b,c,clamp(-h*5.,0.,1.));vec3 s=normalize(sun);float q=max(dot(v,s),0.);
 col+=sc*(pow(q,900.)*9.+smoothstep(.9988,.9992,q)*3.+pow(q,40.)*.35+pow(q,7.)*.18);
 vec2 uv=v.xz/(abs(h)+.22);if(cl>0.){vec2 w=uv*1.1+vec2(tm*.008,0.);float n=fbm(w+fbm(w*2.)*.35);float n2=fbm(w+normalize(s.xz+.001)*.16+fbm(w*2.)*.35);float m=smoothstep(.5,.78,n+cl*.2)*smoothstep(.02,.24,h);float li=clamp(.62+(n-n2)*3.2,0.,1.3);col=mix(col,mix(cc*.62,cc*1.12,li)+sc*pow(q,6.)*.5,m*.8);}
 if(star>0.){vec3 g=floor(v*170.);float r=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);col+=vec3(.8,.9,1.)*step(.9975,r)*star*(1.2+sin(tm*3.+r*900.))*smoothstep(-.05,.2,h);}
 if(k>.5&&k<1.5){for(int i=0;i<2;i++){float f=float(i);float w=v.x*3.+f*1.7+fbm(vec2(v.x*4.+tm*.05,f*9.))*1.6;float y=h-.34-f*.13-sin(w)*.07;float m=exp(-y*y*(y>0.?26.:420.))*(.5+.5*fbm(vec2(v.x*26.+tm*.2,f)));col+=mix(vec3(.05,1.,.55),vec3(.55,.2,1.),clamp(y*5.+f*.3,0.,1.))*m*.95;}}
 if(k>1.5&&k<2.5){float n=fbm(uv*1.1+3.),n2=fbm(uv*2.7-tm*.004);col+=vec3(.75,.12,.9)*pow(n,4.)*1.25+vec3(.04,.25,.9)*pow(n2,4.)*1.4;}
 gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
let sky3=null;
// ---- 地板（路面花紋跟著世界往後流）----
function floorMat(){const u={uK:{value:0},uA:{value:C('#222')},uB:{value:C('#444')},uE:{value:C('#0ff')},uW:{value:0},uTm:U.t,uOff:U.off};const m=new T.MeshStandardMaterial({color:'#fff',metalness:1,roughness:1});m.userData.u=u;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uW,uTm,uOff;\nvec3 wv(vec2 p){vec3 r=vec3(0.);float a=.34,f=.42;vec2 d=vec2(.8,.6);for(int i=0;i<4;i++){float q=dot(p,d)*f+uTm*(1.1+float(i)*.35);r+=vec3(sin(q)*a,cos(q)*a*f*d);a*=.55;f*=1.83;d=mat2(.36,.93,-.93,.36)*d;}return r;}').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 wq=(modelMatrix*vec4(position,1.)).xyz;vec3 wh=vec3(0.);if(uW>0.){float ed=smoothstep(5.6,9.,abs(wq.z+.4));wh=wv(vec2(wq.x+uOff,wq.z))*uW*ed;objectNormal=normalize(vec3(-wh.y,wh.z,1.));}').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=wh.x;vWP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform float uK,uTm,uOff,uW;uniform vec3 uA,uB,uE;${NOISE}
vec3 hex(vec2 p){p*=vec2(1.,1.1547);p.x+=mod(floor(p.y),2.)*.5;vec2 i=floor(p),f=fract(p)-.5;return vec3(i,max(abs(f.x),abs(f.y)*.9+abs(f.x)*.35));}
vec2 voro(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 o=vec2(h21(n+g),h21(n+g+37.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}
float fR,fM,fH;vec3 fE;`).replace('#include <color_fragment>',`#include <color_fragment>
 vec2 p=vec2(vWP.x+uOff,vWP.z);int k=int(uK+.5);fE=vec3(0.);fM=.6;fR=.4;fH=0.;vec3 col=uA;float far=clamp(1.-length(vWP.xz)*.012,0.,1.);float n=fbm(p*.55);
 if(k==0){vec3 h=hex(p*.62);float e=smoothstep(.44,.485,h.z);float id=h21(h.xy);col=mix(uA,uB,id*.55+n*.3)*(1.-e*.7);fM=.85;fR=.26+id*.22+n*.12;float pu=step(.93,id)*(.5+.5*sin(uTm*3.+id*90.));fE=uE*(pu*.35*(1.-e)+e*far*.16);}
 else if(k==1){float w=smoothstep(.42,.62,fbm(p*vec2(.22,.5)+4.));col=mix(uA*(.7+n*.6),uB,.18);fM=.15+w*.5;fR=mix(.62,.05,w);float ln=smoothstep(.05,.03,abs(fract(p.y*.5+.18)-.5)*2.)*step(.45,fract(p.x*.2));fE=uE*ln*1.2*step(abs(p.y+.4),4.6);}
 else if(k==2){vec2 q=p*vec2(.45,.7);q.x+=mod(floor(q.y),2.)*.5;vec2 f=abs(fract(q)-.5);float e=smoothstep(.43,.49,max(f.x,f.y));float id=h21(floor(q));col=mix(uA*(.75+id*.35+n*.4),uB,smoothstep(.45,.75,n+e*.35));fM=.05;fR=.85-e*.1;fH=n*.6-e*.5;fE=uE*step(.88,id)*smoothstep(.36,.4,max(f.x,f.y))*(1.-smoothstep(.42,.44,max(f.x,f.y)))*(.7+.5*sin(uTm*2.+id*50.));}
 else if(k==3){vec2 w=p*.5;float a=fbm(w+vec2(uTm*.35,uTm*.2)),b2=fbm(w*2.1-vec2(uTm*.5,-uTm*.3));fH=(a+b2*.5)*1.5;float fo=smoothstep(.66,.84,a*.6+b2*.6)*smoothstep(.35,.7,vn(p*3.1+uTm*.4));col=mix(uA,uB,clamp(a*1.3-.2,0.,1.))+fo*.5;fM=.1;fR=.07+fo*.5;}
 else if(k==4){vec2 v=voro(p*.36);float e=smoothstep(.07,.0,v.y);col=mix(uA,uB,n)+e*.35;fM=.1;fR=.06+n*.32;fE=uE*e*.16;fH=n*.25+e*.12;}
 else if(k==5){vec2 v=voro(p*.42+n*.5);float e=smoothstep(.12,.0,v.y);float ho=smoothstep(.35,.75,fbm(p*.16+vec2(0.,uTm*.02)));col=uA*(.5+n*.9);fM=.1;fR=.85;fH=n*.7-e*.6;fE=uE*(pow(e,1.6)*(.25+ho*2.4)*(.8+.3*sin(uTm*2.+p.x)));}
 else if(k==6){vec2 q=p*vec2(.33,.5);vec2 f=abs(fract(q)-.5);float e=smoothstep(.465,.49,max(f.x,f.y));float id=h21(floor(q));col=mix(uA,uB,id*.6)*(1.-e*.65);fM=.8;fR=.2+id*.25;float ch=smoothstep(.06,.03,abs(fract(p.x*.16+abs(p.y+.4)*.14)-.5));fE=uE*ch*.55*step(abs(p.y+.4),1.6);}
 else if(k==7){float r=(p.y+5.2)/10.;vec3 rb=.5+.5*cos(6.283*(r*.82+vec3(0.,.33,.67))+uTm*.0);float g=smoothstep(.46,.5,abs(fract(p.x*.4)-.5))+smoothstep(.46,.5,abs(fract(p.y*.6)-.5));col=rb*.10;fM=.7;fR=.12;fE=rb*(.16+g*.42*far+.75*pow(.5+.5*sin(p.x*.5-uTm*9.+r*9.),16.));}
 else if(k==9){vec2 q=p*.12;float a=fbm(q+vec2(uTm*.03,uTm*.02)),c=fbm(q*2.6+a*1.6-vec2(uTm*.05,0.));float cr=smoothstep(.42,.62,c);col=uA*(.4+n);fM=0.;fR=.8;fH=cr*.8;fE=mix(uE*2.3+vec3(.5,.22,.0)*smoothstep(.4,.1,c),uE*.05,cr);}
 else{col=mix(uA*(.6+n*.7),uB,smoothstep(.45,.75,fbm(p*.2+7.)));fM=0.;fR=.92;fH=n*.9+fbm(p*2.4)*.3;}
 diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=fR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=fM;')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float hx=dFdx(fH),hy=dFdy(fH);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-.3*far*sign(dt)*(hx*r1+hy*r2));}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=fE;');};m.customProgramCacheKey=()=>'floor';return m;}
const mRoad=floorMat(),mSide=floorMat();
// ===== 主角：鵜鶘機甲「嘎嘎號」＝大嘴是主砲、喉囊是能量槽、羽毛是刀 =====
// a 主裝甲 b 副裝甲 c 大嘴 d 骨架 e 能量 g 飾條
const SKIN=[
 {n:'白羽原型機',p:0,a:'#e9edf5',b:'#26303f',c:'#ff7a12',d:'#1a1f2a',e:'#19d8ff',g:'#ffb62e',cr:0},
 {n:'聖誕特裝機',p:0,a:'#d3121f',b:'#f1f4f8',c:'#ffb01e',d:'#1c1a22',e:'#35ff8a',g:'#ffd35a',cr:1},
 {n:'蒼藍閃電',p:60,a:'#1557d8',b:'#dfe8f7',c:'#ffd21e',d:'#141c30',e:'#8df3ff',g:'#ffe169',cr:2},
 {n:'銀刃',p:100,a:'#b9c4d2',b:'#4d5b70',c:'#e8323a',d:'#1b2028',e:'#ff3d5a',g:'#f2f6ff',cr:3},
 {n:'暗影忍者',p:150,a:'#1b1e29',b:'#3a2a5e',c:'#8a2be8',d:'#0d0f15',e:'#c04bff',g:'#6f7a94',cr:4},
 {n:'黑金船長',p:200,a:'#17181d',b:'#7c1420',c:'#e6a21c',d:'#0e0f13',e:'#ff5a1f',g:'#ffcf4a',cr:5},
 {n:'紫電法師',p:260,a:'#5a2bd0',b:'#e8defa',c:'#ff4fb4',d:'#1a1232',e:'#ff7af0',g:'#ffd24a',cr:6},
 {n:'翠玉獵人',p:320,a:'#0c8f5a',b:'#e7efdf',c:'#ffc21e',d:'#12221c',e:'#b6ff3a',g:'#e4ff8a',cr:7},
 {n:'極光太空機',p:400,a:'#f4f8ff',b:'#7fb9ff',c:'#22c7d8',d:'#26324a',e:'#7dffe0',g:'#ff8ad8',cr:8},
 {n:'黃金王者',p:500,a:'#ffb51e',b:'#7a0f1c',c:'#fff2c4',d:'#241510',e:'#ffe45a',g:'#ff3a3a',cr:9}];
const HATS=SKIN;
// 羽刃：刀身＋發光刀刃
const blade=(b,L,W,x,y,z,r,c,e,o={})=>{const t=o.t||.07;b.ext([0,-W*.5,L*.72,-W*.42,L,W*.42,L*.16,W*.5],t,x,y,z,c,{r,ord:'YXZ',mir:o.mir,m:o.m||'P'});b.ext([L*.12,-W*.62,L*.73,-W*.56,L*1.02,W*.42,L*.72,-W*.36,L*.12,-W*.42],t*.55,x,y,z,e,{r,ord:'YXZ',mir:o.mir,m:'G',b:0,g:o.g||1.5});};
const vent=(b,x,y,z,w,h,n,o={})=>{b.box(o.dx||.05,h,w,x,y,z,'#0b0d12',{m:'B',...o});for(let i=0;i<n;i++)b.box((o.dx||.05)+.05,h/n*.42,w*.94,x,y-h/2+(i+.5)*h/n,z,o.c||'#7a8699',{m:'S',...o});};
const nozz=(b,x,y,z,r,L,o={})=>{ // 噴口朝 -x
  b.cx(r*.72,r*1.05,L,x-L/2,y,z,o.c||'#59637a',{m:'M',mir:o.mir,n:18});b.tor(r*1.02,r*.13,x-L,y,z,'#c5cfdd',{m:'S',r:[0,PI/2,0],mir:o.mir});b.tor(r*.84,r*.1,x-L*.4,y,z,o.b||'#2a303c',{m:'F',r:[0,PI/2,0],mir:o.mir});b.cx(r*.78,r*.78,.05,x-L-.005,y,z,o.e||'#19d8ff',{m:'G',g:2.4,mir:o.mir});};
const heroGeo=withDet(.13,K=>{const G={};const k=SKIN[K],{a,b:B,c,d,e,g}=k;
  G.pel=bld(b=>{b.box(.5,.34,.62,0,1.02,0,d,{m:'F'});b.box(.34,.42,.26,.2,.96,0,B,{tp:[1.2,1.3]});b.box(.12,.16,.16,.38,1,0,g,{m:'S'});for(const s of[1])b.cz(.2,.2,1.0,0,1,0,'#8b97aa',{m:'S'});},2);
  G.leg=bld(b=>{ // 反關節鳥腿；原點＝髖：大腿護甲＋液壓桿＋膝盾＋小腿推進器＋三趾鋼爪
    b.cz(.21,.21,.3,0,0,0,'#8b97aa',{m:'S'});b.cz(.13,.13,.36,0,0,0,e,{m:'G',g:1.2});
    b.loft([[-.06,.24,.22,.19,.08],[.2,.3,.29,.23,.1],[.5,.19,.2,.17,.07]],0,0,.02,a,{r:[0,0,-1.05]});b.loft([[.02,.06,.05,.2,.03],[.4,.05,.05,.16,.03]],.16,.02,.05,B,{r:[0,0,-1.05]});pistn(b,[-.12,-.06,.13],[.1,-.44,.13],.035,{mir:0});
    b.cz(.17,.17,.4,.24,-.4,0,'#97a3b5',{m:'S'});b.cz(.09,.09,.44,.24,-.4,0,d,{m:'F',n:6});b.ext([-.14,-.2,.1,-.26,.2,.0,.08,.26,-.1,.2],.34,.36,-.34,0,g,{m:'S',r:[0,0,-.15]});
    b.loft([[0,.13,.13,.12,.05],[.22,.21,.18,.18,.08],[.52,.12,.13,.12,.05]],.24,-.4,0,a,{r:[0,0,-2.35]});b.loft([[.06,.05,.05,.13,.02],[.4,.04,.04,.1,.02]],.36,-.56,0,B,{r:[0,0,-2.35]});
    b.cyl(.09,.12,.26,-.2,-.5,.1,'#59637a',{m:'M',r:[0,0,-.5]});b.cyl(.08,.08,.03,-.13,-.63,.1,e,{m:'G',g:2.2,r:[0,0,-.5]});b.cyl(.05,.05,.44,.02,-.46,-.13,'#c5cfdd',{m:'S',r:[0,0,-.72]});
    b.cz(.13,.13,.32,-.13,-.74,0,'#97a3b5',{m:'S'});b.loft([[0,.1,.1,.1,.04],[.28,.12,.12,.13,.04]],-.13,-.74,0,d,{r:[0,0,-.9],m:'F'});b.box(.3,.13,.34,.06,-.9,0,B,{c:.05,tp:[.7,.8,-.03]});
    for(const z of[-.17,0,.17]){b.loft([[0,.1,.07,.075,.03],[.24,.085,.06,.07,.03],[.36,.05,.05,.05,.02]],.08,-.93,z,c,{r:[0,-z*2.2,0]});b.cone(.06,.26,.55,-.955,z*1.85,'#dfe7f2',{m:'S',n:5,r:[0,0,-PI/2-.1]});}b.loft([[0,.07,.06,.06,.02],[.22,.03,.04,.04,.01]],-.04,-.95,0,c,{r:[0,PI,0]});},2);
  G.tor=bld(b=>{ // 胸甲
    b.box(.62,.3,.72,-.02,.02,0,d,{m:'F'});for(let i=0;i<3;i++)b.box(.66,.05,.76,-.02,-.08+i*.1,0,'#4a5568',{m:'S',c:.01});
    b.box(.95,.72,1.16,.02,.52,0,a,{c:.16,tp:[1.08,1.12,.03]});b.box(.4,.5,.72,.42,.45,0,B,{c:.1,tp:[1,1.35,.06]});b.box(.74,.16,1.24,-.02,.94,0,B,{c:.06});
    b.cx(.23,.23,.12,.66,.52,0,g,{m:'S',n:8});b.cx(.17,.17,.14,.67,.52,0,e,{m:'Q',n:8});b.tor(.2,.03,.735,.52,0,'#1a1f2a',{m:'D',r:[0,PI/2,0],n:8});
    b.ext([0,0,.34,.1,.42,.3,.1,.34],.08,.36,.64,.42,g,{m:'S',r:[0,-.55,0],mir:1});vent(b,.52,.28,.36,.24,.2,3,{mir:1});
    b.box(.22,.12,.1,.38,.84,.5,e,{m:'G',g:2,mir:1,c:.02});
    b.box(.5,.72,.7,-.6,.62,0,B,{c:.1});b.loft([[-.3,.1,.1,.34,.05],[.32,.08,.1,.46,.05]],.2,.82,0,a,{r:[0,0,-.12]});for(const y of[.2,.32])b.box(.1,.07,.5,.62,y-.02,0,'#97a3b5',{m:'S'});pistn(b,[.3,.12,.42],[.02,-.12,.34],.035,{mir:1});b.tube([[-.4,.9,.2],[-.1,1.06,.3],[.24,.94,.26]],.04,'#2a303c',{m:'F',mir:1});for(const q of[0,1]){b.cyl(.13,.15,.62,-.82,.98,.36,q?'#8b97aa':'#8b97aa',{m:'S',mir:1,r:[0,0,.3]});}b.cone(.14,.24,-.95,1.38,.36,g,{m:'S',mir:1,r:[0,0,.3],n:10});b.tor(.15,.03,-.8,.9,.36,e,{m:'G',mir:1,r:[PI/2,.3,0]});b.box(.3,.5,.36,-.72,.68,.38,a,{c:.08,mir:1});nozz(b,-.78,.42,.32,.22,.36,{mir:1,e});b.box(.08,.44,.06,-.87,.72,0,e,{m:'G',g:2.2});
    for(let i=-1;i<=1;i++)blade(b,.95-abs(i)*.14,.22,-.62,.12,i*.16,[0,PI+i*.24,-.5],i?B:a,e,{t:.05});},2);
  G.pau=bld(b=>{ // 三層肩甲；原點＝肩
    b.sph(.23,0,0,0,'#97a3b5',{m:'S'});b.box(.78,.4,.52,-.02,.14,.2,a,{c:.13,tp:[.78,.7,-.03,-.06],r:[.22,0,0]});b.box(.62,.13,.42,-.05,.37,.14,B,{c:.05,tp:[.8,.75],r:[.22,0,0]});b.box(.84,.1,.56,-.02,-.08,.23,g,{m:'S',c:.03,r:[.22,0,0]});b.box(.7,.2,.12,-.02,-.2,.44,B,{c:.05,r:[.36,0,0]});
    b.ext([-.36,0,.34,0,.1,.42,-.3,.62],.08,-.04,.3,.3,a,{r:[.2,0,0]});b.box(.34,.06,.03,.02,.16,.49,e,{m:'G',c:.01,r:[.22,0,0],g:2});for(const x of[-.3,.27])b.cz(.045,.045,.06,x,.12,.49,'#dfe7f2',{m:'S',n:6});},2);
  G.arm=bld(b=>{b.cyl(.12,.14,.42,0,-.2,0,d,{m:'F'});b.box(.2,.24,.26,-.04,-.2,.04,B,{c:.05});b.sph(.16,0,-.42,0,'#97a3b5',{m:'S'});pistn(b,[.12,-.12,0],[.24,-.4,0],.03);
    b.loft([[-.1,.16,.16,.15,.06],[.22,.24,.2,.21,.08],[.52,.17,.16,.17,.06]],0,-.44,0,a,{r:[0,0,.25]});b.box(.3,.06,.05,.24,-.38,.22,e,{m:'G',g:1.8,r:[0,0,.25],c:.01});b.box(.2,.1,.3,.24,-.24,0,g,{m:'S',r:[0,0,.25]});b.box(.24,.27,.3,.6,-.29,0,d,{m:'F',r:[0,0,.25],c:.07});for(const z of[-.11,0,.11]){b.box(.14,.09,.085,.76,-.24,z,B,{r:[0,0,.1],c:.02,m:'S'});b.box(.09,.13,.08,.81,-.33,z,'#8b97aa',{r:[0,0,-.2],c:.02,m:'S'});}b.box(.1,.1,.09,.62,-.18,-.17,'#8b97aa',{m:'S'});
    blade(b,.95,.16,.36,-.24,.17,[0,.0,.32],'#dfe7f2',e,{t:.04,m:'S',g:1.6});},2);
  G.neck=bld(b=>{const q=[[0,0],[.1,.16],[.13,.32],[.08,.48]];q.forEach(([x,y],i)=>{b.cyl(.19-.015*i,.21-.015*i,.13,x,y,0,i%2?B:d,{m:i%2?'P':'F',n:10,r:[0,0,-.3+i*.25]});b.tor(.17,.03,x,y+.08,0,'#97a3b5',{m:'S',r:[PI/2,0,0]});});b.tube([[-.18,-.05,.1],[-.08,.25,.17],[-.06,.5,.1]],.035,g,{m:'S',mir:1});b.box(.36,.3,.44,.02,-.04,0,a,{c:.09,tp:[.7,.8]});},2);
  G.head=bld(b=>{ // 頭盔；原點＝頸頂
    b.loft([[-.52,.14,.06,.16,.07,.12],[-.3,.36,.16,.32,.13],[.06,.42,.2,.36,.14],[.34,.3,.17,.31,.1],[.48,.17,.13,.24,.06]],0,.12,0,a);
    b.loft([[-.12,.1,.12,.375,.04],[.2,.12,.1,.37,.04],[.44,.08,.05,.29,.03]],.0,.24,0,'#0a0d13',{m:'D'});
    b.ext([-.1,-.07,.34,-.04,.47,.09,.0,.15],.04,.0,.19,.378,e,{m:'G',g:2.7,b:0,r:[0,.2,0],mir:1});b.ext([.1,-.02,.2,-.02,.24,.09,.13,.1],.05,.0,.19,.385,'#ffffff',{m:'G',g:3,b:0,r:[0,.2,0],mir:1}); // 銳利的眼睛
    b.ext([-.14,.1,.5,.02,.44,.16,-.02,.26],.06,.02,.22,.36,B,{r:[0,.2,0],mir:1});b.ext([-.5,-.14,.1,-.2,.24,0,-.3,.06],.07,.02,.06,.35,B,{mir:1});b.loft([[-.1,.12,.12,.05,.03],[.34,.08,.1,.05,.03]],.06,-.02,.36,a,{mir:1,r:[0,.12,-.1]});b.cyl(.018,.018,.5,-.34,.52,.34,'#c5cfdd',{m:'S',n:5,mir:1,r:[.2,0,.5]});b.cz(.13,.13,.08,-.2,.1,.37,g,{m:'S',mir:1,n:8});b.cz(.06,.06,.08,-.2,.1,.375,e,{m:'G',mir:1,n:8});
    // 頭冠（每款不同）
    const C0=k.cr,cr=(L,W,x,y,z,rz,ry=0,mir=0,col=B)=>blade(b,L,W,x,y,z,[0,PI+ry,rz],col,e,{t:.05,mir});
    if(C0===0||C0===3){cr(1,.2,-.12,.46,0,-.42);cr(.8,.16,-.3,.34,.13,-.2,-.14,1,a);if(C0===3)cr(1.15,.14,.1,.5,.16,-.62,-.2,1,'#eef3fb');}
    else if(C0===1){cr(.9,.2,-.12,.46,0,-.5,0,0,B);for(const s of[0,1]){b.tube([[.0,.44,.2],[-.1,.78,.38],[.06,1.08,.46]],.045,g,{m:'S',mir:1});b.tube([[-.07,.7,.34],[.18,.84,.5]],.035,g,{m:'S',mir:1});}}
    else if(C0===2){b.ext([0,0,.3,.36,.12,.36,.4,.86,-.14,.3,.06,.3,-.2,0],.06,-.05,.46,0,g,{m:'S'});cr(.95,.18,-.26,.38,.14,-.32,-.18,1);}
    else if(C0===4){cr(1.2,.15,-.1,.44,.12,-.18,-.12,1,a);cr(1.0,.15,-.2,.3,.2,.06,-.2,1,B);b.ext([-.1,0,.22,0,.06,.6],.05,.16,.46,0,g,{m:'S'});}
    else if(C0===5){b.ext([-.62,.0,.62,.0,.38,.34,0,.24,-.38,.34],.12,0,.44,0,B,{r:[0,PI/2,0]});b.box(.1,.16,.2,.1,.56,0,g,{m:'S'});cr(1,.18,-.2,.4,0,-.5);}
    else if(C0===6){b.cone(.3,1.1,-.12,.94,0,a,{n:8,r:[0,0,.28]});b.tor(.34,.06,-.0,.5,0,g,{m:'S',r:[PI/2,.1,0]});b.crys(.1,.32,.3,.5,0,e,{m:'G'});}
    else if(C0===7){for(let i=0;i<4;i++)cr(.75-.08*i,.15,.12-.17*i,.5-.05*i,0,-1.05+i*.22,0,0,i%2?g:B);}
    else if(C0===8){b.tor(.52,.035,-.12,.3,0,e,{m:'G',r:[0,.0,0],n:40});b.tor(.6,.05,-.12,.3,0,B,{m:'P',n:40});cr(.8,.16,-.3,.36,0,-.3);}
    else if(C0===9){for(let i=-2;i<=2;i++)b.ext([-.09,0,.09,0,0,.5-abs(i)*.09],.05,-.04-abs(i)*.06,.46-abs(i)*.03,i*.13,g,{m:'S',r:[i*.24,PI/2,0]});cr(1,.18,-.26,.38,.12,-.36,-.12,1,a);}
  },2);
  G.up=bld(b=>{ // 上喙＝磁軌砲管：厚砲身、線圈環、能量導軌、鉤尖
    b.loft([[-.08,.2,.07,.3,.07],[.26,.24,.07,.31,.09],[1.0,.17,.08,.27,.07],[1.6,.14,.09,.24,.06],[1.82,.09,.1,.17,.04]],0,.03,0,c);
    b.loft([[0,.07,.05,.15,.03],[.8,.08,.05,.12,.03],[1.5,.05,.05,.08,.02]],0,.23,0,B,{r:[0,0,-.055]});b.box(.5,.05,.06,.45,.33,0,e,{m:'G',g:1.8,c:.01,r:[0,0,-.055]});
    b.ext([0,.09,.24,.08,.34,-.04,.27,-.36,.1,-.12],.2,1.68,.02,0,g,{m:'S'});for(const z of[1])b.cz(.03,.03,.46,1.55,.07,0,'#0a0d13',{m:'B',n:8});
    b.box(1.42,.07,.04,.86,-.02,.275,e,{m:'Q',mir:1,c:.01,r:[0,.045,0]});
    for(let i=0;i<4;i++){const x=.34+i*.34,w=.66-.045*i,h=.34-.03*i;b.box(.13,h,w,x,.09,0,i%2?g:'#59637a',{m:'S',c:.05});b.box(.05,h*.86,w+.02,x+.1,.09,0,e,{m:'Q',c:.04});}
    b.ext([0,0,.26,.02,.2,.08,.02,.07],.03,.1,.13,.29,'#0a0d13',{m:'B',mir:1,b:0});},2);
  G.low=bld(b=>{ // 下喙骨架
    b.loft([[0,.09,.1,.09,.03],[.9,.075,.08,.075,.03],[1.62,.05,.07,.06,.02]],0,-.02,.21,c,{r:[0,.07,0],mir:1});for(let i=0;i<3;i++)b.box(.07,.2,.12,.35+i*.42,-.03,.21-i*.03,'#97a3b5',{m:'S',mir:1});b.ext([-.1,-.1,.16,-.08,.24,.1,-.1,.06],.3,1.58,-.02,0,g,{m:'S'});b.cz(.17,.17,.66,.02,0,0,'#97a3b5',{m:'S'});b.cz(.09,.09,.7,.02,0,0,e,{m:'G',g:1.3});},2);
  G.pou=bld(b=>{b.sph(.5,0,-.2,0,e,{m:'Q',s:[1.24,.62,.42],q:[22,14]});},0);
  G.cage=bld(b=>{for(let i=0;i<4;i++){const x=-.42+i*.28,w=[.17,.215,.21,.15][i];b.tor(1,.075,x,-.16,0,i%2?d:'#6d7889',{m:'F',arc:PI,r:[PI,PI/2,0],s:1});}},0);
  G.wing=bld(b=>{ // 右側翼（z+），原點＝翼根，刀羽向後展開
    b.box(.34,.3,.26,0,0,.02,d,{m:'F'});b.loft([[0,.16,.14,.1,.05],[.5,.15,.12,.09,.04],[.86,.07,.06,.05,.02]],0,.03,.1,a,{r:[0,PI-.55,.5]});b.box(.3,.07,.05,-.22,.2,.29,g,{m:'S',r:[0,-.55,-.5]});
    for(let i=0;i<5;i++)blade(b,[1.75,1.95,1.75,1.4,1.0][i],.25,-.2-.05*i,.2-.1*i,.2+.03*i,[0,PI-.42+.05*i,.72-.27*i],i%2?B:a,e,{t:.055});},2);
  return G;});
const _hg={};
function mkPelican(){const o={mat:mHero},root=grp(null),J={root,ms:{},k:-1};const M=n=>{const m=new T.Mesh(undefined,mHero);m.castShadow=true;(J.ms[n]=J.ms[n]||[]).push(m);return m;};const add=(p,x,y,z,n,mir)=>{const g=grp(p,x,y,z);if(n){const m=M(n);if(mir)m.scale.z=-1;g.add(m);}return g;};
  J.low0=grp(root);add(J.low0,0,0,0,'pel');J.legs=[add(J.low0,-.02,.98,.36,'leg'),add(J.low0,-.02,.98,-.36,'leg',1)];
  J.body=add(root,0,1.12,0,'tor');J.wL=add(J.body,-.55,.86,.24,'wing');J.wR=add(J.body,-.55,.86,-.24,'wing',1);
  J.sh=[add(J.body,.06,.76,.66,'pau'),add(J.body,.06,.76,-.66,'pau',1)];J.arm=[add(J.body,.06,.74,.74,'arm'),add(J.body,.06,.74,-.74,'arm',1)];
  J.neck=add(J.body,.16,.98,0,'neck');J.head=add(J.neck,.12,.56,0,'head');J.up=add(J.head,.42,.12,0,'up');J.low=add(J.head,.4,.02,0,'low');J.pouch=add(J.low,.62,-.02,0,'pou');J.cage=grp(J.pouch);
  J.setHat=h=>{h=clamp(h|0,0,9);if(J.k===h)return;J.k=h;const G=_hg[h]||(_hg[h]=heroGeo(h));for(const n in J.ms)for(const m of J.ms[n])m.geometry=G[n];J.e=SKIN[h].e;};J.setHat(0);return J;}
// s:{t,dt,mouth,bulge,look(1前 -1後),scare,flap,hurt,en 能量0..1}
function posePelican(J,s){const t=s.t,en=s.en===undefined?.5:s.en,sc=s.scare||0,m=s.mouth||0;
  J.neck.rotation.z=-.05+sin(t*11)*.025-sc*.1;J.neck.rotation.y=damp(J.neck.rotation.y,s.look<0?PI-.7:0,16,s.dt||.016);J.head.rotation.z=.04+m*.2+sin(t*11+1)*.02;J.head.rotation.x=s.hurt?sin(t*40)*.25:0;
  J.up.rotation.z=m*.16;J.low.rotation.z=-.06-m*.6;const b=.5+en*.5+(s.bulge||0)*.55+m*.15+(en>=1?sin(t*22)*.05:0);J.pouch.scale.set(.82+b*.22,b*1.35,.7+b*.55);
  mHero.userData.u.uEn.value=.12+en*en*1.0+(en>=1?.55+sin(t*18)*.35:0)+(s.bulge||0)*.4;
  const f=s.flap?sin(t*24)*.55+.1:sin(t*5)*.05;J.wL.rotation.set(-f,s.boost?.18:0,s.flap?.12:0);J.wR.rotation.set(f,s.boost?-.18:0,s.flap?.12:0);
  J.body.rotation.z=-.06+sin(t*11)*.015-(s.boost?.12:0);J.low0.position.y=J.body.position.y-1.12;J.body.position.y=1.12+sin(t*11)*.02;
  J.arm.forEach((a,i)=>{a.rotation.z=-.15+sin(t*11+i)*.04+(s.look<0?-.5:0)+(s.flap?.7:0);a.rotation.x=(i?-1:1)*(-.12-(s.flap?.4:0));});J.legs.forEach((l,i)=>{l.rotation.z=(i?-.12:.12)+(s.flap?-.35:0);});}
// 火焰（發光錐，朝 -x）
const flame3=(p,x,y,z,s,c='#35c8ff')=>{const g=grp(p,x,y,z);const m=new T.Mesh(bld(b=>{b.cone(.27,1.7,-.85,0,0,'#000000',{m:'B',c2:c,r:[0,0,PI/2]});b.cone(.15,1.1,-.55,0,0,'#000000',{m:'B',c2:'#ffffff',r:[0,0,PI/2]});},0),mFlame);m.renderOrder=6;g.add(m);g.scale.setScalar(s);return g;};

const stripe=(b,x,y,z,w,h,d,o={})=>b.box(w,h,d,x,y,z,'#ffc21e',{m:'Y',c:.01,...o});
// ===== 八隻追兵機甲 =====  J：{root,body,head,jaw,legs[],arms[],tl[] 尾巴,spin[] 轉盤,h 身高,…}
const mk3=(p,x,y,z,f)=>part(p,x,y,z,f,{mat:mChase});
const CH=[{n:'鋼鉗蟹王',col:'#ff5a2a'},{n:'雷爪機貓',col:'#ffb01e'},{n:'電鋸鱷霸',col:'#4be04a'},{n:'深海燈魔',col:'#22c8ff'},{n:'極凍巨猿',col:'#9adfff'},{n:'熔岩三角龍',col:'#ff6a1f'},{n:'尖刺飛雷',col:'#ffd23d'},{n:'黑洞吸塵魔王',col:'#c04bff'}];
// 補給箱（追兵一路揹著要還給主角的東西）
const pod=(b,x,y,z,s,c='#d3121f',e='#ffd35a')=>{b.box(1*s,.8*s,.9*s,x,y,z,c,{c:.1*s});b.box(1.06*s,.12*s,.96*s,x,y+.18*s,z,'#2a303c',{m:'F'});b.box(.16*s,.86*s,.96*s,x,y,z,e,{m:'G',g:1.1,c:.02});b.box(1.06*s,.86*s,.14*s,x,y,z,e,{m:'G',g:1.1,c:.02});for(const q of[1,-1])b.box(.14*s,.1*s,.5*s,x+q*.36*s,y+.46*s,z,'#97a3b5',{m:'S'});};
const fang=(b,x,y,z,s,d=-1,c='#e9f2ff',o={})=>b.cone(.11*s,.42*s,x,y,z,c,{m:'S',n:5,r:[d<0?PI:0,0,0],...o});
const joint=(b,r,x,y,z,o={})=>{b.sph(r,x,y,z,'#8b97aa',{m:'S',...o});};
const eyeS=(b,x,y,z,L,c,o={})=>b.ext([-L*.5,L*.16,L*.5,-L*.12,L*.42,L*.2,-L*.34,L*.34],.1,x,y,z,c,{m:'G',g:o.g||2.6,b:0,mir:1,...o});
const horn=(b,p,r,c,o={})=>{const n=o.n||5;for(let i=0;i<n;i++){const q=i/n,q2=(i+1)/n;const P0=p(q),P1=p(q2);const d=new T.Vector3(P1[0]-P0[0],P1[1]-P0[1],P1[2]-P0[2]),L=d.length();const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));b.cyl(r*(1-q2)+.015,r*(1-q)+.02,L*1.06,(P0[0]+P1[0])/2,(P0[1]+P1[1])/2,(P0[2]+P1[2])/2,i%2&&o.c2?o.c2:c,{m:o.m||'S',n:8,r:[e.x,e.y,e.z],mir:o.mir});}};
// 共用細節：散熱口、螺栓、導管、液壓桿、裝甲裙片
const louv=(b,x,y,z,w,h,n,o={})=>{b.box(w,h,.08,x,y,z,'#0a0c11',{m:'B',c:.02,...o});for(let i=0;i<n;i++)b.box(w*.92,h/n*.45,.14,x,y-h/2+(i+.5)*h/n,z,o.col||'#8b97aa',{m:'S',c:.01,...o});};
const bolt=(b,x,y,z,o={})=>b.cz(.055,.055,.06,x,y,z,'#dfe7f2',{m:'S',n:6,...o});
const hose=(b,P,r=.06,o={})=>{b.tube(P,r,'#20242e',{m:'F',mir:1,n:12,...o});for(const p of[P[0],P[P.length-1]])b.sph(r*1.5,p[0],p[1],p[2],'#aeb9c9',{m:'S',q:[8,6],mir:1,...o});};
const lamp3=(b,x,y,z,r,c,o={})=>{b.cx(r*1.25,r*.9,r*1.2,x-r*.5,y,z,'#3a414e',{m:'M',mir:1,n:14,...o});b.cx(r,r,.05,x+r*.12,y,z,c,{m:'G',g:3,mir:1,n:14,...o});};
const legK=(b,s,A,W,x,y,z,k)=>{b.box(.5*k,.52*k,.2*k,x,y,z+s*.26*k,W,{c:.1*k,tp:[.7,.7,0,0]});bolt(b,x,y,z+s*.38*k);};
const CH3=[
()=>{const g=grp(null),J={root:g,legs:[],arms:[],spin:[]};const A='#e9f1fa',B='#27405f',W='#6fb7e8',e='#7df6ff'; // 5 極凍巨猿
  J.body=mk3(g,0,2.75,0,b=>{b.box(1.7,1.0,1.8,-.05,-.75,0,B,{m:'F',c:.2});for(let i=0;i<3;i++)b.box(1.76,.12,1.86,-.05,-1.05+i*.28,0,'#59708c',{m:'S',c:.03});b.box(2.3,1.9,2.9,0,.55,0,A,{c:.38,tp:[1.02,1.12,.1]});b.box(.6,1.1,1.9,1.02,.55,0,B,{c:.16,tp:[1,1.2,.1]});b.cx(.5,.5,.2,1.42,.55,0,'#97a3b5',{m:'S',n:6});b.cx(.38,.38,.26,1.42,.55,0,e,{m:'E',n:6});
    for(const[x,y,z,h,r,a]of[[-1.0,1.3,.0,2.0,.34,.75],[-1.1,.9,.75,1.7,.3,.9],[-1.1,.9,-.75,1.7,.3,.9],[-.7,1.5,.5,1.4,.24,.45],[-.7,1.5,-.5,1.4,.24,.45],[-1.3,.2,.35,1.3,.26,1.25],[-1.3,.2,-.5,1.2,.24,1.3]])b.crys(r,h,x,y,z,'#a8ecff',{m:'G',g:.55,r:[z*.45,0,a]});b.box(.42,.62,1.05,.98,1.05,.62,A,{mir:1,c:.13,r:[0,-.12,-.18]});b.box(.3,.34,.7,1.12,-.12,.6,A,{mir:1,c:.09});for(const y of[-.55,-.85])b.box(.3,.22,.62,.82,y,.36,W,{mir:1,c:.07});louv(b,-.2,.4,1.5,.9,.6,4,{mir:1,r:[-.06,0,0],col:'#8fb4d8'});nozz(b,-1.15,.55,.55,.3,.5,{mir:1,e});hose(b,[[.5,1.45,.5],[.9,1.75,.5],[1.0,1.6,.35]],.08);pistn(b,[.5,-.2,1.2],[.3,-1.0,.8],.09,{mir:1});pod(b,-1.55,-.55,0,.95,'#d3121f','#7dffb0');b.box(.5,.16,.5,.7,1.42,.95,W,{mir:1});});
  J.head=mk3(g,.75,4.55,0,b=>{b.box(1.35,1.1,1.45,0,.12,0,A,{c:.26,tp:[.85,.82,-.08]});b.box(.6,.75,1.15,.62,-.08,0,B,{c:.14,tp:[.8,1.05]});b.box(.4,.26,1.35,.62,.42,0,A,{c:.08,r:[0,0,-.2]});eyeS(b,.88,.2,.36,.5,e,{r:[0,.95,-.25],g:3});b.box(.1,.1,.5,.96,-.08,0,'#0a0d13',{m:'D'});horn(b,q=>[-.05+q*.1+q*q*.75,.5+q*1.15-q*q*.25,.62+sin(q*2.4)*.62],.24,'#8fdcf5',{c2:'#4a78a8',n:7,mir:1});b.ext([-.5,0,.4,0,-.2,.6],.14,-.1,.62,0,W);b.cz(.24,.24,1.62,-.1,.05,0,'#59708c',{m:'M',n:8});for(const z of[.25,-.25])fang(b,.86,-.36,z,1.1,-1);});
  J.jaw=mk3(J.head,.32,-.5,0,b=>{b.box(.95,.34,1.15,.16,-.06,0,A,{c:.1});fang(b,.56,.2,.4,1.4,1);fang(b,.56,.2,-.4,1.4,1);b.box(.6,.06,.8,.2,.12,0,'#2f9fff',{m:'G',g:1.2});});
  for(const s of[1,-1]){J.arms.push({a:mk3(g,.1,3.75,s*1.85,b=>{b.box(1.35,1.1,1.0,0,.18,s*.12,A,{c:.26,tp:[.8,.75,0,-s*.1]});b.box(1.4,.14,1.06,0,-.22,s*.12,W);b.box(1.0,.24,.72,-.02,.76,s*.06,W,{c:.08,tp:[.75,.75]});b.box(.7,.07,.05,.1,.2,s*.64,e,{m:'G',c:.01,g:2});pistn(b,[.35,-.35,s*.35],[.6,-1.2,s*.4],.08);for(const x of[-.42,.42])bolt(b,x,-.02,s*.64);b.crys(.2,1.0,-.1,.7,s*.3,'#a8ecff',{m:'G',g:.55,r:[s*.4,0,.2]});b.cyl(.3,.34,.9,.12,-.7,s*.1,B,{m:'F',r:[0,0,.25]});joint(b,.36,.26,-1.12,s*.1);b.loft([[-.1,.4,.4,.42,.14],[.7,.62,.58,.58,.2],[1.25,.5,.5,.52,.16]],.26,-1.1,s*.1,A,{r:[0,0,-1.0]});b.box(.95,.8,1.05,1.05,-2.3,s*.1,B,{c:.2,r:[0,0,-1.0]});for(let i=0;i<4;i++)b.box(.4,.36,.22,1.42,-2.42,s*.1-.39+i*.26,W,{r:[0,0,-1.0],c:.07});b.tor(.62,.07,.72,-1.8,s*.1,e,{m:'G',r:[PI/2+.0,.57,0],n:28});}),s});
    J.legs.push(mk3(g,-.1,1.75,s*.75,b=>{joint(b,.36,0,0,0);b.loft([[0,.4,.4,.38,.12],[.6,.44,.38,.4,.12],[.85,.3,.3,.3,.1]],0,0,0,A,{r:[0,0,-1.35]});b.box(.5,.42,.5,.42,-.5,0,W,{c:.12,r:[0,0,-.1]});pistn(b,[-.25,-.3,s*.3],[-.12,-1.25,s*.2],.07);b.cyl(.24,.28,.5,.14,-.95,0,B,{m:'F'});b.box(.6,.5,.6,.2,-1.1,0,A,{c:.12,tp:[.85,.85]});b.box(1.15,.42,.85,.3,-1.5,0,A,{c:.12,tp:[.75,.85,-.1]});for(const k of[-1,0,1])b.crys(.1,.5,.8,-1.52,k*.26,'#a8ecff',{m:'G',g:.7,r:[0,0,-PI/2]});}));}J.h=6.4;return J;},
];
CH3.forEach((f,i)=>CH3[i]=withDet(.34,f));
function poseChaser(J,s){const t=s.t,rate=s.dizzy?5:14,m=s.mouth||0,w=s.wind||0,D=s.dizzy;const by=J.by===undefined?(J.by=J.body.position.y):J.by,hy=J.hy===undefined?(J.hy=J.head.position.y):J.hy;
  const fl=J.fly?sin(t*3.4)*.2:J.swim?sin(t*6)*.18:abs(sin(t*rate*.5))*.1*(D?.2:1);J.body.position.y=by+fl;if(J.head!==J.body)J.head.position.y=hy+fl*1.3;
  if(J.prop)J.prop.rotation.x=t*24;if(J.lips){const q=.85+m*.45;J.lips.scale.set(1,q,q);}if(J.ring){J.ring.rotation.x=t*(.5+w*3);J.ring.position.y=3.2+fl;}if(J.vor)J.vor.forEach((v,i)=>v.rotation.x=-t*(5+i*2.5)*(1+m*1.5));
  if(J.noz){J.noz.position.y=2.1+fl;J.noz.rotation.z=sin(t*3)*.06+w*.3;const q=1+m*.16;J.noz.scale.set(q,q,q);J.fl.forEach((f,i)=>f.scale.y=1+sin(t*40+i)*.2);}
  if(J.puffy)J.body.scale.setScalar(J.puffy);if(J.dr)J.dr.forEach((d,i)=>d.rotation.x=t*(6+w*20+m*8)*(i%2?-1:1));
  if(J.saw)J.saw.forEach((o,i)=>{const q=(i/20+t*(.5+m*.6))%1,L=q*5.2;if(L<2.3){o.position.set(.7+L,.1,0);o.rotation.z=0;}else if(L<2.6){const k=(L-2.3)/.3*PI;o.position.set(3.0+sin(k)*.12,.1*cos(k)-.04,0);o.rotation.z=-k;}else{o.position.set(3.0-(L-2.6)*.88,-.2,0);o.rotation.z=PI;}});
  const six=J.legs.length>4;J.legs.forEach((l,i)=>{const a=t*rate+[0,PI,PI*1.15,.15,0,PI][i%6]+(i/2|0)*.7*(six?1:0);if(J.ly===undefined)J.ly=l.position.y;if(six){l.rotation.z=0;l.position.y=J.ly+max(0,sin(a))*.35;l.rotation.y=sin(a+1.5)*.3;}else{const k=s.run===undefined?1:s.run;l.rotation.z=sin(a)*(J.legs.length===2?.45:.5)*k;l.position.y=J.ly+max(0,cos(a))*.16*k;}});
  J.body.rotation.z=sin(t*rate)*.03+w*.16;if(J.head!==J.body){J.head.rotation.z=sin(t*rate+1)*.03+m*.14+(D?sin(t*4)*.3:0);J.head.rotation.x=D?cos(t*4)*.25:0;}
  if(J.jaw)J.jaw.rotation.z=-m*.5+(D?.0:sin(t*30)*.012);
  for(const a of J.arms){if(a.up){a.a.rotation.z=.12+w*.8+sin(t*7+a.s)*.08;const o=.08+w*.6+(sin(t*10+a.s)*.5+.5)*.32;a.up.rotation.z=o;a.lo.rotation.z=-o*.6;}else if(J.swim||a.fin){a.a.rotation.x=a.s*(sin(t*(a.fin?9:7))*(a.fin?.12:.3)+w*.6);a.a.position.y=a.y===undefined?(a.y=a.a.position.y):a.y+fl;}else a.a.rotation.z=w?.15+w*1.9:sin(t*rate+(a.s>0?0:PI))*.4;}
  if(J.tl)J.tl.forEach((q,i)=>{q.rotation.z=sin(t*7-i*.7)*.1+(J.legs.length===4&&J.saw===undefined&&!J.dr?(i?-.22:-.35):.0);q.rotation.y=sin(t*8-i*.7)*.17;});
}

// ===== 真 3D 地形、樹、雲、大樓 =====  景物跟路面用同一個速度移動，遠近差別由鏡頭自然產生
const PW=184; // 一整段中景的長度（＝4 段路邊），左右會接起來
const h2=(a,b)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
// 左右可接的雜訊：n＝一整段裡有幾格
const tn=(x,z,n,sd=0)=>{const u=x/PW*n,v=z/PW*n,i=Math.floor(u),j=Math.floor(v);let f=u-i,g=v-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const m=k=>((k%n)+n)%n;return lerp(lerp(h2(m(i)+sd,j),h2(m(i+1)+sd,j),f),lerp(h2(m(i)+sd,j+1),h2(m(i+1)+sd,j+1),f),g);};
const tf=(x,z,n,sd=0,o=4)=>{let a=.5,s=0,w=0;for(let i=0;i<o;i++){s+=a*tn(x,z,n<<i,sd+i*17);w+=a;a*=.5;}return s/w;};
const ridge=(x,z,n,sd=0,o=4)=>{let a=.5,s=0,w=0;for(let i=0;i<o;i++){const v=1-abs(tn(x,z,n<<i,sd+i*13)*2-1);s+=a*v*v;w+=a;a*=.5;}return s/w;};
const sst=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q);};
const mixC=(a,b,q)=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q];const rgb=h=>{const c=C(h);return[c.r,c.g,c.b];};
// 高低地形：h(x,z) 高度、col(x,z,y,坡度) 顏色、ft 會投下影子的東西 [x,z,半徑,高]
function terra(b,{z0,z1,h,col,ty=9,dx=1.6,dz=.9,gr=1.05,ft=[],em}){const nx=Math.round(PW/dx),X=PW/nx,zs=[];for(let z=z0,d=dz;z>z1;z-=d,d*=gr)zs.push(z);zs.push(z1);const nz=zs.length;const H=zs.map(z=>{const r=[];for(let i=0;i<=nx;i++)r.push(h((i%nx)*X,z));return r;});
  const V=zs.map((z,j)=>{const r=[];for(let i=0;i<=nx;i++){const y=H[j][i],e=.6,xx=(i%nx)*X;const gx=(h(xx+e,z)-h(xx-e,z))/(2*e),gz=(h(xx,z+e)-h(xx,z-e))/(2*e),L=Math.hypot(gx,1,gz);let ao=1;const x=i*X;for(const f of ft){for(const o of[-PW,0,PW]){let px=x-f[0]-o,pz=z-f[1];if(px>f[2]+2||px<-f[2]-f[3]*.4-2)continue;const t=clamp(-(px*.36+pz*.59)/(.478*f[3]||1),0,1)*f[3];px+=t*.36;pz+=t*.59;const d=Math.hypot(px,pz);if(d<f[2]*1.35)ao=min(ao,.32+.68*sst(f[2]*.7,f[2]*1.35,d));}}
    const c=col(xx,z,y,1/L);r.push([x,y,z,-gx/L,1/L,-gz/L,c,ao,em?em(xx,z,y):0]);}return r;});
  if(!b.o)b.o=new Array(b.p.length/3).fill(1);const T1=V=>{b.p.push(V[0],V[1],V[2]);b.n.push(V[3],V[4],V[5]);b.c.push(...V[6]);b.m.push(0,.95,V[8],ty);b.o.push(V[7]);};
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx;i++){const A=V[j][i],B=V[j][i+1],D=V[j+1][i],E=V[j+1][i+1];if((i+j)%2){[A,B,E,A,E,D].forEach(T1);}else{[A,B,D,B,E,D].forEach(T1);}}}
// 一團有起伏的球（樹葉、雲）
const lumpG=(k,q,am)=>geo('lu'+k+'_'+q+am,()=>{const g=new T.IcosahedronGeometry(1,q),P=g.attributes.position,v=new T.Vector3(),mp=new Map();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).normalize();const f=1+am*(sin(v.x*3.1+k*2)*cos(v.y*2.7+k)+.6*sin(v.z*5.3+k*3)*sin(v.x*4.7)+.4*cos(v.y*8+v.z*6+k));P.setXYZ(i,v.x*f,v.y*f,v.z*f);}
  // 平滑法線
  g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<P.count;i++){const key=P.getX(i).toFixed(3)+','+P.getY(i).toFixed(3)+','+P.getZ(i).toFixed(3);const e=mp.get(key)||[0,0,0];e[0]+=N.getX(i);e[1]+=N.getY(i);e[2]+=N.getZ(i);mp.set(key,e);}for(let i=0;i<P.count;i++){const e=mp.get(P.getX(i).toFixed(3)+','+P.getY(i).toFixed(3)+','+P.getZ(i).toFixed(3)),L=Math.hypot(...e)||1;N.setXYZ(i,e[0]/L,e[1]/L,e[2]/L);}return g;});
const leafB=(b,x,y,z,r,c,c2,q=2,s=[1,.78,1])=>{b.lf=b.lf||new Bld();b.lf.add(lumpG((abs(x*3+z*7)|0)%4,q,.13),x,y,z,c,{m:'B',c2,s:[r*s[0],r*s[1],r*s[2]],r:[0,x,0]});};
// 大樹：樹幹有板根，樹冠一層層
const treeL=(b,x,y,z,h,c,c2,q=2,k=1)=>{const a0=x*1.7+z,lx=cos(a0)*h*.07,lz=sin(a0)*h*.05,r=h*.05*k;b.tube([[x,y-.3,z],[x+lx*.6,y+h*.35,z+lz],[x-lx*.3,y+h*.68,z+lz*.4],[x+lx,y+h*.92,z]],r,'#5a4534',{m:'R',n:q>1?9:5,k:q>1?7:5});
  if(q>1){for(let i=0;i<4;i++){const a=i*1.6+a0;b.tube([[x+cos(a)*r*.4,y+h*.13,z+sin(a)*r*.4],[x+cos(a)*r*1.9,y+h*.03,z+sin(a)*r*1.9],[x+cos(a)*r*3.6,y-.12,z+sin(a)*r*3.6]],r*.45,'#5a4534',{m:'R',n:4,k:5});}for(let i=0;i<3;i++){const a=i*2.1+a0;b.tube([[x,y+h*(.5+i*.08),z],[x+cos(a)*h*.12,y+h*(.62+i*.06),z+sin(a)*h*.1],[x+cos(a)*h*.24,y+h*(.72+i*.05),z+sin(a)*h*.2]],r*.42,'#5a4534',{m:'R',n:4,k:5});}}
  const n=q>1?7:3;for(let i=0;i<n;i++){const a=i*2.4+a0,e=i/n;leafB(b,x+lx+cos(a)*h*.25*(1-e*.55),y+h*(.72+e*.3),z+sin(a)*h*.21*(1-e*.55),h*(.235-e*.055)*(1+h2(i,x)*.2),c,c2,q);}};
const bushL=(b,x,y,z,r,c,c2)=>{for(let i=0;i<3;i++)leafB(b,x+(i-1)*r*.8,y+r*.35,z+(i%2)*r*.4,r*(.8-.1*i),c,c2,1);};
// 針葉樹：一層層下垂的枝葉
const pineL=(b,x,y,z,h,q=1)=>{b.cyl(.012*h,.03*h,h*.5,x,y+h*.24,z,'#4a3a30',{m:'R',n:6});b.lf=b.lf||new Bld();const n=q?6:4;for(let i=0;i<n;i++){const e=i/n,r=h*(.25-.2*e),yy=y+h*(.24+.74*e);b.lf.add(geo('pn'+q,()=>{const N=q?14:9;const g=new T.ConeGeometry(1,1,N,2);const P=g.attributes.position;for(let j=0;j<P.count;j++){const X=P.getX(j),Z=P.getZ(j),a=Math.atan2(Z,X),L=Math.hypot(X,Z);if(L>.01){const w=1+.16*cos(a*N*.5);P.setX(j,X*w);P.setZ(j,Z*w);P.setY(j,P.getY(j)-L*L*.18*(1-.7*cos(a*N*.5)));}}g.computeVertexNormals();return g;}),x,yy,z,'#d4e6ee',{m:'B',ty:15,c2:'#134034',s:[r,h*.27,r],r:[0,i*.9+x,0]});}};
const cloudL=(b,x,y,z,s,c='#ffffff',c2='#8fa8cc',q=2)=>{const r=k=>h2(x+k*3.1,z+k);for(let i=0;i<7;i++){const e=(i-3)/3,w=1-e*e;b.add(lumpG(i%4,q,.16),x+e*s*2.5,y+w*s*.42+r(i)*s*.3,z+(r(i+9)-.5)*s*1.2,c,{m:'B',ty:11,c2,s:[s*(.62+w*.55),s*(.42+w*.4),s*(.6+w*.4)],r:[0,i,0]});}};
// 飄浮島：上面有草地起伏，下面是往下尖的岩石
const isleL=(b,x,y,z,s,g='#5f9a4a')=>{b.add(geo('islt',()=>{const q=new T.CylinderGeometry(1,1.02,.16,26,1);return q;}),x,y,z,g,{m:'R',ty:9,s:[3.9*s,1.6*s,3.3*s]});b.add(lumpG(1,2,.1),x-.6*s,y-.1*s,z-.5*s,g,{m:'R',ty:9,s:[2.6*s,.85*s,2*s]});
  b.add(geo('islb',()=>{const q=new T.ConeGeometry(1,1,22,9);const P=q.attributes.position;for(let i=0;i<P.count;i++){const X=P.getX(i),Y=P.getY(i),Z=P.getZ(i),a=Math.atan2(Z,X),f=1+.24*sin(a*5+Y*4)+.16*sin(a*9-Y*9)+.1*sin(Y*26);P.setXYZ(i,X*f,Y,Z*f);}return flat(q);}),x,y-2.75*s,z,'#94806c',{m:'R',c2:'#5a4a48',s:[3.75*s,5.4*s,3.2*s],r:[PI,.4,0]});for(let i=0;i<5;i++){const a=i*1.3;b.rock(.5*s*(1-.1*i),x+cos(a)*4.4*s,y-(1.2+i*.6)*s,z+sin(a)*3.4*s,'#94806c');}};
// 大樓：退縮層、樓板、立柱、屋頂設備、招牌
const bldg=(b,x,y,z,w,h,d,c,e,o={})=>{const r=k=>h2(x*.7+k,z*1.3+k*2),q=o.q===undefined?1:o.q;const T1=o.t||(r(1)>.6?3:r(1)>.25?2:1);let yy=y,ww=w,dd=d;const dk='#'+C(c).lerp(C('#0c1018'),.6).getHexString(),lt='#'+C(c).lerp(C('#ffffff'),.18).getHexString();
  b.box(w*1.08,1.3,d*1.08,x,y+.65,z,dk,{m:'F',c:0});b.box(w*.9,.5,.08,x,y+.72,z+d*.545,e,{m:'G',g:1.2,c:0});
  for(let t=0;t<T1;t++){const hh=h*(T1===1?1:T1===2?[.64,.36][t]:[.5,.3,.2][t]);b.box(ww,hh,dd,x,yy+hh/2,z,t%2?lt:c,{m:'W',c:0});
    if(q){for(const s of[-1,1]){b.box(ww*.09,hh+.3,dd*1.05,x+s*ww*.47,yy+hh/2,z,dk,{m:'F',c:0});}b.box(ww*.05,hh,.14,x+ww*(r(t+4)*.5-.25),yy+hh/2,z+dd/2+.05,e,{m:'G',g:1.5,c:0});const nl=max(1,hh/3.4|0);for(let i=1;i<=nl;i++)b.box(ww*1.04,.16,dd*1.06,x,yy+hh*i/nl,z,lt,{m:'P',ty:0,c:0});}else b.box(ww*1.03,.3,dd*1.03,x,yy+hh,z,dk,{m:'F',c:0});
    yy+=hh;ww*=.74;dd*=.74;}
  ww/=.74;dd/=.74;if(q){b.box(ww*.4,.7,dd*.4,x-ww*.2,yy+.4,z,dk,{m:'F',c:.05});b.cyl(ww*.1,ww*.1,.8,x+ww*.26,yy+.45,z+dd*.1,'#8b97aa',{m:'M',n:10});b.box(ww*.22,.35,dd*.3,x+ww*.18,yy+.25,z-dd*.25,'#59637a',{m:'M',c:.03});b.box(ww*1.02,.36,.1,x,yy+.16,z+dd*.5,lt,{m:'P',ty:0,c:0});}
  if(o.top===1){b.dome(ww*.42,x,yy+.1,z,e,{m:'E',g:.9});}else if(r(7)>.4)mast(b,x+ww*.1,z,yy+h*.16,e);
  if(q&&r(9)>.45){const sx=x+(r(3)>.5?1:-1)*(w*.5+.35);b.box(.24,h*.34,1.3,sx,y+h*.36,z+d*.4,'#10141f',{m:'F',c:0});for(let i=0;i<4;i++)b.box(.3,h*.055,.9,sx,y+h*(.24+i*.08),z+d*.4,i%2?'#ffffff':e,{m:'G',g:1.4,c:0});}};
const pistn=(b,p,q,r,o={})=>{const d=new T.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]),L=d.length(),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));const at=k=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k];const R0=[e.x,e.y,e.z];b.cyl(r,r,L*.58,...at(.3),'#2f3642',{m:'F',n:10,r:R0,mir:o.mir});b.cyl(r*.58,r*.58,L*.5,...at(.74),'#dfe7f2',{m:'S',n:10,r:R0,mir:o.mir});b.cyl(r*1.18,r*1.18,r*.7,...at(.58),o.c||'#ffb62e',{m:'S',n:10,r:R0,mir:o.mir});b.sph(r*1.1,...at(0),'#8b97aa',{m:'S',q:[10,8],mir:o.mir});b.sph(r*1.1,...at(1),'#8b97aa',{m:'S',q:[10,8],mir:o.mir});};

// ===== 八個場景 =====
const CL=46; // 每段場景長度
const roadside=(b,r,f,n=7)=>{for(let i=0;i<n;i++)f(i*CL/n+r()*CL/n*.5,r);};
const tower=(b,x,z,w,h,d,c,win=1,o={})=>{b.box(w,h,d,x,h/2,z,c,{ty:win?4:2,c:.08,m:'W',...o});b.box(w*1.06,.3,d*1.06,x,h,z,'#1a1f2a',{m:'F',c:.05});};
const mast=(b,x,z,h,c='#ff3a3a')=>{b.cyl(.06,.12,h,x,h/2,z,'#8b97aa',{m:'S',n:6});b.sph(.16,x,h+.1,z,c,{m:'G',g:2.4,q:[8,6]});};
const lampP=(b,x,z,h,c)=>{b.box(.3,.6,.3,x,.3,z,'#2a303c',{m:'F'});b.cyl(.09,.12,h,x,h/2,z,'#59637a',{m:'M',n:8});b.box(.16,.12,1.7,x,h,z+.75,'#2a303c',{m:'F'});b.box(.12,.05,1.3,x,h-.08,z+.85,c,{m:'G',g:2.6,c:.01});};
const holo=(b,x,y,z,w,h,c,k=0)=>{for(const s of[1,-1]){b.box(w,.07,.05,x,y+s*h/2,z,c,{m:'G',g:2.2,c:.01});b.box(.07,h,.05,x+s*w/2,y,z,c,{m:'G',g:2.2,c:.01});}for(let i=0;i<4;i++)b.box(w*[.7,.5,.62,.3][(i+k)%4],h*.08,.03,x-w*.06*(i%2),y+h*(.28-.18*i),z,c,{m:'G',g:1.3,c:.01});};
const pipeR=(b,x0,x1,y,z,r,c)=>{b.cx(r,r,x1-x0,(x0+x1)/2,y,z,c,{m:'M',n:12});for(let x=x0+1;x<x1;x+=3.5)b.cx(r*1.18,r*1.18,.25,x,y,z,'#59637a',{m:'F',n:12});};
const turret=(b,x,z,s,c,e)=>{b.cyl(1.1*s,1.4*s,.8*s,x,.4*s,z,'#2a303c',{m:'F',n:10});b.box(1.8*s,1*s,1.6*s,x,1.3*s,z,c,{c:.2*s});for(const q of[-.4,.4])b.cx(.13*s,.16*s,2.4*s,x+1.8*s,1.45*s,z+q*s,'#59637a',{m:'M',r:[0,0,-PI/2]});b.box(.06,.2*s,1*s,x+.92*s,1.3*s,z,e,{m:'G'});};
const cont=(b,x,y,z,c)=>{b.box(5.2,2.1,2.1,x,y+1.05,z,c,{c:.05});for(let i=0;i<13;i++)b.box(.1,1.8,.05,x-2.4+i*.4,y+1.05,z+1.07,'#10161f',{m:'D',c:.01});};
const wreck=(b,x,z,s,e)=>{b.box(2.6*s,2.1*s,2.3*s,x,.9*s,z,'#7f8a74',{m:'R',c:.4*s,r:[.1,.3,-.16]});b.box(2.7*s,.5*s,.7*s,x+.1*s,1.2*s,z+1*s,'#15181d',{m:'D',r:[.1,.3,-.16]});b.box(.6*s,.22*s,.1*s,x+.55*s,1.15*s,z+1.36*s,e,{m:'E',r:[.1,.3,-.16]});for(const q of[-1,1])b.cone(.3*s,1.3*s,x+q*.8*s,2.3*s,z-.2*s,'#6d7889',{m:'M',n:6,r:[0,0,-q*.4-.1]});};
const mtree=(b,x,z,h,r,c,c2)=>{b.tube([[x,0,z],[x+.3,h*.4,z],[x-.1,h*.75,z],[x+.2,h,z]],.42,'#4a3a30',{m:'R',n:8,k:7});for(let i=0;i<4;i++){const a=i*1.7;b.tube([[x,.9,z],[x+cos(a)*1,.35,z+sin(a)*1],[x+cos(a)*2,-.1,z+sin(a)*2]],.2,'#4a3a30',{m:'R',n:5,k:6});}for(const[a,e,q,k]of[[-1.7,0,.2,1.6],[1.6,.3,.4,1.7],[0,1.3,0,2.1],[.3,.2,1.4,1.5]])b.rock(k*r,x+a*r,h+e,z+q,c,{c2,s:[1.25,.7,1.1]});};
const pineM=(b,x,z,h)=>{b.cyl(.2,.3,h*.3,x,h*.15,z,'#4a3a34',{m:'R',n:6});for(let i=0;i<4;i++){const y=h*(.3+i*.2),r=h*(.27-.055*i);b.cone(r,h*.3,x,y,z,'#dcebf7',{m:'R',n:9,c2:'#1d5a58'});}};
const plan=(b,r,x,y,z,c,c2)=>b.sph(r,x,y,z,c,{m:'R',c2,q:[36,24]});
const isle=(b,x,y,z,s,g)=>{b.cone(3.6*s,5*s,x,y-2.6*s,z,'#7a6656',{m:'R',n:9,r:[PI,0,0]});b.cyl(3.7*s,3.5*s,.7*s,x,y,z,g||'#5f9a4a',{m:'R',n:9});};
const cloudB=(b,x,y,z,s,r)=>{for(const[a,e,q]of[[-1.7,0,1],[-.6,.45,1.35],[.8,.3,1.25],[1.9,-.1,.9],[.1,-.3,1.5]])b.sph(q*s,x+a*s,y+e*s,z+(r()-.5)*s,'#b8c8da',{m:'B',c2:'#5f7fae',s:[1.15,.72,.9],q:[12,8]});};
const palmL=(b,x,y,z,h,c='#3f9a4a',k=1)=>{const a0=x*2.3+z,lx=cos(a0)*h*.16+h*.08;b.tube([[x,y-.2,z],[x+lx*.25,y+h*.4,z],[x+lx*.6,y+h*.75,z],[x+lx,y+h,z]],h*.032,'#8a6f52',{m:'R',n:10,k:7});if(k)for(let i=0;i<7;i++){const q=(i+.5)/7;b.tor(h*.036,h*.008,x+lx*q*q*1.02,y+h*q,z,'#5f4a36',{m:'R',r:[PI/2,0,0],n:8});}
  // 葉子：一條彎下來的葉脈，兩邊各一排細葉
  const V=[],n=k?13:8,q=k?9:5,ox=x+lx,oy=y+h;for(let i=0;i<n;i++){const a=i*TAU/n+a0,L=h*(.46+.12*h2(i,x)),up=.62-.55*h2(i,z),ca=cos(a),sa=sin(a);const at=t=>{const d=L*t,e=L*(up*t-1.05*t*t);return[ox+ca*d,oy+e,z+sa*d];};
    for(let j=0;j<q;j++){const t0=j/q,t1=(j+1)/q,A=at(t0),B=at(t1),w=L*(.05+.2*Math.sin(PI*Math.min(1,.18+t0*.86)));V.push(...A,...B,A[0],A[1]+.03*h,A[2]);for(const s of[1,-1]){const T1=[B[0]+ca*w*.55-sa*s*w,B[1]-w*.5,B[2]+sa*w*.55+ca*s*w],M=at(t0+.62/q);V.push(...A,...M,...T1);}}}
  const G0=new T.BufferGeometry();G0.setAttribute('position',new T.Float32BufferAttribute(V,3));G0.computeVertexNormals();const N=G0.attributes.normal,P0=G0.attributes.position;for(let i=0;i<N.count;i+=3)if(N.getY(i)<0){const t=[P0.getX(i),P0.getY(i),P0.getZ(i)];P0.setXYZ(i,P0.getX(i+1),P0.getY(i+1),P0.getZ(i+1));P0.setXYZ(i+1,...t);}for(let i=0;i<N.count;i++){let X=N.getX(i),Y=N.getY(i),Z=N.getZ(i);if(Y<0){X=-X;Y=-Y;Z=-Z;}N.setXYZ(i,X*.7,Y+.35,Z*.7);}(b.lf||(b.lf=new Bld())).add(G0,0,0,0,k?'#5cb84e':c,{m:'B',ty:14,c2:'#1f6a38'});
  for(let i=0;i<4;i++)b.sph(h*.035,x+lx+cos(i*1.6)*h*.045,y+h*.97,z+sin(i*1.6)*h*.045,'#7a4a24',{m:'R',q:[8,6]});};
const lights=(b,x,z0,z1,c,n)=>{for(let i=0;i<n;i++){const z=lerp(z0,z1,i/(n-1));b.box(.14,.05,(z0-z1)/n*.5,x,.03,z,c,{m:'G',g:1.4,c:0});}};
const boat=(b,x,y,z,s,c)=>{b.loft([[-9*s,1.5*s,2*s,2*s,.4*s],[6*s,1.4*s,2*s,2*s,.4*s],[11*s,2.1*s,.4*s,.2*s,.05]],x,y,z,c,{ty:2});b.box(5*s,2.2*s,2.6*s,x-3*s,y+2.4*s,z,'#aab4c2',{m:'W',c:.1});b.box(3.4*s,1.5*s,2.2*s,x-3.2*s,y+4.2*s,z,'#8792a0',{m:'W',c:.1});b.box(1.2*s,2.6*s,1*s,x-4*s,y+5.6*s,z,'#59637a',{m:'M'});b.cyl(.06*s,.12*s,4*s,x-3.6*s,y+8*s,z,'#8b97aa',{m:'S',n:6});b.tor(.6*s,.08*s,x-3.6*s,y+8.4*s,z,'#8b97aa',{m:'S',n:12});for(const q of[2.5,5.5]){b.box(1.6*s,.8*s,1.5*s,x+q*s,y+1.8*s,z,'#5f6d80',{c:.15*s});for(const e of[-.3,.3])b.cx(.1*s,.13*s,2.6*s,x+q*s+1.8*s,y+2*s,z+e*s,'#39424f',{m:'M'});}b.box(15*s,.14*s,4.1*s,x-1*s,y+.3*s,z,'#c5cfdd',{m:'P',ty:0,c:0});};
const crane=(b,x,z,c)=>{for(const q of[0,7])for(const e of[0,-5]){b.box(.7,13,.7,x+q,6.5,z+e,c,{c:0});}for(const e of[0,-5]){b.box(8,.8,.8,x+3.5,12.8,z+e,c,{c:0});b.box(.35,9.6,.35,x+3.5,6.4,z+e,c,{c:0,r:[0,0,.62]});b.box(.35,9.6,.35,x+3.5,6.4,z+e,c,{c:0,r:[0,0,-.62]});}for(const e of[-1.6,-3.4])b.box(1,.9,.8,x+3.5,13.6,z+e,c,{c:0});b.box(1.2,1,22,x+3.5,14.2,z+2,c,{c:0});for(let i=0;i<9;i++)b.box(.2,1.5,.2,x+3.5,15.2,z-8+i*2.4,c,{c:0,r:[.7,0,0]});b.box(.3,.3,21,x+3.5,16,z+1.5,c,{c:0});b.box(1.8,1.6,2,x+3.5,13,z+6,'#e8eef6',{m:'W',c:.1});b.box(2.4,1.4,2.4,x+3.5,15.2,z-7,'#2a303c',{m:'F'});for(const e of[-.4,.4])b.cyl(.04,.04,6,x+3.5+e,10.6,z+9,'#c5cfdd',{m:'S',n:5});};
const W3=[
{road:2,ra:'#7a7264',rb:'#556048',re:'#d8ff5a',side:-2,sky:['#2a7a9a','#bfe4c8','#4a6a3a'],sun:[.4,.4,-1],sc:'#f8ffd0',cl:.4,fog:'#9cc8b0',fd:[45,210],hs:['#d4e4f0','#6a6450',.85],sl:['#ffedd0',3.2],rim:'#d8f0ff', // 3 機甲叢林
 h(x,z){const d=-z;if(z>0)return .12+.9*(tf(x,z,23,2)-.3)*sst(6,12,z);return .5*(tf(x,z,46,1,2)-.4)*sst(6.5,9,d)+sst(19,44,d)*(1+ridge(x,z,8,4)*9)+sst(48,86,d)*(tf(x,z,6,7)*26)+sst(84,112,d)*18*ridge(x,z,7,3);},
 col(x,z,y,s){const n=tf(x,z,46,9,2),m=tf(x,z,18,4,2);let c=mixC(rgb('#4a6236'),rgb('#7d8a48'),n);c=mixC(c,rgb('#7a6440'),sst(.55,.72,m)*.8);return mixC(rgb('#77705c'),c,sst(.62,.84,s));},
 chunk(b,r,k){for(let i=0;i<3;i++)treeL(b,6+i*15+r()*4,0,-11-r()*4,9+r()*4,i%2?'#7fb03a':'#5fa044','#1f4a26',2,1.15);for(let i=0;i<4;i++)bushL(b,r()*CL,.1,-7.6-r()*2.5,.7+r()*.6,'#86b83e','#2a5a2a');for(let i=0;i<3;i++)bushL(b,r()*CL,.2,8.2+r()*3,.6+r()*.5,'#86b83e','#2a5a2a');
  for(let i=0;i<9;i++){const x=r()*CL,z=r()<.7?-6.9-r()*2.4:7.2+r()*3;for(let j=0;j<7;j++){const a=j*TAU/7+r();b.ext([0,-.04,.5,-.15,1.1,-.05,1.2,0,1.1,.05,.5,.15,0,.04],.02,x,.12,z,j%2?'#5fa83e':'#357a34',{r:[-PI/2,-a,.75-(j%3)*.2],ord:'YZX',b:0,m:'B'});}}
  for(let i=0;i<4;i++){const x=6+i*11+r()*4,z=-7.6-r(),s=.5+r()*.6;b.tube([[x,0,z],[x+.1*s,.6*s,z],[x,1.2*s,z]],.14*s,'#e8ecd8',{m:'B',n:6});b.dome(.85*s,x,1.05*s,z,'#3dffc0',{m:'E',g:1,s:[1,.65,1]});b.cyl(.8*s,.3*s,.12*s,x,1.03*s,z,'#d8f4e4',{m:'B',n:18});}
  if(k===0)wreck(b,26,-9.8,1.5,'#c8ff3a');if(k===1){for(let i=0;i<5;i++){b.box(12-i*2.2,1.4,8-i*1.4,30,.7+i*1.4,-19,'#9a9478',{m:'R',c:.14});b.box(12.2-i*2.2,.22,8.2-i*1.4,30,1.36+i*1.4,-19,'#7f7a62',{m:'R',c:.05});}for(let i=0;i<10;i++)b.box(2.4,.7,.62,30,.35+i*.7,-14.6-i*.56,'#b0a98a',{m:'R',c:.04});b.box(2.6,2.4,2.2,30,8.1,-19,'#9a9478',{m:'R',c:.1});b.box(1.1,1.6,.2,30,7.9,-17.9,'#c8ff3a',{m:'E',g:1});for(const s of[-1,1]){b.cyl(.55,.65,5,30+s*7,2.5,-13.6,'#9a9478',{m:'R',n:12});b.box(1.7,.5,1.7,30+s*7,5.1,-13.6,'#b0a98a',{m:'R'});b.crys(.4,1.2,30+s*7,5.3,-13.6,'#c8ff3a',{m:'G',g:1.2});}}
  if(k===2){b.box(1.6,7,1.6,20,3,-12,'#8792a0',{m:'P',ty:1,c:.2,r:[0,0,.14]});for(let i=0;i<5;i++)b.box(.8+.1*i,.7,.9,20.8+i*.75-1.5,7.2-abs(i-2)*.25,-11.6,'#59637a',{m:'F'});b.box(3.8,1.6,2.4,20.2,6.6,-12,'#8f9a84',{m:'P',ty:1,c:.3});for(let i=0;i<3;i++)b.tor(.9,.08,19.6+i*.3,1.4+i*1.8,-12,'#c8ff3a',{m:'G',g:1.2,r:[PI/2,0,.14]});bushL(b,20,.3,-10.6,1.2,'#86b83e','#2a5a2a');}
  if(k===3){for(const x of[14,34]){b.cyl(.9,1.2,6,x,3,-9.8,'#9a9478',{m:'R',n:10});for(let i=0;i<4;i++)b.tor(1.08-.05*i,.06,x,1.2+i*1.3,-9.8,'#c8ff3a',{m:'E',r:[PI/2,0,0]});b.box(2.4,.5,2.4,x,6.1,-9.8,'#b0a98a',{m:'R'});b.crys(.5,1.5,x,6.4,-9.8,'#c8ff3a',{m:'G',g:1.2});}}
  for(let i=0;i<8;i++)b.rock(.35+r()*.6,r()*CL,.05,r()<.6?-6.6-r()*2:7+r()*4,'#8a8672');},
 mid(b,r,H){for(let i=0;i<46;i++){const x=(i*4+r()*3)%PW,z=-20-r()*r()*70,y=H(x,z);treeL(b,x,y,z,9+r()*7,['#6fa83a','#4f9a48','#8fb03e'][i%3],'#1f4a2e',1,1.2);}for(let i=0;i<24;i++){const x=r()*PW,z=-19-r()*34;bushL(b,x,H(x,z),z,1+r()*1.3,'#7fae3e','#2a5a2a');}for(let i=0;i<20;i++){const x=r()*PW,z=-20-r()*50;b.rock(1+r()*2.2,x,H(x,z),z,'#8a8672');}
  for(const[x,z,s]of[[70,-66,1],[150,-58,.8]]){const y=H(x,z)-2;for(let i=0;i<7;i++){b.box((26-i*3.3)*s,2.6*s,(20-i*2.5)*s,x,y+(1.3+i*2.6)*s,z,'#a09a80',{m:'R',c:.2});b.box((26.4-i*3.3)*s,.4*s,(20.4-i*2.5)*s,x,y+(2.5+i*2.6)*s,z,'#7f7a62',{m:'R',c:0});}b.box(4*s,20*s,3*s,x,y+8.4*s,z+6.4*s,'#b0a98a',{m:'R',c:0,r:[-.46,0,0]});b.box(5*s,4*s,4*s,x,y+20*s,z,'#a09a80',{m:'R'});b.box(2*s,2.6*s,.3*s,x,y+19.8*s,z+2.1*s,'#c8ff3a',{m:'G',g:1.2});b.crys(1*s,4*s,x,y+22*s,z,'#c8ff3a',{m:'G',g:1});}
  const wx=112,wz=-88,wy=H(wx,wz);b.box(6,wy+4,1,wx,wy/2-1,wz+7,'#dff6ff',{m:'E',g:.55,c:0,r:[-.16,0,0]});for(let i=0;i<5;i++)b.add(lumpG(i%4,2,.16),wx-3+i*1.5,1.5,wz+11,'#ffffff',{m:'B',ty:11,s:[2,1.4,2]});},
 far(b,r){for(let i=0;i<8;i++)cloudL(b,i*23+r()*8,34+r()*18,-165-r()*20,7+r()*5,'#ffffff','#a8c8b8');}},
{road:3,ra:'#0a2a4a',rb:'#2f7a9a',re:'#ffd23d',side:3,sa:'#08243f',sb:'#246a88',water:1,noEdge:1,uw:1.25,sky:['#2a2a78','#ff8a5a','#6a3a50'],sun:[.32,.1,-1],sc:'#ffc070',cl:.6,fog:'#c88a88',fd:[70,330],hs:['#c8c0e8','#3a4a70',.8],sl:['#ffd8b0',3.1],rim:'#ffb070', // 4 夕陽戰艦海
 h(x,z){const d=-z,m=sst(.54,.7,tf(x,z,6,11))*sst(24,40,d);return -2.4+m*(7+ridge(x,z,12,4)*18)*(.5+.7*sst(30,90,d))+sst(100,118,d)*(2+34*ridge(x,z,7,8));},
 col(x,z,y,s){const n=tf(x,z,46,9,2);let c=mixC(rgb('#5e5562'),rgb('#8a7468'),n);c=mixC(c,rgb('#5a6a40'),sst(.76,.9,s)*sst(3,6,y));return mixC(rgb('#3a3440'),c,sst(-.2,1,y));},tz:-22,
 chunk(b,r,k){for(let i=0;i<4;i++){const x=6+i*11.5;for(const z of[-6.4,5.7]){b.cyl(.42,.34,.5,x,.1,z,'#d9661a',{n:14});b.tor(.42,.06,x,.2,z,'#f4f6fa',{m:'P',ty:0,r:[PI/2,0,0],n:16});b.cone(.24,.5,x,.6,z,'#59637a',{m:'M',n:8});b.sph(.15,x,.95,z,z<0?'#3dfff0':'#ffd23d',{m:'G',g:2.4,q:[8,6]});}}
  if(k===0){for(const[x,z]of[[18,-14],[30,-14],[18,-22],[30,-22]]){b.cyl(.9,1.1,8,x,1.6,z,'#e0a820',{ty:1,n:16});b.cyl(1.2,1.2,.5,x,.4,z,'#2a303c',{m:'F',n:16});}for(const z of[-14,-22])for(const s of[1,-1])b.box(13.5,.35,.35,24,3,z,'#c5cfdd',{m:'M',c:0,r:[0,0,s*.42]});b.box(17,1.4,13,24,6,-18,'#6a7688',{ty:2});b.box(17.2,.5,.2,24,6.9,-11.5,'#ffc21e',{m:'Y',c:0});for(let i=0;i<9;i++)b.cyl(.05,.05,1,16+i*2,7.2,-11.6,'#c5cfdd',{m:'S',n:5});b.box(16.4,.07,.07,24,7.7,-11.6,'#c5cfdd',{m:'S',c:0});bldg(b,20,6.6,-18,5,7,5,'#a8b2c0','#ff8a1f',{t:2});for(let i=0;i<6;i++){b.box(2.6-.3*i,.2,2.6-.3*i,28,8+i*2.4,-18,'#d9661a',{m:'F',c:0});}for(const q of[[-1,-1],[1,-1],[-1,1],[1,1]])b.cyl(.13,.13,15.5,28+q[0]*.75,14,-18+q[1]*.75,'#d9661a',{n:6,r:[q[1]*-.075,0,q[0]*.075]});b.cyl(.22,.22,3.4,31,8.4,-13.4,'#59637a',{m:'M'});b.cone(.7,2.2,31,11,-13.4,'#ff8a1f',{m:'E',g:1.6});b.box(1.4,1.4,1.4,33,7.4,-20,'#e8eef6',{ty:1});}
  if(k===1){for(const x of[12,34]){b.cyl(.35,.7,15,x,7,-20,'#eef2f8',{ty:0,n:18});b.loft([[-1.2,.5,.5,.5,.2],[1.2,.45,.45,.45,.16]],x,14.6,-19.8,'#eef2f8',{r:[0,-PI/2,0]});for(let i=0;i<3;i++)b.ext([-.24,0,.34,.8,.14,7.6,-.08,7.6],.12,x,14.6,-18.4,'#eef2f8',{r:[0,0,i*TAU/3+x],b:.02});b.cone(.4,.7,x,14.6,-18,'#d9361a',{r:[PI/2,0,0]});b.sph(.2,x,15.3,-19.8,'#ff3a3a',{m:'G',q:[8,6]});}for(let i=0;i<5;i++)b.rock(1.2+r()*1.8,6+i*8+r()*5,-.2,-10-r()*5,'#7a6468');}
  if(k===2)boat(b,24,1.1,-18,1.05,'#5a6a80');
  if(k===3){for(let i=0;i<7;i++)b.rock(1.6+r()*2.2,8+i*5+r()*3,-.5,-12-r()*6,'#7a6468',{s:[1.2,.9,1]});b.cyl(1.2,1.8,8,24,4.4,-14.5,'#f2f4f8',{ty:0,n:22});for(const y of[2.6,5.4])b.cyl(1.72-y*.07,1.8-y*.07,1.2,24,y,-14.5,'#d9361a',{ty:0,n:22});b.cyl(1.6,1.2,.35,24,8.5,-14.5,'#2a303c',{m:'F',n:18});b.cyl(.75,.75,1.3,24,9.3,-14.5,'#ffe9a0',{m:'G',g:1.8,n:14});b.dome(1.1,24,9.9,-14.5,'#d9361a',{s:[1,.8,1]});}},
 mid(b,r,H){boat(b,40,.6,-52,1.5,'#4f5a70');boat(b,96,.6,-36,1.1,'#5a5a70');boat(b,150,.6,-66,1.8,'#4f5a70');for(let i=0;i<26;i++){const x=r()*PW,z=-24-r()*40;b.rock(1+r()*2.6,x,-.6,z,'#7a6468',{s:[1.2,1.1,1]});}for(let i=0;i<60;i++){const x=r()*PW,z=-30-r()*80,y=H(x,z);if(y>3.5)i%3?bushL(b,x,y,z,1.2+r()*1.5,'#8a9a4a','#3f4a34'):palmL(b,x,y-.2,z,5+r()*4,'#6a8a40',0);}for(const x of[66,126]){for(const s of[-4,4])for(const q of[-4,4])b.cyl(1,1.2,9,x+s*1.6,2,-76+q,'#c0902a',{n:10});b.box(20,2,13,x,7,-76,'#59637a',{ty:2});bldg(b,x-3,8,-76,6,10,6,'#8a90a0','#ff8a1f',{t:2});b.cyl(.2,1.2,16,x+6,15,-76,'#d9661a',{m:'M',n:4});}},
 far(b,r){for(let i=0;i<9;i++)cloudL(b,i*20+r()*8,24+r()*26,-168-r()*18,8+r()*6,'#ffd8b8','#8a5a80');}},
{road:4,ra:'#4f8fbe',rb:'#a8d0e8',re:'#5af0ff',side:-2,sky:['#06123a','#3a70b8','#7a9ac0'],sun:[-.4,.35,-1],sc:'#a8c8ff',cl:0,star:1,k:1,fog:'#5f88c0',fd:[60,300],hs:['#a8c8ff','#7a90b8',.9],sl:['#e8f0ff',2.7],rim:'#7df6ff',snow:1,bl:.09, // 5 極光基地
 h(x,z){const d=-z;if(z>0)return .1+1.1*(tf(x,z,23,2)-.3)*sst(6,12,z);return .7*(tf(x,z,30,1,2)-.35)*sst(6.5,10,d)+sst(20,60,d)*5*tf(x,z,9,4)+sst(38,96,d)*(ridge(x,z,6,6,5)*46)*(.35+.65*tn(x,z,4,3));},
 col(x,z,y,s){const n=tf(x,z,46,9,2);return mixC(mixC(rgb('#4a5a78'),rgb('#6a7c9c'),n),mixC(rgb('#dfeaf6'),rgb('#ffffff'),n),sst(.55,.78,s+.12*(n-.5)));},
 chunk(b,r,k){for(let i=0;i<4;i++)pineL(b,3+i*12+r()*3,0,-10.5-r()*4,6.5+r()*4);
  if(k===0){b.dome(3.6,24,0,-14,'#e6eef6',{ty:1});b.cx(1.3,1.3,3,24,.9,-10.4,'#c9d6e6',{ty:1,n:20,r:undefined});b.box(2.6,2.4,2.6,24,1.1,-10,'#3a5674',{m:'P',ty:1,c:.2});b.box(1.4,1.6,.1,24,1,-8.66,'#ffd9a0',{m:'G',g:1.2});for(const y of[.6,1.7])b.tor(Math.sqrt(12.96-y*y)+.03,.07,24,y,-14,'#5af0ff',{m:'G',r:[PI/2,0,0],n:44});mast(b,29,-13,8,'#ff5a3a');b.box(3,1.6,2,31,.8,-11,'#d9661a',{ty:1});}
  if(k===1){b.cyl(.7,1.2,5,22,2.5,-13,'#e6eef6',{ty:1,n:16});b.dome(3,22,7,-12.4,'#eef4fa',{ty:1,r:[2.1,0,.3],s:[1,.35,1]});b.tor(3,.1,22,7,-12.4,'#8b97aa',{m:'S',r:[2.1+PI/2,0,.3],n:32});b.cyl(.06,.06,2.4,22.4,8,-11.2,'#8b97aa',{m:'S',r:[-1.0,0,0]});b.sph(.22,22.6,8.7,-10.2,'#ff5a3a',{m:'G',q:[8,6]});for(let i=0;i<3;i++)cont(b,33+(i%2),0,-10.5-i*2.3,['#c9471f','#1f6fa8','#d9a21a'][i]);}
  if(k===2){for(let i=0;i<13;i++){const a=(i-6)*.2;b.crys(.4+r()*.5,2.4+r()*4-abs(i-6)*.35,19+i,-.2,-9.4-r()*3,i%3?'#bfe4f6':'#6fe8ff',{m:i%3?'I':'G',g:.5,r:[r()*.4-.2,0,-a]});}}
  if(k===3){turret(b,16,-10.8,1.3,'#e6eef6','#5af0ff');bldg(b,31,0,-14.5,7,6.4,5,'#a8bcd4','#5af0ff',{t:1});b.box(7.8,.6,5.8,31,6.8,-14.5,'#f4faff',{m:'B',c:.2});pipeR(b,20,44,.9,-9.4,.2,'#8b97aa');}
  for(let i=0;i<12;i++){const f=r()<.6;b.rock(.4+r()*.9,r()*CL,.05,f?-6.9-r()*2:7+r()*4,i%3?'#dfeaf6':'#7f90ac',{s:[1.4,.7,1]});}for(let i=0;i<5;i++){const x=i*9.2;lampP(b,x,-7,3.2,'#ffd9a0');}},
 mid(b,r,H){for(let i=0;i<90;i++){const x=(i*2.1+r()*3)%PW,z=-19-r()*46,y=H(x,z);if(y<13)pineL(b,x,y-.2,z,6+r()*6,0);}for(let i=0;i<26;i++){const x=r()*PW,z=-20-r()*50;b.rock(1+r()*2.6,x,H(x,z),z,i%2?'#dfeaf6':'#6f80a0');}for(const[x,z]of[[52,-44],[136,-50]]){const y=H(x,z)-1;b.cyl(8,9,2,x,y+1,z,'#7f90ac',{ty:2,n:28});b.dome(7,x,y+2,z,'#e6eef6',{ty:2});b.tor(7.05,.12,x,y+2.6,z,'#5af0ff',{m:'G',r:[PI/2,0,0],n:50});for(let i=0;i<3;i++)bldg(b,x-10+i*9,y,z-9,5,12+i*4,5,'#a8bcd4','#5af0ff',{t:2});mast(b,x,z,y+16,'#ff5a3a');}
  for(let i=0;i<14;i++){const x=88+i*1.6,z=-34-r()*5;b.crys(.8+r(),5+r()*7,x,H(x,z)-.6,z,i%3?'#bfe4f6':'#6fe8ff',{m:i%3?'I':'G',g:.4,r:[r()*.4-.2,0,(7-i)*.05]});}},far(b){b.box(.01,.01,.01,0,-9,0,'#000');}},
{road:5,ra:'#3f3438',rb:'#6a5458',re:'#ff6a1a',side:-2,lava:-.75,sky:['#1a0a14','#a83a20','#3a1210'],sun:[.45,.14,-1],sc:'#ff8a3a',cl:.7,fog:'#5a2826',fd:[50,270],hs:['#c8a8a8','#c04a20',.9],sl:['#ffe0c4',3.1],rim:'#ff9a5a',ember:1, // 6 熔岩工廠
 h(x,z){const d=-z;if(z>0)return .1+1*(tf(x,z,23,2)-.3)*sst(6,12,z)-1.6*sst(.62,.7,tf(x,z,12,8))*sst(8,10,z);let y=.8*(tf(x,z,40,1,2)-.4)*sst(6.5,10,d);const ch=abs(tf(x,z,6,21,3)*2-1);y-=2.6*sst(.16,.05,ch)*sst(15,22,d);y+=sst(20,60,d)*7*ridge(x,z,12,4)*sst(.1,.3,ch);for(const[a,c,R0,h]of[[36,-86,40,44],[128,-78,30,32]]){let dx=abs(x-a);dx=min(dx,PW-dx);const q=Math.hypot(dx,z-c)/R0;if(q<1)y+=h*Math.pow(1-q,1.7)*(1+.1*sin(Math.atan2(z-c,x-a)*9+q*6))-(q<.12?h*.35*(1-q/.12):0);}return y;},
 col(x,z,y,s){const n=tf(x,z,46,9,2);return mixC(mixC(rgb('#40383e'),rgb('#6a5c60'),n),rgb('#2c2226'),sst(.85,.5,s)*.6);},
 em(x,z,y){for(const[a,c,R0]of[[36,-86,40],[128,-78,30]]){let dx=x-a;if(dx>PW/2)dx-=PW;if(dx<-PW/2)dx+=PW;const q=Math.hypot(dx,z-c)/R0;if(q<.13)return -2;const an=Math.atan2(z-c,dx)+q*1.4*sin(q*7);if(q<.85&&abs(sin(an*3.5))<.1+.06*sin(q*20))return -1.4;}return 0;},
 chunk(b,r,k){for(let i=0;i<5;i++){const x=i*9.3+r()*4,h=4+r()*6;b.add(geo('spk',()=>{const g=new T.ConeGeometry(1,1,11,6),P=g.attributes.position;for(let j=0;j<P.count;j++){const X=P.getX(j),Y=P.getY(j),Z=P.getZ(j),a=Math.atan2(Z,X),f=1+.22*sin(a*4+Y*5)+.16*sin(a*7-Y*8);P.setXYZ(j,X*f+(Y+.5)*(Y+.5)*.12,Y,Z*f);}return flat(g);}),x,h/2-.2,-10.5-r()*4,'#7f686a',{m:'R',c2:'#4a383c',s:[1.5+r(),h,1.4+r()],r:[0,i*1.7,0]});}for(let i=0;i<11;i++)b.rock(.45+r()*.9,r()*CL,.05,r()<.6?-6.9-r()*2:7+r()*4,'#7a6266');
  if(k===0){for(const x of[14,20.5]){b.cyl(1.5,2.1,9,x,4.5,-15,'#7d7472',{ty:1,n:22});b.cyl(1.35,1.35,.2,x,9.05,-15,'#ff7a1f',{m:'G',n:20});b.tor(1.55,.18,x,9,-15,'#59504f',{m:'F',r:[PI/2,0,0]});b.cyl(1.76,1.84,.6,x,6,-15,'#ffc21e',{m:'Y',n:22});}pipeR(b,8,36,3.2,-13,.4,'#8d8488');pipeR(b,8,36,4.2,-13.4,.25,'#c2502a');bldg(b,31,0,-15.4,7,8,6,'#857a7a','#ff7a1f',{t:2});}
  if(k===1){b.box(3.6,3,3.4,22,1.4,-9.8,'#7d7472',{m:'R',c:.5,r:[0,.3,-.1]});b.box(3,.7,.2,22.4,1.9,-8.1,'#ff7a1f',{m:'E',r:[0,.3,-.1]});horn(b,q=>[21-q*1.6,2.8+q*1.6,-9.6],.4,'#b0a8a8',{n:6});horn(b,q=>[23.4+q*1.6,2.6+q*1.5,-9.2],.4,'#b0a8a8',{n:6});for(let i=0;i<5;i++)b.tube([[31+i*2.2,-.3,-8.2],[31+i*2.2,2.9,-8.8],[31.8+i*2.2,4.2,-11.4]],.24,'#b0a8a8',{m:'R',n:9});}
  if(k===2){b.box(13,1,1.6,24,5.4,-12,'#7d7472',{m:'P',ty:1});for(const x of[18.4,29.6]){b.box(1,5.4,1,x,2.6,-12,'#7d7472',{m:'P',ty:1});b.box(1.8,.5,1.8,x,.2,-12,'#3a3540',{m:'F'});}for(const s of[-1,1])b.cyl(.06,.06,1.6,24+s*1.1,4.4,-12,'#c5cfdd',{m:'S',n:6});b.cyl(1.5,1.1,2,24,3,-12,'#4a4450',{m:'F',n:20});b.tor(1.5,.12,24,4,-12,'#8b8488',{m:'S',r:[PI/2,0,0]});b.cyl(1.35,1.35,.1,24,3.96,-12,'#ffb03d',{m:'G',n:20});b.cyl(.25,.42,3.2,25.5,1.4,-12,'#ff6a14',{m:'E'});b.cyl(1.5,1.7,.2,25.5,.1,-12,'#ff8a1f',{m:'G',g:1.2});}
  if(k===3){for(let i=0;i<7;i++)b.crys(.5+r()*.35,2+r()*2.6,13+i*1.4,-.2,-8.8-r()*1.6,'#ff6a1f',{m:'G',g:.7,r:[r()*.5-.2,0,(3-i)*.2]});turret(b,33,-10.8,1.4,'#7a6a6e','#ff8a1f');}
  for(let i=0;i<6;i++){const x=i*CL/6+3;b.box(.5,1,.45,x,.45,-6.3,'#4a4450',{m:'F'});b.box(.3,.5,.5,x,.6,-6.3,'#ff7a1f',{m:'G',g:1.2});}b.box(CL,.16,.16,CL/2,.8,-6.3,'#8b8488',{m:'M',c:0});},
 mid(b,r,H){for(let i=0;i<34;i++){const x=r()*PW,z=-20-r()*50,y=H(x,z);if(y>-.4)b.rock(1+r()*2.6,x,y,z,'#7a6266');}for(const x of[82,96,170]){const z=-40,y=max(-.5,H(x,z))-.5;for(let i=0;i<3;i++){b.cyl(1.4,2.2,15+i*3,x+i*5,y+7+i*1.5,z-i*4,'#7d7472',{ty:1,n:18});b.cyl(1.3,1.3,.3,x+i*5,y+14.6+i*3,z-i*4,'#ff7a1f',{m:'G',n:16});b.cyl(1.8,1.86,.8,x+i*5,y+11,z-i*4,'#ffc21e',{m:'Y',n:18});}bldg(b,x-7,y,z-3,8,12,8,'#857a7a','#ff7a1f',{t:2});pipeR(b,x-4,x+12,y+6,z+2.4,.5,'#8d8488');}},
 far(b,r){for(let i=0;i<8;i++)cloudL(b,i*23+r()*8,34+r()*22,-165-r()*20,9+r()*6,'#8a4a40','#2a1218');}},
{road:7,ra:'#111',rb:'#222',re:'#ffffff',side:-1,sky:['#04030f','#1a0c40','#0a0520'],sun:[.6,.3,-1],sc:'#e8c8ff',cl:0,star:1.3,k:2,fog:'#1a0f3a',fd:[90,330],hs:['#a890ff','#6a3ac0',1],sl:['#fff4ff',3.1],rim:'#c080ff',space:1,deck:1, // 8 銀河彩虹路
 chunk(b,r,k){for(const z of[-6.05,5.25]){b.box(CL,.7,.6,CL/2,-.2,z,'#4a3a80',{ty:1,c:0});for(let i=0;i<10;i++){b.box(1.6,.16,.64,i*4.6+1,.22,z,i%2?'#ff5ae0':'#5affe8',{m:'G',c:0});}for(let i=0;i<4;i++){b.box(.5,1.1,.5,i*11.5+4,.5,z,'#2a2050',{m:'F'});b.crys(.22,.7,i*11.5+4,1,z,i%2?'#ff5ae0':'#5affe8',{m:'G',g:1.4});}}
  for(let i=0;i<7;i++)b.rock(.8+r()*1.9,r()*CL,-4+r()*10,-13-r()*12,'#7f74a0');for(let i=0;i<4;i++){const x=r()*CL,y=1+r()*6,z=-12-r()*8;b.rock(1.2,x,y,z,'#7f74a0');for(let j=0;j<3;j++)b.crys(.26,1.3+r(),x+(j-1)*.4,y+.6,z+.5,i%2?'#ff5ae0':'#5affe8',{m:'G',g:1,r:[.4,0,(1-j)*.5]});}
  if(k===0){b.cx(1.5,1.5,8,22,6,-21,'#dfe6f2',{n:26,ty:1});for(const x of[18.6,20.4,23.6,25.4])b.cx(1.62,1.62,.3,x,6,-21,'#59637a',{m:'F',n:26});b.cx(.5,1.5,1.2,26.6,6,-21,'#c5cfdd',{m:'S',n:26});b.tor(5.6,.6,22,6,-21,'#c9d2e2',{r:[0,PI/2,0],n:56,ty:1,m:'P'});for(const x of[21.5,22.5])b.tor(5.62,.12,x,6,-21,'#5affe8',{m:'G',r:[0,PI/2,0],n:56});for(let i=0;i<4;i++)b.box(.5,4.6,.5,22,6+cos(i*PI/2)*3.2,-21+sin(i*PI/2)*3.2,'#8b97aa',{m:'P',ty:1,r:[i*PI/2,0,0]});for(const s of[-1,1])for(const q of[-1,1]){b.box(3.4,.1,5.4,22+s*7.4,6,-21+q*3.4,'#1b3fa0',{ty:2,c:0});for(let i=0;i<3;i++)b.box(3.4,.14,.06,22+s*7.4,6,-21+q*(1.6+i*1.8),'#c5cfdd',{m:'S',c:0});}b.cx(.12,.12,20,22,6,-21,'#c5cfdd',{m:'S'});}
  if(k===2){b.loft([[-7,1.4,1,1.8,.4],[-4,2,1.4,2.4,.5],[2,1.7,1.3,2.1,.5],[8,.2,.3,.4,.1]],22,5,-20,'#9a8ac8',{ty:1});b.box(11,.12,.1,20.6,5,-17.55,'#ff5ae0',{m:'G',c:0});for(const s of[-1,1])nozz(b,14.9,5.2,-20+s*1,.8,1,{e:'#ff5ae0'});b.loft([[-1.6,1.2,.6,.9,.3],[1.8,.3,.6,.5,.1]],19,7.4,-20,'#6a5aa0',{ty:4});b.ext([-2,0,2,0,-2.4,4,-3.4,4],.3,17,5.2,-18,'#5a4a90',{r:[PI/2-.2,0,0]});b.ext([-2,0,2,0,-2.4,4,-3.4,4],.3,17,5.2,-22,'#5a4a90',{r:[-PI/2+.2,0,0]});}
  if(k%2){const x=30;b.tor(3.8,.42,x,3,-12.4,'#5a4a90',{m:'P',ty:1,n:8});b.tor(3.8,.13,x,3,-12,k===1?'#ff5ae0':'#5affe8',{m:'G',n:8,g:2.2});for(let i=0;i<8;i++){const a=i*PI/4;b.box(.9,.5,.9,x+cos(a)*3.8,3+sin(a)*3.8,-12.4,'#c5cfdd',{r:[0,0,a]});}}},
 mid(b,r){for(let i=0;i<90;i++){const z=-26-r()*80,x=r()*PW,q=.6+r()*r()*4;b.rock(q,x,-16+r()*44,z,['#7f74a0','#6a6090','#94809a'][i%3]);}for(let i=0;i<22;i++)b.rock(1+r()*3,r()*PW,-14+r()*8,-14-r()*20,'#6a6090');for(let i=0;i<12;i++){const x=r()*PW,y=-10+r()*30,z=-30-r()*50;for(let j=0;j<5;j++)b.crys(.5+r()*.5,3+r()*3,x+(j-2)*.8,y,z,i%2?'#ff5ae0':'#5affe8',{m:'G',g:.8,r:[r()*.6-.3,0,(2-j)*.35]});}
  const x=126,y=16,z=-78;b.tor(16,1.5,x,y,z,'#c9d2e2',{m:'P',ty:2,r:[1.15,.3,0],n:80});b.tor(16.1,.4,x,y+.9,z,'#5affe8',{m:'G',r:[1.15,.3,0],n:80});b.cyl(2.6,3.4,14,x,y,z,'#dfe6f2',{ty:2,n:24,r:[-.42,0,-.1]});b.sph(4.4,x,y,z,'#aab4cc',{ty:2,q:[28,18]});for(let i=0;i<3;i++)b.box(32,.8,.8,x,y,z,'#8b97aa',{m:'P',ty:1,c:0,r:[0,i*PI/3+.3,.2]});boat3(b,60,12,-52,1.5);boat3(b,20,-3,-40,1);},
 far(b,r){plan(b,24,58,40,-168,'#f0b070','#9a4a4a');b.tor(35,2.6,58,40,-168,'#ffe0b0',{m:'B',r:[1.25,.25,0],n:90});b.tor(41,1.2,58,40,-168,'#d8a0c8',{m:'B',r:[1.25,.25,0],n:90});plan(b,10,142,50,-160,'#7affd8','#2a5aa0');plan(b,5,112,20,-150,'#d8c8ff','#6a4aa0');}},
];
const blimp=(b,x,y,z,s)=>{b.sph(2.9*s,x,y,z,'#f2f5fa',{s:[2.3,1,1],q:[36,22],ty:1});for(let i=-2;i<=2;i++)b.tor(2.92*s*Math.sqrt(1-(i*.36)**2)*1.005,.05*s,x+i*.36*2.9*2.3*s,y,z,'#1b49c4',{m:'P',ty:0,r:[0,PI/2,0],n:40});b.sph(2.95*s,x,y,z,'#1b49c4',{s:[2.27,.22,1.0],q:[36,12],ty:0});b.loft([[-2*s,.5*s,.5*s,.6*s,.2*s],[1.4*s,.5*s,.5*s,.6*s,.2*s],[2.2*s,.1*s,.4*s,.3*s,.1*s]],x,y-3.3*s,z,'#3a4660',{ty:1});b.box(2.6*s,.34*s,1.26*s,x,y-3.2*s,z,'#ffe9a0',{m:'G',g:1.2,c:0});for(const q of[0,1,2,3])b.ext([0,0,-2.2*s,0,-2.8*s,2*s,-1.4*s,2*s],.16*s,x-4.6*s,y+(q===0?1.2:q===1?-1.2:0)*s,z+(q===2?1.2:q===3?-1.2:0)*s,'#1b49c4',{r:[[0,PI,PI/2,-PI/2][q],0,0]});for(const q of[-1,1]){b.cx(.5*s,.4*s,1.4*s,x-.6*s,y-2.7*s,z+q*1.7*s,'#59637a',{m:'M'});b.tor(.62*s,.06*s,x+.2*s,y-2.7*s,z+q*1.7*s,'#38d8ff',{m:'G',r:[0,PI/2,0]});}};
const boat3=(b,x,y,z,s)=>{b.loft([[-7*s,1.2*s,1*s,1.8*s,.4*s],[-3*s,1.8*s,1.3*s,2.3*s,.5*s],[3*s,1.4*s,1.1*s,1.8*s,.4*s],[9*s,.2*s,.3*s,.3*s,.1*s]],x,y,z,'#8a90b8',{ty:2});b.box(4*s,1.6*s,1.8*s,x-3*s,y+2.4*s,z,'#aab0d0',{m:'W',c:.2*s});b.box(12*s,.14*s,.1,x,y,z+2.32*s,'#5affe8',{m:'G',c:0});for(const q of[-1,0,1])nozz(b,x-7*s,y,z+q*1.1*s,.5*s,.7*s,{e:'#ff5ae0'});};
const car3=(b,x,y,z,c,d)=>{b.loft([[-1.3,.3,.25,.6,.1],[0,.5,.3,.66,.14],[1.4,.12,.2,.5,.06]],x,y,z,'#3a3f5a',{ty:1,r:[0,d>0?0:PI,0]});b.box(1.2,.24,1.1,x,y+.36,z,'#bfeaff',{m:'G',g:.7,c:0});b.box(.1,.16,1,x+d*1.36,y,z,'#fff6d0',{m:'G',g:2.4,c:0});b.box(.1,.16,1,x-d*1.32,y,z,'#ff3a4a',{m:'G',g:2,c:0});b.box(1.8,.08,1.1,x,y-.34,z,c,{m:'G',g:1.8,c:0});};
const lampC=(b,x,z,h,s,c)=>{b.cyl(.07,.1,h,x,h/2,z,'#59637a',{m:'M',n:6});b.box(1.1,.1,.24,x-Math.sign(s)*.5,h,z,'#2a303c',{m:'F',c:0});b.box(.8,.06,.2,x-Math.sign(s)*.55,h-.08,z,c,{m:'G',g:2.4,c:0});};
function turretT(b,x,y,z){b.box(2.2,.9,1.8,x,y+.4,z,'#5f6d80',{c:.2});for(const q of[-.35,.35])b.cx(.12,.14,2.6,x+2,y+.55,z+q,'#3a424e',{m:'M'});}
const mSea=floorMat();
const setF=(m,k,a,b,e,w)=>{const u=m.userData.u;u.uK.value=k;u.uA.value.set(a);u.uB.value.set(b);u.uE.value.set(e||'#000');u.uW.value=w||0;};
const _pl={};const plane=(w,d,sx=1,sz=1)=>{const k=[w,d,sx,sz].join();return _pl[k]||(_pl[k]=new T.PlaneGeometry(w,d,sx,sz));};
// 中景切成幾段，鏡頭外的整段不畫
function cutX(b,n,rg){const L=PW/n,P=[...Array(n)].map(()=>new Bld());for(const q of P)if(b.o)q.o=[];const T9=b.p.length/9;for(let t=0;t<T9;t++){const x=(b.p[t*9]+b.p[t*9+3]+b.p[t*9+6])/3,q=P[clamp(Math.floor(x/L),0,n-1)];for(let j=t*9;j<t*9+9;j++){q.p.push(b.p[j]);q.n.push(b.n[j]);q.c.push(b.c[j]);}for(let j=t*12;j<t*12+12;j++)q.m.push(b.m[j]);if(b.o)for(let j=t*3;j<t*3+3;j++)q.o.push(b.o[j]);}return P.filter(q=>q.p.length).map(q=>q.geo(rg));}
function wGeo(D,i){const q={ch:[],mv:[]};const mk=(f,cut)=>{const b=new Bld();f(b);return cut?[...cutX(b,4,0).map(g=>[g,null]),...(b.lf?cutX(b.lf,4,1).map(g=>[null,g]):[])]:[b.geo(0),b.lf?b.lf.geo(1):null];};
  for(let k=0;k<4;k++){const r=rng(100+i*37+k*911);q.ch.push(mk(b=>D.chunk(b,r,k)));}
  q.mid=mk(b=>{const H=D.h?(x,z)=>D.h(((x%PW)+PW)%PW,z):()=>0;if(D.h){const m=new Bld();m.lf=null;const ft=[],oc=m.cyl;b.det=0;D.mid(b,rng(55+i),H);
      // 記下哪些東西站在地上，地面要有影子
      const P=b.p,cell=new Map();for(const X of[b,b.lf]){if(!X)continue;for(let j=0;j<X.p.length;j+=9){const x=X.p[j],y=X.p[j+1],z=X.p[j+2],k=(Math.floor(x/3))+','+(Math.floor(z/3));const e=cell.get(k)||[0,0,0,-99];e[0]+=x;e[1]+=z;e[2]++;e[3]=max(e[3],y);cell.set(k,e);}}
      for(const e of cell.values()){const x=e[0]/e[2],z=e[1]/e[2],hh=e[3]-H(x,z);if(hh>.7)ft.push([x,z,1.9,min(hh,14)]);}
      const near=(x,z)=>ft.filter(f=>abs(f[1]-z)<24);const g=new Map();const loc=z=>{const k=Math.round(z/6);if(!g.has(k))g.set(k,near(0,k*6));return g.get(k);};
      const T0=o=>terra(b,{h:D.h,col:D.col,em:D.em,ft:[],...o});T0({z0:D.tz||-5.6,z1:-120});if(!D.tz)T0({z0:22,z1:5.05,dz:1.6,gr:1});
      // 影子和縫隙一次算在地面頂點上（用格子查附近的東西）
      const bk=new Map();for(const f of ft){for(const o of[-PW,0,PW]){const f2=[f[0]+o,f[1],f[2],f[3]];if(f2[0]<-20||f2[0]>PW+20)continue;const L=f[3];for(let t=0;t<=L+3;t+=3){const k=Math.floor((f2[0]-t*.36)/4)+','+Math.floor((f2[1]-t*.59)/4);for(const dx of[-1,0,1])for(const dz of[-1,0,1]){const [a,c]=k.split(',').map(Number);const kk=(a+dx)+','+(c+dz);const l=bk.get(kk)||[];if(l[l.length-1]!==f2)l.push(f2);bk.set(kk,l);}}}}
      for(let j=0;j<b.o.length;j++){if(b.m[j*4+3]!==9)continue;const x=b.p[j*3],z=b.p[j*3+2];const l=bk.get(Math.floor(x/4)+','+Math.floor(z/4));if(!l)continue;let a=1;for(const f of l){let px=x-f[0],pz=z-f[1];const t=clamp(-(px*.36+pz*.59)/.478,0,f[3]);px+=t*.36;pz+=t*.59;const d=Math.hypot(px,pz);if(d<2.9)a=min(a,.36+.64*sst(1.3,2.9,d));}b.o[j]*=a;}
    }else if(D.mid)D.mid(b,rng(55+i),H);else b.box(.01,.01,.01,0,-9,0,'#000');},1);
  q.far=mk(b=>D.far(b,rng(7+i)));q.ed=bld(b=>{if(!D.noEdge)for(const z of[-5.72,4.92])b.box(200,.12,.16,0,.04,z,D.re,{m:'G',g:1.5,c:.01});else b.box(.01,.01,.01,0,-9,0,D.re);},0);
  for(const m of D.mv||[])q.mv.push([m,mk(m.f)]);
  return q;}
// 組出一個完整的立體場景（路面、路邊、中景地形、遠景）
function buildWorld(i,over){
  const D=Object.assign({},W3[i],over),g=new T.Group(),q=wGeo(D,i),road=floorMat(),side=floorMat(),sea=mSea;
  const pl=(w,d,x,y,z,m,sx,sz)=>{const o=new T.Mesh(plane(w,d,sx,sz),m);o.rotation.x=-PI/2;o.position.set(x,y,z);o.receiveShadow=true;o.frustumCulled=false;g.add(o);return o;};
  const two=(p,[a,l],o)=>{if(a)p.add(mesh(a,o));if(l)p.add(mesh(l,{...o,mat:mLeaf}));return p;};
  setF(road,D.road,D.ra,D.rb,D.re,D.water?.001:0);pl(D.deck?260:460,10.6,30,0,-.4,road);
  if(D.side>=0){setF(side,D.side,D.sa,D.sb,D.se||D.re,D.uw);D.water?(pl(420,125,40,-.03,-68.2,side,200,80),pl(420,30,40,-.03,19.9,side,120,14)):(pl(460,180,30,-.03,-95.7,side),pl(460,46,30,-.03,27.9,side));}
  if(D.lava!==undefined){setF(sea,9,'#2a1a1c','#3a2226','#ff5a10');pl(420,130,40,D.lava,-68,sea);pl(420,30,40,D.lava,20,sea);}
  g.add(mesh(q.ed,{cast:0}));
  for(let k=0;k<4;k++){const c=two(grp(g),q.ch[k],{cast:0,recv:1});c.position.x=(k-1.5)*CL;}
  for(let k=0;k<3;k++){const m=grp(g);for(const c of q.mid)two(m,c,{cast:0,recv:0});m.position.x=-1.5*CL+(k-1)*PW;}
  for(let k=0;k<3;k++){const m=two(grp(g),q.far,{cast:0});m.position.x=-100+k*180;}
  return{g,D,free(){g.traverse(o=>{if(o.geometry)o.geometry.dispose();});road.dispose();side.dispose();}};
}
export {T,C,U,W3,CL,PW,buildWorld,mToon,mLeaf,mHero,mChase,mFlame,mGlow,mSky,skyU,mSea,floorMat,setF,plane,Bld,bld,withDet,mesh,part,grp,heroGeo,mkPelican,posePelican,SKIN,CH3,poseChaser,flame3,blade,vent,nozz,pistn,horn,eyeS,joint,hose,rng,isleL};
