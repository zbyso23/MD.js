// G3P: unsigned divider, one bit of the quotient per clock. The quotient must fit QW bits: n >> QW < d. GPL-3.0-only.
module g3p_div #(parameter NW=36,DW=17,QW=18)(
 input clk,input start,input [NW-1:0] n,input [DW-1:0] d,
 output reg [QW-1:0] q,output [DW-1:0] r,output reg busy);
 reg [DW:0] rem; reg [QW-1:0] low; reg [DW-1:0] den; reg [5:0] left;
 wire [DW:0] t={rem[DW-1:0],low[QW-1]};
 wire [DW+1:0] s={1'b0,t}-{2'b0,den};
 assign r=rem[DW-1:0];
 initial busy=0;
 always @(posedge clk)
  if(start)begin rem<=n[NW-1:QW];low<=n[QW-1:0];den<=d;left<=QW;busy<=1;end
  else if(busy)begin
   rem<=s[DW+1]?t:s[DW:0];q<={q[QW-2:0],~s[DW+1]};low<=low<<1;left<=left-6'd1;if(left==1)busy<=0;
  end
endmodule
