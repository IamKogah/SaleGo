'use strict';

// Original vector illustration based on the founder-approved Gogo 2.5 (B).
// Single geometry, dynamic theme tokens, fixed SVG shapes, no remote assets.
function svg(p,outfit='theme',mood='wave',blink=false){
 const hex=(s,f)=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)?s:f;
 const top=hex(p?.logo?.foreground,'#171719'),bottom=hex(p?.logo?.ribbon,'#E9BD70');
 const bg=hex(p?.bg,'#FAF6EE'),face=p?.dark?bg:'#FAF6EE';
 const gold=hex(p?.season?.colors?.[2],'#E9BD70');
 const theme=p?.season?.motif==='ornaments'?'christmas':p?.season?.motif==='sparkles'?'new-year':p?.dark?'dark':'light';
 const look=outfit==='theme'?theme:outfit==='christmas-look'?'christmas':outfit==='new-year-look'?'new-year':outfit;
 const smile=p?.smile?hex(p.smile,bottom):theme==='christmas'?gold:theme==='new-year'?bg:bottom;
 const path=(d,fill,stroke='none',w=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
 const rect=(x,y,w,h,rx,fill,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const ellipse=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
 const stroke=(d,c,w=4)=>path(d,'none',c,w);
 const star=(x,y,r,c)=>path('M'+x+' '+(y-r)+' Q'+(x+3)+' '+(y-3)+' '+(x+r)+' '+y+' Q'+(x+3)+' '+(y+3)+' '+x+' '+(y+r)+' Q'+(x-3)+' '+(y+3)+' '+(x-r)+' '+y+' Q'+(x-3)+' '+(y-3)+' '+x+' '+(y-r)+'Z',c);
 // Los trajes altos necesitan aire arriba para no cortar orejas, antenas ni sombreros.
 const tall={valentine:28,easter:32,winter:22,kids:20,retro:26}[look]||0;
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 '+(-tall)+' 240 '+(270+tall)+'">';
 // Behind-body garment layers for the weekly looks, never over the face.
 if(look==='traveler'){
  s+=path('M40 103Q18 106 15 129L12 180Q12 198 32 200L61 197Q74 192 71 173L65 119Q60 103 40 103Z','#36363B','#E9BD70',3);
  s+=rect(12,150,29,32,8,'#E9BD70','#171719',2.5)+stroke('M16 161H35','#171719',3);
  s+=stroke('M25 116Q37 108 50 115','#FAF6EE',3);
 }else if(look==='champion'){
  s+=path('M65 106Q38 108 29 141Q13 178 5 205Q34 194 54 218Q74 205 99 211Q101 165 83 118Z','#36363B','#E9BD70',3);
  s+=stroke('M52 122Q34 173 24 190M69 133Q55 170 56 195','#E9BD70',3);
 }
 // Limbs and small sneakers. The two-tone bean always has the same silhouette.
 s+=path('M78 190h23v35H78zM137 190h23v35h-23z',top);
 s+=path('M100 221Q108 238 104 246Q84 253 55 247Q49 243 53 234Q58 224 77 222Z',top,face,2);
 s+=path('M160 221Q177 225 182 234Q188 244 180 248Q153 253 132 246Q130 238 138 221Z',top,face,2);
 s+=stroke('M58 241Q81 246 99 240M137 240Q161 246 179 241',face,6);
 s+=stroke('M77 231l14 2M150 230l12 2',face,3);
 // Arms behind the torso, round integrated mitten hands.
 s+=path('M66 116Q35 113 23 139Q17 157 36 168Q55 173 65 155Q67 143 79 143Z',top);
 const asleep=mood==='sleep';
 s+=path(asleep?'M160 118Q190 122 206 146Q216 162 203 174Q188 182 178 168Q168 150 152 146Z':mood==='celebrate'?'M157 117Q180 89 194 49Q201 31 216 40Q232 48 221 67Q211 103 181 132Z':'M157 122Q189 97 199 76Q204 60 217 62Q236 66 230 83Q213 119 180 147Z',top);
 // Upper ribbon curves into the S stripe; lower section completes the rounded form.
 s+=path('M45 123C28 105 40 67 66 48C94 26 133 18 159 26C190 36 197 60 189 85C180 114 150 125 122 132C105 137 106 143 120 149C135 155 138 163 122 172C103 182 64 177 46 158C38 150 38 135 45 123Z',top);
 s+=path('M51 155C71 174 100 178 119 170C135 163 133 157 119 151C103 143 103 136 123 130C151 121 171 114 184 98C211 111 219 138 208 166C194 200 160 215 119 218C76 224 43 207 35 184C32 174 40 162 51 155Z',bottom);
 s+=stroke('M45 154C66 177 99 179 119 170C135 163 133 157 119 151C103 143 103 136 123 130C150 121 171 112 184 98',face,7);
 s+=ellipse(39,149,20,22,top);
 s+=stroke('M29 132Q41 128 49 136',face,3);
 // Eyes, brows and mouth change with context, without changing branding.
 if(asleep){
  s+=stroke('M106 64Q117 75 128 64M142 56Q153 67 164 56',face,5);
 }else if(blink){
  s+=stroke('M109 65Q117 70 125 65M145 57Q153 62 161 57',face,4);
 }else if(mood==='celebrate'){
  s+=stroke('M110 62Q119 48 128 61M148 53Q158 39 166 52',face,6);
 }else{
  s+=ellipse(117,65,mood==='discover'?13:11,mood==='discover'?18:16,face)+ellipse(153,57,mood==='discover'?13:11,mood==='discover'?18:16,face);
  s+=ellipse(mood==='think'?113:121,66,5,10,top)+ellipse(mood==='think'?149:157,58,5,10,top);
  s+=stroke('M107 44Q117 37 125 42M143 35Q153 30 161 34',face,4);
 }
 s+=asleep?ellipse(137,93,6.5,5,smile):mood==='think'?stroke('M130 97Q139 92 145 96',smile,5):path('M120 90Q136 98 151 85Q156 86 153 93Q145 108 132 103Q123 101 120 90Z',smile);
 // Garments follow the existing tilted crown/torso; lenses are transparent so
 // facial expressions remain visible. All carried props share the moving wrist.
 // The local mitten layer in front of each prop makes the grip read naturally.
 const frame='#36363B',cream='#FAF6EE',butter='#E9BD70',ink='#171719';
 const hand=asleep?{x:206,y:164}:mood==='celebrate'?{x:209,y:49}:{x:214,y:76};
 const group=(x,y,content)=>'<g transform="translate('+x+' '+y+')">'+content+'</g>';
 const grip=path('M-15 4C-13 -1 -9 -5 -4 -4Q3 -3 2 1Q1 4 -5 5Q1 5 0 9Q-2 13 -8 12Q-13 11 -15 8Z',top)+stroke('M-9 -1Q-6 -3 -3 -2',face,2);
 const held=content=>group(hand.x,hand.y,content+grip);
 const cap=()=>{
  // The crown is seated at the contour of the head instead of above it.
  let a=path('M58 50C57 24 81 7 112 8C138 7 158 17 164 32L160 39C125 28 89 32 61 57Z',frame,face,2.2);
  a+=stroke('M72 36C88 19 113 15 136 21',cream,2.6)+stroke('M115 10Q133 16 142 27',ink,2.2);
  // Cap visor overlaps the crown along the same tilt, above (not over) eyes.
  a+=path('M118 32C137 27 162 29 182 37Q190 40 185 44Q180 49 164 45L129 40Z',ink,face,2.1);
  a+=stroke('M148 35Q164 35 177 40',butter,2);
  return a;
 };
 const coffee=()=>{
  let a=path('M-11 -24H14L10 8Q2 12 -7 8Z',cream,ink,2.6);
  a+=path('M-9 -13H12L11 -1H-8Z',butter)+rect(-13,-29,29,7,3,ink,cream,1.3);
  a+=stroke('M-7 8Q1 11 10 8',ink,1.5);
  return held(a);
 };
 const starWand=()=>{
  // All star tips and shafts are attached to the same local hand frame.
  let a=stroke('M-5 10L9 -22',ink,7)+stroke('M-5 10L9 -22',butter,3.4);
  a+=star(9,-26,14,ink)+star(9,-26,10,butter);
  return held(a);
 };
 if(look==='light'){
  s+=cap();
  // Cross-body strap curves with the torso, sits behind its stitched flap,
  // and is visually narrow so the iconic S remains unobscured.
  const strap='M180 104C153 124 121 150 86 176';
  s+=stroke(strap,ink,6)+stroke(strap,butter,2.8);
  s+=path('M48 170Q49 162 58 162L87 168Q95 170 94 181L91 194Q90 201 81 201L55 196Q47 194 47 185Z',butter,ink,3);
  s+=path('M49 172Q69 181 94 176L92 185Q69 190 48 181Z',frame,ink,1.7);
  s+=rect(68,177,10,8,3,cream,ink,1.8);
  s+=stroke('M55 191Q70 195 83 196',cream,2);
  s+=coffee();
 }else if(look==='dark'){
  // Wearable earcups wrap the two sides of the actual head. The headband is
  // gently offset from its curve, and the spectacles are centered on the eyes.
  const arch='M48 87C38 59 56 31 92 20C130 8 164 16 183 43';
  s+=stroke(arch,frame,12)+stroke(arch,butter,4);
  s+=path('M45 74Q39 74 39 83L42 105Q44 113 52 112L59 110Q64 108 62 101L57 79Q55 73 45 74Z',frame,butter,2.8);
  s+=path('M181 44Q189 43 191 52L191 65Q191 74 184 76L177 75Q174 73 174 67L175 51Q176 46 181 44Z',frame,butter,2.8);
  s+=stroke('M46 83L50 102M185 53L185 67',butter,3);
  s+=stroke('M102 61L62 79M169 52L175 53',frame,3.5);
  // Open lenses do not hide blink, pupils or celebration expressions.
  s+=path('M101 49Q114 43 127 47Q134 49 134 59L132 73Q130 83 119 85Q108 87 102 78Q98 73 98 62Q98 53 101 49Z','none',frame,4.2);
  s+=path('M140 42Q152 36 164 40Q172 43 173 51L171 65Q168 76 157 78Q145 80 140 71Q137 65 137 54Q137 46 140 42Z','none',frame,4.2);
  s+=stroke('M134 59Q136 55 138 57',frame,4.5);
  s+=stroke('M103 51Q106 49 109 49M143 44L147 42',butter,2);
 }else if(look==='christmas'){
  const red=theme==='christmas'?bottom:'#952D43',trim=theme==='christmas'?gold:'#AF812E';
  // Santa hat bends with the crown and terminates in its attached pom-pom.
  s+=path('M54 52C47 48 39 40 34 32Q29 24 37 17Q51 5 70 13C97 0 140 4 160 22Q170 32 166 39C129 25 85 29 54 52Z',red,top,2.5);
  s+=stroke('M59 39C84 18 121 13 150 25',cream,2.5);
  s+=path('M53 48C87 24 130 21 164 34Q171 38 167 44Q165 48 160 47C123 36 85 40 58 60Q51 63 47 56Q45 51 53 48Z',cream,top,2.1);
  s+=ellipse(35,30,12,12,cream)+stroke('M30 24Q34 21 39 24',top,1.7);
  // Scarf wraps the upper torso above the two-tone stripe, knots to one
  // side and folds over its own tail without obscuring the mouth.
  s+=path('M42 105C73 118 101 120 127 113Q156 107 178 95L181 109Q157 123 130 129Q84 141 42 120Z',cream,top,2.4);
  s+=stroke('M49 112Q94 130 143 116Q160 111 174 103',red,3);
  s+=path('M63 124Q75 124 82 133L70 158L58 176L42 170Q52 149 60 134Z',cream,top,2.5);
  s+=path('M55 153L72 158L69 165L52 160Z',red);
  s+=stroke('M44 169L42 176M51 171L49 178M59 173L58 179',trim,2.4);
  s+=path('M57 119Q69 113 80 121L82 129Q70 140 56 131Z',cream,top,2);
  // Gift rests in the same mitten during a normal pose and celebration.
  let gift=rect(-18,-20,35,30,5,cream,top,2.6)+rect(-3,-20,7,30,0,red)+rect(-20,-23,39,8,2,red,top,1.8);
  gift+=stroke('M0 -23C-15 -25 -15 -37 -8 -34Q-2 -32 0 -23C6 -34 15 -36 13 -29Q10 -24 0 -23',trim,4);
  s+=held(gift);
 }else if(look==='new-year'){
  const hat=theme==='new-year'?bg:'#101827',hatBorder=theme==='new-year'?top:'#F5DA9E',band=theme==='new-year'?bottom:'#C3D4EF',trim=theme==='new-year'?gold:'#F5DA9E';
  // Top hat's brim follows and overlaps the actual crown (no floating hat).
  s+=path('M74 33L70 9Q103 2 137 6L141 29Z',hat,hatBorder,2.8);
  s+=path('M72 24Q106 18 140 19L141 29Q106 29 74 34Z',band,hatBorder,1.6);
  s+=path('M59 35C84 26 119 23 148 27Q158 29 157 34Q155 40 141 40Q99 35 65 45Q57 46 54 42Q52 38 59 35Z',hat,hatBorder,2.8);
  s+=stroke('M83 9Q104 5 119 8',cream,2.3)+stroke('M70 37Q95 29 118 31',trim,2);
  // The bow sits under the smile and follows the chest tilt.
  s+=path('M118 112L97 106Q91 106 94 114L95 127Q97 131 103 127L119 119L134 122Q141 123 140 116L138 104Q137 100 132 104Z',hat,hatBorder,2);
  s+=rect(114,110,10,12,4,band,hatBorder,1.5);
  s+=starWand();
 }else if(look==='summer'){
  // Bucket hat on the tilted crown, woven band and a non-alcoholic lemon drink.
  const teal='#287A77';
  s+=path('M62 44Q58 20 74 13Q111 1 148 15L161 34L153 41Q106 29 62 50Z',cream,ink,2.7);
  s+=path('M62 37Q105 23 158 31L161 41Q105 36 61 48Z',teal,ink,1.8);
  s+=path('M48 48Q98 29 163 35Q182 37 190 43Q189 49 172 50Q105 41 58 59Q43 61 48 48Z',cream,ink,2.7);
  s+=stroke('M66 51Q112 38 158 42',butter,3);
  let drink=path('M-14 -22H13L9 11Q0 15 -8 10Z',cream,ink,2.7);
  drink+=path('M-11 -12H11L8 9Q0 12 -7 8Z','#EDCF64')+stroke('M4 -17L9 -33L19 -34',teal,3.5);
  drink+=ellipse(-9,-20,8,8,butter)+stroke('M-15 -20H-3M-9 -26V-14',cream,1.8);
  s+=held(drink);
 }else if(look==='patrias'){
  // Chupalla sits on crown; the small pañuelo is tied above the ribbon.
  const straw='#DABD78',red='#B83843',blue='#214D91';
  s+=path('M76 36L77 15Q102 8 136 11L146 30Q111 28 76 36Z',straw,ink,2.7);
  s+=path('M76 27Q109 19 140 23L146 30Q108 30 76 36Z',red,ink,1.5);
  s+=path('M39 46Q78 29 143 28Q179 28 194 36Q197 41 180 45Q111 38 57 56Q42 58 37 53Z',straw,ink,2.7);
  s+=stroke('M52 49Q112 31 174 37',cream,2.6);
  s+=path('M43 108Q88 123 127 112Q151 108 172 98L177 110Q146 126 121 131Q78 140 45 122Z',red,cream,2.6);
  s+=path('M65 126Q76 125 81 130L64 150L48 144L52 134Z',red,cream,2.3);
  // Chilean flag: white/red bands and blue canton, held by its pole.
  let flag=stroke('M-7 13L-7 -34',ink,7)+stroke('M-7 13L-7 -34',cream,3);
  flag+=rect(-5,-35,27,19,1.5,cream,ink,1.8)+rect(-4,-25,25,8,0,red)+rect(-4,-34,10,9,0,blue);
  flag+=path('M1 -33L2 -30H5L2.6 -28L3.5 -25.8L1 -27.3L-1.5 -25.8L-.6 -28L-3 -30H0Z',cream);
  s+=held(flag);
 }else if(look==='halloween'){
  const aubergine='#4C365B',orange='#DE8739';
  // Pointed hat leans with the mascot, brim overlays crown.
  s+=path('M76 39Q101 22 112 3Q117 0 122 9L136 17L147 34Q109 30 76 39Z',aubergine,ink,2.7);
  s+=path('M79 29Q112 22 143 25L147 34Q109 31 76 39Z',orange,ink,1.8);
  s+=rect(114,25,9,9,2,cream,ink,1.8);
  s+=path('M50 48Q88 31 146 33Q181 32 186 39Q190 45 169 48Q110 42 61 59Q46 61 50 48Z',aubergine,cream,2.2);
  // Tiny pumpkin lantern sits in the same hand frame.
  let pumpkin=path('M-4 -26Q-6 -34 0 -34L4 -26Z','#346A4B',ink,2)+path('M-14 -23Q-6 -31 0 -23Q9 -29 15 -20Q23 -14 17 2Q11 11 1 8Q-10 12 -18 1Q-23 -10 -14 -23Z',orange,ink,2.6);
  pumpkin+=path('M-12 -13L-5 -18L-3 -9ZM4 -9L6 -18L13 -13ZM-9 -1L-4 3L7 3L12 -1Z',ink);
  s+=held(pumpkin);
 }else if(look==='constant'){
  // Ribbon follows the chest; medallion rests on lower ribbon, not the face.
  const bronze='#AD7842';
  s+=stroke('M76 113Q107 144 142 174M174 106Q163 142 142 174',ink,9);
  s+=stroke('M76 113Q107 144 142 174M174 106Q163 142 142 174',butter,5);
  s+=ellipse(142,175,16,16,ink)+ellipse(142,175,12,12,bronze)+star(142,175,8,cream);
  // Wristband follows the raised hand.
  s+=group(hand.x,hand.y,path('M-23 3L-16 0L-9 10L-16 16Z',butter,ink,2)+stroke('M-19 4L-13 12',cream,2));
 }else if(look==='traveler'){
  // Straps connect the bag behind the body; a compass is held, not floating.
  const strap='M59 114Q102 129 116 164';
  s+=stroke(strap,ink,8)+stroke(strap,butter,4);
  s+=rect(91,142,12,10,3,cream,ink,2);
  let compass=ellipse(-5,-16,17,17,ink)+ellipse(-5,-16,13,13,cream);
  compass+=path('M-5 -27L0 -13L-5 -15L-10 -8Z','#AD7842',ink,1.8)+stroke('M-5 -32V-28M-5 -4V0',ink,2.5);
  s+=held(compass);
 }else if(look==='champion'){
  // Cape clasps sit above the S, shield sits in the existing grip.
  s+=stroke('M60 109Q105 121 151 110',ink,7)+stroke('M60 109Q105 121 151 110',butter,3);
  s+=ellipse(62,111,7,7,ink)+ellipse(62,111,4,4,butter);
  s+=ellipse(151,110,7,7,ink)+ellipse(151,110,4,4,butter);
  let shield=path('M-17 -29Q0 -36 17 -29L14 -8Q10 4 0 12Q-10 4 -14 -8Z',frame,butter,3.3);
  shield+=stroke('M-8 -11L-2 -5L8 -17',butter,4.5);
  s+=held(shield);
 }else if(look==='explorer'){
  // Lens ring attaches to a handle in the mitten instead of floating beside it.
  let lens=stroke('M-3 -10L4 7',ink,9)+stroke('M-3 -10L4 7',butter,4.5);
  lens+=ellipse(-9,-23,17,17,ink)+ellipse(-9,-23,13,13,bg)+stroke('M-18 -24Q-16 -32 -9 -32',face===bg?butter:top,3);
  s+=held(lens);
 }else if(look==='planner'){
  // The clipboard is sized and angled for the same holding pose.
  let board=rect(-23,-27,42,45,6,cream,ink,3)+rect(-10,-31,17,8,3,butter,ink,2);
  board+=stroke('M-16 -14l4 4 7-8M-16 0l4 4 7-8M1 -14h10M1 0h10',ink,3);
  s+=held(board);
 }else if(look==='valentine'){
  // Headband with two springy hearts; a sealed letter in the hand.
  const love='#E8315B',deep='#7E1431',heartAt=(x,y,k,r)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+k+')">'+path('M0 16C-22 2 -18 -14 -9 -14C-3 -14 0 -10 0 -7C0 -10 3 -14 9 -14C18 -14 22 2 0 16Z',love,deep,2.6)+stroke('M-9 -7Q-6 -10 -3 -7','#FFC2CF',2.4)+'</g>';
  s+=stroke('M54 56C76 24 124 12 168 32',deep,10)+stroke('M54 56C76 24 124 12 168 32',love,5.5);
  s+=stroke('M86 28Q78 18 82 6M136 18Q140 8 150 2',deep,3.6)+heartAt(80,-2,.95,-14)+heartAt(154,-4,.95,16);
  s+=held(path('M-24 -28H16V0H-24Z','#FFF9F0',deep,2.6)+stroke('M-24 -28L-4 -11L16 -28',deep,2.4)+heartAt(-4,-12,.5,0));
 }else if(look==='school'){
  // Backpack straps, a mortarboard-free school cap and a big pencil.
  const blue='#3F78C5',red='#E5484D';
  s+=path('M60 48C62 22 92 8 122 9C146 10 162 20 166 35C130 26 94 30 60 48Z',red,ink,2.8)+stroke('M112 9Q108 19 110 30',ink,2)+ellipse(114,8,5,4,butter);
  s+=path('M140 27C162 24 184 28 196 38Q198 45 188 46C172 42 158 40 142 40Z',red,ink,2.6)+stroke('M150 34Q170 33 186 39','#FFB3B5',2.2);
  s+=stroke('M62 112Q58 142 60 172M150 106Q160 128 158 158',ink,11)+stroke('M62 112Q58 142 60 172M150 106Q160 128 158 158',blue,6.5)+rect(53,138,15,11,2,butter,ink,2)+rect(151,128,15,11,2,butter,ink,2);
  s+=held('<g transform="rotate(18)">'+path('M-9 -46H7V8H-9Z','#FFC933',ink,2.6)+path('M-9 -46L-1 -62L7 -46Z','#F6DDB4',ink,2.4)+path('M-4 -56L-1 -62L2 -56Z',ink)+stroke('M-1 -44V4','#D99A00',2)+'</g>');
 }else if(look==='easter'){
  // Bunny ears on a band and a basket of painted eggs.
  const fur='#FFFFFF',pink='#F7B5CB',edge='#6A5877';
  s+=path('M82 34C64 6 62 -20 74 -22C88 -22 98 6 100 28Z',fur,edge,2.8)+path('M85 22C76 4 73 -10 77 -13C84 -11 91 8 93 22Z',pink);
  s+=path('M128 22C130 -4 144 -26 155 -22C165 -16 156 10 146 26Z',fur,edge,2.8)+path('M136 14C138 -2 147 -15 151 -12C155 -8 149 6 143 16Z',pink);
  s+=stroke('M54 54C78 26 124 14 166 32',edge,9)+stroke('M54 54C78 26 124 14 166 32','#BFA3E8',5);
  s+=held(stroke('M-22 -10Q-3 -46 17 -10',edge,6)+stroke('M-22 -10Q-3 -46 17 -10','#C98B4B',3)+ellipse(-12,-14,7,9,'#BFA3E8')+ellipse(-1,-17,7,9,'#FFD66B')+ellipse(10,-14,7,9,'#7CC6A2')+path('M-25 -10H20L14 10Q-3 16 -19 10Z','#DDA45F',edge,2.6)+stroke('M-22 -2H17M-12 -8L-9 11M2 -8L1 12','#A9713B',1.8));
 }else if(look==='mother'){
  // Flower crown and a bouquet.
  const petal=(x,y,c,m,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+[0,1,2,3,4].map(i=>ellipse(Math.round(8*Math.cos(i*1.257)*10)/10,Math.round(8*Math.sin(i*1.257)*10)/10,6.6,6.6,c)).join('')+ellipse(0,0,4.6,4.6,m)+'</g>';
  s+=stroke('M52 58C76 28 124 16 170 34','#2F5A36',7)+stroke('M52 58C76 28 124 16 170 34','#6FA66B',3.4);
  s+=petal(61,46,'#F2A0B4','#FFD66B')+petal(83,30,'#FFFFFF','#E9B63A')+petal(109,20,'#D9506F','#FFD66B',1.15)+petal(136,19,'#FFFFFF','#E9B63A')+petal(160,28,'#9AA2E6','#FFD66B');
  s+=held(stroke('M-14 -16L-3 8M-2 -22L-3 8M12 -16L-2 8','#3E7A47',3)+petal(-16,-22,'#D9506F','#FFD66B',.95)+petal(1,-31,'#FFFFFF','#E9B63A',.95)+petal(16,-21,'#9AA2E6','#FFD66B',.95)+path('M-15 -8L-3 14L11 -8Q-2 0 -15 -8Z','#FBE3EF','#932A48',2.4)+stroke('M-9 3Q-3 6 4 3','#932A48',3));
 }else if(look==='father'){
  // Workshop helmet, tie and wrench.
  const steel='#C9DCEB',yellow='#FFC02E',edge='#0B2A47';
  s+=path('M62 46C62 16 92 4 118 5C146 5 164 18 166 36C132 26 96 30 62 46Z',yellow,edge,2.8)+stroke('M98 8Q93 20 95 33M134 7Q138 17 137 28',edge,2.2)+stroke('M78 28Q84 18 92 14','#FFE9A8',3);
  s+=path('M48 54C84 30 132 24 180 38Q188 43 180 48C136 38 92 44 56 64Q46 62 48 54Z',yellow,edge,2.8);
  s+=path('M112 108H132L128 118L138 160L126 174L112 162L117 118Z','#C62631',edge,2.6)+stroke('M117 130L131 124M115 146L135 138',cream,3);
  s+=held('<g transform="rotate(14)">'+path('M-7 10V-24Q-17 -30 -15 -42Q-13 -49 -8 -51V-39L-2 -35L5 -39V-51Q11 -47 12 -41Q13 -30 4 -24V10Z',steel,edge,2.6)+'</g>');
 }else if(look==='winter'){
  // Knit hat with a pom-pom, scarf and hot chocolate.
  const wool='#A3263B',snow='#FFFFFF',edge='#12304A',sky='#8CC1E6';
  s+=path('M58 48C56 16 88 2 116 3C146 4 164 18 166 34C130 24 92 28 58 48Z',wool,edge,2.8)+stroke('M70 30L80 21L90 25L100 16L110 21L121 13L131 19L142 13L152 22',snow,3)+ellipse(112,-3,13,13,edge)+ellipse(112,-3,10.5,10.5,snow);
  s+=path('M50 48C88 24 130 20 168 33Q176 38 172 45Q168 49 162 47C124 36 86 42 58 61Q50 63 47 57Q46 51 50 48Z',snow,edge,2.6);
  s+=path('M42 106C82 122 136 118 176 96L181 110C146 132 86 138 42 122Z',wool,edge,2.6)+path('M62 124L84 128L78 172L56 168Z',wool,edge,2.6)+stroke('M60 142L81 146M58 156L79 160',sky,3.4)+stroke('M92 125L94 133M118 122L121 131M146 113L150 122',sky,3.4);
  s+=held(path('M-18 -22H10V2Q8 10 -4 10Q-16 10 -18 2Z','#2F7A5B',edge,2.6)+stroke('M10 -17Q20 -17 18 -8Q17 -1 10 -2',edge,3.4)+path('M-17 -22Q-12 -30 -6 -24Q-1 -32 9 -22Z',snow,edge,2)+stroke('M-10 -34Q-14 -40 -9 -45M2 -34Q-2 -40 3 -45',snow,3));
 }else if(look==='kids'){
  // Folded paper hat and a giant crayon.
  const sheet='#FFFFFF',blue='#2374C6',edge='#2B2740';
  s+=path('M50 56L108 -14L172 36C130 24 88 32 50 56Z',sheet,edge,2.8)+stroke('M108 -14L112 28',edge,1.8)+path('M42 60C84 30 134 22 182 36L180 48C134 36 90 44 48 72Z',sheet,edge,2.8);
  s+=star(98,18,10,'#F2A900')+ellipse(128,18,5,5,'#E5383B')+stroke('M66 52Q76 45 88 43',blue,3.4)+stroke('M140 33Q152 33 162 36','#2B9348',3.4);
  s+=held('<g transform="rotate(14)">'+path('M-12 -42H9V10H-12Z','#E5383B',edge,2.6)+path('M-10 -42L-5 -57H2L6 -42Z','#C22428',edge,2.4)+stroke('M-12 -33H9M-12 2H9',edge,3)+stroke('M-7 -14Q-2 -22 3 -14T4 -8',cream,3)+'</g>');
 }else if(look==='retro'){
  // Stepped arcade shades, antennae and a game controller.
  const black='#0D0D22',cyan='#4DE3FF',pinkish='#FF5FA2';
  s+=stroke('M88 24L78 2M136 14L146 -8',black,7)+stroke('M88 24L78 2M136 14L146 -8',cyan,3.5)+rect(69,-9,16,16,0,pinkish,black,2.6)+rect(139,-19,16,16,0,'#FFD83D',black,2.6);
  s+=path('M94 46H132V38H176V50H172V68H166V75H146V68H140V56H134V74H128V84H106V77H100V60H94Z',black,cyan,2.6)+path('M106 54H114V62H106ZM146 46H154V54H146Z',cyan)+path('M116 64H122V71H116ZM156 56H162V63H156Z',pinkish);
  s+=held(path('M-28 -24H22V2H12L6 -5H-12L-18 2H-28Z','#C9C9EC',black,2.8)+path('M-20 -19H-15V-14H-10V-9H-15V-4H-20V-9H-25V-14H-20Z',black)+ellipse(8,-10,4,4,pinkish)+ellipse(16,-16,4,4,'#3DE08A'));
 }else if(look==='star'){
  // A sewn badge sits on the lower ribbon; its companion wand is held.
  s+=ellipse(73,187,13,13,ink)+ellipse(73,187,10.5,10.5,bg)+star(73,187,8,butter);
  s+=starWand();
 }
 return s+'</svg>';
}
module.exports={svg};
