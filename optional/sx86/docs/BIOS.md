# BIOS (`emu/bios.js`)

Firmware desky je psaný v JS. Vektor ukazuje na `out port,al; iret` v `F000:E000+8n`, zápis portu ze segmentu F000 je volání.

| INT | Co umí |
|---|---|
| 08h | časovač 18,2 Hz z obrazu 60 Hz, volá INT 1Ch |
| 10h | jen textový režim 80×25 na B8000: kurzor, posuv, znaky, teletype |
| 11h, 12h | vybavení, 640 KiB |
| 13h, 19h | jedna disketa 720K (čtení, zápis do paměti, parametry), boot |
| 15h | nepodporováno (CF) |
| 16h | klávesnice z kruhového bufferu v BDA |
| 1Ah | jen čtení počtu tiků |
| 60h, 61h | režim taktu a herní karta, stejné jako bez DOSu |

Zatím chybí: INT 09h a port 60h jako u PC klávesnice, RTC, grafické režimy PC, pevný disk, EMS. Zápisy na disketu drží jen paměť.

`node demo/build.cjs` vytvoří `demo/sx86-dos.html`. FreeDOS se po startu ptá na jazyk; po chvíli (nebo klávesou) pokračuje sám.
