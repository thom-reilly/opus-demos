'use strict';
/* What the page says at every stop, and how big your hand would be. */
const STOPS=[
 {u:0,t:'Zoom into your own hand.',p:'Scroll, pinch, or press “Dive in”. It keeps going until there’s nothing smaller to see.',n:'Hand',a:'Poke it'},
 {u:1,t:'This is your fingertip',p:'The ridges are about half a millimeter apart. Those little pits along the top are sweat pores.',n:'Fingertip',a:'Make it sweat'},
 {u:2.05,t:'Down a sweat pore',p:'It really is a corkscrew. The wall is living skin, and every bump is one cell.',n:'Sweat pore',a:'Squeeze it'},
 {u:3,t:'Your blood',p:'You make more than 2 million red cells every second. The pale one is a white blood cell, out hunting.',n:'Blood',a:'Drop in a germ'},
 {u:4,t:'Inside a white blood cell',p:'The orange things turn food into power. The purple ball keeps your DNA safe.',n:'White cell',a:'Turn up the power'},
 {u:5,t:'All your DNA',p:'46 strands, balled up like yarn. Laid end to end they’d be about 6 feet long.',n:'Chromosomes',a:'Pick one out'},
 {u:6,t:'DNA on spools',p:'That’s how 6 feet fits in here. One cell has about 30 million of these spools.',n:'Spools',a:'Pull the thread'},
 {u:7,t:'The code itself',p:'Four letters, four colors. This stretch says TTAGGG over and over, the cap on the end of each strand.',n:'DNA',a:'Unzip it'},
 {u:8,t:'One carbon atom',p:'Electrons aren’t little balls in orbit. Each dot is a place where one might be.',n:'Atom',a:'Catch an electron'},
 {u:9,t:'Almost nothing',p:'That speck is the atom’s core. If the atom were a football stadium, the core would be a pea.',n:'Nothing',a:'Anything here?'},
 {u:10,t:'The core',p:'Six protons, six neutrons, and 99.97% of the atom’s weight.',n:'Core',a:'Add two neutrons'},
 {u:11,t:'Inside a proton',p:'Three quarks, tied together so tightly that nobody has ever seen one alone. As far as anyone knows, this is the end.',n:'Quarks',a:'Pull one out'}];
/* [meters, how it reads after "your hand would"] */
const SIZES=[[.19,''],[2,'be as tall as a door'],[4.6,'be as long as a car'],[12,'be as long as a school bus'],[50,'be as long as an Olympic pool'],[110,'be as long as a football field'],[380,'be as tall as the Empire State Building'],[2737,'be as long as the Golden Gate Bridge'],[8849,'be as tall as Mount Everest'],[21600,'be as long as Manhattan'],[1.9e5,'be as long as Long Island'],[446e3,'be as long as the Grand Canyon'],[1.29e6,'be as long as Texas'],[4.5e6,'be as wide as the United States'],[1.27e7,'be as wide as the Earth'],[4.9e7,'be as wide as Neptune'],[1.4e8,'be as wide as Jupiter'],[3.84e8,'reach the Moon'],[1.39e9,'be as wide as the Sun'],[7.7e9,'reach 20 times as far as the Moon'],[3.8e10,'reach Venus'],[1.5e11,'reach the Sun'],[7.8e11,'reach Jupiter'],[4.5e12,'reach Neptune'],[1.3e13,'reach far past Pluto']];
const UNITS=[[1e-2,'cm'],[1e-3,'mm'],[1e-6,'micrometer'],[1e-9,'nanometer'],[1e-12,'picometer'],[1e-15,'femtometer']];
const bigNum=x=>{for(const[v,n]of[[1e12,'trillion'],[1e9,'billion'],[1e6,'million']])if(x>=v){const q=x/v;return(q<10?q.toFixed(1).replace('.0',''):Math.round(q).toLocaleString('en-US'))+' '+n}const s=x<10?1:x<1000?10:x<1e4?100:1000;return(Math.round(x/s)*s).toLocaleString('en-US')};
