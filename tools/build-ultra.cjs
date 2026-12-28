'use strict';
/* Složí plný index-ultra.html (i s emulátory PC a ZX) ve vedlejší složce s větví ultra a zkopíruje ho sem:
     git worktree add ../ultra origin/ultra
     npm run build:ultra -- ../ultra */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const source=path.resolve(process.argv[2]||'../ultra');
execFileSync(process.execPath,[path.join(source,'tools/build-ultra.cjs')],{stdio:'inherit'});
fs.copyFileSync(path.join(source,'index-ultra.html'),path.resolve(__dirname,'..','index-ultra.html'));
