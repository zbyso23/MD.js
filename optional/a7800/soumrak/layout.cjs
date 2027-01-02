// The stack grows down from $C000 (start.s) towards the variables. A longer program must never reach it.
const STACK=1024;
module.exports=(bytes,end)=>{
 if(!Number.isInteger(end)||end<bytes||end>0xc000-STACK)
  throw Error('68000 program + BSS + stack exceeds 48 KiB: '+bytes+' bytes, end $'+end.toString(16));
 console.log('68000 RAM left for the stack:',0xc000-end);
};
