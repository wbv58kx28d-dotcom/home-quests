// The 3D map's shaders (docs/plans/66-map-3d.md). The first pair draws the shapes at pixel-art size and stores a palette
// row, a tone, a part number and warm light. The second adds the dark outlines and looks the colours up.
import { R, SPR } from './map3d-shapes.js';
export const RANGE = 900; // how deep the camera sees, in map units, half each way
const NOISE = `
float h2(vec2 q){ q=fract(q*vec2(.1031,.1130)); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q.x*7.13); }
float vno(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
export const VS = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 m; layout(location=3) in vec2 uv;
layout(location=4) in vec4 ip; layout(location=5) in vec4 iv; // x y z size, turn part kind seed
uniform sampler2D fH; uniform vec3 right, up, back; uniform vec2 res, org, size; uniform float S, time, spin, flip, sway, mid;
uniform mat4 sun; uniform bool toSun;
out vec3 vw, vn, vo; out vec2 vuv; flat out vec4 vm; flat out vec2 vi;
void main(){
  vec3 q=p, N=n; float pat=m.y;
  if(spin!=0.){ float c=cos(spin),s=sin(spin); q.xy=mat2(c,s,-s,c)*q.xy; N.xy=mat2(c,s,-s,c)*N.xy; }
  vo=p;
  if(pat==13.){ // a square of land: its heights come from the region's picture
    vec2 g=min(p.xz+ip.xz,size); vw=vec3(g.x,texelFetch(fH,ivec2(g),0).r,g.y);
  } else if(pat>19.5){ // flat pictures always face the camera
    vec3 r=normalize(vec3(right.x,0.,right.z));
    q=(r*p.x+vec3(0.,p.y/up.y,0.))*ip.w; N=vec3(0.,1.,0.);
    vw=q+ip.xyz;
  } else {
    float c=cos(iv.x),s=sin(iv.x); q*=ip.w;
    q=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c); N=vec3(N.x*c+N.z*s,N.y,-N.x*s+N.z*c);
    if(pat==4.||pat==11.){ float a=sway*.035*q.y; float t=floor(time*7.)/7.; q.x+=a*sin(t*1.7+ip.x*.13+ip.z*.05); q.z+=a*.5*sin(t*1.3+ip.z*.17); }
    vw=q+ip.xyz;
  }
  vn=N; vuv=uv; vm=vec4(m.x,pat,mod(m.z+iv.y-3.,250.)+3.,iv.z); vi=vec2(iv.w,ip.w);
  if(m.z<2.5) vm.z=m.z;
  if(toSun){ gl_Position=sun*vec4(vw,1.); return; }
  vec3 w=vw; if(flip>.5) w.y=-w.y;
  gl_Position=vec4((org+vec2(dot(w,right),dot(w,up))*S)/res*2.-1., (mid-dot(w,back))/${RANGE}., 1.);
}`;
export const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec3 vw, vn, vo; in vec2 vuv; flat in vec4 vm; flat in vec2 vi;
uniform sampler2D fA, fH, fM, fT, shadow, spr; uniform mat4 sun; uniform vec3 L, right, up, back; uniform vec2 org, size; uniform float S, time, season, night, flip, low;
uniform vec4 lamp[16]; uniform bool toSun;
out vec4 o;
${NOISE}
vec2 uvOf(vec2 w){ return (w+.5)/(size+1.); }
float H(vec2 w){ return texture(fH,uvOf(w)).r; }
float bayer(vec2 g){ ivec2 q=ivec2(mod(g,4.)); int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(b[q.y*4+q.x])+.5)/16.; }
float lit(vec3 w, vec3 N){
  float d=dot(N,L); if(d<=0.) return 0.;
  vec4 s=sun*vec4(w+N*.35,1.); vec3 c=s.xyz*.5+.5; if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))) return d;
  return texture(shadow,c.xy).r+.0012<c.z?0.:d;
}
// the mist: solid over the neighbours' land, in drifts over land she hasn't been to yet
float mist(vec2 w){
  float m=max(texture(fH,uvOf(w)).b*1.3,texture(fM,uvOf(w)).r*.52); if(m<.04) return -1.;
  float tm=floor(time*3.)*.05; return m-.06-vno(w*.06+vec2(tm*.5,tm*.2))*.62-vno(w*.21+vec2(-tm*.4,0.))*.32;
}
// where this pixel sits next to a small drawing standing at point c of the ground, in art pixels
vec2 pix(vec3 c){ vec3 d=vw-c; return floor(vec2(dot(d,right),dot(d,up))*S+.5); }
void main(){
  float pat=vm.y, row=vm.x, id=vm.z, warm=0., t=0.; vec3 N=normalize(vn);
  if(pat==20.){
    ivec2 q=ivec2(floor(vuv)); float i=floor(texelFetch(spr,q,0).r*255.+.5); if(i>254.5) discard;
    if(toSun){ o=vec4(1.); return; }
    if(flip>.5&&vw.y<.05) discard;
    o=vec4((${SPR}.+floor(i/64.))/255.,mod(i,64.)/255.,id/255.,0.); return;
  }
  if(toSun){ o=vec4(1.); return; }
  if(flip>.5&&vw.y<.05) discard;
  vec2 g=floor(gl_FragCoord.xy)-org; float by=bayer(g)-.5, dith=.42;
  vec2 w=vw.xz; bool ground=pat==13.;
  if(ground){ float e=.8; N=normalize(vec3(H(w-vec2(e,0.))-H(w+vec2(e,0.)),2.*e,H(w-vec2(0.,e))-H(w+vec2(0.,e)))); }
  float sh=lit(vw,N), flatD=L.y, hemi=.5+.5*N.y;
  float cloud=smoothstep(.62,.68,vno(w*.014+vec2(time*.035,time*.012)))*(1.-night)*step(.3,L.y);
  bool snowy=season>2.5;
  if(ground){
    vec4 a=texture(fA,uvOf(w)); float dW=(a.x*255.-128.)/5., dS=(a.y*255.-128.)/12., dF=(a.z*255.-128.)/8., dR=(a.w*255.-128.)/20.;
    float n1=vno(w*.09), n2=vno(w*.45+9.), slope=1.-N.y;
    row=${R.grass}.; t=3.7+(n1-.5)*1.5+(n2-.5)*.7;
    float edge=(n2-.5)*1.4+(vno(w*1.3)-.5)*.8;
    bool sand=dS+edge*.6<0., road=dR+edge*.35<0., wood=dF+edge<-1.;
    if(wood){ t-=1.; }
    if(dW<1.1+edge*.5&&!sand) { row=${R.soil}.; t=4.; }
    if(sand){ row=${R.sand}.; t=4.6+(n1-.5)*1.+(vno(vec2(w.x*.25+w.y*.5,w.y*1.1-w.x*.35))-.5)*1.5; if(dW<1.6) t-=1.3; }
    else if(road){ row=${R.path}.; t=4.3+(n2-.5)*1.2; if(dR+edge*.35>-.28) t-=1.; }
    bool steep=slope>.24;
    if(steep&&!road&&!sand&&dW>1.2){ row=${R.soil}.; t=3.6+(vno(vec2((w.x+w.y)*.9,vw.y*1.6))-.5)*3.; if(h2(floor(vec2((w.x+w.y)*.5,vw.y*.8)))>.72){ row=${R.rock}.; t+=.6; } }
    if(snowy&&!steep&&!(dW<1.)&&!(road&&n2>.35)&&!(sand&&n1>.62)){ row=${R.snow}.; t=5.+(n1-.5)*1.2; }
    // tufts and flowers, a few art pixels each
    float C=S<1.9?7.:S<3.4?4.2:3.1; vec2 c=floor(w/C); float r=h2(c+3.), r2=h2(c*1.7+31.);
    vec2 cc=(c+.3+.4*vec2(h2(c+11.),h2(c+27.)))*C; vec2 q=pix(vec3(cc.x,vw.y,cc.y));
    bool open=row==${R.grass}.&&!road;
    if(open&&r<.62){ if((q.y==0.&&q.x==0.)||(q.y==1.&&abs(q.x)==1.)) t-=1.25; }
    else if(open&&!wood&&r<.62+.2*step(.42,n1)&&season<1.5){ // flowers grow in drifts
      vec2 b=abs(q-vec2(0.,1.)); if(b.x+b.y<1.5){ row=r2<.5?${R.snow}.:r2<.75?${R.thatch}.:r2<.88&&season<.5?${R.pink}.:${R.roof}.; t=b.x+b.y<.5?(r2<.5?5.:7.):(r2<.5?6.4:5.); if(q.y==0.) t-=1.6; }
      else if(q==vec2(0.,-1.)) t-=1.4; }
    else if(sand&&r<.1&&!snowy){ if(q.y==0.&&abs(q.x-.5)<1.) { row=${R.snow}.; t=5.; } }
    vec2 near=texture(fT,uvOf(w)).rg*vec2(8.,85.); // how far it is to a town's nearest building, and to its middle
    if(near.y<70.){
      bool paved=(near.y<27.+(n2-.5)*4.&&!sand&&dW>1.5)||near.x<1.6+(n2-.5)*2.2;
      if(paved&&!(snowy&&n2>.4)){ // cobbles
        row=${R.cobble}.; vec2 p=vec2(w.x+w.y,w.y-w.x)*.55; float k=floor(p.y); p.x+=mod(k,2.)*.5; vec2 e=fract(p);
        t=4.7+h2(floor(p)+5.)-.5; if(e.x<.16||e.y<.2) t-=1.;
      }
      t-=near.x<.8?1.6:near.x<1.7?.7:0.; // the ground is darker at the foot of a wall
      if(!paved) t-=.4*smoothstep(70.,40.,near.y);
    }
    t+=(sh-flatD)*4.2; if(sh==0.) t+=.9; t-=cloud*.9;
    id=1.;
  } else if(pat==15.){ // water
    float s=(texture(fA,uvOf(w)).x*255.-128.)/5., f=-(texture(fH,uvOf(w)).g), d=-s; bool fr=f>-.6; float tm=floor(time*6.)/6.;
    row=fr?${R.fresh}.:${R.sea}.;
    if(fr) t=4.6-min(d,7.)*.22+(vno(w*.3+vec2(tm*.3,-tm*.2))-.5)*.8; else t=5.4-min(d,16.)*.24+(vno(w*.07+tm*.05)-.5)*1.2;
    float wob=(vno(w*.35+vec2(tm*.25,0.))-.5)*1.5+sin(tm*.9+w.x*.05)*.35;
    if(!fr){ if(d<1.+wob){ row=${R.snow}.; t=6.; } else if(d<1.6+wob) t=6.6; else { float e=mod(d-tm*.55,5.); if(d<9.&&e<.4&&vno(w*.5+3.)>.45) t=6.2-d*.1; } }
    else if(d<.55) t=6.;
    vec2 C=fr?vec2(6.,4.5):vec2(11.,8.); vec2 ww=w-(fr?vec2(tm*.8,tm*1.3):vec2(tm*.25,0.)); vec2 c=floor(ww/C); float r=h2(c+5.);
    vec2 cc=(c+.35+.3*vec2(r,h2(c+9.)))*C+w-ww; vec2 q=pix(vec3(cc.x,0.,cc.y));
    float life=fract(r*7.+tm*.13);
    if(d>1.8&&r<.7&&life<.6){ float a=abs(q.x); if((q.y==0.&&a<2.)||(q.y==-1.&&a>1.&&a<4.)) t+=1.7; }
    t+=L.y>.3?0.:.2; if(sh==0.) t-=.9; t-=cloud*.7;
    if(snowy&&fr&&d<2.4+(vno(w*.6)-.5)*1.6){ row=${R.snow}.; t=5.; }
    id=2.;
  } else {
    // a wall in the sun is much brighter than one in the shade, and of two in the shade the left one is lighter
    t=1.8+(sh>0.?1.7+sh*3.1:0.)+hemi*.6-dot(N,right)*.35; if(N.y>.35) t-=1.2;
    vec2 q=vuv; vec3 b=vo;
    float r=h2(vec2(vi.x*37.,5.)); float kind=vm.w;
    if(pat==4.||pat==11.){
      row=pat==4.?${R.leaf}.:${R.pine}.;
      if(pat==4.){
        if(kind>.5&&kind<1.5) row=season<.5?${R.pink}.:${R.ember}.;
        if(season>.5&&season<1.5){} else if(season>1.5&&season<2.5){ row=r<.34?${R.ember}.:r<.62?${R.thatch}.:r<.8?${R.roof}.:row; }
        else if(season<.5&&r<.16) row=${R.pink}.;
      }
      t=.9+sh*4.6+hemi*1.5; if(b.y<.42) t-=.7; // darker under the crown
      vec3 k=floor(b*vi.y*(S>3.?1.35:.9)+N*.6+vi.x*9.); t+=(h2(k.xz+k.y*7.)-.5)*1.9; if(kind>.5||row!=${R.leaf}.) t+=.2;
      if(snowy&&N.y+(h2(k.xz+k.y*3.)-.5)*.5>.42){ row=${R.snow}.; t=3.+sh*3.+hemi; }
      dith=.2;
    } else if(pat==1.){ float k=floor(q.y/.85); t+=(h2(vec2(k,vi.x+floor(q.x*.35+k*.5)))-.5)*1.1; if(fract(q.y/.85)<.3) t-=1.1; }
    else if(pat==2.){ float k=floor(q.y/1.15); float c=floor(q.x/1.25+mod(k,2.)*.5); t+=(h2(vec2(c,k))-.5)*1.3; t+=(clamp(q.y/6.,0.,1.)-.45)*1.8; if(fract(q.y/1.15)<.34) t-=1.3; }
    else if(pat==3.){ float k=floor(q.y/1.); float c=floor(q.x/1.5+mod(k,2.)*.5); t+=(h2(vec2(c,k+7.))-.5)*1.8; if(fract(q.y)<.3) t-=.7; }
    else if(pat==5.){ row=${R.fire}.; t=5.5+(q.y>.5?.8:0.); warm=.9; } // somebody is always home
    else if(pat==6.) t+=(vno(q*1.1+vi.x)-.5)*.9;
    else if(pat==7.){ float c=floor(q.x/.9); t=2.3+sh*4.+(h2(vec2(c,q.y>.5?1.:2.)+vi.x)-.5)*2.4; }
    else if(pat==8.){ float k=floor(q.y/1.6); t+=(h2(vec2(floor(q.x*2.2),k))-.5)*1.5; if(fract(q.y/1.6)<.22) t-=1.1; }
    else if(pat==9.){ t=3.5+vo.y*1.1; warm=1.; }
    else if(pat==10.){ row=${R.smoke}.; t=3.6+sh*2.6+hemi; }
    else if(pat==16.){ t=3.2+sh*1.6+hemi*1.4+(vno(q*.9+vi.x+floor(time*2.)*.15)-.5)*1.6; } // glows a little, day and night
    else if(pat==12.){ t=2.+sh*2.4+q.y*.6+(h2(floor(q*2.2)+vi.x)-.5)*2.; }
    bool bare=(pat==2.||pat==8.)&&q.y<2.7+(vno(vec2(q.x*.8,q.y*.4+N.x*9.))-.5)*2.6; // snow slides off the foot of a roof, so its colour still shows
    if(snowy&&!bare&&N.y>.45&&pat!=9.&&pat!=10.&&pat!=5.&&pat!=16.){ row=${R.snow}.; t=3.6+sh*2.6+(pat==2.||pat==8.?(fract(q.y/1.15)<.34?-.9:0.):0.); }
    t-=cloud*.7*sh;
  }
  for(int i=0;i<16;i++){ if(lamp[i].w<=0.) continue; vec3 d=lamp[i].xyz-vw; float k=1.-length(d)/lamp[i].w; if(k>0.){ float f=dot(N,normalize(d)); if(f>-.15) warm=max(warm,k*min(1.,.55+f)*(.94+.06*sin(floor(time*7.)*1.7+float(i)*2.))); } }
  if(pat!=5.&&pat!=9.) warm*=low>.5?.7:mix(.45,1.,night);
  if(pat!=10.){ float m=mist(w); if(m>0.){ row=${R.smoke}.; t=4.3+min(m*7.,2.)+(vno(w*.12+40.)-.5)*1.6; warm*=.4; id=1.; } }
  t=clamp(floor(t+.5+by*dith),pat==9.?2.:0.,7.);
  o=vec4(row/255.,t/255.,id/255.,floor(clamp(warm,0.,1.)*7.+.5+by*.8)/7.);
}`;
export const VS2 = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
export const FS2 = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D buf, dep, pal, mir; uniform vec2 res; uniform vec3 tint, glow; uniform float time, mirror;
out vec4 o;
void main(){
  ivec2 g=ivec2(gl_FragCoord.xy), mx=ivec2(res)-1; vec4 c=texelFetch(buf,g,0); float id=floor(c.b*255.+.5), z=texelFetch(dep,g,0).r;
  ivec2 D[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
  if(id<.5){ for(int i=0;i<4;i++) if(texelFetch(buf,clamp(g+D[i],ivec2(0),mx),0).b>0.){ o=vec4(vec3(.06,.07,.12),1.); return; } o=vec4(0.); return; }
  int row=int(c.r*255.+.5), t=int(c.g*255.+.5);
  if(row<${SPR}){
    float cut=0.; bool lip=false;
    for(int i=0;i<4;i++){ ivec2 q=clamp(g+D[i],ivec2(0),mx); vec4 n=texelFetch(buf,q,0); float k=floor(n.b*255.+.5), dz=(texelFetch(dep,q,0).r-z)*${RANGE}.;
      if(k!=id&&dz>.7&&id>2.5) cut=max(cut,k<2.5||dz>5.?2.:1.);
      else if(id==1.&&k==1.&&dz>4.) cut=1.; }
    t=max(0,t-int(cut));
    if(id>2.5&&cut>1.5){ o=vec4(mix(texelFetch(pal,ivec2(t,row),0).rgb,vec3(.10,.05,.12),.85)*tint,1.); return; } // an ink line round each building
  }
  vec3 k=texelFetch(pal,ivec2(t,row),0).rgb;
  if(id==2.&&mirror>.5){ // the lake and river mirror what stands beside them
    float y=gl_FragCoord.y; int sx=int(floor(sin(y*.9+floor(time*6.)*.55)*1.3+.5));
    vec4 m=texelFetch(mir,clamp(g+ivec2(sx,0),ivec2(0),mx),0); if(m.b>0.){ int mr=int(m.r*255.+.5); vec3 mk=texelFetch(pal,ivec2(int(m.g*255.+.5),mr),0).rgb; if(t<6) k=mix(k,mk*vec3(.62,.8,.95),.5); }
  }
  vec3 lit=k*tint; lit=mix(lit,min(vec3(1.),k*glow+glow*.05),c.a); o=vec4(lit,1.);
}`;
