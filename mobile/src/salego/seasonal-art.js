'use strict';
// Dibujos originales de cada apariencia. Cada figura ocupa cerca de 48×48 con centro en 0,0.
const P=(d,fill='none',stroke='none',w=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const C=(x,y,r,fill='none',stroke='none',w=2)=>P(`M${x-r} ${y}A${r} ${r} 0 1 1 ${x+r} ${y}A${r} ${r} 0 1 1 ${x-r} ${y}Z`,fill,stroke,w);
const E=(x,y,a,b,fill='none',stroke='none',w=2)=>P(`M${x-a} ${y}A${a} ${b} 0 1 1 ${x+a} ${y}A${a} ${b} 0 1 1 ${x-a} ${y}Z`,fill,stroke,w);
const G=(inner,x=0,y=0,s=1,r=0)=>`<g transform="translate(${Math.round(x*10)/10} ${Math.round(y*10)/10}) rotate(${r}) scale(${s})">${inner}</g>`;
const ring=(k,f)=>Array.from({length:k},(_,i)=>f(i*Math.PI*2/k,i)).join('');
const heart=(c='#D8345F',o='#8E1B3D')=>P('M0 19C-26 2 -21 -17 -10 -17C-4 -17 0 -12 0 -8C0 -12 4 -17 10 -17C21 -17 26 2 0 19Z',c,o);
const flower=(c,o,m='#FFD23F',k=5)=>ring(k,a=>E(10*Math.cos(a),10*Math.sin(a),7.5,7.5,c,o,1.6))+C(0,0,5.5,m,o,1.6);
const S={
 heart:()=>heart(),pinkheart:()=>heart('#F58CA6','#B5476A'),
 letter:()=>P('M-23 -15H23V16H-23Z','#FFF9F0','#8E1B3D')+P('M-23 -15L0 5L23 -15','none','#8E1B3D')+G(heart(),0,5,.38),
 stamp:()=>P('M-15 -18H15V18H-15Z','#FFE3E8','#B5476A',1.6)+P('M-11 -14H11V14H-11Z','none','#B5476A',1)+G(heart(),0,0,.5),
 plane:()=>P('M-24 2L24 -17L6 18L-2 6Z','#FFFFFF','#3B4A6B')+P('M24 -17L-2 6L-4 17L4 11','#DCE6F5','#3B4A6B'),
 pencil:()=>P('M-7 -22H7V10L0 23L-7 10Z','#FFC933','#3B4A6B')+P('M-7 -22H7V-15H-7Z','#F07A8B','#3B4A6B')+P('M-7 10H7L0 23Z','#F6DDB4','#3B4A6B')+P('M-2.4 18.5H2.4L0 23Z','#3B4A6B')+P('M0 -15V10','none','#D99A00',1.6),
 ruler:()=>P('M-24 -7H24V7H-24Z','#9ED0F5','#3B4A6B')+P('M-18 -7V-1M-12 -7V1M-6 -7V-1M0 -7V1M6 -7V-1M12 -7V1M18 -7V-1','none','#3B4A6B',1.4),
 apple:()=>P('M0 -9C-10 -17 -21 -8 -18 6C-16 18 -7 23 0 18C7 23 16 18 18 6C21 -8 10 -17 0 -9Z','#E5484D','#3B4A6B')+P('M0 -9Q0 -17 4 -21','none','#6B4A2B',2.6)+P('M3 -14Q10 -23 17 -18Q12 -10 3 -14Z','#4FA75A','#3B4A6B',1.6),
 books:()=>P('M-22 8H20V20H-22Z','#4C8BD9','#3B4A6B')+P('M-18 -5H22V8H-18Z','#F2A33A','#3B4A6B')+P('M-20 -17H16V-5H-20Z','#5BB36A','#3B4A6B')+P('M-14 8V20M-10 -5V8M-13 -17V-5','none','#FFFFFF',2),
 egg:()=>P('M0 -23C12 -23 18 -4 18 6C18 17 10 23 0 23C-10 23 -18 17 -18 6C-18 -4 -12 -23 0 -23Z','#CBB4F0','#8D6CC4')+P('M-16 -3L-10 3L-5 -3L0 3L5 -3L10 3L16 -3','none','#FFFFFF',3)+C(-9,12,2.6,'#FFD66B')+C(0,14,2.6,'#F59BB8')+C(9,12,2.6,'#FFD66B'),
 egg2:()=>P('M0 -23C12 -23 18 -4 18 6C18 17 10 23 0 23C-10 23 -18 17 -18 6C-18 -4 -12 -23 0 -23Z','#FFD9A0','#D9903F')+P('M-17 2Q0 9 17 2M-17 10Q0 17 17 10','none','#6DB7D9',3)+P('M-10 -10Q0 -5 10 -10','none','#F59BB8',3),
 bunny:()=>E(-7,-17,4.5,12,'#FFFFFF','#8D7A96')+E(7,-17,4.5,12,'#FFFFFF','#8D7A96')+E(-7,-16,1.8,7,'#F9C6D5')+E(7,-16,1.8,7,'#F9C6D5')+E(0,6,16,15,'#FFFFFF','#8D7A96')+C(-6,3,2,'#4A3B52')+C(6,3,2,'#4A3B52')+P('M-2 8H2L0 10.5Z','#EE8FAE')+P('M0 10.5Q-4 14 -6 11M0 10.5Q4 14 6 11','none','#8D7A96',1.6),
 tulip:()=>P('M0 0V24M0 16Q-10 12 -11 4M0 18Q9 14 10 7','none','#5E9E78',3)+P('M-10 -18L-5 -10L0 -20L5 -10L10 -18Q13 2 0 3Q-13 2 -10 -18Z','#F59BB8','#C9688A'),
 rose:()=>P('M0 6V24M0 16Q-9 14 -12 7M0 19Q9 16 11 10','none','#5B8A5A',2.8)+C(0,-6,13,'#D9627C','#9C2F4E')+P('M-6 -8Q0 -17 7 -8Q8 1 0 1Q-6 0 -3 -6Q1 -9 3 -5','none','#9C2F4E',2),
 daisy:()=>P('M0 6V24M0 17Q9 14 10 8','none','#5B8A5A',2.8)+G(flower('#FFFFFF','#C9A07A','#E9B63A',7),0,-6,.95),
 violet:()=>P('M0 6V24M0 18Q-8 15 -10 9','none','#5B8A5A',2.8)+G(flower('#8D95D9','#555CA3','#F2C85B',5),0,-6,.95),
 butterfly:()=>P('M0 0Q-22 -24 -22 -4Q-20 6 0 2Q-16 8 -13 16Q-4 20 0 4Z','#E7A93F','#A3701A',1.8)+P('M0 0Q22 -24 22 -4Q20 6 0 2Q16 8 13 16Q4 20 0 4Z','#E7A93F','#A3701A',1.8)+P('M0 -8V14M0 -8Q-3 -14 -7 -15M0 -8Q3 -14 7 -15','none','#5A3A2B',2),
 wrench:()=>P('M-6 -23V-14L0 -10L6 -14V-23Q14 -19 12 -10Q10 -4 5 -2V18Q0 24 -5 18V-2Q-10 -4 -12 -10Q-14 -19 -6 -23Z','#22618F','#E6F2FF',1.6)+C(0,16,1.8,'none','#E6F2FF',1.2),
 hammer:()=>P('M-3 -6H4L5 24H-4Z','#22618F','#E6F2FF',1.6)+P('M-18 -14Q-10 -22 2 -20H14V-7H-6Q-12 -13 -18 -14Z','#2C73A6','#E6F2FF',1.6),
 gear:()=>P(ring(8,a=>{const f=(r,b)=>(r*Math.cos(a+b)).toFixed(1)+' '+(r*Math.sin(a+b)).toFixed(1);return (a?'L':'M')+f(15,-.28)+'L'+f(21,-.17)+'L'+f(21,.17)+'L'+f(15,.28)})+'Z','#22618F','#E6F2FF',1.6)+C(0,0,6,'#10375C','#E6F2FF',1.6),
 tie:()=>P('M-6 -22H6L4 -13L9 12L0 23L-9 12L-4 -13Z','#FFD66B','#E6F2FF',1.6)+P('M-5 -4L6 -9M-7 6L8 -1M-6 15L7 8','none','#10375C',2)+P('M-4 -13H4','none','#E6F2FF',1.6),
 house:()=>P('M-20 -2V20H20V-2','none','#E6F2FF',1.6)+P('M-26 2L0 -21L26 2','none','#E6F2FF',1.6)+P('M-5 20V6H5V20M9 4H16V11H9Z','none','#E6F2FF',1.3)+P('M-20 25H20M-20 22V28M20 22V28','none','#9FC6E8',1),
 flake:()=>ring(6,a=>{const x=Math.cos(a),y=Math.sin(a),q=(r,b)=>(r*Math.cos(a+b)).toFixed(1)+' '+(r*Math.sin(a+b)).toFixed(1);return P(`M0 0L${(20*x).toFixed(1)} ${(20*y).toFixed(1)}M${q(11,0)}L${q(17,.42)}M${q(11,0)}L${q(17,-.42)}`,'none','#7FB2DA',2.4)}),
 mug:()=>P('M-16 -8H12V16Q12 21 6 21H-10Q-16 21 -16 16Z','#A3263B','#5E1422')+P('M12 -4Q23 -5 22 5Q21 13 12 12','none','#5E1422',3)+E(-2,-8,14,4,'#6B3F2A','#5E1422',1.8)+P('M-9 -10H-4V-6H-9ZM1 -11H6V-7H1Z','#FFFFFF','#B9A79C',1)+P('M-7 -16Q-11 -20 -7 -24M3 -16Q-1 -20 3 -24','none','#9DB4C7',2),
 mitten:()=>P('M-12 12V-6Q-12 -21 1 -21Q12 -21 12 -8L18 -10Q23 -7 19 0L12 8V12Z','#1F5C8C','#133B5C')+P('M-14 11H14V21H-14Z','#FFFFFF','#133B5C')+P('M-7 -8L-2 -3L3 -8L7 -4','none','#FFFFFF',2.4),
 snowman:()=>C(0,12,13,'#FFFFFF','#7FA6C4')+C(0,-7,9.5,'#FFFFFF','#7FA6C4')+C(-3,-9,1.4,'#1D3349')+C(4,-9,1.4,'#1D3349')+P('M0 -6L10 -4L0 -3Z','#F0883A')+P('M-10 1Q0 6 10 1L9 5Q0 9 -9 5ZM5 4L8 14L12 12L9 3Z','#A3263B')+P('M-8 -15H8M-5 -15V-23H5V-15','#1D3349','#1D3349',2)+C(0,11,1.5,'#1D3349')+C(0,17,1.5,'#1D3349'),
 pine:()=>P('M-3 14H3V23H-3Z','#7A5234','#4E321D')+P('M0 -23L10 -8H5L14 4H7L18 16H-18L-7 4H-14L-5 -8H-10Z','#2F7A5B','#1B4E39')+P('M-8 -1Q-2 3 5 -1M-12 11Q0 16 12 11','none','#FFFFFF',2.6),
 kite:()=>P('M0 -24L20 0L0 24L-20 0Z','#FFFFFF','#1E2A44',1.6)+P('M0 -24L20 0H0Z','#1D4E9E')+P('M0 0H20L0 24Z','#C62631')+P('M0 0H-20L0 24Z','#C62631')+P('M0 -24V24M-20 0H20','none','#1E2A44',1.2)+P('M0 24Q8 30 2 36Q-4 42 4 48','none','#1E2A44',1.6)+P('M-1 34L7 32L5 38ZM0 45L8 44L5 50Z','#FFD23F'),
 kite2:()=>P('M0 -24L20 0L0 24L-20 0Z','#FFD23F','#1E2A44',1.6)+P('M-10 -12L10 12L0 24L-20 0Z','#1E7F4B')+P('M0 -24V24M-20 0H20','none','#1E2A44',1.2)+P('M0 24Q-8 30 -2 36Q4 42 -4 48','none','#1E2A44',1.6)+P('M1 34L-7 32L-5 38Z','#C62631'),
 copihue:()=>P('M0 -23Q-14 -26 -20 -14Q-10 -11 0 -20Q10 -11 20 -14Q14 -26 0 -23Z','#1E7F4B','#12502F',1.6)+P('M-7 -17Q-15 6 -12 18L-5 12L0 22L5 12L12 18Q15 6 7 -17Z','#D8283F','#8E1422')+P('M0 -12V8','none','#F48C9B',1.8),
 empanada:()=>P('M-23 8Q-20 -15 0 -16Q20 -15 23 8Q12 14 0 13Q-12 14 -23 8Z','#E3A750','#9A6420')+P('M-20 9Q-19 4 -15 10Q-13 5 -9 12Q-6 6 -3 13Q0 7 3 13Q6 6 9 12Q13 5 15 10Q19 4 20 9','none','#9A6420',1.8)+P('M-7 -5Q0 -9 7 -5','none','#F6CE8B',2.4),
 pumpkin:()=>P('M-3 -14Q-4 -23 5 -23L3 -14Z','#5B8A3A','#2C1245')+E(-10,3,11,16,'#F0832A','#7A3208')+E(10,3,11,16,'#F0832A','#7A3208')+E(0,3,11,17,'#FF9A3D','#7A3208')+P('M-11 -3L-5 -3L-8 -9ZM11 -3L5 -3L8 -9Z','#3A1606')+P('M-11 6Q0 16 11 6L7 8L4 5L0 8L-4 5L-7 8Z','#3A1606'),
 bat:()=>P('M0 -5L-3 -11L-6 -5Q-14 -15 -25 -9Q-18 -5 -19 4Q-13 0 -10 5Q-5 2 0 11Q5 2 10 5Q13 0 19 4Q18 -5 25 -9Q14 -15 6 -5L3 -11Z','#5B3A86','#C9A8F2',1.4)+C(-3,-1,1.4,'#FFE27A')+C(3,-1,1.4,'#FFE27A'),
 ghost:()=>P('M-15 20V-4Q-15 -22 0 -22Q15 -22 15 -4V20L10 15L5 20L0 15L-5 20L-10 15Z','#F3ECFF','#A77BE0')+E(-5,-6,2.5,3.6,'#2C1245')+E(6,-6,2.5,3.6,'#2C1245')+E(0,3,3,2.4,'#2C1245')+C(-9,0,2.4,'#F5B7D6')+C(10,0,2.4,'#F5B7D6'),
 moon:()=>C(0,0,22,'#FFE8A3','#E5B94F')+C(-7,-6,3.6,'#F2D27C')+C(6,4,5,'#F2D27C')+C(-5,10,2.6,'#F2D27C'),
 star4:(c='#FFE8A3')=>P('M0 -12Q2 -2 12 0Q2 2 0 12Q-2 2 -12 0Q-2 -2 0 -12Z',c),
 candy:()=>P('M-10 0L-23 -9V9ZM10 0L23 -9V9Z','#7BCF7B','#2C1245',1.6)+C(0,0,11,'#FF9A3D','#2C1245')+P('M-6 -7Q2 0 -4 9M2 -10Q9 0 4 9','none','#FFE8D2',2.4),
 coin:()=>E(0,0,13,17,'#FFD83D','#B37A00',3)+P('M0 -8V8','none','#FFF6C2',4),
 spark:()=>P('M-4 -12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z','#F5F5FF'),
 gem:()=>P('M-14 -10H14L20 -2L0 20L-20 -2Z','#4DE3FF','#12708A',2.6)+P('M-7 -10L0 20L7 -10M-20 -2H20','none','#C9F7FF',1.8),
 pad:()=>P('M-24 -9Q-24 -14 -18 -14H18Q24 -14 24 -9V8Q24 14 18 14H-18Q-24 14 -24 8Z','#C9C9EC','#4A4A86',2.6)+P('M-14 -7H-9V-2H-4V3H-9V8H-14V3H-19V-2H-14Z','#2A2A5C')+C(9,3,4,'#FF5FA2')+C(18,-3,4,'#FF5FA2'),
 ship:()=>P('M0 -22L7 -6L20 10V16L7 12L4 20H-4L-7 12L-20 16V10L-7 -6Z','#F5F5FF','#4DE3FF',2)+C(0,-3,4,'#FF5FA2')+P('M-3 20L0 28L3 20Z','#FFD83D'),
 robot:()=>P('M-15 -10H15V12H-15Z','#3DE08A','#0F6B3D',2.6)+P('M-9 -4H-3V3H-9ZM3 -4H9V3H3Z','#12122B')+P('M-7 8H7','none','#12122B',2.6)+P('M0 -10V-19M-11 12V20M11 12V20M-15 0H-22M15 0H22','none','#0F6B3D',3.4)+C(0,-20,3,'#FF5FA2'),
 pxheart:()=>heart('#FF5FA2','#8E1B4D'),
 cookie:()=>C(0,-13,9.5,'#C98645','#7C4A1E')+P('M-6 -5L-19 -4Q-23 2 -18 5L-8 5L-10 17Q-9 24 -3 22L0 14L3 22Q9 24 10 17L8 5L18 5Q23 2 19 -4L6 -5Z','#C98645','#7C4A1E')+P('M-4 -10Q0 -6 4 -10M-17 2Q-14 -1 -13 -3M17 2Q14 -1 13 -3M-9 16H-3M9 16H3','none','#FFFFFF',2)+C(-3.4,-15,1.4,'#FFFFFF')+C(3.4,-15,1.4,'#FFFFFF')+C(0,0,1.8,'#C62631')+C(0,7,1.8,'#2D674E'),
 cane:()=>P('M-6 22V-10Q-6 -20 3 -20Q12 -20 12 -10','none','#8B263B',9)+P('M-6 22V-10Q-6 -20 3 -20Q12 -20 12 -10','none','#FFFFFF',6)+P('M-9 16L-3 11M-9 6L-3 1M-9 -4L-3 -9M-3 -19L1 -13M8 -19L6 -13','none','#C62631',3),
 balloon:(c='#E5383B')=>P('M0 14Q-5 22 1 30','none','#2B2740',1.6)+P('M-13 -8A13 14 0 1 1 13 -8Q12 6 0 13Q-12 6 -13 -8Z',c,'#2B2740',1.8),
};
const burst=(x,y,r,c,k=14)=>P(ring(k,(a,i)=>{const q=i%2?.72:1;return `M${(x+r*.32*Math.cos(a)).toFixed(1)} ${(y+r*.32*Math.sin(a)).toFixed(1)}L${(x+r*q*Math.cos(a)).toFixed(1)} ${(y+r*q*Math.sin(a)).toFixed(1)}`}),'none',c,2.4)+ring(k,(a,i)=>i%2?'':C(+(x+r*1.13*Math.cos(a)).toFixed(1),+(y+r*1.13*Math.sin(a)).toFixed(1),1.8,c));
// Cuerda con banderines o luces de lado a lado.
const string=(w,y,sag,step,draw,color)=>{const at=t=>[t*w,y+sag*4*t*(1-t)],k=Math.max(4,Math.round(w/step));let s=P(`M-4 ${y}Q${w/2} ${y+sag*2} ${w+4} ${y}`,'none',color,1.8);for(let i=0;i<k;i++){const [x,q]=at((i+.5)/k);s+=draw(x,q,i)}return s};
const flags=['#C62631','#FFFFFF','#1D4E9E','#FFD23F','#1E7F4B'];
const hills=(w,color,a,b)=>P(`M-8 ${a}Q${w*.25} ${a-b} ${w*.5} ${a}T${w+8} ${a-4}V215H-8Z`,color);
// [figura, x de 0 a 1, y, escala, giro]. «top» queda arriba, detrás del título; «low», sobre la barra de abajo.
const SCENES={
 'san-valentin':{top:[['letter',.6,40,.95,-9],['heart',.93,112,.7,14],['pinkheart',.72,92,.5,-12],['heart',.04,210,.6,-14],['stamp',.95,220,.75,9],['pinkheart',.47,18,.4,10]],low:[['heart',.12,118,1.05,-10],['pinkheart',.24,132,.7,12],['letter',.5,122,1,6],['heart',.72,128,.8,-8],['stamp',.9,118,1,10]],ground:w=>hills(w,'#F9BFCB',146,16)},
 'vuelta-a-clases':{top:[['plane',.6,36,1,0],['pencil',.94,120,.85,28],['ruler',.04,215,.9,-38],['apple',.95,232,.7,8]],low:[['books',.13,122,1.05,0],['pencil',.32,120,1,14],['apple',.52,126,.85,0],['ruler',.74,130,.95,-14],['plane',.92,112,.8,-6]],extra:w=>P(`M${w*.43} 66Q${w*.5} 76 ${w*.55} 46`,'none','#8FA3C7',1.8).replace('stroke-linecap','stroke-dasharray="5 6" stroke-linecap')},
 pascua:{top:[['bunny',.6,40,.95,0],['egg',.94,120,.7,14],['egg2',.04,214,.65,-14],['tulip',.95,226,.75,8]],low:[['tulip',.08,112,1,0],['egg',.2,124,.95,-8],['egg2',.34,130,.8,10],['bunny',.55,116,1.05,0],['egg',.75,128,.8,12],['tulip',.9,112,1,0]],ground:w=>hills(w,'#BFE3C6',142,14)},
 'dia-de-la-madre':{top:[['rose',.57,36,.9,-14],['daisy',.66,34,.8,12],['butterfly',.94,112,.75,14],['violet',.04,206,.8,-12],['rose',.96,226,.8,10]],low:[['rose',.08,112,1,0],['violet',.2,118,.9,0],['daisy',.33,112,1,0],['butterfly',.5,92,.8,-10],['violet',.63,118,.95,0],['rose',.77,112,1,0],['daisy',.92,116,.9,0]],ground:w=>hills(w,'#A9C79B',148,8)},
 'dia-del-padre':{top:[['house',.6,36,.95,0],['gear',.94,118,.75,0],['tie',.04,212,.75,-12],['wrench',.95,228,.8,24]],low:[['hammer',.1,116,1,-18],['gear',.27,126,.95,0],['tie',.47,116,.95,0],['wrench',.66,116,1,28],['house',.88,120,.95,0]],extra:w=>P(`M${w*.44} 62H${w*.76}M${w*.44} 58V66M${w*.76} 58V66`,'none','#9FC6E8',1)},
 invierno:{top:[['flake',.55,30,.8,0],['flake',.68,58,.5,12],['mitten',.94,116,.72,12],['flake',.04,150,.6,8],['mug',.95,228,.75,6],['flake',.8,170,.42,0],['flake',.1,250,.45,0]],low:[['pine',.09,112,1.1,0],['pine',.2,122,.8,0],['snowman',.4,114,1.1,0],['mug',.63,124,.95,0],['pine',.82,118,.9,0],['pine',.93,110,1.15,0]],ground:w=>hills(w,'#FFFFFF',142,12)},
 'fiestas-patrias':{top:[['kite',.6,58,.62,12],['kite2',.95,140,.6,-14],['copihue',.04,226,.8,-8]],low:[['copihue',.09,116,1,-6],['empanada',.27,128,.95,0],['kite',.48,96,.72,-10],['empanada',.68,130,.9,0],['copihue',.9,116,1,8]],extra:w=>string(w,-3,4,22,(x,y,i)=>P(`M${x-8} ${y}H${x+8}L${x} ${y+12}Z`,flags[i%5],'#1E2A44',1.1),'#1E2A44'),ground:w=>hills(w,'#BFD9A8',148,12)},
 halloween:{top:[['moon',.6,36,1.05,0],['bat',.49,62,.62,-10],['bat',.8,92,.55,12],['ghost',.95,214,.8,8],['bat',.05,196,.7,-8],['star4',.3,14,.4,0],['star4',.9,150,.45,0],['star4',.14,120,.35,0]],low:[['pumpkin',.1,122,1.1,0],['ghost',.3,114,.95,-6],['candy',.48,134,.75,-14],['pumpkin',.64,128,.85,0],['ghost',.8,120,.8,8],['pumpkin',.93,122,1.05,0]],ground:w=>hills(w,'#33204F',144,10)},
 retro:{top:[['ship',.6,40,.9,0],['gem',.94,118,.7,0],['coin',.46,24,.55,0],['coin',.04,206,.7,0],['pxheart',.95,230,.75,0],['spark',.49,96,.75,0],['spark',.82,170,.75,0],['spark',.12,136,.75,0]],low:[['robot',.1,120,1.05,0],['coin',.25,126,.8,0],['coin',.33,126,.8,0],['pad',.52,128,1,0],['gem',.7,126,.85,0],['pxheart',.81,126,.85,0],['ship',.93,116,1,0]],ground:w=>P(`M-8 148H${w+8}V215H-8Z`,'#3DE08A')+P(`M-8 156H${w+8}V215H-8Z`,'#8A5A3C')},
 'new-year':{top:[],low:[],extra:w=>burst(w*.6,42,30,'#F5DA9E')+burst(w*.9,130,24,'#C3D4EF',12)+burst(w*.06,190,22,'#E8A7B8',12)+burst(w*.76,214,17,'#9FD8C0',10)+[[.3,16],[.46,70],[.82,80],[.2,140],[.95,60]].map(([x,y],i)=>G(S.star4(i%2?'#C3D4EF':'#F5DA9E'),w*x,y,.42)).join(''),glow:w=>burst(w*.14,96,26,'#F5DA9E',12)+burst(w*.5,72,20,'#C3D4EF',10)+burst(w*.86,100,28,'#E8A7B8',14)},
 christmas:{top:[['cane',.94,150,.6,14],['flake',.05,196,.45,0],['flake',.6,64,.45,0]],low:[['pine',.09,112,1.05,0],['cookie',.29,120,.95,-6],['cane',.47,122,.85,-10],['cookie',.66,122,.85,8],['pine',.9,112,1.1,0]],extra:w=>string(w,-3,3,24,(x,y,i)=>P(`M${x-1.6} ${y}H${x+1.6}V${y+3}H${x-1.6}Z`,'#174B38')+E(x,y+7,2.9,4.6,['#C62631','#E9B63A','#2D8A63','#3F78C5'][i%4]),'#174B38'),ground:w=>hills(w,'#FFFFFF',146,10)},
};
const svg=(w,h,inner)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
function scene(id,w){
 const q=SCENES[id];if(!q)return null;const wide=w>700,put=list=>list.map(([k,x,y,s,r])=>G(S[k](),w*x,y,s,r)).join('');
 return {sky:svg(w,300,(q.extra?.(w)||'')+put(q.top)),ground:svg(w,200,(q.ground?.(w)||'')),figures:svg(w,200,(q.glow?.(w)||'')+put(q.low)),wide};
}
// Tres figuras para el saludo de Inicio.
const GREET={'san-valentin':['heart','letter','pinkheart'],'vuelta-a-clases':['pencil','apple','books'],pascua:['egg','bunny','egg2'],'dia-de-la-madre':['rose','daisy','violet'],'dia-del-padre':['wrench','tie','gear'],invierno:['mitten','snowman','mug'],'fiestas-patrias':['copihue','empanada','kite'],halloween:['pumpkin','ghost','candy'],retro:['coin','pad','gem'],'dia-del-nino':[['balloon','#E5383B'],['balloon','#2374C6'],['balloon','#F2A900']]};
const greeting=id=>(GREET[id]||[]).map(v=>{const [k,color]=Array.isArray(v)?v:[v];return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-27 -27 54 ${k==='kite'||k==='balloon'?62:54}">${S[k](color)}</svg>`});
module.exports={scene,greeting,sprites:S,SCENES};
