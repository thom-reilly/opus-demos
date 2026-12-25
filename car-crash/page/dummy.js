'use strict';
/* The crash test dummy: 13 rigid limbs held together by joints. Weights add up to the 78 kg of the dummy used in US frontal tests;
   how they are split between the limbs is rounded. It sits in the left seat. */
const DZ=-.365,HIP=[-2.25,.50,DZ],TL=[-Math.sin(.384),Math.cos(.384),0];const up=t=>add(HIP,mul(TL,t));
const DUMMY=(()=>{const B=[],J=[],C=[],id={};
/* name, kg, from, to, girth: a limb lies along its own y axis */
const limb=(n,m,a,b,r)=>{const d=sub(b,a),L=len(d),y=norm(d);let q=[y[2],0,-y[0],1+y[1]];if(q[3]<1e-4)q=[1,0,0,0];const l=Math.hypot(...q);const w=m*(L*L/12+r*r/4)+m*.0004,s=m*r*r*.5+m*.0004;id[n]=B.length;B.push({n,m,x:mix3(a,b,.5),q:q.map(v=>v/l),I:[w,s,w],a,b,r})};
const sh=S=>add(up(.50),[.02,0,.185*S]),hip=S=>[HIP[0]+.01,HIP[1],DZ+.085*S],kn=S=>[-1.85,.625,DZ+.115*S],an=S=>[-1.525,.350,DZ+.125*S],el=S=>[-2.14,.865,DZ+.235*S],hd=S=>[-1.842,.968,DZ+.176*S];
const nk=up(.56),oc=[-2.462,1.150,DZ],hc=[-2.435,1.205,DZ];
limb('head',4.54,[hc[0]-.01,hc[1]-.10,DZ],[hc[0]+.01,hc[1]+.10,DZ],.105);limb('neck',1.54,nk,oc,.05);limb('chest',17.2,up(.17),up(.55),.16);limb('pelvis',22.0,up(-.09),up(.17),.17);
for(const[S,s]of[[-1,'L'],[1,'R']]){limb('arm'+s,2.0,sh(S),el(S),.045);limb('fore'+s,2.2,el(S),hd(S),.038);limb('thigh'+s,6.6,hip(S),kn(S),.075);limb('shin'+s,3.4,kn(S),an(S),.055);limb('foot'+s,1.2,[-1.555,.285,an(S)[2]],[-1.375,.405,an(S)[2]],.045)}
/* joint: between, where, stiffness Nm/rad, damping, free range rad, stiffness beyond, hinge axis */
const jn=(a,b,p,k,c,l,k2,h=[0,0,0])=>J.push([id[a],id[b],[...p,k,c,l,k2,...h]]);
jn('pelvis','chest',up(.17),190,9,.45,900);jn('chest','neck',nk,95,2.2,.62,700);jn('neck','head',oc,60,1.5,.55,600);
for(const[S,s]of[[-1,'L'],[1,'R']]){jn('chest','arm'+s,sh(S),6,.7,2.2,200);jn('arm'+s,'fore'+s,el(S),3,.35,1.9,120);jn('pelvis','thigh'+s,hip(S),45,4,.85,700);jn('thigh'+s,'shin'+s,kn(S),8,1.2,1.4,400,[0,0,1]);jn('shin'+s,'foot'+s,an(S),18,.8,.6,300)}
/* what bumps into things. kinds: 1 head 2 chest 3 pelvis 4 thigh 5 knee 6 foot 7 arm 8 hand 9 neck 10 shin */
const cp=(b,k,p,q,r)=>C.push([id[b],k,[...p,...q,r]]);
cp('head',1,add(hc,[.012,.022,0]),add(hc,[.012,.022,0]),.100);cp('head',9,add(hc,[.045,-.062,0]),add(hc,[.045,-.062,0]),.060);cp('chest',2,add(up(.44),[.015,0,-.075]),add(up(.44),[.015,0,.075]),.118);cp('chest',2,add(up(.30),[.02,0,-.06]),add(up(.30),[.02,0,.06]),.115);cp('chest',2,add(up(.20),[.02,0,-.05]),add(up(.20),[.02,0,.05]),.112);
cp('pelvis',3,add(HIP,[0,0,-.075]),add(HIP,[0,0,.075]),.105);cp('pelvis',3,add(up(.12),[.015,0,-.07]),add(up(.12),[.015,0,.07]),.108);
for(const[S,s]of[[-1,'L'],[1,'R']]){cp('thigh'+s,4,hip(S),mix3(hip(S),kn(S),.8),.072);cp('thigh'+s,5,kn(S),kn(S),.058);cp('foot'+s,6,[-1.535,.292,an(S)[2]],[-1.385,.400,an(S)[2]],.036);cp('arm'+s,7,sh(S),el(S),.045);cp('fore'+s,7,el(S),mix3(el(S),hd(S),.85),.038);cp('fore'+s,8,hd(S),hd(S),.04);cp('shin'+s,10,mix3(kn(S),an(S),.2),an(S),.05)}
return{B,J,C,id,belt:[add(up(.485),[.115,.045,-.115]),add(up(.17),[.135,.02,.125]),[HIP[0]+.105,HIP[1]+.045,DZ-.13],[HIP[0]+.105,HIP[1]+.045,DZ+.13]],hc,oc,nk,sh,hip,kn,an,el,hd}})();
const HUB=[-1.86,.925,DZ],COL=[-.906,.423,0],ENGINE=[-.79,.56,0];
