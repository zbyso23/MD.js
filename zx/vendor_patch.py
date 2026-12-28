"""Deterministic audited MinZX integration patch, fail closed on changed upstream.
This script modifies downloaded MIT vendor code only, never source in this repo.
"""

def replace_once(source, old, new):
    if source.count(old) != 1:
        raise RuntimeError(f'Unsupported MinZX revision: expected one occurrence of {old[:65]!r}, found {source.count(old)}')
    return source.replace(old, new, 1)


def patch_minzx(source):
    marker='// MDZX_VENDOR_PATCH_V2'
    if marker in source:
        return source
    source=replace_once(source,'this._start();','this._started = true;\n        this._start();')
    source=replace_once(source,'new ZXKeyboard(window)','new ZXKeyboard(document.getElementById(canvasIdForScreen))')
    source=replace_once(source,"loadRemoteBinaryFile('zx48.rom', function(data) {", "this._mdzxLoadROM(function(data) {\n            if (!data || data.length !== 16384) {\n                self._mdzxBootError = 'ZX ROM missing or invalid (expected 16384 bytes)';\n                if (typeof self._mdzxOnError === 'function') self._mdzxOnError(self._mdzxBootError);\n                return;\n            }")
    source=replace_once(source,'self._requestAnimation();', "self._mdzxReady = true;\n            if (typeof self._mdzxOnReady === 'function') self._mdzxOnReady();\n            self._requestAnimation();")
    # Nothing drives the ULA data bus during interrupt acknowledge, so IM 2 reads FFh, not 00h.
    source=replace_once(source,'this.cpu.interrupt(false, 0);','this.cpu.interrupt(false, 255);')
    # A 48K frame is 312 lines of 224 T = 69888 T (50.08 Hz), not 70000.
    source=replace_once(source,'this._cycleperiod = this._cpufreq * this._frametime;','this._cycleperiod = 69888;')
    # Keep the beeper in step: one 69888 T frame is played over exactly one 20 ms frame.
    source=replace_once(source,'ttime += this._cyclecount / this._cpufreq;','ttime += this._cyclecount * this._frametime / 69888;')
    # HALT idles until the frame ends. Upstream kept the unused cycles, so a busy frame
    # after a long idle period executed millions of extra instructions at once.
    source=replace_once(source,"""                if (this.cpu.is_halted()) {
                    break;
                }    ""","""                if (this.cpu.is_halted()) {
                    if (this._cyclecount < this._cycleperiod) this._cyclecount = this._cycleperiod;
                    break;
                }""")
    source=replace_once(source,'    _requestAnimation()\n    {', '''    // MDZX_VENDOR_PATCH_V2: per-machine ROM, explicit readiness and disposal.
    _mdzxLoadROM(callback) {
        if (this._mdzxRomBytes) return callback(this._mdzxRomBytes);
        // Unlike the upstream convenience loader, this path reports 404,
        // network errors and timeouts instead of leaving the UI in BOOTING.
        const xhr = new XMLHttpRequest();
        let finished = false;
        const finish = data => { if (!finished) { finished = true; callback(data); } };
        xhr.open('GET', 'zx/roms/zx48.rom', true);
        xhr.responseType = 'arraybuffer';
        xhr.timeout = 10000;
        xhr.onload = () => finish(xhr.status === 200 && xhr.response ? new Uint8Array(xhr.response) : null);
        xhr.onerror = xhr.ontimeout = () => finish(null);
        try { xhr.send(); } catch (_) { finish(null); }
    }
    _requestAnimation()
    {
        if (this._mdzxDestroyed) return;''')
    source=replace_once(source,'        requestAnimationFrame(function(time) {', '        this._mdzxRAF = requestAnimationFrame(function(time) {')
    source=replace_once(source,'    _onAnimationFrame(time)\n    {', '    _onAnimationFrame(time)\n    {\n        if (this._mdzxDestroyed) return;')
    source=replace_once(source,'    _onDrawFrame(time, deltatime)\n    {', '''    _onDrawFrame(time, deltatime)
    {
        if (this._mdzxPaused || this._mdzxDestroyed) {
            this._accumtime = 0;
            this._cyclecount = 0;
            return;
        }''')
    return source


def patch_keyboard(source):
    # Native listener receiver is the focusable canvas; detached nodes do not
    # keep global listeners alive. No upstream patch needed beyond constructor.
    return source


def patch_z80(source):
    """Fixes confirmed by SingleStepTests/z80 and ZEXALL; see zx/tests/TEST-PLAN.md."""
    marker='// MDZX_Z80_PATCH_V1'
    if marker in source:
        return source
    # ADD IX/IY,rr left a 17-bit value in the index register.
    source=replace_once(source,'   ix = result;\n};','   ix = result & 0xffff;\n};')
    # DD CB / FD CB instructions take 23 T-states (20 for BIT).
    source=replace_once(source,'cycle_counter += cycle_counts_cb[opcode] + 8;','cycle_counter += (opcode >= 0x40 && opcode < 0x80) ? 20 : 23;')
    # A DD/FD prefix without effect is one M1 cycle; R was incremented twice for it.
    old='      pc = (pc - 1) & 0xffff;\n      // And we\'ll add in the cycle count for a NOP.\n      cycle_counter += cycle_counts[0];\n'
    if source.count(old)!=2: raise RuntimeError('Unsupported Z80 revision: prefix handling')
    source=source.replace(old,old+'      r = (r & 0x80) | ((r - 1) & 0x7f);\n')
    # Block I/O: IN uses B before the decrement, OUT after it, and flags come from the transferred byte.
    for name,step in (('ini','+ 1'),('ind','- 1'),('outi','+ 1'),('outd','- 1')):
        start=source.index('let do_'+name+' = function()');end=source.index('\n};',start)+3
        transfer=("   var value = core.io_read((b << 8) | c);\n   core.mem_write(l | (h << 8), value);\n   b = do_dec(b);\n"
                  if name in ('ini','ind') else
                  "   var value = core.mem_read(l | (h << 8));\n   b = do_dec(b);\n   core.io_write((b << 8) | c, value);\n")
        extra='((c '+step+') & 0xff)' if name in ('ini','ind') else 'l'
        body=('let do_'+name+' = function()\n{\n'+transfer+
              '   var result = (l | (h << 8)) '+step+';\n   l = result & 0xff;\n   h = (result & 0xff00) >>> 8;\n'
              '   var k = value + '+extra+';\n   flags.N = value >>> 7;\n   flags.H = flags.C = k > 255 ? 1 : 0;\n'
              '   flags.P = get_parity((k & 7) ^ b);\n   update_xy_flags(b);\n};')
        source=source[:start]+body+source[end:]
    return marker+'\n'+source
