'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const MDExport=require('../MD-Export.js');
const WEIRD='# Příliš žluťoučký kůň 🍺\r\n</script><!-- <script>\u2028\u2029 $& $1 @@FILE:MD.js@@ \\u003c `${x}` \u0000';
test('markdown survives gzip + base64 byte for byte',async()=>{
  const out=await MDExport.encode(WEIRD);
  assert.equal(out.encoding,'gzip+base64');assert.match(out.data,/^[A-Za-z0-9+/=]+$/);
  assert.equal(zlib.gunzipSync(Buffer.from(out.data,'base64')).toString('utf8'),WEIRD);
});
test('files in UTF-8, UTF-16 and windows-1250 are decoded',()=>{
  assert.equal(MDExport.decodeText(Buffer.from('\ufeffžluť')),'žluť');
  assert.equal(MDExport.decodeText(Buffer.from('\ufeffžluť','utf16le')),'žluť');
  assert.equal(MDExport.decodeText(Uint8Array.from([0x9e,0x6c,0x75,0x9d])),'žluť');
});
test('file name is safe and never empty',()=>{
  assert.equal(MDExport.fileName('Žlutý kůň: návod/2'),'Zluty-kun-navod-2.html');
  assert.equal(MDExport.fileName('🍺'),'MD.js-Reader.html');
});
