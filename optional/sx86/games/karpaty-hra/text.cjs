'use strict';
/* KARPATY 1476: every text of the game, English and Czech, and the bitmap font with the Czech accents. build.cjs makes text.h of it. GPL-3.0-only. */
const T={
 LANG_TITLE:['CHOOSE LANGUAGE','VYBER JAZYK'],
 SUB:['SHADOWS BELOW THE MONASTERY','STÍNY POD KLÁŠTEREM'],
 NEW:['NEW GAME','NOVÁ HRA'],CONT:['CONTINUE','POKRAČOVAT'],LANG:['LANGUAGE: ENGLISH','JAZYK: ČEŠTINA'],GPU0:['GPU: LOW','GPU: NÍZKÉ'],GPU1:['GPU: MEDIUM','GPU: STŘEDNÍ'],GPU2:['GPU: HIGH','GPU: VYSOKÉ'],HELP:['CONTROLS','OVLÁDÁNÍ'],
 MENUKEYS:['ARROWS: CHOOSE   ENTER: CONFIRM','ŠIPKY: VÝBĚR   ENTER: POTVRDIT'],
 H1:['W S / UP DOWN   WALK','W S / ŠIPKY     CHŮZE'],H2:['A D             STEP ASIDE','A D             ÚKROK'],H3:['LEFT RIGHT      TURN','ŠIPKY DO STRAN  OTÁČENÍ'],
 H4:['PGUP PGDN       LOOK','PGUP PGDN       POHLED'],H5:['SHIFT           RUN','SHIFT           BĚH'],H6:['SPACE (HOLD)    ATTACK','MEZERA (DRŽET)  ÚTOK'],
 H7:['M OR X          RAISE SHIELD','M NEBO X        KRYT ŠTÍTEM'],H8:['E OR ENTER      USE, TALK','E NEBO ENTER    POUŽÍT, MLUVIT'],H9:['I   1-8         PACK, QUICK SLOTS','I   1-8         BATOH, RYCHLÉ SLOTY'],H10:['BACKSPACE       BACK   ESC: DOS','BACKSPACE       ZPĚT   ESC: DOS'],
 INTRO:['The mountain road closes behind you in snow.','Horská cesta za tebou mizí ve sněhu.'],
 PRIEST:['Priest','Kněz'],TALK:['[E] TALK','[E] PROMLUVIT'],OPEN:['[E] OPEN','[E] OTEVŘÍT'],CLOSE:['[E] CLOSE','[E] ZAVŘÍT'],DOWN:['[E] GO DOWN','[E] SESTOUPIT'],UP:['[E] CLIMB UP','[E] VYSTOUPIT'],SEARCH:['[E] SEARCH THE REMAINS','[E] PROHLEDAT OSTATKY'],
 DOOR:['Wooden door','Dřevěné dveře'],SKEL:['Skeleton','Kostlivec'],BONES:['Bones','Kosti'],
 Q_WHO:['Who are you, father?','Kdo jste, otče?'],Q_BELL:['What rings at night?','Co v noci zvoní?'],Q_BOY:["Where is the smith's son?",'Kde je kovářův syn?'],Q_SLAIN:['A dead man walked below.','Dole chodil mrtvý.'],Q_BYE:['Farewell.','Sbohem.'],
 A_HELLO:['God keep you, traveller. Few come this late.','Bůh tě opatruj, poutníku. Takhle pozdě chodí málokdo.'],
 A_WHO:['I serve the wooden church. I buried many.','Sloužím v dřevěném kostele. Pochoval jsem mnohé.'],
 A_BELL:['The belfry burned thirty years ago. It rings still.','Zvonice shořela před třiceti lety. Přesto zvoní.'],
 A_BOY:['He went toward the crypt stair. Take your sword.','Šel ke schodům do krypty. Vezmi si meč.'],
 A_SLAIN:['Then take holy water. There will be more.','Vezmi si svěcenou vodu. Bude jich víc.'],
 M_LOCKED:['The door is stuck.','Dveře drhnou.'],M_DOWN:['Cold air rises from the crypt.','Z krypty stoupá studený vzduch.'],M_UP:['Snow and the smell of smoke.','Sníh a pach kouře.'],
 M_BELL:['A bell tolls far away.','Z dálky se ozval zvon.'],M_BLOCK:['Blocked!','Vykryto!'],M_HURT:['The axe bites deep.','Sekera se zakousla.'],M_HIT:['Your blade strikes bone.','Čepel zasáhla kost.'],
 M_MISS:['You strike only air.','Sekáš do prázdna.'],M_TIRED:['You are out of breath.','Docházejí ti síly.'],M_DEAD:['The dead man falls apart.','Mrtvý se rozpadl.'],M_LOOT:['7 old coins and a rusty key.','7 starých mincí a rezavý klíč.'],
 M_BAND:['You bind the wound.','Ovázal sis ránu.'],M_SALVE:['The salve soothes.','Mast ulevuje.'],M_WATER:['Holy water sears the bones!','Svěcená voda pálí kosti!'],M_NOWATER:['Nothing here to bless.','Není tu co světit.'],M_LATER:['Not useful yet.','Zatím k ničemu.'],
 M_TORCHON:['The torch catches.','Pochodeň vzplála.'],M_TORCHOFF:['You put the torch out.','Zhasínáš pochodeň.'],M_EAT:['The bread tastes of smoke.','Chléb chutná po kouři.'],M_BOW:['The bow stays on your back.','Luk zůstává na zádech.'],
 RISEN:['Restless dead','Neklidný mrtvý'],FRESCO:['Loose fresco','Uvolněná freska'],PUSH:['[E] PUSH','[E] ZATLAČIT'],
 M_KEYHOLE:['A keyhole hides under the paint.','Pod malbou se skrývá klíčová dírka.'],M_SECRET:['The rusty key turns. The wall gives way.','Rezavý klíč se otočil. Stěna povolila.'],M_CLAW:['Cold nails tear your mail.','Studené nehty rvou kroužky.'],M_GUARD:['Not while it still walks.','Ne, dokud ještě chodí.'],
 BUNDLE:['Small bundle','Malý uzlík'],LOOK:['[E] LOOK','[E] PROHLÉDNOUT'],
 END_TITLE:['END OF THE DEMO','KONEC DEMA'],END1:["The smith's son passed this way.",'Kovářův syn tudy prošel.'],END2:['His cap lies here, still dry.','Leží tu jeho čepice, ještě suchá.'],END3:['Above you, the bell begins to ring.','Nad tebou se rozezněl zvon.'],END_KEY:['ENTER: MENU','ENTER: NABÍDKA'],
 DEAD1:['YOU HAVE FALLEN','PADL JSI'],DEAD2:['ENTER: TRY AGAIN','ENTER: ZKUSIT ZNOVU'],
 WISP:['Will-o\'-the-wisp','Bludička'],M_VAULT:['Something glimmers down here.','Dole cosi světélkuje.'],M_BURN:['The cold light burns.','Studené světlo pálí.'],M_GONE:['The light goes out.','Světlo zhaslo.'],M_WGUARD:['The light guards the chest.','Světlo hlídá truhlu.'],
 M_HITW:['The light shudders.','Světlo se zachvělo.'],
 CHEST:['Old chest','Stará truhla'],OPEN_:['E: OPEN','E: OTEVŘÍT'],M_AXE:['A bearded axe! Key 1 changes.','Bradatice! Klávesa 1 mění zbraň.'],
 N1:['Smith','Kovář'], N2:['Innkeeper','Hostinský'], N3:['Miller','Mlynář'], N4:['Herbwoman','Bylinkářka'], N5:['Hunter','Lovec'], N6:['Merchant','Obchodník'], N7:['Smith\'s son','Kovářův syn'], N8:['Caravan merchant','Kupec z karavany'], N9:['Marusa','Maruša'], N10:['Ondrej','Ondřej'], N11:['Dorota','Dorota'], F1:['My boy is drawn to that crypt. Watch over him.','Kluka to táhne do krypty. Dohlédni na něj.'], F2:['Sit, drink! The wine is better than the news.','Sedni a pij! Víno je lepší než novinky.'], F3:['The wheel stops at night. Something holds it.','Kolo v noci stává. Něco ho drží.'], F4:['Take care, son. Salve heals, prayer too.','Opatruj se. Mast hojí a modlitba taky.'], F5:['Wolves come down. One walks on two legs.','Vlci slézají dolů. Jeden chodí po dvou.'], F6:['Coins first, friend. My cart comes at spring.','Nejdřív mince. Vůz přijede až na jaře.'], F7:['I heard bells under the church. Honest!','Pod kostelem jsem slyšel zvony. Fakt!'], F8:['Carpets from far lands! Trade comes soon.','Koberce z dálek! Obchod bude brzy.'], F9:['Ask the priest about the bells. He knows.','Na zvony se zeptej kněze. On to ví.'], F10:['',''], F11:['Down below, look hard at the painted wall.','Dole si dobře prohlédni malovanou zeď.'], D1:['A caravan stopped to the west. Go there.','Na západě stojí karavana. Zajdi tam.'], D2:['A caravan stopped to the south. Go there.','Na jihu stojí karavana. Zajdi tam.'], D3:['A caravan stopped to the east. Go there.','Na východě stojí karavana. Zajdi tam.'], D4:['A caravan stopped to the north-east.','Na severovýchodě stojí karavana.'],

 M_MILL:['The mill wheel groans in the dusk.','Mlýnské kolo skřípe v soumraku.'], TO_MILL:['[E] TO THE MILL','[E] KE MLÝNU'], TO_VILLAGE:['[E] TO THE VILLAGE','[E] DO VSI'],
 M_CEM:['The old cemetery. A raven watches from the gate.','Starý hřbitov. Z brány tě sleduje havran.'], M_RAVEN:['The raven drops the key. Find the stone with the star.','Havran pouští klíč. Najdi kámen s hvězdou.'], M_GRAVE:['The slab breaks. A blade lies there - and she wakes!','Deska praská. Leží tu meč - a ona se budí!'], M_SGONE:['The candles are out. Stairs lead down.','Svíce zhasly. Schody vedou dolů.'], M_CANDLE:['A candle dies - she melts into the dark...','Svíce zhasla - rozplývá se ve tmě...'], STRIGA:['Striga','Striga'], TO_CEM:['[E] TO THE CEMETERY','[E] NA HŘBITOV'], RAVEN:['Raven','Havran'], TAKE_KEY:['Take the key','Vezmi klíč'], STARSTONE:['Stone with a star','Kámen s hvězdou'], UNLOCK:['Unlock the grave','Odemkni hrob'], M_NODISK:['The way is closed: Game Disk data missing.','Cesta je zavřená: chybí data na Game Disku.'], M_HEAVY:['A heavy blow is coming - step back!','Chystá těžkou ránu - ustup!'], M_SINK:['He sinks from sight...','Propadá se z dohledu...'], M_BEHIND:['Behind you!','Za tebou!'], M_DRINK:['He drinks from the cup of souls! Strike hard!','Pije z hrnečku duší! Udeř silně!'], M_DRANK:['The souls give him strength.','Duše mu vracejí sílu.'], M_SIP:['You broke off his drink.','Přerušil jsi mu pití.'], M_SPILL:['The cup spills! The souls are free.','Hrneček se vylil! Duše jsou volné.'],
 UTOP:['Drowned man','Utopenec'], VODNIK:['Vodnik','Vodník'], M_BLADE:['Under the bridge! Take the frost blade!','Pod mostem! Vezmi si mrazivý meč!'], M_DROWNED:['The drowned man sinks back.','Utopenec klesá zpátky.'], M_VODNIK:['The vodnik! Strike the water with the frost.','Vodník! Sekni mrazem do vody.'], M_FREEZE:['The stream freezes! The ice will bear you.','Potok zamrzá! Led tě unese.'], M_VGONE:['Only a red cap lies on the ice.','Na ledu zbyla jen červená čepice.'],
 M_FROSTHIT:['The frost bites into it.','Mráz se do toho zakousl.'], M_CLUTCH:['Cold wet hands clutch you.','Svírají tě mokré ledové ruce.'],
 EQUIP:['Equipment','Výbava'],PACK:['Backpack','Batoh'],ITEM:['Item','Předmět'],WEAR:['E: WEAR','E: NASADIT'],TAKEOFF:['E: TAKE OFF','E: SUNDAT'],USE:['E: USE','E: POUŽÍT'],KG:['kg','kg'],COINS:['coins','mincí'],WILL:['+1 Will','+1 Vůle'],
 I_RING:['Silver ring','Stříbrný prsten'],D_RING:['A blue stone, old work.','Modrý kámen, stará práce.'],
 I_BREAD:['Bread','Chléb'],D_BREAD:['Dark and still soft.','Tmavý a ještě měkký.'],
 I_KEYS:['Rusty keys','Rezavé klíče'],D_KEYS:['One bears a small cross.','Na jednom je křížek.'],
 I_APPLE:['Apple','Jablko'],D_APPLE:['From the autumn store.','Z podzimních zásob.'],
 I_WATER:['Holy water','Svěcená voda'],D_WATER:['Burns the restless dead.','Pálí neklidné mrtvé.'],
 I_BAND:['Bandage','Obvaz'],D_BAND:['Restores 10 health.','Obnoví 10 zdraví.'],
 I_SWORD:['Short sword','Krátký meč'],D_SWORD:['Damage 6-12, reach 1.3 m.','Zranění 6-12, dosah 1,3 m.'],
 I_SHIELD:['Small wooden shield','Malý dřevěný štít'],D_SHIELD:['Blocks from the front.','Kryje zepředu.'],
 I_TORCH:['Torch','Pochodeň'],D_TORCH:['Warm, restless light.','Teplé neklidné světlo.']};
