'use strict';
/* The hero's face by the bars (66 x 66), the hero standing in the equipment panel (100 x 220) and the priest (128 x 160, two at rest, two
 * speaking). GPL-3.0-only. */
const {Canvas,M,mat,hash,noise}=require('./paint.cjs');
M.skin=mat(['#2a140e','#4e2a1c','#7c4a32','#a86c4a','#cc9066','#ecb88c']);
M.dhair=mat(['#070405','#140c0a','#241710','#3c281a','#5a4028'],{tex:(x,y)=>(noise((x+y*.4)/1.1,y/4,90)-.5)*.75});
M.grey=mat(['#2a2a2c','#52504e','#847e76','#b4aca0','#dcd6ca','#f4f0e8'],{tex:(x,y)=>(noise(x/1.1,y/5,91)-.5)*.5});
M.red2=mat(['#1c0608','#3a0a0e','#5e1014','#861a1c','#aa2e28','#c8503c'],{tex:(x,y)=>Math.sin((x*1.3+y*.4)/5)*.14});
M.robe=mat(['#050406','#0e0c12','#19161e','#27222c','#38323c'],{tex:(x,y)=>Math.sin(x/4.5+Math.sin(y/14))*.16});
function face(){const c=new Canvas(132,132,.5);
 c.plate([[0,0],[132,0],[132,132],[0,132]],-20,mat(['#0c1018','#1a2230','#2a3444','#3c4858']),[-.3,-.3,.9],0);
 c.ball([66,50,-24],46,48,M.dhair);c.capsule([30,50,2],[22,98,2],18,12,M.dhair);c.capsule([104,52,2],[112,94,2],16,11,M.dhair);
 c.capsule([66,86,0],[66,104,0],22,24,M.skin);c.capsule([18,128,6],[114,128,6],24,24,M.mail);c.capsule([20,112,16],[66,126,20],15,14,M.red2);c.capsule([66,126,20],[114,106,14],14,17,M.red2);
 c.ball([66,58,10],30,37,M.skin);c.ball([37,62,8],7,11,M.skin);
 c.ball([66,94,30],26,22,M.dhair);c.capsule([42,72,32],[50,96,34],7,10,M.dhair);c.capsule([90,72,32],[82,96,34],7,10,M.dhair);
 for(const s of [-1,1]){c.ball([66+s*13,56,39],7,4.4,M.dark);c.ball([66+s*13,56.5,42],3.4,2.6,M.grey);c.ball([66+s*12.6,56.5,45],1.9,2.1,M.dark);c.capsule([66+s*5,49,43],[66+s*23,46,38],4,2.6,M.dhair);c.ball([66+s*18,68,32],8,6,M.skin);}
 c.capsule([66,52,42],[66,70,50],3.4,5,M.skin);c.ball([66,71,50],6.4,4.6,M.skin);
 c.capsule([52,82,52],[66,78,56],4,4.6,M.dhair);c.capsule([80,82,52],[66,78,56],4,4.6,M.dhair);c.capsule([58,85,54],[74,85,54],2.2,2.2,M.wrap);
 c.capsule([36,28,34],[62,18,42],10,8,M.dhair);c.capsule([62,18,42],[98,34,32],9,9,M.dhair);c.capsule([96,30,34],[100,66,26],8,6,M.dhair);c.capsule([36,28,34],[32,68,26],8,6,M.dhair);
 c.capsule([83,60,44],[92,72,40],1.3,1,M.red2);return c.image(false);}
