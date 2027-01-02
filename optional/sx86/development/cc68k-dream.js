/* SuperXT DREAM: cc68k.js on the bare M68000-D of the card: compile(source) with the library of crt68.s. Node only. GPL-3.0-only. */
'use strict';
const fs=require('fs'),path=require('path'),{compile}=require('./cc68k.js'),{assemble}=require('./asm68k.js');
const platform={macro:'DREAM',names:['start_','finish_','mul_','div_','mod_','udiv_','umod_'],library:'',code:Buffer.from(assemble(fs.readFileSync(path.join(__dirname,'crt68.s'),'utf8')).image).toString('base64')};
module.exports={compile:source=>compile(source,{platform}),platform};
