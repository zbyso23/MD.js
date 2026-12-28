/* MD.js Ultra: keyboard of the Atari XE. Keyboard codes, +64 SHIFT, +128 CONTROL, +512 exactly this code whatever is held; 256 and more are lines of their own. GPL-3.0-only. */
(function(root){'use strict';
const AT={};'L J ; F1 F2 K + * O _ P U return I - =|V help C F3 F4 B X Z|4 _ 3 6 esc 5 2 1|, space . N _ M / inv|R _ E Y tab T W Q|9 _ 0 7 del 8 < >|F H D _ caps G S A'.split('|').flatMap(r=>r.split(' ')).forEach((k,i)=>{if(k!=='_')AT[k]=i;});
const KEYS={Backspace:AT.del,Delete:AT.del|128,Insert:AT['>']|128,Enter:AT.return,NumpadEnter:AT.return,Tab:AT.tab,CapsLock:AT.caps,Escape:AT.esc,Space:AT.space,ArrowUp:AT['-']|128,ArrowDown:AT['=']|128,ArrowLeft:AT['+']|128,ArrowRight:AT['*']|128,Home:AT['<']|64,F1:AT.inv,F2:257,F3:258,F4:259,F6:AT.help,F7:256,PageUp:260,ShiftLeft:261,ShiftRight:261,ControlLeft:262,
 Minus:AT['-'],Equal:AT['='],BracketLeft:AT['+'],BracketRight:AT['*'],Semicolon:AT[';'],Quote:AT['+'],Backslash:AT['*'],Comma:AT[','],Period:AT['.'],Slash:AT['/'],Backquote:AT.inv};
const SYMBOLS={};for(const [text,shift] of [['+-=*;,./<>0123456789',0],['\\_|^:[]?',64]])[...text].forEach((c,i)=>{SYMBOLS[c]=512|shift|(shift?AT[[...'+-=*;,./'][i]]:AT[c]);});
[...'!"#$%&\'@()'].forEach((c,i)=>{SYMBOLS[c]=512|64|AT[[...'1234567890'][i]];});SYMBOLS['@']=512|64|AT[8];SYMBOLS['(']=512|64|AT[9];SYMBOLS[')']=512|64|AT[0];
for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){KEYS['Key'+c]=AT[c];SYMBOLS[c]=AT[c];}for(const c of '0123456789'){KEYS['Digit'+c]=AT[c];KEYS['Numpad'+c]=AT[c];}
const api={KEYS,SYMBOLS,AT};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDXEKeys=api;
})(typeof window!=='undefined'?window:globalThis);
