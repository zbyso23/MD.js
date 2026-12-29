// G3P core: command stream -> canvas. The same for V1, V2 and V2 Lite, only the sizes of the memories differ (g3p_config.vh). GPL-3.0-only.
// Done: CLEAR, MATERIAL, RECT, VSPAN, HSPAN, TRI_FILL, PRESENT as a handshake. ASSET_* packets are read and thrown away for now.
// Every other command ends with error 1 until it is written.
module g3p_core #(parameter CANVAS_BYTES=81920,CANVAS_AW=17,FIFO_AW=14)(
 input clk,input rst,
 input we,input [7:0] din,output [FIFO_AW:0] fifo_count,
 input [9:0] width,input [8:0] height, // of the profile, may change only while the card is idle
 output reg [2:0] error,output busy,
 output present,input present_done, // PRESENT waits here until the picture has been converted
 input [CANVAS_AW-1:0] raddr,output [7:0] rdata);
 localparam HEAD=0,LEN=1,DATA=2,EXEC=3,CLEAR=4,MAT=5,WAIT=6,BOX=7,ROWS=8,TRI=9,END=10,SHOW=11;
 reg [3:0] st;reg [7:0] op,n,got;reg [103:0] arg; // byte i of the data is arg[8*i +: 8]
 wire valid;wire [7:0] b;
 wire take=valid&&(st==HEAD||st==LEN||st==DATA);
 wire flush=rst||error!=0;
 g3p_fifo #(FIFO_AW) fifo(clk,flush,we,din,,valid,b,take,fifo_count);
 // coordinates by their place in the packet
 wire signed [15:0] s0=arg[0 +: 16];
 wire signed [15:0] s2=arg[16 +: 16];
 wire signed [15:0] s4=arg[32 +: 16];
 wire signed [15:0] s6=arg[48 +: 16];
 wire signed [15:0] s8=arg[64 +: 16];
 wire signed [15:0] s10=arg[80 +: 16];
 function known(input [7:0] o);known=o>=1&&o<=8||o==12||o==15;endfunction
 function [7:0] len(input [7:0] o);case(o)1:len=1;2:len=6;3:len=9;4,5:len=7;6:len=13;7:len=5;default:len=0;endcase endfunction
 // materials: kind, c0, c1, scale, seed
 (* ram_style="block" *) reg [24:0] mats[0:255];reg [24:0] mat0,mat;
 wire [7:0] mid=op==3?arg[64 +: 8]:op==6?arg[96 +: 8]:arg[48 +: 8];
 wire matok=arg[8 +: 8]<=5&&arg[16 +: 8]<=15&&arg[24 +: 8]<=15&&arg[32 +: 8]>=1&&arg[32 +: 8]<=32;
 always @(posedge clk)begin if(st==EXEC&&op==2&&matok)mats[arg[0 +: 8]]<={arg[8 +: 3],arg[16 +: 4],arg[24 +: 4],arg[32 +: 6],arg[40 +: 8]};mat0<=mats[mid];mat<=mat0;end
 integer i;initial for(i=0;i<256;i=i+1)mats[i]=0;
 // RECT, VSPAN and HSPAN are boxes
 reg signed [17:0] bx0,by0,bx1,by1;reg signed [15:0] ox,oy;
 wire signed [17:0] W={8'd0,width},H={9'd0,height};
 wire signed [17:0] cl=bx0<0?18'sd0:bx0,cr=bx1>W?W:bx1,ct=by0<0?18'sd0:by0,ce=by1>H?H:by1;
 reg [9:0] l,r;reg [8:0] y,e;
 // triangle
 wire trow;wire [8:0] ty;wire [9:0] tl,tr;wire tbusy,ready,fbusy;reg tstart;
 g3p_tri tri_(clk,flush,tstart,s0,s2,s4,s6,s8,s10,width,height,trow,ty,tl,tr,ready,tbusy);
 wire brow=st==ROWS&&y<e;
 wire fl,fr;wire [CANVAS_AW-1:0] fa;wire [3:0] fd;
 wire [8:0] stride=width[9:1];
 g3p_fill #(CANVAS_AW) fill(clk,flush,trow||brow,trow?ty:y,trow?tl:l,trow?tr:r,ready,fbusy,ox,oy,stride,mat[24:22],mat[21:18],mat[17:14],mat[13:8],mat[7:0],fl,fr,fa,fd);
 reg [16:0] left,size;always @(posedge clk)size<=stride*height;
 wire clr=st==CLEAR;wire [16:0] ca=left-17'd1;
 g3p_canvas #(CANVAS_AW,CANVAS_BYTES) canvas(clk,clr||fl,clr||fr,clr?ca[CANVAS_AW-1:0]:fa,clr?arg[3:0]:fd,raddr,rdata);
 assign present=st==SHOW,busy=st!=HEAD||fifo_count!=0;
 always @(posedge clk)begin
  tstart<=0;
  if(rst)begin st<=HEAD;error<=0;end
  else if(error!=0)st<=HEAD;
  else case(st)
   HEAD:if(valid)begin op<=b;got<=0;st<=LEN;end
   LEN:if(!known(op))error<=1;else if(valid)begin
     n<=b;if(op==8?b<4:b!=len(op))error<=2;else st<=b==0?EXEC:DATA;end
   DATA:if(valid)begin if(got<13)arg[8*got[3:0] +: 8]<=b;got<=got+8'd1;if(got+8'd1==n)st<=EXEC;end
   EXEC:begin
    ox<=0;oy<=0;
    case(op)
     1:if(arg[7:0]>15)error<=3;else begin left<=size;st<=CLEAR;end
     2:begin if(!matok)error<=3;st<=HEAD;end
     3:begin bx0<=s0;by0<=s2;bx1<=s0+$signed({2'b0,arg[32 +: 16]});by1<=s2+$signed({2'b0,arg[48 +: 16]});ox<=s0;oy<=s2;st<=MAT;end
     4:begin bx0<=s0;bx1<=s0+18'sd1;by0<=s2;by1<=s4;st<=MAT;end
     5:begin by0<=s0;by1<=s0+18'sd1;bx0<=s2;bx1<=s4;st<=MAT;end
     6:st<=MAT;
     15:st<=SHOW;
     default:st<=HEAD;
    endcase
   end
   CLEAR:begin left<=ca;if(ca==0)st<=HEAD;end
   MAT:st<=WAIT;                               // the material leaves the memory in EXEC, is here in WAIT, its reciprocal one step later
   WAIT:if(op==6)begin tstart<=1;st<=TRI;end else st<=BOX;
   BOX:if(cl>=cr||ct>=ce)st<=HEAD;else begin l<=cl[9:0];r<=cr[9:0];y<=ct[8:0];e<=ce[8:0];st<=ROWS;end
   ROWS:if(y>=e)st<=END;else if(ready)y<=y+9'd1;
   TRI:st<=END;
   END:if(!tstart&&!tbusy&&!fbusy)st<=HEAD;
   SHOW:if(present_done)st<=HEAD;
   default:st<=HEAD;
  endcase
 end
 initial begin st=HEAD;error=0;tstart=0;end
endmodule
