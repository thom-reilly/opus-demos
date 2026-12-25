'use strict';
/* Old carols, all long out of copyright. Each word piece is [text, midi note, beats, chord]. A trailing "-" means the word goes on. */
const SONGS=(()=>{
 const line=(words,notes,beats,chords)=>{words=words.split(' ');notes=notes.split(' ');beats=beats.split(' ').map(Number);chords=chords.split(' ');if(words.length!==notes.length||words.length!==beats.length||words.length!==chords.length)throw new Error('song line: '+words+' '+[words.length,notes.length,beats.length,chords.length]);const N={C:0,D:2,E:4,F:5,G:7,A:9,B:11};let last;return words.map((w,i)=>{const n=notes[i],m=N[n[0]]+(n[1]==='b'?-1:n[1]==='#'?1:0)+12*(+n.slice(-1)+1);if(chords[i]!=='.')last=chords[i];return{w,m,b:beats[i],c:last}})};
 const S={
 bells:{name:'Jingle Bells',bpm:200,lines:[
  line('Jin- gle bells, jin- gle bells, jin- gle all the way!','E5 E5 E5 E5 E5 E5 E5 G5 C5 D5 E5','1 1 2 1 1 2 1 1 1.5 .5 4','C . . . . . . . . . .'),
  line('Oh what fun it is to ride in a one horse o- pen sleigh!','F5 F5 F5 F5 F5 E5 E5 E5 E5 G5 G5 F5 D5 C5','1 1 1.5 .5 1 1 1 .5 .5 1 1 1 1 4','F . . . . C . . . G . . . C')]},
 deck:{name:'Deck the Halls',bpm:190,lines:[
  line('Deck the halls with boughs of hol- ly,','G5 F5 E5 D5 C5 D5 E5 C5','1.5 .5 1 1 1 1 1 1','C . . G C G C .'),
  line('fa la la la la, la la la la!','D5 E5 F5 D5 E5 D5 C5 B4 C5','.5 .5 .5 .5 1.5 .5 1 1 2','G . . . C G C G C'),
  line('’Tis the sea- son to be jol- ly,','G5 F5 E5 D5 C5 D5 E5 C5','1.5 .5 1 1 1 1 1 1','C . . G C G C .'),
  line('fa la la la la, la la la la!','D5 E5 F5 D5 E5 D5 C5 B4 C5','.5 .5 .5 .5 1.5 .5 1 1 2','G . . . C G C G C')]},
 wish:{name:'We Wish You a Merry Christmas',bpm:185,lines:[
  line('We wish you a mer- ry Chris- tmas,','C5 F5 F5 G5 F5 E5 D5 D5','1 1 .5 .5 .5 .5 1 1','F . . . . . Bb .'),
  line('we wish you a mer- ry Chris- tmas,','D5 G5 G5 A5 G5 F5 E5 C5','1 1 .5 .5 .5 .5 1 1','G . . . . . C .'),
  line('we wish you a mer- ry Chris- tmas,','C5 A5 A5 Bb5 A5 G5 F5 D5','1 1 .5 .5 .5 .5 1 1','A . . . . . Dm .'),
  line('and a hap- py New Year!','C5 C5 D5 G5 E5 F5','.5 .5 1 1 1 3','Bb . . C . F')]},
 tree:{name:'O Christmas Tree',bpm:150,lines:[
  line('O Chris- tmas tree, O Chris- tmas tree,','C5 F5 F5 F5 G5 A5 A5 A5','1 .75 .25 1 1 .75 .25 1.5','F . . . C F . .'),
  line('how love- ly are thy branch- es!','A5 G5 A5 Bb5 E5 G5 F5','.5 .5 .5 1 1 1 2','F C . . . . F'),
  line('O Chris- tmas tree, O Chris- tmas tree,','C5 F5 F5 F5 G5 A5 A5 A5','1 .75 .25 1 1 .75 .25 1.5','F . . . C F . .'),
  line('thy leaves are so un- chang- ing!','A5 G5 A5 Bb5 E5 G5 F5','.5 .5 .5 1 1 1 2','F C . . . . F')]},
 carol:{name:'Carol of the Bells',bpm:170,boss:true,lines:[0,1,2,3].map(i=>line('DING DONG DING DONG DING DONG DING DONG','Bb5 Bb5 Bb5 Bb5 Bb5 Bb5 Bb5 Bb5','3 3 3 3 3 3 3 3',['Gm F Eb D Gm F Eb D','Gm F Eb D Gm F Eb D','Eb . F . Gm . D .','Cm . D . Eb D Gm .'][i]))},
 silent:{name:'Silent Night',bpm:96,lines:[
  line('Si- i- lent night,','G5 A5 G5 E5','1.5 .5 1 3','C . . .'),line('ho- o- ly night,','G5 A5 G5 E5','1.5 .5 1 3','C . . .'),line('all is calm,','D6 D6 B5','2 1 3','G . .'),line('all is bright.','C6 C6 G5','2 1 3','C . .')]}
 };
 for(const k in S)S[k].all=S[k].lines.flatMap((l,i)=>l.map((x,j)=>({...x,line:i,at:j})));
 return S})();
/* the four-note bell pattern, moved around for the boss: each hit plays one of these whole */
const BELLS=[[82,81,82,79],[82,81,82,79],[82,81,82,79],[82,81,82,79],[86,84,86,82],[86,84,86,82],[87,86,87,84],[79,81,82,86]];
