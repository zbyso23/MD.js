// Plays a stream of commands and writes the canvas at every PRESENT and at the end. GPL-3.0-only.
`timescale 1ns/1ps
`include "g3p_config.vh"
module tb;
 reg clk=0;always #10 clk=~clk;
 reg rst=1,we=0,done=0;reg [7:0] din=0;reg [9:0] width;reg [8:0] height;
 wire [2:0] error;wire busy,present;wire [7:0] rdata;wire [`G3P_FIFO_AW:0] count;
 g3p_core #(`G3P_CANVAS_BYTES,`G3P_CANVAS_AW,`G3P_FIFO_AW) core(clk,rst,we,din,count,width,height,error,busy,present,done,{`G3P_CANVAS_AW{1'b0}},rdata);
 reg [8*256-1:0] in,out;integer f,o,c,i,w,h;reg [63:0] clocks=0;
 always @(posedge clk)if(!rst&&busy)clocks<=clocks+1;
 task picture;for(i=0;i<w*h/2;i=i+1)$fwrite(o,"%c",{core.canvas.L[i],core.canvas.R[i]});endtask
 always @(negedge clk)begin if(present&&!done)begin picture;done<=1;end else done<=0;end
 initial begin
  if(!$value$plusargs("in=%s",in)||!$value$plusargs("out=%s",out)||!$value$plusargs("w=%d",w)||!$value$plusargs("h=%d",h))$finish;
  width=w;height=h;f=$fopen(in,"rb");o=$fopen(out,"wb");repeat(4)@(negedge clk);rst=0;@(negedge clk);
  c=$fgetc(f);while(c!=-1&&error==0)begin if(count<(1<<`G3P_FIFO_AW)-4)begin we=1;din=c;c=$fgetc(f);end else we=0;@(negedge clk);end
  we=0;repeat(4)@(negedge clk);while(busy&&error==0)@(negedge clk);picture;$fclose(o);$display("error=%0d clocks=%0d",error,clocks);$finish;
 end
endmodule
