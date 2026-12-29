// Sizes of the memories for every card. V1 is the same core with less memory.
`ifdef G3P_V1
 `define G3P_CANVAS_BYTES 16384
 `define G3P_CANVAS_AW 14
 `define G3P_FIFO_AW 12
`elsif G3P_LITE
 `define G3P_CANVAS_BYTES 16384
 `define G3P_CANVAS_AW 14
 `define G3P_FIFO_AW 13
`elsif G3P_LITE_ST
 `define G3P_CANVAS_BYTES 25600
 `define G3P_CANVAS_AW 15
 `define G3P_FIFO_AW 12
`else // V2
 `define G3P_CANVAS_BYTES 81920
 `define G3P_CANVAS_AW 17
 `define G3P_FIFO_AW 14
`endif
