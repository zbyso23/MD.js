SECTIONS{. = 0;.text :{*s.o(.text)*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} __bss_to = .;}
