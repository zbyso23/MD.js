// G3P: canvas, 4 bits per pixel. Left and right pixels have a memory of their own, so one pixel can be written without reading. GPL-3.0-only.
module g3p_canvas #(parameter AW=17,BYTES=81920)(
 input clk,input we_l,we_r,input [AW-1:0] waddr,input [3:0] wd,input [AW-1:0] raddr,output reg [7:0] rd);
 (* ram_style="block" *) reg [3:0] L[0:BYTES-1];
 (* ram_style="block" *) reg [3:0] R[0:BYTES-1];
 always @(posedge clk)begin if(we_l)L[waddr]<=wd;rd[7:4]<=L[raddr];end
 always @(posedge clk)begin if(we_r)R[waddr]<=wd;rd[3:0]<=R[raddr];end
`ifndef SYNTHESIS
 integer i;initial for(i=0;i<BYTES;i=i+1)begin L[i]=0;R[i]=0;end
`endif
endmodule