/* 5 x 7, a row is 5 bits; accents are two rows above */
const F={A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',E:'1F10101E10101F',F:'1F10101E101010',G:'0E11101713110F',H:'1111111F111111',I:'0E04040404040E',J:'0702020202120C',K:'11121418141211',L:'1010101010101F',M:'111B1515111111',N:'11191513111111',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',V:'11111111110A04',W:'1111111515150A',X:'11110A040A1111',Y:'11110A04040404',Z:'1F01020408101F',
 a:'00000E010F110F',b:'1010161911111E',c:'00000E1010110E',d:'01010D1311110F',e:'00000E111F100E',f:'0609081C080808',g:'000F11110F010E',h:'10101619111111',i:'04000C0404040E',j:'0200060202120C',k:'10101214181412',l:'0C04040404040E',m:'00001A15151111',n:'00001619111111',o:'00000E1111110E',p:'00001E111E1010',q:'00000D130F0101',r:'00001619101010',s:'00000E100E011E',t:'08081C08080906',u:'0000111111130D',v:'00001111110A04',w:'0000111115150A',x:'0000110A040A11',y:'000011110F010E',z:'00001F0204081F',
 0:'0E11131519110E',1:'040C040404040E',2:'0E11010204081F',3:'1F02040201110E',4:'02060A121F0202',5:'1F101E0101110E',6:'0608101E11110E',7:'1F010204080808',8:'0E11110E11110E',9:'0E11110F01020C',
 ' ':'00000000000000','.':'00000000000C0C',',':'000000000C0408',':':'000C0C000C0C00','!':'04040404040004','?':'0E110102040004',"'":'04040800000000','-':'0000001F000000','+':'0004041F040400','/':'00010204081000','[':'0E08080808080E',']':'0E02020202020E','(':'02040808080402',')':'08040202020408','>':'08040201020408','%':'18190204081303'};
