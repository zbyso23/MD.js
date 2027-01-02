# DreamCodec DCC-1 (`emu/dcc.js`)

RAW, RLE8, RLE16, LZSS, hlavička DCC1, fronta osmi úloh. Formáty a descriptor (48 B) jsou podle SPEC §17–20.
Prostory paměti jsou stejné jako u SuperDMA ([DMA.md](DMA.md)). Časy vycházejí z cílů SPEC 20.4 a z taktu sběrnice.

- SX86: porty `0320h–033Fh` (asynchronně) a INT 60h, AH = 00–05, 10–14, 20, 21, 26 (synchronně stojí čas CPU).
- M68000-D: `$F00600–$F0061F` (prozatím; slova s prohozenými bajty jako u SuperDMA).
- Sprite z RLE8 rovnou do obrazu: DECODE do VRAM s příznaky MODE_2D a TRANSPARENT.
- `encode`, `decode`, `pack` jdou volat i ze sestavovacích skriptů (`require('../emu/dcc.js')`).
- RLE: opakování se balí od tří stejných hodnot.

Zatím chybí: IRQ 11, DCC_DECODE_SPRITE a DCC_READ_HEADER přes INT 60h, DCC_WAIT (čeká se dotazem), kodeky jako operace SuperDMA.
Data jdou přes Block Buffer celá najednou: cíl se objeví až po dokončení.
