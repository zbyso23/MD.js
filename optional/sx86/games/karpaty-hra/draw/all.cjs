'use strict';
/* Draws the sprites into assets/sprites (one PNG a picture or a phase). The build reads only the PNGs: a file painted over by hand stays
 * until this is run again. node draw/all.cjs [subject ...]   GPL-3.0-only. */
const fs=require('fs'),path=require('path'),{save}=require('./paint.cjs');
const dir=path.join(__dirname,'../assets/sprites');fs.mkdirSync(dir,{recursive:true});
const want=process.argv.slice(2);
for(const name of ['skeleton','hands','weapons','creatures','bestiary2','relics','portraits','villagers','icons','people','frame','world','mill','cemetery']){if(want.length&&!want.includes(name))continue;for(const [file,img] of Object.entries(require('./'+name+'.cjs')()))save(path.join(dir,file+'.png'),img);}
