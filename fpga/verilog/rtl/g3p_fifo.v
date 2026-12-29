// G3P: queue of the command stream. The byte at the head is already on dout while valid is up. GPL-3.0-only.
module g3p_fifo #(parameter AW=14)(
 input clk,input flush,input we,input [7:0] din,output full,output reg valid,output reg [7:0] dout,input take,output [AW:0] count);
 (* ram_style="block" *) reg [7:0] mem[0:(1<<AW)-1];
 reg [AW:0] wp,rp;reg wait_;
 wire [AW:0] n=wp-rp;assign count=n+valid+wait_;assign full=count>=(1<<AW);
 reg [7:0] q;
 // memory -> q (one clock) -> dout; at most two bytes are on the way
 wire room=!valid||take;
 wire pop=n!=0&&(room||!wait_);
 always @(posedge clk)begin
  if(we&&!full)mem[wp[AW-1:0]]<=din;
  if(pop)q<=mem[rp[AW-1:0]];
 end
 always @(posedge clk)
  if(flush)begin wp<=0;rp<=0;valid<=0;wait_<=0;end
  else begin
   if(we&&!full)wp<=wp+1'b1;
   if(pop)rp<=rp+1'b1;
   if(room)begin valid<=wait_;dout<=q;wait_<=pop;end else if(pop)wait_<=1;
  end
 initial begin wp=0;rp=0;valid=0;wait_=0;end
endmodule
