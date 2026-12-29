// G3P: the core with the sizes of one card. For synthesis; the bus of the computer comes later. GPL-3.0-only.
`include "g3p_config.vh"
module g3p_top(input clk,input rst,input we,input [7:0] din,input [9:0] width,input [8:0] height,
 output [2:0] error,output busy,output present,input present_done,input [`G3P_CANVAS_AW-1:0] raddr,output [7:0] rdata,output room);
 wire [`G3P_FIFO_AW:0] count;reg ready;always @(posedge clk)ready<=count<=(1<<`G3P_FIFO_AW)-257;assign room=ready; // READY: the biggest packet fits
 g3p_core #(`G3P_CANVAS_BYTES,`G3P_CANVAS_AW,`G3P_FIFO_AW) core(clk,rst,we,din,count,width,height,error,busy,present,present_done,raddr,rdata);
endmodule
