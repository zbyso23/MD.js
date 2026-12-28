/* MD.js Ultra: keyboard of the Apple IIe: ASCII, 256 and 257 the apples, 258 CONTROL, 259 SHIFT, 260 CONTROL RESET, 261 CAPS LOCK. GPL-3.0-only. */
(function(root){'use strict';
const KEYS={Backspace:127,Delete:127,Enter:13,NumpadEnter:13,Tab:9,Escape:27,Space:32,ArrowLeft:8,ArrowRight:21,ArrowDown:10,ArrowUp:11,AltLeft:256,AltRight:257,F1:256,F2:257,ControlLeft:258,ShiftLeft:259,ShiftRight:259,PageUp:260,CapsLock:261,
 Minus:45,Equal:61,BracketLeft:91,BracketRight:93,Semicolon:59,Quote:39,Backslash:92,Comma:44,Period:46,Slash:47,Backquote:96,NumpadAdd:43,NumpadSubtract:45,NumpadMultiply:42,NumpadDivide:47,NumpadDecimal:46},SYMBOLS={};
for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')KEYS['Key'+c]=c.charCodeAt(0);for(const c of '0123456789'){KEYS['Digit'+c]=KEYS['Numpad'+c]=c.charCodeAt(0);}
for(let i=33;i<127;i++){const c=String.fromCharCode(i);if(c.toUpperCase()===c)SYMBOLS[c]=i;}
const api={KEYS,SYMBOLS};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDApple2Keys=api;
})(typeof window!=='undefined'?window:globalThis);
