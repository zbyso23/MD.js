// G3P: triangle -> rows (y, l, r), TECH_SPEC 7.3. Two divisions for an edge, then only additions. GPL-3.0-only.
module g3p_tri(
 input clk,input rst,input start,
 input signed [15:0] x0,y0,x1,y1,x2,y2,input [9:0] width,input [8:0] height,
 output reg row_v,output reg [8:0] row_y,output reg [9:0] row_l,row_r,input row_ready,output busy);
 localparam IDLE=0,PICK=1,MUL=2,ADD=3,ABS=4,DIV=5,WAIT=6,FIX=7,KEEP=8,ROW=9,CLIP=10;
 reg [3:0] st;reg [1:0] e;assign busy=st!=IDLE||row_v;
 // the edge in work, from top to bottom
 wire signed [15:0] px=e==0?x0:e==1?x1:x2,py=e==0?y0:e==1?y1:y2,qx=e==0?x1:e==1?x2:x0,qy=e==0?y1:e==1?y2:y0;
 wire turn=py>qy;
 wire signed [15:0] ax=turn?qx:px,ay=turn?qy:py,bx=turn?px:qx,by=turn?py:qy;
 wire signed [16:0] h17={1'b0,7'b0,height};
 reg signed [16:0] dx;reg [15:0] d;reg [16:0] k2;reg signed [15:0] xa;
 reg signed [35:0] a;reg neg;reg [35:0] num;reg [16:0] adx;reg go;
 wire [17:0] q1,q2;wire [16:0] r1,r2;wire b1,b2;
 g3p_div #(36,17,18) start_div(clk,go,num,{d,1'b0},q1,r1,b1);
 g3p_div #(36,17,18) step_div(clk,go,{19'd0,adx},{1'b0,d},q2,r2,b2);
 reg signed [18:0] fx,fs;reg [16:0] fr,fp;
 // three edges; X stays within the 16 bit corners while the edge is alive
 reg [2:0] on;reg signed [18:0] X[0:2],S[0:2];reg [16:0] R[0:2],P[0:2],D[0:2];reg signed [15:0] T[0:2],B[0:2];
 // rows
 wire signed [15:0] m01=y0<y1?y0:y1,mn=m01<y2?m01:y2,M01=y0>y1?y0:y1,mx=M01>y2?M01:y2;
 reg signed [16:0] y,last;
 wire [2:0] live;genvar g;
 generate for(g=0;g<3;g=g+1)begin:edges
  assign live[g]=on[g]&&y>=T[g]&&y<B[g];
  wire [17:0] sum={1'b0,R[g]}+{1'b0,P[g]};wire over=sum>={1'b0,D[g]};
  wire [17:0] less=sum-{1'b0,D[g]};
  always @(posedge clk)
   if(st==KEEP&&e==g)begin X[g]<=xa+fx;R[g]<=fr;S[g]<=fs;P[g]<=fp;D[g]<={d,1'b0};T[g]<=ay;B[g]<=by;end
   else if(st==ROW&&live[g])begin X[g]<=X[g]+S[g]+$signed({18'd0,over});R[g]<=over?less[16:0]:sum[16:0];end
 end endgenerate
 localparam signed [18:0] FAR=19'sd262143;
 wire signed [18:0] l0=live[0]?X[0]:FAR,l1=live[1]?X[1]:FAR,l2=live[2]?X[2]:FAR,h0=live[0]?X[0]:-FAR,h1=live[1]?X[1]:-FAR,h2=live[2]?X[2]:-FAR;
 wire signed [18:0] l01=l0<l1?l0:l1,h01=h0>h1?h0:h1;
 reg signed [18:0] l,r;reg [8:0] cy;
 wire signed [18:0] w19={9'd0,width};
 wire signed [18:0] cl=l<0?19'sd0:l,cr=r>w19?w19:r;
 always @(posedge clk)begin
  go<=0;if(row_v&&row_ready)row_v<=0;
  if(rst)begin st<=IDLE;row_v<=0;end
  else case(st)
   IDLE:if(start)begin e<=0;on<=0;st<=PICK;end
   PICK:begin
    dx<=bx-ax;d<=by-ay;k2<=ay<0?{16'd0-ay,1'b1}:17'd1;xa<=ax;
    if(ay==by||by<=0||ay>=h17)begin if(e==2)st<=ROW;else e<=e+2'd1;end else st<=MUL;
    y<=mn<0?17'sd0:{mn[15],mn};last<=mx>h17?h17:{mx[15],mx};
   end
   MUL:begin a<=dx*$signed({1'b0,k2});st<=ADD;end
   ADD:begin a<=a+$signed({1'b0,d})-36'sd1;st<=ABS;end
   ABS:begin neg<=a[35];num<=a[35]?-a:a;adx<=dx[16]?-dx:dx;go<=1;st<=DIV;end
   DIV:st<=WAIT;
   WAIT:if(!b1&&!b2)st<=FIX;
   FIX:begin // floor of a negative number: the remainder has to be positive
    if(neg&&r1!=0)begin fx<=-$signed({1'b0,q1})-19'sd1;fr<={d,1'b0}-r1;end else begin fx<=neg?-$signed({1'b0,q1}):$signed({1'b0,q1});fr<=r1;end
    if(dx[16]&&r2!=0)begin fs<=-$signed({1'b0,q2})-19'sd1;fp<={d-r2[15:0],1'b0};end else begin fs<=dx[16]?-$signed({1'b0,q2}):$signed({1'b0,q2});fp<={r2[15:0],1'b0};end
    st<=KEEP;
   end
   KEEP:begin on[e]<=1;if(e==2)st<=ROW;else begin e<=e+2'd1;st<=PICK;end end
   ROW:if(on==0||y>=last)st<=IDLE;else begin l<=l01<l2?l01:l2;r<=h01>h2?h01:h2;cy<=y[8:0];y<=y+17'sd1;st<=CLIP;end
   CLIP:if(cl>=cr)st<=ROW;else if(!row_v||row_ready)begin row_v<=1;row_y<=cy;row_l<=cl[9:0];row_r<=cr[9:0];st<=ROW;end
   default:st<=IDLE;
  endcase
 end
 initial begin st=IDLE;row_v=0;go=0;end
endmodule
