/* A quote stays in this tab. Its text never goes into a URL or an analytics event. */
(()=>{
  'use strict';
  const params=new URLSearchParams(location.search);
  const lang=document.documentElement.lang.split('-')[0];
  const tr=(zh,en,ru)=>({zh,en,ru})[lang]||en;
  const scope=new URL('../',location.href).pathname+':'+(params.get('preview')==='1');
  const key='ouke.drafts:'+scope, items='ouke.items:'+scope;
  const group=ids=>JSON.stringify([lang,...ids]);
  let memory={};
  function load(){
    try{
      const value=JSON.parse(sessionStorage.getItem(key)||'{}');
      if(value&&typeof value==='object'&&!Array.isArray(value))memory=value;
    }catch{}
  }
  function read(ids){
    const value=memory[group(ids)];
    return typeof value==='string'?value:null;
  }
  function save(ids,value){
    memory[group(ids)]=value;
    try{
      sessionStorage.setItem(key,JSON.stringify(memory));
      return true;
    }catch{return false}
  }
  function clear(){
    memory={};
    try{sessionStorage.removeItem(key)}catch{}
  }
  load();
  window.addEventListener('pageshow',e=>{if(e.persisted)load()});
  window.OUKE_ENQUIRY={items,read,save,clear};

  const panel=document.querySelector('.enquiry-context');
  if(!panel)return;
  const product=params.get('product');
  const id=JSON.parse(panel.dataset.codes).includes(product)?product:'';
  const intent=params.get('intent');
  const tips={
    sample:tr('咨询样品或试单时，请注明规格、数量和收货地。','For samples or a trial order, include the size, quantity and destination.','Для запроса образцов или пробной партии укажите размеры, количество и место доставки.'),
    visit:tr('预约视频看厂时，请注明想看的工序、方便的时间和时区。','For a video tour, tell us which process you want to see, your preferred time and time zone.','Для видеопоказа укажите интересующий процесс, удобное время и часовой пояс.'),
    trade:tr('批量采购或经销合作，请注明产品、预计用量和目标市场。','For wholesale enquiries, include the product, expected volume and target market.','Для оптового заказа укажите продукцию, планируемый объём и рынок сбыта.'),
    help:tr('选型时，请说明用途和尺寸，也可以附上样品照片。','For help choosing a product, describe the application and dimensions or attach a photo.','Для подбора укажите назначение и размеры или приложите фото образца.')
  };
  const tip=Object.hasOwn(tips,intent)?tips[intent]:id?tr('询价时请附上产品编号、规格和数量。','Include this product code, specifications and quantity in your enquiry.','Укажите в запросе этот код, характеристики и количество.'):'';
  const message=panel.querySelector('p');
  if(intent==='enquiry'){
    const field=document.createElement('div'),value=document.createElement('div');
    const button=document.createElement('button'),label=document.createElement('span');
    field.className='copy-field';value.className='contact-value';
    button.className='copy-control';button.type='button';button.hidden=true;
    button.setAttribute('data-contact-copy','');
    label.textContent=tr('复制询价清单','Copy enquiry','Копировать запрос');
    button.append(label);field.append(value,button);panel.append(field);
    message.textContent=tr('先把号码或邮箱粘贴到收件人栏，再复制下方清单作为正文。','Paste the number or address into the recipient field first. Then copy the enquiry below into your message.','Сначала вставьте номер или адрес в поле получателя. Затем скопируйте запрос в текст сообщения.');
    function display(){
      let ids=[];
      try{ids=JSON.parse(sessionStorage.getItem(items)||'[]')}catch{}
      value.textContent=Array.isArray(ids)&&ids.length?read(ids)||'':'';
      panel.hidden=!value.textContent;
    }
    display();
    window.addEventListener('pageshow',display);
  }else if(tip){
    message.textContent=(id?id+' · ':'')+tip;
    panel.hidden=false;
  }
  if(tip||intent==='enquiry'){
    document.querySelectorAll('.languages a').forEach(link=>{
      const url=new URL(link.href);
      if(id)url.searchParams.set('product',id);
      if(intent==='enquiry'||Object.hasOwn(tips,intent))url.searchParams.set('intent',intent);
      link.href=url.href;
    });
  }
})();