function hero(){const c=new Canvas(200,440,.5);
 c.plate([[52,90],[148,90],[172,200],[186,360],[158,340],[150,386],[128,330],[74,332],[52,380],[40,336],[14,352],[30,200]],-14,M.red2,[.1,-.1,1],12);
 for(const s of [-1,1]){const x=100+s*24;c.capsule([x,250,0],[x+s*8,330,2],21,16,M.leather);c.capsule([x+s*8,330,2],[x+s*12,400,2],17,12,M.leather);c.capsule([x+s*12,402,6],[x+s*24,416,18],14,10,M.leather);for(const y of [344,366,388])c.capsule([x+s*10-15,y,19],[x+s*10+15,y-3,19],3,3,M.wrap);}
 c.capsule([100,120,4],[100,240,4],40,32,M.mail);c.capsule([66,116,6],[134,116,6],24,24,M.mail);
 c.plate([[66,240],[134,240],[152,306],[118,296],[100,308],[82,296],[48,306]],34,M.mail,[-.2,0,1],7);c.plate([[74,240],[126,240],[136,284],[100,276],[64,284]],36,M.red2,[-.2,0,1],5);
 c.capsule([64,236,36],[136,232,36],8,8,M.leather);c.ball([100,234,46],9,9,M.gold);c.ball([130,252,40],14,18,M.leather);c.ball([74,250,40],10,13,M.leather);
 /* the sword arm */
 c.capsule([60,118,16],[44,180,22],20,15,M.mail);c.capsule([44,180,22],[34,240,34],15,11,M.leather);
 c.plate([[30,246],[44,242],[86,388],[82,404],[70,394]],48,M.steel,[-.5,-.2,.8],4);c.capsule([36,250,52],[80,392,52],2.4,1.4,M.steel);c.capsule([18,248,54],[58,236,54],5,5,M.steel);c.capsule([34,238,52],[26,210,52],6,6,M.wrap);c.ball([25,204,54],8,8,M.steel);c.ball([34,238,56],13,12,M.leather);
 /* the shield arm and the shield */
 c.capsule([140,118,14],[160,180,20],20,15,M.mail);
 const o=(r,n=28)=>Array.from({length:n},(_,i)=>[148+Math.cos(i*6.283/n)*r*.82,196+Math.sin(i*6.283/n)*r]);
 c.plate(o(60),50,M.wood,[-.25,-.15,1],0);for(let i=-2;i<=2;i++)c.capsule([148+i*18,196-52+Math.abs(i)*8,52],[148+i*18,196+52-Math.abs(i)*8,52],1.6,1.6,M.dark);o(58,30).forEach((p,i,a)=>c.capsule([...p,55],[...a[(i+1)%a.length],55],5,5,M.steel));c.ball([148,196,54],17,19,M.steel);
 /* head */
 c.ball([100,56,-16],32,34,M.dhair);c.capsule([100,80,4],[100,98,4],13,15,M.skin);c.ball([100,60,12],20,27,M.skin);c.ball([100,84,28],17,15,M.dhair);
 for(const s of [-1,1]){c.ball([100+s*8,56,31],3.6,2.4,M.dark);c.capsule([100+s*3,50,32],[100+s*15,48,28],2.6,2,M.dhair);c.capsule([100+s*19,40,16],[100+s*26,92,10],9,7,M.dhair);}
 c.capsule([100,56,32],[100,68,36],2.6,4,M.skin);c.capsule([92,74,40],[108,74,40],2.6,2.6,M.dhair);c.capsule([76,44,28],[104,28,32],10,9,M.dhair);c.capsule([104,28,32],[124,50,26],9,8,M.dhair);
 c.capsule([70,102,26],[100,118,34],13,14,M.red2);c.capsule([100,118,34],[132,100,26],14,12,M.red2);c.ball([72,106,46],6,6,M.gold);
 return c.image();}
function priest(frame){const c=new Canvas(160,200,.8),talk=frame>1,b=frame===1||frame===3?2:0;
 c.plate([[52,62+b],[108,62+b],[124,120],[134,194],[26,194],[38,120]],0,M.robe,[-.15,0,1],14);
 c.capsule([80,74+b,2],[80,150,2],24,30,M.robe);c.capsule([68,120,28],[60,190,30],4,6,M.robe);c.capsule([94,130,28],[106,190,30],4,6,M.robe);
 /* the staff in his left */
 c.capsule([122,30,30],[126,194,30],3.4,3.4,M.wood);c.capsule([112,38,33],[134,38,33],3,3,M.wood);
 c.capsule([104,72+b,10],[124,112,20],13,10,M.robe);c.ball([123,108,36],7,8,M.skin);
 const h=talk?[46,88-(frame===3?8:0),40]:[66,122+b,34];
 c.capsule([56,72+b,10],[36,108,20],13,11,M.robe);c.capsule([36,108,20],h,11,7,M.robe);c.ball(h,7,7,M.skin);if(talk)for(let i=0;i<4;i++)c.capsule([h[0]-5+i*3.6,h[1]-2,43],[h[0]-7+i*4.4,h[1]-14,43],2,1.4,M.skin);
 c.ball([80,40+b,2],24,27,M.robe);c.ball([80,46+b,14],14,18,M.skin);c.capsule([60,40+b,14],[80,22+b,22],8,9,M.robe);c.capsule([80,22+b,22],[100,40+b,14],9,8,M.robe);c.capsule([60,40+b,14],[56,80+b,10],8,10,M.robe);c.capsule([100,40+b,14],[104,80+b,10],8,10,M.robe);
 for(const s of [-1,1]){c.ball([80+s*5.6,43+b,28],2.6,1.7,M.dark);c.capsule([80+s*2,38+b,29],[80+s*11,39+b,25],2.2,1.4,M.grey);}
 c.capsule([80,43+b,29],[80,52+b,33],2,3,M.skin);
 for(let i=-3;i<=3;i++)c.capsule([80+i*3.4,57+b,28],[80+i*4.4,86+b-Math.abs(i)*6,24],4.4,1.6,M.grey);
 c.capsule([70,56+b,33],[80,54+b,35],2.8,3.4,M.grey);c.capsule([90,56+b,33],[80,54+b,35],2.8,3.4,M.grey);if(talk&&frame===2)c.ball([80,60+b,36],3.4,2.4,M.dark);
 c.capsule([80,84+b,36],[80,112+b,38],2.8,2.8,M.gold);c.capsule([70,92+b,37],[90,92+b,37],2.8,2.8,M.gold);c.capsule([66,66+b,30],[80,84+b,34],1,1,M.gold);c.capsule([94,66+b,30],[80,84+b,34],1,1,M.gold);
 return c.image();}
module.exports=()=>({portrait:face(),hero:hero(),'priest-0':priest(0),'priest-1':priest(1),'priest-2':priest(2),'priest-3':priest(3)});
