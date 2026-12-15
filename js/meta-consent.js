// Loaded only on localized pages when a Pixel ID and a privacy policy are configured.
(() => {
  'use strict';
  const meta = name => document.querySelector('meta[name="'+name+'"]')?.content;
  const id = meta('ouke-pixel'), policy = meta('ouke-policy');
  const canonical = document.querySelector('link[rel="canonical"]');
  const footer = document.querySelector('.footer-links');
  if (!footer || !canonical || location.protocol !== 'https:' ||
      new URL(canonical.href).origin !== location.origin ||
      new URLSearchParams(location.search).has('preview') ||
      !/^[0-9]{5,24}$/.test(id || '') || !policy?.startsWith('https://')) return;

  const strings = {
    zh: ['隐私设置','同意后，Meta Pixel 会使用 Cookie 并向 Meta 发送页面浏览信息，以衡量广告效果。拒绝不影响浏览。','隐私政策','拒绝','同意'],
    en: ['Privacy settings','With your consent, Meta Pixel uses cookies and sends page views to Meta to measure ads. You can browse without accepting.','Privacy policy','Decline','Accept'],
    ru: ['Настройки конфиденциальности','С вашего согласия Meta Pixel использует файлы cookie и передаёт Meta данные о просмотрах страниц для оценки рекламы. Вы можете отказаться и продолжить просмотр.','Политика конфиденциальности','Отказаться','Разрешить']
  };
  const [label,notice,details,no,yes] = strings[document.documentElement.lang] || strings.en;
  const key = 'ouke:meta:v1:'+id+':'+policy;
  const panel = document.createElement('section');
  panel.className='meta-consent';
  panel.setAttribute('aria-label',label);
  const note = document.createElement('p'), link = document.createElement('a');
  link.href=policy; link.textContent=details;
  note.append(notice+' ',link);
  const button=(text,action)=>{
    const el=document.createElement('button');
    el.type='button'; el.textContent=text; el.addEventListener('click',action);
    return el;
  };
  const settings=button(label,()=>{panel.hidden=false;reject.focus()});
  settings.className='privacy-settings';
  const reject=button(no,()=>choose('no')), accept=button(yes,()=>choose('yes'));
  panel.append(note,reject,accept);
  document.body.append(panel); footer.append(settings);
  let enabled=false, choice;
  try { choice=localStorage.getItem(key) } catch {}
  panel.hidden=choice==='no'||choice==='yes';
  if (choice==='yes') start();
  window.addEventListener('storage',e=>{
    if ((e.key===key||e.key===null) && e.newValue!=='yes' && enabled) stop();
  });

  function choose(value){
    try { localStorage.setItem(key,value) } catch {}
    panel.hidden=true;
    if (value==='yes') start();
    else if (enabled) stop();
  }
  function stop(){
    window.fbq('consent','revoke');
    enabled=false;
  }
  function start(){
    if(enabled) return;
    enabled=true;
    if(window.fbq){window.fbq('consent','grant');return}
    function fbq(){if(fbq.callMethod) fbq.callMethod.apply(fbq,arguments);else fbq.queue.push(arguments)}
    fbq.queue=[]; fbq.push=fbq; fbq.loaded=true; fbq.version='2.0';
    window.fbq=window._fbq=fbq;
    fbq('consent','revoke');
    fbq('set','autoConfig',false,id);
    fbq('init',id);
    fbq('consent','grant');
    fbq('track','PageView');
    const js=document.createElement('script');
    js.async=true; js.src='https://connect.facebook.net/en_US/fbevents.js';
    document.head.append(js);
  }
})();
