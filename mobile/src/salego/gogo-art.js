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
 // All automatically included theme accessories are optional via "classic".
 if(look==='light'){
  s+=path('M63 44Q70 15 104 12Q139 7 153 28L146 38Q104 29 65 57Z','#36363B',face,2);
  s+=stroke('M78 34Q110 17 144 31',face,3)+stroke('M145 32Q163 32 167 40Q155 48 133 43',top,5);
  s+=stroke('M186 99L68 187',top,4)+stroke('M186 99L68 187',bottom,2);
  s+=rect(47,167,44,30,9,bottom,top,3)+ellipse(69,179,4,4,face);
  s+=path('M204 64h26l-4 29h-18Z',face,top,2)+rect(202,60,30,6,3,top)+rect(207,72,21,10,1,bottom);
 }else if(look==='dark'){
  s+=stroke('M48 89Q36 24 92 16Q153 8 183 41','#E9BD70',7);
  s+=rect(38,73,20,45,8,'#36363B','#E9BD70',3)+rect(43,80,11,32,4,bg);
  s+=rect(174,45,16,33,6,'#36363B','#E9BD70',3);
  s+=ellipse(99,26,12,9,bg)+ellipse(126,22,12,9,bg)+stroke('M109 24l6-1','#E9BD70',3);
  s+=star(221,36,10,'#E9BD70');
 }else if(look==='christmas'){
  s+=path('M39 57Q25 24 52 14Q70 5 90 22Q121 1 151 26L159 40C111 36 75 39 53 66Z',bottom,face,2);
  s+=ellipse(39,43,13,13,face);
  s+=stroke('M54 57Q98 26 153 38',face,11);
  s+=path('M51 125Q59 134 77 137L53 146L44 183L28 176L38 142Z',face,top,2);
  s+=stroke('M33 170L47 177',gold,5)+rect(193,70,39,32,4,face,top,2);
  s+=rect(209,70,7,32,0,gold)+rect(191,68,43,8,2,bottom)+stroke('M213 68Q197 47 202 59Q205 68 213 68Q230 49 226 61Q222 68 213 68',gold,4);
 }else if(look==='new-year'){
  s+=path('M67 32L56 8L99 3L112 32Z',bg,gold,3)+path('M64 20l44-6 4 10-44 7Z',top)+ellipse(91,34,33,7,bg)+stroke('M60 36Q90 42 122 34',gold,3);
  s+=path('M75 124Q58 106 53 114L56 135Q65 136 77 127Q91 139 98 131L99 110Q92 109 79 124Z',bg)+ellipse(77,124,5,5,top);
  s+=stroke('M220 78l-2-32',gold,6)+star(218,41,14,top);
 }else if(look==='explorer'){
  s+=stroke('M210 79l12-14',face,7)+ellipse(205,49,20,20,face)+ellipse(205,49,15,15,bg)+stroke('M196 49q4-7 10-6',top,3);
 }else if(look==='planner'){
  s+=rect(185,69,43,53,5,face,top,2)+rect(197,64,18,9,3,bottom,top,2)+stroke('M193 85l4 4 7-8M193 99l4 4 7-8M209 86h11M209 100h11',top,3);
 }else if(look==='star'){
  s+=star(214,47,19,bottom)+stroke('M214 66v23',face,5)+star(29,57,10,bottom);
 }
 return s+'</svg>';
}
module.exports={svg};
