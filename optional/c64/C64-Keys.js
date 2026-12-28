/* MD.js Ultra: C64 keyboard. Numbers are row*8+column, +64 with SHIFT, +128 without SHIFT whatever is held, 256 RESTORE. GPL-3.0-only. */
(function(root){'use strict';
const ROWS=['del return right f7 f1 f3 f5 down','3 W A 4 Z S E lshift','5 R D 6 C F T X','7 Y G 8 B H U V','9 I J 0 M K O N','+ P L - . : @ ,','pound * ; home rshift = up /','1 left ctrl 2 space cbm Q stop'].map(r=>r.split(' ')),AT={};ROWS.forEach((r,i)=>r.forEach((k,j)=>{AT[k]=i*8+j;}));
const KEYS={Backspace:AT.del,Insert:AT.del|64,Enter:AT.return,NumpadEnter:AT.return,ArrowRight:AT.right,ArrowLeft:AT.right|64,ArrowDown:AT.down,ArrowUp:AT.down|64,Home:AT.home,Escape:AT.stop,PageUp:256,ShiftLeft:AT.lshift,ShiftRight:AT.rshift,ControlLeft:AT.ctrl,AltLeft:AT.cbm,Space:AT.space,Tab:AT.left,F1:AT.f1,F2:AT.f1|64,F3:AT.f3,F4:AT.f3|64,F5:AT.f5,F6:AT.f5|64,F7:AT.f7,F8:AT.f7|64,Minus:AT['-'],Equal:AT['='],BracketLeft:AT['@'],BracketRight:AT['*'],Semicolon:AT[':'],Quote:AT[';'],Backslash:AT.pound,Comma:AT[','],Period:AT['.'],Slash:AT['/'],Backquote:AT.left};
for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')KEYS['Key'+c]=AT[c];for(const c of '0123456789'){KEYS['Digit'+c]=AT[c];KEYS['Numpad'+c]=AT[c];}
const SYMBOLS={'!':AT['1']|64,'"':AT['2']|64,'#':AT['3']|64,'$':AT['4']|64,'%':AT['5']|64,'&':AT['6']|64,"'":AT['7']|64,'(':AT['8']|64,')':AT['9']|64,'<':AT[',']|64,'>':AT['.']|64,'?':AT['/']|64,'[':AT[':']|64,']':AT[';']|64,'^':AT.up|128,'£':AT.pound|128};
for(const c of '+-.:@,*;=/0123456789')SYMBOLS[c]=AT[c]|128;for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')SYMBOLS[c]=AT[c];
const api={KEYS,SYMBOLS,AT};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDC64Keys=api;
})(typeof window!=='undefined'?window:globalThis);
