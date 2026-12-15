/* Campaign windows use calendar dates in Santiago. */
(function(root){
'use strict';
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'});
function today(now=new Date()){
 const p=Object.fromEntries(formatter.formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
function valid(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const d=new Date(s+'T00:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
}
function classify(o,day){
 if(!valid(day)||!o||!valid(o.start)||!valid(o.end)||o.start>o.end||o.conflict===true||o.status==='contradictory'||o.status==='pending')return 'quarantine';
 if(day>o.end)return 'expired';
 if(o.commercial_start===null&&(!valid(o.checked)||o.start!==o.checked||!Array.isArray(o.dates)||
    !o.dates.length||Date.parse(day)-Date.parse(o.checked)>7*86400000))return 'quarantine';
 if(day<o.start)return 'future';
 return (Date.parse(o.end)-Date.parse(day))/86400000<=7?'expiring':'active';
}
function inWindow(o,day){
 const state=classify(o,day);
 return state==='active'||state==='expiring';
}
const api=Object.freeze({today,valid,classify,inWindow});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.lifecycle696=api;
})(globalThis);
