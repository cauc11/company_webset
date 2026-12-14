/* No submitted form or third-party SDK. Buyers can copy a product list for use outside the site. */
(()=>{
'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const locale=document.documentElement.lang.split('-')[0], tr=(zh,en,ru)=>({zh,en,ru})[locale]||en;
const products=new Map(window.OUKE_PRODUCTS.map(p=>[p.id,p]));
const params=new URLSearchParams(location.search),preview=params.get('preview')==='1';
const urlFor=page=>{
  const url=new URL(page,location.href);
  if(preview)url.searchParams.set('preview','1');
  return url.href;
};
const node=(tag,text,cls)=>{
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  if(cls)n.className=cls;
  return n;
};
const button=(text,action,cls)=>{
  const n=node('button',text,cls); n.type='button'; n.addEventListener('click',action); return n;
};
const unique=ids=>[...new Set(ids.filter(id=>products.has(id)))];
// Integration point for a future first-party analytics listener. Never attach form values.
function signal(action,ids=[]){
  document.dispatchEvent(new CustomEvent('ouke:activity',{detail:{action,locale,ids:ids.slice()}}));
}
const quote=tr('整理询价单','Prepare enquiry','Составить запрос');
function request(items){
  const lines=[tr('您好，请为下列产品报价。','Hello, please quote the following items.','Здравствуйте! Прошу рассчитать стоимость следующих позиций.')];
  for(const item of items){
    lines.push(item.id+' · '+item.name+' — '+tr('数量','Quantity','Количество')+' ____');
  }
  lines.push(tr('用途及规格','Application and specifications','Назначение и параметры')+' ____',
    tr('目的地','Destination','Место поставки')+' ____',
    tr('请告知价格、起订量、包装和交期。','Please advise price, minimum order, packing and lead time.','Укажите цену, минимальную партию, упаковку и сроки.'));
  return lines.join('\n');
}
function search(){
  const field=$('.search input'),result=$('.found'),filters=all('[data-uses]');
  const normalize=value=>value.toLowerCase().normalize('NFKC').replace(/ё/g,'е').replace(/(\d),(\d)/g,'$1.$2').replace(/[\s‐‑–-]/g,'');
  const cards=all('[data-item]').map(card=>{
    const id=card.dataset.item,p=products.get(id);
    return {card,id,text:normalize([card.textContent,...(p?.specs||[]).flatMap(([,l,v])=>[l,v])].join(' '))};
  });
  // Leave individual labels in place for a mix of photos and illustrations.
  const tabs=$('.collection .filters');
  const captions=cards.map(({card})=>card.querySelector('.image-caption'));
  const note=captions[0]?.textContent;
  if(tabs&&note&&captions.every(caption=>caption?.textContent===note)){
    tabs.append(node('small',note,'shared-note'));
    captions.forEach(caption=>caption.hidden=true);
  }
  let active;
  function refresh(){
    const term=normalize(field.value), ids=active?JSON.parse(active.dataset.uses):null;
    let total=0;
    for(const {card,text,id} of cards){
      card.hidden=Boolean((ids&&!ids.includes(id))||!text.includes(term));
      if(!card.hidden)total++;
    }
    result.hidden=!term&&!active;
    result.textContent=total?tr('找到 '+total+' 款产品',total+(total===1?' matching product':' matching products'),'Найдено позиций: '+total):
      tr('未找到匹配产品，请尝试其他关键词或咨询选型。','No matches. Try another term or ask for help below.','Нет совпадений. Измените запрос или обратитесь за подбором.');
    filters.forEach(f=>f.setAttribute('aria-pressed',String(f===active)));
  }
  field.addEventListener('input',refresh);
  filters.forEach(f=>f.addEventListener('click',()=>{active=active===f?null:f;refresh()}));
  $('.search').hidden=false;
  $('.use-filter').hidden=filters.length===0;
  refresh();
}
function selection(){
  // Only the selected catalogue codes are kept, for this tab and deployment.
  const storageKey='ouke.items:'+new URL('../',location.href).pathname+':'+preview;
  let ids=[];
  try{
    const saved=JSON.parse(sessionStorage.getItem(storageKey)||'[]');
    if(Array.isArray(saved))ids=unique(saved);
  }catch{}
  const bar=node('div','','selection-bar'),modal=node('dialog','','compare-dialog');
  const picks=all('[data-pick]');
  const compare=tr('对比规格','Compare','Сравнить'),review=tr('查看清单','Review list','Список');
  const add=tr('加入询价','Add to enquiry','В запрос'),added=tr('已加入','Added','Добавлено');
  const clear=button(tr('清空','Clear','Очистить'),()=>{ids=[];update()},'clear');
  const view=button('',()=>{renderTable();modal.showModal()});
  const ask=button(quote,prepare,'button');
  bar.append(view,clear,ask);document.body.append(bar,modal);
  const heading=node('h2','');heading.id='compare-title';
  const dismiss=button('×',()=>modal.close(),'close');
  dismiss.setAttribute('aria-label',tr('关闭','Close','Закрыть'));
  const title=node('div'),tableBox=node('div','','compare-table'),actions=node('div');
  title.append(heading,dismiss);
  modal.setAttribute('aria-labelledby',heading.id);
  modal.append(title,tableBox,actions);
  function prepare(){
    const field=node('textarea','','list-text');
    heading.textContent=tr('询价清单','Enquiry list','Список для запроса');
    field.setAttribute('aria-label',heading.textContent);
    field.value=request(ids.map(id=>products.get(id)));
    field.rows=8;
    const status=node('p','', 'list-status');
    status.setAttribute('role','status');
    const copy=button(tr('复制询价清单','Copy enquiry','Копировать запрос'),async()=>{
      try{
        await navigator.clipboard.writeText(field.value);
        status.textContent=tr('已复制，请粘贴到自己的邮件或聊天应用中。','Copied. Paste into your email or chat app.','Скопировано. Вставьте в письмо или чат.');
        signal('copy_click',ids);
      }catch{
        field.focus();field.select();
        status.textContent=tr('文字已选中，请手动复制。','Text selected. Copy it manually.','Текст выделен. Скопируйте его.');
      }
    },'button');
    const contact=node('a',tr('查看联系方式','View contacts','Контакты'),'plain');
    contact.href=urlFor('contact.html');
    tableBox.replaceChildren(field,status);
    actions.replaceChildren(copy,contact);
    if(!modal.open)modal.showModal();
  }
  function renderTable(){
    signal('compare',ids);
    heading.textContent=ids.length>1?compare:review;
    const table=node('table','',ids.length===2?'two-items':''),head=table.createTHead().insertRow();
    head.append(node('th',tr('产品','Product','Изделие')));
    const labels=new Map(),values=ids.map(id=>{
      const item=products.get(id),cell=head.insertCell(),link=node('a',id+' · '+item.name);
      link.href=urlFor(item.url);
      cell.append(link,button(tr('移除','Remove','Удалить'),()=>toggle(id)));
      return new Map(item.specs.map(([k,l,v])=>{labels.set(k,l);return [k,v]}));
    });
    const body=table.createTBody();
    for(const [k,l] of labels){
      const row=body.insertRow();row.append(node('th',l));
      values.forEach(col=>row.insertCell().textContent=col.get(k)||'—');
    }
    tableBox.replaceChildren(table);
    actions.replaceChildren(button(tr('继续选购','Keep browsing','Назад к выбору'),()=>modal.close(),'plain'),button(ask.textContent,prepare,'button'));
  }
  function update(){
    try{sessionStorage.setItem(storageKey,JSON.stringify(ids))}catch{}
    picks.forEach(b=>{
      const selected=ids.includes(b.dataset.pick);
      b.hidden=false;b.textContent=selected?added:add;b.setAttribute('aria-pressed',String(selected));
    });
    bar.hidden=!ids.length;
    view.textContent=(ids.length>1?compare:review)+' ('+ids.length+')';
    ask.textContent=ids.length>1?tr('合并询价','Prepare enquiry','Общий запрос'):quote;
    if(modal.open){if(ids.length)renderTable();else modal.close()}
  }
  function toggle(id){
    if(!products.has(id))return;
    if(ids.includes(id))ids=ids.filter(k=>k!==id);
    else ids.push(id);
    signal("selection",ids);update();
  }
  picks.forEach(b=>b.addEventListener('click',()=>toggle(b.dataset.pick)));
  window.addEventListener('pageshow',()=>{
    try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');if(Array.isArray(saved))ids=unique(saved)}catch{}
    update();
  });
  update();
}
document.addEventListener('click',event=>{
  if(event.target.closest('[data-pdf]'))signal('sheet_click',[$('.product').dataset.product]);
});
if($('.collection'))search();
if($('.product')||$('.collection'))selection();
if($('.product'))signal('product_view',[$('.product').dataset.product]);
})();
