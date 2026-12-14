/* No submitted form or third-party SDK. Requests open an editable message only on a buyer's action. */
(()=>{
'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const locale=document.documentElement.lang.split('-')[0], tr=(zh,en,ru)=>({zh,en,ru})[locale]||en;
const products=new Map(window.OUKE_PRODUCTS.map(p=>[p.id,p]));
const params=new URLSearchParams(location.search),preview=params.get('preview')==='1';
const urlFor=(page,ids=[],intent='')=>{
  const url=new URL(page,location.href);
  if(preview)url.searchParams.set('preview','1');
  ids.forEach(id=>url.searchParams.append('product',id));
  if(intent)url.searchParams.set('intent',intent);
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
const quote=tr('获取报价','Request a quote','Запросить цену');
const intentLabels={
  quote, help:tr('咨询选型','Help choosing a product','Помощь с подбором'),
  sample:tr('样品或试单','Sample or trial order','Образец или пробная партия'),
  visit:tr('咨询视频看厂','Ask about a video tour','Запрос видеопоказа завода'),
  trade:tr('批量采购与经销','Wholesale & distribution','Оптовые закупки')
};
const quantity=tr('数量及单位','Quantity and unit','Количество и единица'),
      port=tr('国家或港口','Country or port','Страна или порт');
function guidance(items){
  const kinds=new Set(items.map(p=>p.category));
  if(kinds.size===1&&kinds.has('galvanized_wire'))
    return tr('用途、线径、锌层或包装','Application, diameter, coating or packing','Назначение, диаметр, покрытие или упаковка');
  if(kinds.size===1&&kinds.has('industrial_filtration'))
    return tr('设备型号、尺寸、介质或过滤目标','Model, dimensions, fluid or filtration target','Модель, размеры, среда или цель фильтрации');
  if(kinds.size===1&&kinds.has('custom_fabrication'))
    return tr('材质、尺寸、网孔或图纸编号','Material, dimensions, aperture or drawing number','Материал, размеры, ячейка или номер чертежа');
  return tr('产品、用途或规格','Product, application or specifications','Изделие, применение или параметры');
}
function request(items,intent='quote',info='',qty='',dest=''){
  const ask={
    quote:tr('请告知价格、起订量、包装和交期。','Please quote the price, MOQ, packing and lead time.','Укажите цену, минимальную партию, упаковку и срок поставки.'),
    help:tr('请协助选型，并告知还需确认哪些信息。','Please recommend a suitable option and tell me what else you need.','Помогите подобрать изделие и уточните, какие сведения ещё нужны.'),
    sample:tr('请确认样品或试单是否可安排，以及费用、运费和时间。','Are samples or trial orders available? Please advise cost, freight and timing.','Возможна ли поставка образца или пробной партии? Уточните стоимость, доставку и сроки.'),
    visit:tr('可以安排视频看厂吗？请告知可预约的时间和时区。','Would a video tour be possible? Please suggest times and a time zone.','Можно ли организовать видеопоказ завода? Предложите время и укажите часовой пояс.'),
    trade:tr('请确认批量采购的报价、起订量、包装和补货周期。','Please advise wholesale pricing, MOQ, packing options and lead time for repeat orders.','Укажите оптовую цену, минимальную партию, варианты упаковки и сроки повторных поставок.')
  };
  const title=intentLabels[intent]+(items.length?' · '+items.map(i=>i.id+' '+i.name).join(' / '):'');
  const details=items.length>1?tr('分项要求','Details by item','Требования по позициям'):guidance(items);
  const lines=[tr('您好，','Hello,','Здравствуйте!'),title,ask[intent]];
  if(intent!=='visit')lines.push(details+' — '+info,quantity+' — '+qty,port+' — '+dest);
  else if(info)lines.push(info);
  return {title,body:lines.join('\n')};
}
function setLinks(items,intent,info,qty,dest){
  const {title,body}=request(items,intent,info,qty,dest);
  all('a[data-direct],a[data-inquiry="whatsapp"]').forEach(a=>{
    const url=new URL(a.href);url.searchParams.set('text',body);a.href=url.href;
  });
  all('a[data-compose],a[data-inquiry="email"]').forEach(a=>{
    const to=a.getAttribute('href').split('?')[0].replace(/%40/gi,'@');
    a.href=to+'?subject='+encodeURIComponent(title.replace(/[\r\n]/g,' '))+'&body='+encodeURIComponent(body.replace(/\r?\n/g,'\r\n'));
  });
  return body;
}
function search(){
  const field=$('.search input'),result=$('.found'),filters=all('[data-uses]');
  const normalize=value=>value.toLowerCase().normalize('NFKC').replace(/ё/g,'е').replace(/(\d),(\d)/g,'$1.$2').replace(/[\s‐‑–-]/g,'');
  const cards=all('[data-item]').map(card=>{
    const id=card.dataset.item,p=products.get(id);
    return {card,id,text:normalize([card.textContent,...(p?.specs||[]).flatMap(([,l,v])=>[l,v])].join(' '))};
  });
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
  const ask=node('a',quote,'button');
  bar.append(view,clear,ask);document.body.append(bar,modal);
  const heading=node('h2','');heading.id='compare-title';
  const dismiss=button('×',()=>modal.close(),'close');
  dismiss.setAttribute('aria-label',tr('关闭','Close','Закрыть'));
  const title=node('div'),tableBox=node('div','','compare-table'),actions=node('div');
  title.append(heading,dismiss);
  modal.setAttribute('aria-labelledby',heading.id);
  modal.append(title,tableBox,actions);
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
    actions.replaceChildren(button(tr('继续选购','Keep browsing','Назад к выбору'),()=>modal.close(),'plain'),ask.cloneNode(true));
  }
  function update(){
    try{sessionStorage.setItem(storageKey,JSON.stringify(ids))}catch{}
    picks.forEach(b=>{
      const selected=ids.includes(b.dataset.pick);
      b.hidden=false;b.textContent=selected?added:add;b.setAttribute('aria-pressed',String(selected));
    });
    bar.hidden=!ids.length;
    view.textContent=(ids.length>1?compare:review)+' ('+ids.length+')';
    ask.href=urlFor('contact.html',ids);
    ask.textContent=ids.length>1?tr('合并询价','Get one quote','Общий запрос'):quote;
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
function compose(){
  // Resolve old links carrying "ID name", displaying the current language's name.
  const ids=unique(params.getAll('product').map(v=>products.has(v)?v:[...products.keys()].find(id=>v.startsWith(id+' '))));
  const items=ids.map(id=>products.get(id));
  items.forEach(item=>{
    const link=node('a',item.id+' · '+item.name);
    link.href=urlFor(item.url);$('#enquiry-items').append(link);
  });
  const editor=$('#composer'),fields=node('div','','composer-grid');
  const intent=node('select'),info=node('textarea'),qty=node('input'),dest=node('input');
  for(const [k,v] of Object.entries(intentLabels))intent.add(new Option(v,k));
  if(Object.prototype.hasOwnProperty.call(intentLabels,params.get('intent')))intent.value=params.get('intent');
  function input(text,el,wide){
    const l=node('label',text,wide?'wide':'');
    l.append(el);fields.append(l);return l;
  }
  input(tr('咨询事项','Enquiry type','Тип запроса'),intent,true);
  info.rows=3;info.maxLength=800;qty.maxLength=90;dest.maxLength=100;
  const notes=input('',info,true),hint=node('span');notes.prepend(hint);
  const a=input(quantity,qty),b=input(port,dest);
  const details=node('details'),message=node('pre','','message-draft');
  details.append(node('summary',tr('查看询价内容','Preview message','Текст запроса')),message);
  const status=node('span','','copy-note');status.role='status';
  const copy=button(tr('复制询价内容','Copy message','Копировать запрос'),async()=>{
    try{await navigator.clipboard.writeText(message.textContent);status.textContent=tr('已复制','Copied','Скопировано')}
    catch{
      details.open=true;
      const range=document.createRange();range.selectNodeContents(message);
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
      status.textContent=tr('请复制下方选中文字','Copy the selected text below','Скопируйте выделенный текст');
    }
  },'send-copy');
  editor.append(fields,copy,status,details);editor.hidden=false;
  // Transfer only on an explicit language switch. No buyer-entered text in site URLs.
  const handoff='ouke.switch:'+new URL('../',location.href).pathname+':'+preview;
  try{
    const saved=JSON.parse(sessionStorage.getItem(handoff)||'null');
    sessionStorage.removeItem(handoff);
    if(saved&&saved.lang===locale&&saved.intent===intent.value&&Date.now()-saved.time<60000&&
       JSON.stringify(saved.ids)===JSON.stringify(ids)){
      info.value=saved.info;qty.value=saved.qty;dest.value=saved.dest;
    }
  }catch{}
  all('.languages a').forEach(link=>link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    try{ sessionStorage.setItem(handoff,JSON.stringify({
      ids,lang:link.hreflang,time:Date.now(),intent:intent.value,info:info.value,qty:qty.value,dest:dest.value
    })) }catch{}
  }));
  function sync(){
    const visit=intent.value==='visit';
    a.hidden=b.hidden=visit;
    hint.textContent=visit?tr('想了解的工序、时区和可选时间','Processes, time zone and preferred times','Процессы, часовой пояс и удобное время'):
        items.length>1?tr('分项注明规格和数量','Specifications and quantities by item','Параметры и количество для каждой позиции'):guidance(items);
    status.textContent='';
    message.textContent=setLinks(items,intent.value,info.value.trim(),qty.value.trim(),dest.value.trim());
    all('.languages a').forEach(link=>link.href=urlFor(link.href.split('?')[0],ids,intent.value));
  }
  fields.addEventListener('input',sync);intent.addEventListener('change',sync);
  window.addEventListener('pageshow',sync);sync();
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-direct],a[data-compose],a[data-inquiry],[data-pdf],.send-copy');
  if(!a)return;
  const id=$('.product')?.dataset.product;
  const ids=id?[id]:unique(params.getAll('product'));
  const action=a.hasAttribute('data-pdf')?'sheet_click':a.classList.contains('send-copy')?'copy_click':
    a.hasAttribute('data-compose')?'email_draft':a.hasAttribute('data-contact-copy')?'address_click':'whatsapp_click';
  signal(action,ids);
});
if($('.collection'))search();
if($('.product')||$('.collection'))selection();
if($('.product')){
  const p=products.get($('.product').dataset.product);
  if(p){setLinks([p],'quote');signal('product_view',[p.id])}
}
if($('#composer'))compose();
})();
