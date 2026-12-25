const fs=require('fs');const src=['util','sim'].map(f=>fs.readFileSync(__dirname+'/../page/'+f+'.js','utf8').replace("'use strict';",'')).join('\n');
module.exports=new Function(src+';return{Traffic,TAP,ROAD}')();
