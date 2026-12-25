'use strict';
/* What you can throw. Real mass and radius (or length and strength) decide where each one tears; "size" is how big it is drawn, which is much bigger than real. */
const OBJ={
 earth:{name:'Earth',it:'Earth',mass:5.972e24,R:6.371e6,size:[1.45,1.45,1.45],spin:[.008,.04,.012],feed:16,dust:'rock'},
 saturn:{name:'Saturn',it:'Saturn',mass:5.683e26,R:5.823e7,size:[1.25,1.14,1.25],spin:[.008,.045,.01],feed:20,dust:'gas',ringK:1.5},
 sun:{name:'The Sun',it:'The Sun',mass:1.98847e30,R:6.957e8,size:[1.75,1.75,1.75],spin:[0,.015,0],feed:62,dust:'plasma'},
 person:{name:'An astronaut',it:'The astronaut',L:2,snap:500,k:1.35,size:[.62,1.4,.5],spin:[.03,.02,.05],feed:6,dust:'cloth'},
 bus:{name:'A school bus',it:'The bus',L:12,snap:1000,k:1.25,size:[1.75,.62,.52],spin:[.035,.03,.02],feed:7,dust:'metal'},
 words:{name:'Your words',it:'It',mass:5.972e24,R:6.371e6,/* as big as Earth, and held together the same way */size:[2.6,.6,.25],spin:[.008,.022,.006],feed:6,dust:'glow'}
};
