import {storage} from './storage.js';
import {I} from './i18n.js';
const CATS=['dining','grocery','fuel','online','travel','overseas','shopping','other'];
let lang=localStorage.getItem('lang')||'th',tab='cards',D={cards:[],statements:[]},edit=null,pickState={cat:'dining',amt:1000},yr=new Date().getFullYear();
const t=k=>I[lang][k]||k,$=s=>document.querySelector(s),uid=()=>Math.random().toString(36).slice(2,9);
const fmt=n=>Number(n).toLocaleString(lang==='th'?'th-TH':'en-US',{maximumFractionDigits:2});
const curMonth=()=>new Date().toISOString().slice(0,7);
const save=()=>storage.save(D);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function render(){
 document.documentElement.lang=lang;$('#title').textContent='💳 '+t('app');$('#lang').textContent=lang==='th'?'EN':'TH';
 const tabs=[['cards','💳'],['pick','🎯'],['stmt','🧾'],['year','📊']];
 $('#nav').innerHTML=tabs.map(([k,i])=>`<button class="${tab===k?'on':''}" data-t="${k}"><span>${i}</span>${t(k==='stmt'?'stmt':k)}</button>`).join('');
 $('#app').innerHTML={cards:vCards,pick:vPick,stmt:vStmt,year:vYear}[tab]();
 bind();
}
function vCards(){
 if(edit)return vEdit();
 return `<button class="btn" id="add">${t('addCard')}</button><div style="height:12px"></div>`+D.cards.map(c=>`<div class="cc" style="background:${c.color}"><div class="row" style="align-items:start"><div><h3>${esc(c.name)}</h3><small>${esc(c.issuer)}</small></div><button class="btn s" data-edit="${c.id}" style="flex:none">${t('edit')}</button></div>`+
 c.benefits.map(b=>`<div class="ben"><span>${t(b.category)}</span><span>${b.rate}% ${b.type==='points'?t('pts'):t('cash')}${b.cap?' · max '+fmt(b.cap):''}</span></div>`).join('')+`</div>`).join('')+
 `<div class="row"><button class="btn s" id="exp">${t('export')}</button><button class="btn s" id="imp">${t('import')}</button>${storage.mode==='cloud'?`<button class="btn s d" id="out">${t('logout')}</button>`:''}</div>`;
}
function vEdit(){
 const c=edit;
 return `<div class="card"><label>${t('name')}</label><input id="f-name" value="${esc(c.name)}"><label>${t('issuer')}</label><input id="f-issuer" value="${esc(c.issuer)}"><label>${t('color')}</label><input type="color" id="f-color" value="${c.color}">
 <h4>${t('benefits')}</h4>`+c.benefits.map((b,i)=>`<div class="card" style="background:#f7f8fd"><div class="row"><select data-b="${i}" data-k="category">${CATS.map(k=>`<option value="${k}" ${b.category===k?'selected':''}>${t(k)}</option>`).join('')}</select><select data-b="${i}" data-k="type"><option value="cashback" ${b.type==='cashback'?'selected':''}>${t('cash')}</option><option value="points" ${b.type==='points'?'selected':''}>${t('pts')}</option></select></div>
 <div class="row"><div><label>${t('rate')}</label><input type="number" step="0.1" data-b="${i}" data-k="rate" value="${b.rate}"></div><div><label>${t('cap')}</label><input type="number" data-b="${i}" data-k="cap" value="${b.cap}"></div></div><button class="btn s d" data-rb="${i}" style="margin-top:8px">${t('del')}</button></div>`).join('')+
 `<button class="btn s" id="addb">${t('addBen')}</button><button class="btn" id="saveCard">${t('save')}</button><div class="row"><button class="btn s" id="cancel" style="margin-top:10px">${t('cancel')}</button>${D.cards.some(x=>x.id===c.id)?`<button class="btn s d" id="delCard" style="margin-top:10px">${t('del')}</button>`:''}</div></div>`;
}
function recommend(cat,amt){
 const m=curMonth();
 return D.cards.map(c=>{
  const b=c.benefits.find(x=>x.category===cat),g=c.benefits.find(x=>x.category==='other'),use=b||g;
  if(!use)return{c,reward:0,note:t('noben')};
  let r=amt*use.rate/100,left=null;
  if(use.cap>0){const s=D.statements.find(x=>x.cardId===c.id&&x.month===m);left=Math.max(0,use.cap-(s?.earned||0));r=Math.min(r,left);}
  return{c,reward:r,left,use,note:b?'':t('noben')};
 }).sort((a,b)=>b.reward-a.reward);
}
function vPick(){
 if(!D.cards.length)return `<div class="card">${t('nocard')}</div>`;
 return `<div class="card"><label>${t('cat')}</label><select id="p-cat">${CATS.map(k=>`<option value="${k}" ${pickState.cat===k?'selected':''}>${t(k)}</option>`).join('')}</select><label>${t('amt')}</label><input id="p-amt" type="number" inputmode="decimal" value="${pickState.amt}"></div><div id="pres">${pickRes()}</div>`;
}
function pickRes(){
 const res=recommend(pickState.cat,+pickState.amt||0);
 return res.map((r,i)=>`<div class="card rank ${i===0?'best':''}"><div class="no">${i+1}</div><div style="flex:1"><b>${esc(r.c.name)}</b>${i===0?` <span class="m">⭐ ${t('best')}</span>`:''}<div class="m">${r.use?r.use.rate+'% '+(r.use.type==='points'?t('pts'):t('cash')):''}${r.left!=null?' · '+t('capLeft')+' '+fmt(r.left):''}</div>${r.note?`<div class="m">${r.note}</div>`:''}</div><div class="${i===0?'big':''}" style="text-align:right">${fmt(r.reward)}<div class="m">${t('reward')}</div></div></div>`).join('');
}
let sm=curMonth(),sc='';
function vStmt(){
 if(!D.cards.length)return `<div class="card">${t('nocard')}</div>`;
 if(!sc||!D.cards.some(c=>c.id===sc))sc=D.cards[0].id;
 const rows=[...D.statements].sort((a,b)=>b.month.localeCompare(a.month)).slice(0,24);
 const ex=D.statements.find(x=>x.cardId===sc&&x.month===sm);
 return `<div class="card"><label>${t('month')}</label><input type="month" id="s-m" value="${sm}"><label>${t('card')}</label><select id="s-c">${D.cards.map(c=>`<option value="${c.id}" ${c.id===sc?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
 <label>${t('spent')}</label><input id="s-a" type="number" inputmode="decimal" value="${ex?.amount??''}"><label>${t('earned')}</label><input id="s-e" type="number" inputmode="decimal" value="${ex?.earned??''}"><button class="btn" id="saveS">${t('save')}</button></div>
 ${rows.length?`<h4>${t('hist')}</h4>`:''}<div class="card" ${rows.length?'':'hidden'}><table>`+rows.map(s=>{const c=D.cards.find(x=>x.id===s.cardId);return `<tr><td>${s.month}</td><td>${esc(c?.name||'?')}</td><td>${fmt(s.amount)}</td><td><a href="#" data-ds="${s.id}">✕</a></td></tr>`}).join('')+`</table></div>`;
}
function vYear(){
 const ys=[...new Set(D.statements.map(s=>+s.month.slice(0,4)).concat(new Date().getFullYear()))].sort();
 const list=D.statements.filter(s=>s.month.startsWith(yr));
 const total=list.reduce((a,s)=>a+s.amount,0),mon=Array.from({length:12},(_,i)=>list.filter(s=>+s.month.slice(5)===i+1).reduce((a,s)=>a+s.amount,0)),mx=Math.max(...mon,1);
 return `<div class="card"><select id="y">${ys.map(y=>`<option ${y===yr?'selected':''}>${y}</option>`).join('')}</select><div class="m" style="margin-top:10px">${t('ytd')}</div><div class="big" style="color:var(--p)">฿ ${fmt(total)}</div></div>
 <div class="card"><table>`+mon.map((v,i)=>`<tr><td>${String(i+1).padStart(2,'0')}</td><td style="width:55%"><div class="bar"><i style="width:${v/mx*100}%"></i></div></td><td>${fmt(v)}</td></tr>`).join('')+`</table></div>
 <div class="card"><table>`+D.cards.map(c=>{const v=list.filter(s=>s.cardId===c.id).reduce((a,s)=>a+s.amount,0),e=list.filter(s=>s.cardId===c.id).reduce((a,s)=>a+(s.earned||0),0);return `<tr><td><span style="color:${c.color}">●</span> ${esc(c.name)}</td><td>${fmt(v)}</td><td class="m">+${fmt(e)}</td></tr>`}).join('')+`</table></div>`;
}
function bind(){
 $('#nav').onclick=e=>{const b=e.target.closest('button');if(b){tab=b.dataset.t;edit=null;render()}};
 const on=(s,f)=>{const el=$(s);if(el)el.onclick=f};
 on('#add',()=>{edit={id:uid(),name:'',issuer:'',color:'#4f46e5',benefits:[{category:'other',type:'cashback',rate:1,cap:0}]};render()});
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{edit=JSON.parse(JSON.stringify(D.cards.find(c=>c.id===b.dataset.edit)));render()});
 if(edit&&tab==='cards'){
  const sync=()=>{edit.name=$('#f-name').value;edit.issuer=$('#f-issuer').value;edit.color=$('#f-color').value};
  document.querySelectorAll('[data-b]').forEach(el=>el.onchange=()=>{const b=edit.benefits[el.dataset.b],k=el.dataset.k;b[k]=['rate','cap'].includes(k)?+el.value:el.value;sync()});
  document.querySelectorAll('[data-rb]').forEach(b=>b.onclick=()=>{sync();edit.benefits.splice(b.dataset.rb,1);render()});
  on('#addb',()=>{sync();edit.benefits.push({category:'dining',type:'cashback',rate:1,cap:0});render()});
  on('#cancel',()=>{edit=null;render()});
  on('#delCard',async()=>{if(confirm(t('confirm'))){D.cards=D.cards.filter(c=>c.id!==edit.id);D.statements=D.statements.filter(s=>s.cardId!==edit.id);await save();edit=null;render()}});
  on('#saveCard',async()=>{sync();if(!edit.name.trim())return;const i=D.cards.findIndex(c=>c.id===edit.id);i<0?D.cards.push(edit):D.cards[i]=edit;await save();edit=null;render()});
 }
 on('#out',async()=>{await storage.signOut();boot()});
 on('#exp',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}));a.download='card-wallet.json';a.click()});
 on('#imp',()=>{const i=document.createElement('input');i.type='file';i.onchange=async()=>{D=JSON.parse(await i.files[0].text());await save();render()};i.click()});
 const pc=$('#p-cat');if(pc){pc.onchange=()=>{pickState.cat=pc.value;render()};$('#p-amt').oninput=e=>{pickState.amt=e.target.value;$('#pres').innerHTML=pickRes()}}
 const sM=$('#s-m');if(sM){sM.onchange=()=>{sm=sM.value;render()};$('#s-c').onchange=e=>{sc=e.target.value;render()};
  on('#saveS',async()=>{const a=$('#s-a').value;if(a==='')return;D.statements=D.statements.filter(x=>!(x.cardId===sc&&x.month===sm));D.statements.push({id:uid(),cardId:sc,month:sm,amount:+a,earned:+$('#s-e').value||0});await save();render()});
  document.querySelectorAll('[data-ds]').forEach(a=>a.onclick=async e=>{e.preventDefault();D.statements=D.statements.filter(s=>s.id!==a.dataset.ds);await save();render()})}
 const y=$('#y');if(y)y.onchange=()=>{yr=y.value;render()};
}
$('#lang').onclick=()=>{lang=lang==='th'?'en':'th';localStorage.setItem('lang',lang);render()};
async function boot(){
 if(!(await storage.init())){
  $('#nav').innerHTML='';
  $('#app').innerHTML=`<div class="card" style="text-align:center;margin-top:40px"><h2>💳 ${t('app')}</h2><button class="btn" id="login">${t('login')}</button></div>`;
  $('#login').onclick=async()=>{try{await storage.signIn();boot()}catch(e){alert(e.message)}};
  return;
 }
 D=await storage.load();render();
}
boot();