const ACUTE='0204',CARON='0A04',RING='040A',ACC={'Á':['A',ACUTE],'É':['E',ACUTE],'Í':['I',ACUTE],'Ó':['O',ACUTE],'Ú':['U',ACUTE],'Ý':['Y',ACUTE],'Č':['C',CARON],'Ď':['D',CARON],'Ě':['E',CARON],'Ň':['N',CARON],'Ř':['R',CARON],'Š':['S',CARON],'Ť':['T',CARON],'Ž':['Z',CARON],'Ů':['U',RING]};
for(const [c,[b,a]] of Object.entries({...ACC}))ACC[c.toLowerCase()]=[b==='I'?'ı':b.toLowerCase(),a];
F['ı']='00000C0404040E';
const CHARS=[...Object.keys(F).filter(c=>c!=='ı'),...Object.keys(ACC)];
/* rows of a glyph in a cell of 6 x 10: 0-1 accent, 2-8 letter, 9 empty; small letters keep their accent right above them */
function glyph(c){const a=ACC[c],base=F[a?a[0]:c],rows=Array(10).fill(0);for(let i=0;i<7;i++)rows[2+i]=parseInt(base.substr(i*2,2),16);
 if(a){const top=c===c.toLowerCase()&&!'ďťĎŤ'.includes(c)?1:0;const m=[parseInt(a[1].slice(0,2),16),parseInt(a[1].slice(2),16)];rows[top]|=m[0];rows[top+1]|=m[1];}return rows;}
const code=c=>{const i=CHARS.indexOf(c);if(i<0)throw new Error('no glyph for '+c);return i;};
function header(){
 const keys=Object.keys(T),bytes=s=>[...s].map(code).concat(255).join(',');let h='enum{'+keys.map(k=>'T_'+k).join(',')+',T_COUNT};\n#define D0_ '+code('0')+'\n#define SP_ '+code(' ')+'\n';
 for(let l=0;l<2;l++)keys.forEach((k,i)=>h+=`static const u8 s${l}_${i}[]={${bytes(T[k][l])}};\n`);
 return h+'static const u8 *const TXT[2][T_COUNT]={'+[0,1].map(l=>'{'+keys.map((k,i)=>`s${l}_${i}`)+'}').join(',')+'};\n';}
module.exports={T,CHARS,glyph,header};
