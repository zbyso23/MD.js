#!/bin/sh
# Synthesis and placement for the ECP5 LFE5U-45F: ./synth.sh V1|LITE|LITE_ST|V2 [package]. Needs yosys and nextpnr-ecp5 (or pip install yowasp-yosys yowasp-nextpnr-ecp5).
set -e
cd "$(dirname "$0")"
card=${1:-V2}; out=build/$card; mkdir -p "$out"
Y=$(command -v yosys || command -v yowasp-yosys); N=$(command -v nextpnr-ecp5 || command -v yowasp-nextpnr-ecp5)
"$Y" -q -l "$out/yosys.log" -p "read_verilog -Irtl -DSYNTHESIS -DG3P_$card rtl/g3p_div.v rtl/g3p_tri.v rtl/g3p_fill.v rtl/g3p_canvas.v rtl/g3p_fifo.v rtl/g3p_core.v rtl/g3p_top.v; synth_ecp5 -top g3p_top -json $out/g3p.json; stat" >"$out/yosys.txt" 2>&1 || { tail -5 "$out/yosys.txt"; exit 1; }
"$N" --45k --package "${2:-CABGA381}" --speed 6 --freq 50 --lpf-allow-unconstrained --json "$out/g3p.json" --textcfg "$out/g3p.config" > "$out/nextpnr.log" 2>&1 || { tail -20 "$out/nextpnr.log"; exit 1; }
echo "== $card"; grep -E 'Total LUT4s|Total DFFs|DP16KD:|MULT18X18D:' "$out/nextpnr.log" | sed 's/^Info: *//' | sort -u; grep 'Max frequency' "$out/nextpnr.log" | tail -1 | sed 's/^Info: *//'
