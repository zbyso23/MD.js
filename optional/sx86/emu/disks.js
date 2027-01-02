/* SuperXT DREAM: disk images (SPEC 30, 31): the geometry of floppies, hard disks and the Game Disk, and a formatter for
 * the partitioned ones (MBR, FAT12 or FAT16, files in the root). GPL-3.0-only. */
(function(root){'use strict';
const SECTOR=512;
const geometry=(image,kind)=>{const n=image.length/SECTOR;
 if(kind==='floppy')return n===2880?{cylinders:80,heads:2,sectors:18}:{cylinders:80,heads:2,sectors:9};
 const sectors=kind==='game'?32:63,heads=16;return {cylinders:n/(heads*sectors)|0,heads,sectors};};
/* files: {NAME.EXT: bytes or text} */
function format(total,{kind='hdd',fat=16,cluster=4,label='SUPERXT',files={}}={}){
 const image=new Uint8Array(total*SECTOR),v=new DataView(image.buffer),g=geometry(image,kind),start=g.sectors,count=total-start,roots=512,rootSectors=roots*32/SECTOR;
 const text=(at,s,n)=>{for(let i=0;i<n;i++)image[at+i]=i<s.length?s.charCodeAt(i):32;};
 /* sectors of one FAT, large enough for the clusters that are left beside it */
 let spf=1;while((spf*SECTOR*8/fat|0)<((count-1-rootSectors-2*spf)/cluster|0)+2)spf++;
 const clusters=(count-1-rootSectors-2*spf)/cluster|0;if(fat===12?clusters>=4085:clusters<4085||clusters>=65525)throw new Error(clusters+' clusters are not FAT'+fat);
 /* MBR: one partition */
 const chs=lba=>{const c=lba/(g.heads*g.sectors)|0;return [(lba/g.sectors|0)%g.heads,(lba%g.sectors+1)|(c>>8)<<6,c&255];};
 image.set([0x80,...chs(start),fat===12?1:count<65536?4:6,...chs(total-1)],446);v.setUint32(454,start,true);v.setUint32(458,count,true);image.set([0x55,0xaa],510);image.set([0xcd,0x18],0);
 const b=start*SECTOR;
 image.set([0xeb,0x3c,0x90],b);text(b+3,'SUPERXT ',8);v.setUint16(b+11,SECTOR,true);image[b+13]=cluster;v.setUint16(b+14,1,true);image[b+16]=2;v.setUint16(b+17,roots,true);
 if(count<65536)v.setUint16(b+19,count,true);else v.setUint32(b+32,count,true);image[b+21]=0xf8;v.setUint16(b+22,spf,true);v.setUint16(b+24,g.sectors,true);v.setUint16(b+26,g.heads,true);v.setUint32(b+28,start,true);
 image[b+36]=0x80;image[b+38]=0x29;v.setUint32(b+39,0x53583836,true);text(b+43,label,11);text(b+54,'FAT'+fat,8);image.set([0xcd,0x18],b+62);image.set([0x55,0xaa],b+510);
 const table=b+SECTOR,dir=table+2*spf*SECTOR,data=dir+rootSectors*SECTOR;
 const set=(c,value)=>{if(fat===16){v.setUint16(table+c*2,value,true);return;}const at=table+(c*3>>1);if(c&1){image[at]=image[at]&15|value<<4&0xf0;image[at+1]=value>>4;}else{image[at]=value&255;image[at+1]=image[at+1]&0xf0|value>>8&15;}};
 set(0,0xfff8);set(1,0xffff);
 let free=2,entry=dir;text(entry,label,11);image[entry+11]=8;entry+=32;
 for(const [name,content] of Object.entries(files)){
  const bytes=typeof content==='string'?Uint8Array.from(content,c=>c.charCodeAt(0)&255):content,size=cluster*SECTOR,n=Math.ceil(bytes.length/size),[base,ext='']=name.toUpperCase().split('.');
  if(free+n>clusters+2)throw new Error('the disk is full at '+name);
  text(entry,base,8);text(entry+8,ext,3);image[entry+11]=0x20;v.setUint16(entry+24,(2027-1980)<<9|1<<5|1,true);v.setUint16(entry+26,n?free:0,true);v.setUint32(entry+28,bytes.length,true);entry+=32;
  image.set(bytes,data+(free-2)*size);for(let i=0;i<n;i++)set(free+i,i<n-1?free+i+1:0xffff);free+=n;
 }
 image.copyWithin(table+spf*SECTOR,table,table+spf*SECTOR);
 return image;
}
/* an empty 720 KiB floppy with FAT12, as DOS formats it */
function blankFloppy(){
 const image=new Uint8Array(1440*SECTOR),v=new DataView(image.buffer),text=(at,s)=>{for(let i=0;i<s.length;i++)image[at+i]=s.charCodeAt(i);};
 image.set([0xeb,0x3c,0x90]);text(3,'SUPERXT ');v.setUint16(11,SECTOR,true);image[13]=2;v.setUint16(14,1,true);image[16]=2;v.setUint16(17,112,true);v.setUint16(19,1440,true);image[21]=0xf9;v.setUint16(22,3,true);v.setUint16(24,9,true);v.setUint16(26,2,true);
 image[38]=0x29;text(43,'NO NAME    ');text(54,'FAT12   ');image.set([0xcd,0x18],62);image.set([0x55,0xaa],510);
 for(const at of [SECTOR,4*SECTOR])image.set([0xf9,0xff,0xff],at);
 return image;
}
const README='SuperXT DREAM Game Disk\r\n8 MiB of storage on the Dream Game Card.\r\n';
const hardDisk=(files={})=>format(32*16*63,{files});
const gameDisk=(files={'README.TXT':README})=>format(16384,{kind:'game',fat:12,cluster:8,label:'GAMEDISK',files});
const api={SECTOR,geometry,format,hardDisk,gameDisk,blankFloppy};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86Disks=api;
})(typeof globalThis!=='undefined'?globalThis:this);
