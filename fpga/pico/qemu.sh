#!/bin/sh
# The measuring code on an emulated Cortex-M33 and with the instructions of a Cortex-M0+: every picture is checked, instructions are counted. Not the time. Needs arm-none-eabi-gcc, qemu-system-arm.
cd "$(dirname "$0")"; mkdir -p build/qemu
go(){ arm-none-eabi-gcc -mcpu=$3 -mthumb -O3 -fno-jump-tables -Wno-misleading-indentation -DWITH_AMIGA -DG3P_MEMORY=0x40000 -DPER=$6 -Isrc -Ibench -Wa,-Ibench/scenes -nostartfiles --specs=rdimon.specs -Wl,--no-warn-rwx-segments,--defsym=BASE=$4,--defsym=TOP=$5 -T bench/qemu.ld -o build/qemu/$1.elf bench/qemu.c bench/scenes.S src/g3p.c src/pack.c 2>&1 | grep -E 'error|undefined'; echo "-- $1"; timeout 170 qemu-system-arm -M $2 -kernel build/qemu/$1.elf -nographic -semihosting -icount shift=0; }
go m33 mps2-an505 cortex-m33 0x10000000 0x10400000 50
go m0plus mps2-an385 cortex-m0plus 0x0 0x400000 40
