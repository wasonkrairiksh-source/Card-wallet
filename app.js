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
