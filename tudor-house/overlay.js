// titles, labels and code notes drawn on the B.ov canvas (blended after tone mapping)
let O2,OS,OP={};
const FT_="'Avenir Next','Avenir','Inter','Helvetica Neue',Helvetica,Arial,sans-serif";
// shot: [number, title, week from, week to, code ref, one line]
const INFO={
 site:['01','Layout and site prep',1,2,'IRC R106, R401.3','Permit, utility mark-out, survey stakes, silt fence, topsoil saved'],
 dig:['02','Excavation',2,3,'OSHA 1926.652','Sides sloped 1:1 for a full-depth basement'],
 footings:['03','Footings',3,4,'IRC R403.1','Continuous rebar, placed on undisturbed soil below frost'],
 fwalls:['04','Foundation walls',4,5,'IRC R404.1, R403.1.6','Formed, reinforced, poured and anchored'],
 drain:['05','Waterproofing and drains',5,6,'IRC R405.1, R406','Keep water off the wall, then carry it away'],
 slab:['06','Basement slab',6,7,'IRC R506','Stone, vapor retarder, wire mesh, concrete'],
 floor1:['07','First-floor framing',7,8,'IRC R502','Treated sill, steel girder, 2x12 joists, glued subfloor'],
 backfill:['08','Backfill',8,8,'IRC R404.1.7','Only after the floor braces the wall'],
 walls1:['09','First-floor walls',9,10,'IRC R602','2x6 exterior walls, headers over every opening'],
 floor2:['10','Second floor',10,11,'IRC R502, R602','Loads stacked from roof to footing'],
 roof:['11','Roof framing',11,13,'IRC R802','12-in-12 main roof with steep front gables'],
 sheath:['12','Sheathing and weather barrier',13,14,'IRC R602.10, R703.2','Structural panels, rigid foam, taped housewrap'],
 chimney:['13','Masonry chimney',14,15,'IRC R1003.9','Two feet above any roof within ten feet'],
 roofing:['14','Roofing',15,16,'IRC R905','Each layer laps over the one below'],
 windows:['15','Windows and doors',16,17,'IRC R609, R310','Flashed sill, jambs, then head'],
 rough:['16','Rough-in',17,21,'IRC Chapters 12 to 43','Plumbing, heating and cooling, electrical'],
 insul:['17','Insulation',21,22,'IRC N1102','Climate zone 5 thermal envelope'],
 drywall:['18','Drywall',22,25,'IRC R702.3','Hung, taped, finished and sanded'],
 brick:['19','Brick and stone veneer',25,28,'IRC R703.8','One-inch drainage gap behind every brick'],
 stucco:['20','Stucco and timbers',28,31,'IRC R703.7','Lath, scratch, brown, finish, then dark timbers'],
 interior:['21','Interior finishes',31,38,'IRC R311.7, R314, R315','Paint, floors, tile, cabinets, trim, fixtures'],
 grounds:['22','Grading and landscape',38,40,'IRC R401.3','Ground falls 6 in. in the first 10 ft'],
 final:['23','Final inspection',40,40,'IRC R110','Blower door, final inspection, occupancy'],
};
// shot: [u0,u1,[x,y,z],dx,dy,name,detail]   dx,dy label offset in 1080p px
const CALL={
 site:[[.30,.62,[-20,66,2],60,-120,'Silt fence','Keeps soil on the site'],[.66,.98,[62,4,1.6],70,-130,'Survey stakes','House corners set from the plot plan'],[.80,.98,[54,-34,.3],-110,-70,'Stone entrance','Stops trucks tracking mud']],
 dig:[[.45,.97,[-9,10,-3],-40,-190,'Sloped sides','1:1 for Type B soil'],[.60,.97,[22,54,10],90,-70,'Stockpile','Kept for backfill']],
 footings:[[.22,.55,[30,30,-7],60,-150,'Form boards','Set level with a laser'],[.38,.74,[0,22,-6.6],-60,-170,'Continuous rebar','Two bars, plus vertical dowels'],[.80,.99,[40,20,-7],110,-120,'24 x 12 in. footing','8 ft down, well below frost'],[.84,.99,[24,15,-7],-60,-170,'Column pads','Carry the steel girder']],
 fwalls:[[.18,.50,[12,30,-1],-60,-150,'Panel forms','Both faces, tied through'],[.44,.72,[4,-4,0],-150,-150,'Continuous pour','No cold joints'],[.70,.98,[14,-4,1.2],-130,-190,'Anchor bolts','1/2 in., 7 in. deep, 6 ft max spacing'],[.76,.98,[44,28,0],70,-120,'Stepped garage footing','Follows undisturbed soil']],
 drain:[[.10,.45,[2,0,-3],-190,-110,'Rubber membrane','Bridges hairline cracks'],[.38,.75,[4,-2,-3.4],210,-140,'Drainage board','Relieves water pressure'],[.60,.97,[12,-5.4,-7.4],190,-60,'Perforated pipe','In washed stone, wrapped in filter fabric']],
 slab:[[.02,.26,[27,20,-7.3],110,-130,'Under-slab drains','Tested before they are buried'],[.16,.42,[10,22,-7],-100,-170,'4 in. of clean stone','Capillary break'],[.42,.66,[30,8,-7],120,-110,'10 mil vapor retarder','Seams lapped 6 in.'],[.70,.97,[30.5,16.2,-5.8],130,-130,'Radon vent','Runs from the stone to the roof']],
 floor1:[[.10,.36,[4,30,1.1],-60,-150,'Pressure-treated sill','Foam gasket under it'],[.28,.62,[24,15,0],-130,-190,'Steel girder','On concrete-filled columns'],[.46,.76,[34,24,2],110,-120,'2x12 joists, 16 in. on center','1 1/2 in. minimum bearing'],[.78,.99,[10,22,2.1],-90,-150,'3/4 in. subfloor','Glued and screwed']],
 backfill:[[.30,.96,[36,15,2.1],110,-130,'Floor acts as a brace','Stops the wall bowing inward']],
 walls1:[[.42,.76,[12,-4,10.2],-190,-120,'Header','Carries the load over the opening'],[.50,.82,[7.6,-4,5],-230,10,'King and jack studs','Take that load to the floor'],[.78,.98,[40,20,11.2],100,-110,'Double top plate','Joints lapped 24 in.']],
 floor2:[[.10,.42,[30,20,12.2],110,-140,'Second-floor joists','Bear on the walls below'],[.74,.98,[20.5,8,16],-120,-190,'Stair opening','Doubled framing on all sides']],
 roof:[[.24,.50,[26,15,36.5],90,-90,'Ridge board','Rafters meet it in pairs'],[.50,.74,[36,2,21.5],150,-60,'Hurricane ties','Hold the roof down in wind'],[.62,.97,[12,-5,31],-190,-60,'Front gable','The Tudor signature']],
 sheath:[[.03,.26,[12,-4,8],-210,60,'Structural sheathing','Braces the frame against wind'],[.34,.62,[14,-4,16],-250,-60,'1 in. rigid foam','Continuous R-5, cuts thermal bridging'],[.68,.98,[34,0,15],150,-40,'Taped weather barrier','Sheds water, lets vapor out']],
 chimney:[[.15,.62,[-2.9,8,9],-150,-60,'Brick on its own footing','Independent of the frame']],
 roofing:[[.62,.97,[25,6.9,30.6],-250,-40,'Roof jacks and lifelines','Fall protection above 6 ft'],[.08,.40,[30,-.4,21.2],140,70,'Ice barrier','24 in. past the inside wall line'],[.22,.52,[30,9,31],100,-110,'Underlayment','Lapped shingle-style'],[.50,.97,[37,10,32],130,-100,'Architectural shingles','Nailed course by course from the eave']],
 windows:[[.22,.62,[8,-4.1,7],-200,70,'Lapped flashing','Sill first, sides, then head'],[.62,.97,[34,-.1,17],150,-90,'Insulated casements','U-factor 0.30 or better']],
 rough:[[.18,.42,[27,15.1,7],-190,-90,'Drain and vent stack','Sloped drains, vented through the roof'],[.24,.44,[28.3,15.1,5],170,-110,'Hot and cold supply','PEX, pressure tested'],[.50,.70,[13,17.2,-.8],-120,120,'Trunk duct','Sized room by room'],[.74,.93,[10,15,4.2],-90,-170,'Circuits','No spot over 6 ft from an outlet'],[.76,.93,[27.2,12,21.5],110,-60,'Bath vent','Runs to the roof stack']],
 insul:[[.14,.50,[.6,8,8],-150,-110,'Cavity batts','R-20, plus R-5 foam outside'],[.74,.99,[30,.6,22],120,-120,'Blown attic insulation','R-60, once the ceiling is up']],
 drywall:[[.25,.60,[8,8,11.2],-140,-110,'Ceilings first','Wall sheets then support the edges'],[.66,.97,[8,14.9,6],-80,150,'Tape and three coats','Sanded smooth']],
 brick:[[.14,.60,[20,-4.4,3],-60,150,'Corrosion-resistant ties','One for every 2.67 sq ft'],[.60,.97,[21,-6,9],150,-120,'Limestone entry','Hand-set around the arch']],
 stucco:[[.04,.26,[14,-4,16],-230,-60,'Metal lath','Over the weather barrier'],[.28,.46,[14,-4,16],-230,-60,'Scratch coat','Scored to grip the next coat'],[.46,.60,[14,-4,16],-230,-60,'Brown coat','Floated flat and true'],[.60,.72,[14,-4,16],-230,-60,'Finish coat','Color and texture'],[.80,.98,[12,-4.2,25],-230,-50,'Timber boards','Flashed and sealed at every edge']],
 interior:[[.16,.42,[9,4,2.2],-150,130,'Oak floors','Nailed over rosin paper'],[.44,.72,[33,8,5],150,120,'Kitchen','Shaker cabinets, stone counters'],[.60,.82,[21,8,8],-130,-150,'Stairs','7 3/4 in. max rise, 10 in. min tread'],[.76,.97,[9,13.8,20.6],-170,-90,'Smoke alarms','In every bedroom and on each level']],
 grounds:[[.24,.60,[51,-20,.1],120,40,'Paver driveway','On compacted base'],[.50,.97,[-4,-10,0],-120,90,'Positive drainage','6 in. of fall in 10 ft']],
 final:[[.12,.60,[24,-5.6,7],-190,-140,'Blower door test','3.0 air changes per hour or less']],
};
const STAMP={footings:[.40,.56,'Footing inspection passed'],fwalls:[.74,.99,'Foundation inspection passed'],slab:[.44,.64,'Under-slab inspection passed'],rough:[.90,1,'Rough-in and framing inspections passed'],insul:[.50,.68,'Insulation inspection passed'],final:[.52,1,'Certificate of occupancy issued']};
async function overlayInit(){O2=B.ov.getContext('2d');OS=W/1920}
const f_=(sz,w=500)=>`${w} ${sz*OS}px ${FT_}`;
const win=(u,a,b,d,i=.45,o=.4)=>{const x=(u-a)*d,y=(b-u)*d;return sstep(x/i)*sstep(y/o)};
function proj(t,p){const C=camera(t),f=nrm(sub(C.c,C.e)),r=nrm(crs(f,[0,0,1])),u=crs(r,f),d=sub(p,C.e),z=dot(d,f);if(z<1)return null;const k=1/Math.tan(C.f*Math.PI/360);return[W/2+dot(d,r)/z*k*H/2,H/2-dot(d,u)/z*k*H/2]}
function txt(s,x,y,font,col,al='left',ls=0){O2.font=font;O2.fillStyle=col;O2.textAlign=al;O2.textBaseline='alphabetic';if('letterSpacing' in O2)O2.letterSpacing=ls*OS+'px';O2.fillText(s,x,y);const w=O2.measureText(s).width;if('letterSpacing' in O2)O2.letterSpacing='0px';return w}
function rr(x,y,w,h,r){O2.beginPath();O2.roundRect(x,y,w,h,r)}
function check(x,y,s,col,p=1){O2.strokeStyle=col;O2.lineWidth=s*.16;O2.lineCap='round';O2.lineJoin='round';O2.beginPath();O2.moveTo(x-s*.35,y+s*.02);O2.lineTo(x-s*.08,y+s*.28);if(p>.4)O2.lineTo(x+s*.4*p,y-s*.28*p);O2.stroke()}
function overlay(t){const c=O2,s=OS;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.globalAlpha=1;const n=shotAt(t),S=SH[n],d=S[1]-S[0],u=(t-S[0])/d;
 const M=84*s;
 if(n=='intro'){
  let a=win(u,.05,.47,d,.9,.5);if(a>0){c.globalAlpha=a;let g=c.createLinearGradient(0,H*.52,0,H);g.addColorStop(0,'rgba(8,10,12,0)');g.addColorStop(1,'rgba(8,10,12,.78)');c.fillStyle=g;c.fillRect(0,H*.52,W,H*.48);
   txt('Built to Code',M,H-172*s,f_(112,600),'#fff','left',-1.5);txt('How a four-bedroom Tudor is built, step by step',M,H-112*s,f_(34,400),'rgba(255,255,255,.92)')}
  a=win(u,.53,.98,d,.7,.4);if(a>0){c.globalAlpha=a;let g=c.createLinearGradient(0,H*.6,0,H);g.addColorStop(0,'rgba(8,10,12,0)');g.addColorStop(1,'rgba(8,10,12,.7)');c.fillStyle=g;c.fillRect(0,H*.6,W,H*.4);
   txt('It starts with bare ground',M,H-138*s,f_(60,600),'#fff','left',-.5);txt('Shown to the 2021 International Residential Code, climate zone 5. Local amendments apply.',M,H-88*s,f_(26,400),'rgba(255,255,255,.88)')}
  c.globalAlpha=1;return}
 if(n=='hero'){
  let a=win(u,.60,.985,d,1.2,.5);if(a>0){c.globalAlpha=a;let g=c.createLinearGradient(0,H*.55,0,H);g.addColorStop(0,'rgba(6,7,12,0)');g.addColorStop(1,'rgba(6,7,12,.82)');c.fillStyle=g;c.fillRect(0,H*.55,W,H*.45);
   txt('Built to code. Built to last.',M,H-150*s,f_(84,600),'#fff','left',-1);txt('4 bedrooms   2 1/2 baths   2,528 sq ft   40 weeks',M,H-94*s,f_(30,500),'#f0c58d');
   txt('Every frame drawn in code by Claude Opus 5.6',W-M,H-94*s,f_(24,400),'rgba(255,255,255,.8)','right')}
  c.globalAlpha=1;return}
 const I=INFO[n];if(!I)return;
 // scrims
 let g=c.createLinearGradient(0,H-330*s,0,H);g.addColorStop(0,'rgba(8,10,12,0)');g.addColorStop(.55,'rgba(8,10,12,.42)');g.addColorStop(1,'rgba(8,10,12,.72)');c.fillStyle=g;c.fillRect(0,H-330*s,W,330*s);
 g=c.createLinearGradient(0,0,0,150*s);g.addColorStop(0,'rgba(8,10,12,.50)');g.addColorStop(1,'rgba(8,10,12,0)');c.fillStyle=g;c.fillRect(0,0,W,150*s);
 // title block
 const a=win(u,0,1,d,.6,.3),sl=(1-sstep(u*d/.7))*26*s;c.globalAlpha=a;
 txt(I[1],M+sl,H-118*s,f_(58,600),'#fff','left',-.6);
 txt(I[5],M+sl,H-74*s,f_(28,400),'rgba(255,255,255,.92)');
 // code chip on the right
 c.font=f_(25,600);const cw=c.measureText(I[4]).width+44*s,cx=W-M-cw;rr(cx,H-112*s,cw,46*s,8*s);c.fillStyle='rgba(240,197,141,.96)';c.fill();txt(I[4],cx+22*s,H-80*s,f_(25,600),'#1b1409');
 // timeline
 c.globalAlpha=1;const wk=Math.min(40,I[2]+(I[3]-I[2]+.999)*u),x0=M,x1=W-M-250*s,y=62*s;
 c.fillStyle='rgba(255,255,255,.30)';c.fillRect(x0,y-1.5*s,x1-x0,3*s);const fx=x0+(x1-x0)*Math.min(1,(wk-1)/39.);c.fillStyle='#f0c58d';c.fillRect(x0,y-2.5*s,fx-x0,5*s);c.beginPath();c.arc(fx,y,8*s,0,7);c.fill();
 txt('Week '+Math.floor(wk)+' of 40',W-M,y+11*s,f_(32,600),'#fff','right');
 // call-outs
 for(const k of CALL[n]||[]){const q=win(u,k[0],k[1],d,.5,.35);if(q<=0)continue;const p=proj(t,k[2]);if(!p)continue;if(p[0]<0||p[0]>W||p[1]<90*s||p[1]>H-190*s)continue;
  c.font=f_(29,600);const w1=c.measureText(k[5]).width;c.font=f_(24,400);const w2=c.measureText(k[6]).width,w=Math.max(w1,w2)+40*s,h=88*s;
  const L=k[3]<0;let bx=p[0]+k[3]*s-(L?w:0),by=p[1]+k[4]*s-h/2;bx=Math.max(40*s,Math.min(W-40*s-w,bx));by=Math.max((STAMP[n]?192:104)*s,Math.min(H-300*s,by));
  const ex=p[0]<bx?bx:(p[0]>bx+w?bx+w:p[0]),ey=(p[0]<bx||p[0]>bx+w)?by+h/2:(by>p[1]?by:by+h);const e=sstep((u-k[0])*d/.45);
  c.globalAlpha=q;c.strokeStyle='#fff';c.lineWidth=2.5*s;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[0]+(ex-p[0])*e,p[1]+(ey-p[1])*e);c.stroke();
  c.fillStyle='#f0c58d';c.beginPath();c.arc(p[0],p[1],7*s,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=2*s;c.stroke();
  c.globalAlpha=q*sstep(((u-k[0])*d-.2)/.4);rr(bx,by,w,h,8*s);c.fillStyle='rgba(14,17,20,.86)';c.fill();txt(k[5],bx+20*s,by+38*s,f_(29,600),'#fff');txt(k[6],bx+20*s,by+70*s,f_(24,400),'rgba(255,255,255,.86)')}
 // inspection stamp
 const st=STAMP[n];if(st){const q=win(u,st[0],st[1],d,.35,.35);if(q>0){c.globalAlpha=q;c.font=f_(29,600);const w=c.measureText(st[2]).width+96*s,x=W/2-w/2,yy=112*s;rr(x,yy,w,60*s,30*s);c.fillStyle='rgba(24,92,58,.96)';c.fill();check(x+38*s,yy+30*s,26*s,'#fff',sstep((u-st[0])*d/.5));txt(st[2],x+66*s,yy+40*s,f_(29,600),'#fff')}}
 c.globalAlpha=1}
