// G3P: rows -> pixels with a material, TECH_SPEC 7.2 and 7.4. Plain colour: two pixels per clock, patterns: one. GPL-3.0-only.
module g3p_fill #(parameter AW=17)(
 input clk,input rst,
 input row_v,input [8:0] row_y,input [9:0] row_l,row_r,output row_ready,output busy,
 input signed [15:0] ox,oy,input [8:0] stride,
 input [2:0] kind,input [3:0] c0,c1,input [5:0] scale,input [7:0] seed, // still while busy
 output we_l,we_r,output [AW-1:0] waddr,output [3:0] wd);
 localparam IDLE=0,M0=1,M1=2,M2=3,M3=4,RUN=5;
 reg [2:0] st;assign row_ready=st==IDLE;
 reg [9:0] x,r;reg [AW-1:0] base;reg signed [18:0] xr,yr;
 // floor(v / scale) by a multiplication with a table, exact for |v| < 2^17
 reg [22:0] table_[0:63];reg [7:0] P[0:255];integer i;
 initial begin for(i=0;i<64;i=i+1)table_[i]=i==0?0:(4194304+i-1)/i;for(i=0;i<256;i=i+1)P[i]=((i*(i+1)/2)&255)^8'ha5;end
 reg [22:0] recip;always @(posedge clk)recip<=table_[scale];
 wire signed [18:0] dg=seed[0]?xr+19'sd1024-yr:xr+yr,v=st==M0?xr:st==M1?yr:dg;
 wire [16:0] u=v[18]?~v[16:0]:v[16:0];
 reg [39:0] prod;reg [16:0] u1;reg n1;
 wire [17:0] qu=prod[39:22];wire [5:0] back=qu[5:0]*scale,ru=u1[5:0]-back; // the remainder is below 32, six bits are enough
 wire [16:0] q=n1?~qu[16:0]:qu[16:0];wire [5:0] rem=n1?scale-6'd1-ru:ru;
 reg [16:0] X,Y;reg D;reg [5:0] xm,ym,dm;
 wire xe=xm+6'd1==scale,de=dm+6'd1==scale;
 wire plain=kind==0;
 // one pixel of every pattern but the noise
 reg on;always @*case(kind)
  3'd1:on=X[0]^Y[0];
  3'd3:on=seed[1:0]==0?Y[0]:seed[1:0]==1?X[0]:D;
  3'd4:on=xm==0||ym==0;
  3'd5:on=ym==0||xm==0&&X[0]==Y[0];
  default:on=0;endcase
 wire run=st==RUN,both=plain&&!x[0]&&x+10'd1<r;
 wire [9:0] nx=x+(both?10'd2:10'd1);
 // three steps of the noise table, everything else waits in the pipe with it
 reg [7:0] h1,h2,h3,hi1,hi2;reg [2:0] pl,pr,po;reg [AW-1:0] a1,a2,a3;
 always @(posedge clk)begin
  h1<=P[seed^X[7:0]];h2<=P[h1^Y[7:0]];h3<=P[h2^hi2];
  hi1<=X[15:8]+Y[15:8];hi2<=hi1;
  pl<=rst?3'd0:{pl[1:0],run&&!x[0]};pr<=rst?3'd0:{pr[1:0],run&&(x[0]||both)};po<={po[1:0],on};
  a1<=base+x[9:1];a2<=a1;a3<=a2;
 end
 assign we_l=pl[2],we_r=pr[2],waddr=a3,wd=(kind==2?h3<8'd64:po[2])?c1:c0;
 assign busy=st!=IDLE||(|pl)||(|pr);
 always @(posedge clk)begin
  prod<=u*recip;u1<=u;n1<=v[18];
  if(rst)st<=IDLE;else case(st)
   IDLE:if(row_v)begin x<=row_l;r<=row_r;base<=row_y*stride;xr<=$signed({9'd0,row_l})-ox;yr<=$signed({10'd0,row_y})-oy;st<=plain?RUN:M0;end
   M0:st<=M1;
   M1:begin X<=q;xm<=rem;st<=M2;end
   M2:begin Y<=q;ym<=rem;st<=M3;end
   M3:begin D<=q[0];dm<=rem;st<=RUN;end
   RUN:begin x<=nx;xm<=xe?6'd0:xm+6'd1;X<=X+xe;dm<=de?6'd0:dm+6'd1;D<=D^de;if(nx>=r)st<=IDLE;end
   default:st<=IDLE;
  endcase
 end
 initial begin st=IDLE;pl=0;pr=0;end
endmodule
