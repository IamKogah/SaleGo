'use strict';

// Original vector illustration based on the founder-approved Gogo 2.5 (B).
// Single geometry, dynamic theme tokens, fixed SVG shapes, no remote assets.
function svg(p,outfit='theme',mood='wave',blink=false){
 const hex=(s,f)=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)?s:f;
 const top=hex(p?.logo?.foreground,'#171719'),bottom=hex(p?.logo?.ribbon,'#E9BD70');
 const bg=hex(p?.bg,'#FAF6EE'),face=p?.dark?bg:'#FAF6EE';
 const gold=hex(p?.season?.colors?.[2],'#E9BD70');
 const theme=p?.season?.motif==='ornaments'?'christmas':p?.season?.motif==='sparkles'?'new-year':p?.dark?'dark':'light';
 const look=outfit==='theme'?theme:outfit;
 const smile=theme==='christmas'?gold:theme==='new-year'?bg:bottom;
 const path=(d,fill,stroke='none',w=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
 const rect=(x,y,w,h,rx,fill,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const ellipse=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
 const stroke=(d,c,w=4)=>path(d,'none',c,w);
 const star=(x,y,r,c)=>path('M'+x+' '+(y-r)+' Q'+(x+3)+' '+(y-3)+' '+(x+r)+' '+y+' Q'+(x+3)+' '+(y+3)+' '+x+' '+(y+r)+' Q'+(x-3)+' '+(y+3)+' '+(x-r)+' '+y+' Q'+(x-3)+' '+(y-3)+' '+x+' '+(y-r)+'Z',c);
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 270">';
 // Limbs and small sneakers. The two-tone bean always has the same silhouette.
 s+=path('M78 190h23v35H78zM137 190h23v35h-23z',top);
 s+=path('M100 221Q108 238 104 246Q84 253 55 247Q49 243 53 234Q58 224 77 222Z',top,face,2);
 s+=path('M160 221Q177 225 182 234Q188 244 180 248Q153 253 132 246Q130 238 138 221Z',top,face,2);
 s+=stroke('M58 241Q81 246 99 240M137 240Q161 246 179 241',face,6);
 s+=stroke('M77 231l14 2M150 230l12 2',face,3);
 // Arms behind the torso, round integrated mitten hands.
 s+=path('M66 116Q35 113 23 139Q17 157 36 168Q55 173 65 155Q67 143 79 143Z',top);
 s+=path(mood==='celebrate'?'M157 117Q180 89 194 49Q201 31 216 40Q232 48 221 67Q211 103 181 132Z':'M157 122Q189 97 199 76Q204 60 217 62Q236 66 230 83Q213 119 180 147Z',top);
 // Upper ribbon curves into the S stripe; lower section completes the rounded form.
 s+=path('M45 123C28 105 40 67 66 48C94 26 133 18 159 26C190 36 197 60 189 85C180 114 150 125 122 132C105 137 106 143 120 149C135 155 138 163 122 172C103 182 64 177 46 158C38 150 38 135 45 123Z',top);
 s+=path('M51 155C71 174 100 178 119 170C135 163 133 157 119 151C103 143 103 136 123 130C151 121 171 114 184 98C211 111 219 138 208 166C194 200 160 215 119 218C76 224 43 207 35 184C32 174 40 162 51 155Z',bottom);
 s+=stroke('M45 154C66 177 99 179 119 170C135 163 133 157 119 151C103 143 103 136 123 130C150 121 171 112 184 98',face,7);
 s+=ellipse(39,149,20,22,top);
 s+=stroke('M29 132Q41 128 49 136',face,3);
 // Eyes, brows and mouth change with context, without changing branding.
 if(blink){
  s+=stroke('M109 65Q117 70 125 65M145 57Q153 62 161 57',face,4);
 }else if(mood==='celebrate'){
  s+=stroke('M110 62Q119 48 128 61M148 53Q158 39 166 52',face,6);
 }else{
  s+=ellipse(117,65,mood==='discover'?13:11,mood==='discover'?18:16,face)+ellipse(153,57,mood==='discover'?13:11,mood==='discover'?18:16,face);
  s+=ellipse(mood==='think'?113:121,66,5,10,top)+ellipse(mood==='think'?149:157,58,5,10,top);
  s+=stroke('M107 44Q117 37 125 42M143 35Q153 30 161 34',face,4);
 }
 s+=mood==='think'?stroke('M130 97Q139 92 145 96',smile,5):path('M120 90Q136 98 151 85Q156 86 153 93Q145 108 132 103Q123 101 120 90Z',smile);
 // Garments follow the existing tilted crown/torso; lenses are transparent so
 // facial expressions remain visible. All carried props share the moving wrist.
 // The local mitten layer in front of each prop makes the grip read naturally.
 const frame='#36363B',cream='#FAF6EE',butter='#E9BD70',ink='#171719';
 const hand=mood==='celebrate'?{x:209,y:49}:{x:214,y:76};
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
  // Santa hat bends with the crown and terminates in its attached pom-pom.
  s+=path('M54 52C47 48 39 40 34 32Q29 24 37 17Q51 5 70 13C97 0 140 4 160 22Q170 32 166 39C129 25 85 29 54 52Z',bottom,top,2.5);
  s+=stroke('M59 39C84 18 121 13 150 25',cream,2.5);
  s+=path('M53 48C87 24 130 21 164 34Q171 38 167 44Q165 48 160 47C123 36 85 40 58 60Q51 63 47 56Q45 51 53 48Z',cream,top,2.1);
  s+=ellipse(35,30,12,12,cream)+stroke('M30 24Q34 21 39 24',top,1.7);
  // Scarf wraps the upper torso above the two-tone stripe, knots to one
  // side and folds over its own tail without obscuring the mouth.
  s+=path('M42 105C73 118 101 120 127 113Q156 107 178 95L181 109Q157 123 130 129Q84 141 42 120Z',cream,top,2.4);
  s+=stroke('M49 112Q94 130 143 116Q160 111 174 103',bottom,3);
  s+=path('M63 124Q75 124 82 133L70 158L58 176L42 170Q52 149 60 134Z',cream,top,2.5);
  s+=path('M55 153L72 158L69 165L52 160Z',bottom);
  s+=stroke('M44 169L42 176M51 171L49 178M59 173L58 179',gold,2.4);
  s+=path('M57 119Q69 113 80 121L82 129Q70 140 56 131Z',cream,top,2);
  // Gift rests in the same mitten during a normal pose and celebration.
  let gift=rect(-18,-20,35,30,5,cream,top,2.6)+rect(-3,-20,7,30,0,bottom)+rect(-20,-23,39,8,2,bottom,top,1.8);
  gift+=stroke('M0 -23C-15 -25 -15 -37 -8 -34Q-2 -32 0 -23C6 -34 15 -36 13 -29Q10 -24 0 -23',gold,4);
  s+=held(gift);
 }else if(look==='new-year'){
  // Top hat's brim follows and overlaps the actual crown (no floating hat).
  s+=path('M74 33L70 9Q103 2 137 6L141 29Z',bg,top,2.8);
  s+=path('M72 24Q106 18 140 19L141 29Q106 29 74 34Z',bottom,top,1.6);
  s+=path('M59 35C84 26 119 23 148 27Q158 29 157 34Q155 40 141 40Q99 35 65 45Q57 46 54 42Q52 38 59 35Z',bg,top,2.8);
  s+=stroke('M83 9Q104 5 119 8',cream,2.3)+stroke('M70 37Q95 29 118 31',gold,2);
  // The bow sits under the smile and follows the chest tilt.
  s+=path('M118 112L97 106Q91 106 94 114L95 127Q97 131 103 127L119 119L134 122Q141 123 140 116L138 104Q137 100 132 104Z',bg,top,2);
  s+=rect(114,110,10,12,4,bottom,top,1.5);
  s+=starWand();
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
 }else if(look==='star'){
  // A sewn badge sits on the lower ribbon; its companion wand is held.
  s+=ellipse(73,187,13,13,ink)+ellipse(73,187,10.5,10.5,bg)+star(73,187,8,butter);
  s+=starWand();
 }
 return s+'</svg>';
}
module.exports={svg};
