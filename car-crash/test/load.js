/* loads the page's scripts into node */
const fs=require('fs'),vm=require('vm'),path=require('path');module.exports=(files,names)=>{const src=files.map(f=>fs.readFileSync(path.join(__dirname,'../page/'+f),'utf8').replace(/^'use strict';/,'')).join('\n');return new Function('atob',src+';return{'+names+'}')(s=>Buffer.from(s,'base64').toString('binary'))};
