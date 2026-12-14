(()=>{'use strict';
const root=location.pathname.includes('/products/')?'../':'';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function preferredLanguage(){
 const supported=['zh','en','ru'];
 try{const saved=localStorage.getItem('lang');if(supported.includes(saved))return saved}catch{}
 // Keep the editor's draft preview Chinese unless a language was selected.
 if(new URLSearchParams(location.search).get('preview')==='1')return 'zh';
 const browser=typeof navigator==='undefined'?{}:navigator;
 const preferences=browser.languages?.length?browser.languages:[browser.language];
 for(const preference of preferences){
  const language=String(preference||'').trim().toLowerCase().split(/[-_]/)[0];
  if(supported.includes(language))return language;
 }
 return 'en';
}
let data=window.SITE_DATA,lang=preferredLanguage();
if(window.SEO_ROUTES){
 const r=window.SEO_ROUTES,params=new URLSearchParams(location.search),legacy={'galvanized-wire.html':'galvanized_wire','wire-mesh.html':'wire_mesh','barbed-wire.html':'barbed_wire'};
 const category=params.get('category')||legacy[location.pathname.split('/').pop()];
 let page=location.pathname.endsWith('contact.html')?r.contact:location.pathname.includes('/products/')||location.pathname.endsWith('catalog.html')?r.catalog:r.home;
 if(page!==r.contact){page=r.products[params.get('product')]||r.categories[category]||page}
 const keep=[];
 if(page===r.contact){
  params.getAll('product').filter(Boolean).forEach(id=>keep.push('product='+encodeURIComponent(id)));
  const intent=params.get('intent');
  if(['sample','trade','help','visit','quote'].includes(intent))keep.push('intent='+intent);
 }
 const query=keep.length?'?'+keep.join('&'):'';
 const preview=params.get('preview')==='1'?(query?'&':'?')+'preview=1':'';
 location.replace(root+lang+'/'+page+query+preview+(location.hash||''));return;
}
const words={zh:['首页','产品中心','关于我们','联系我们','联系询价','查看产品','图片待添加','所有产品','产品规格','暂无产品','发送邮件询价','联系方式待补充','返回产品列表','应用场景','制造与品质'],en:['Home','Products','About','Contact','Request a quote','Explore products','Image coming soon','All products','Specifications','No products yet','Enquire by email','Contact details coming soon','Back to products','Applications','Manufacturing & quality'],ru:['Главная','Продукция','О нас','Контакты','Запросить цену','Смотреть продукцию','Изображение готовится','Вся продукция','Характеристики','Продукция пока не добавлена','Запрос по почте','Контакты будут добавлены','К списку продукции','Применение','Производство и качество']};
const tr=o=>typeof o==='string'?o:o?.[lang]||o?.zh||'',w=i=>words[lang][i];
function cardSizes(columns){
 return `(max-width: 560px) 90vw, (max-width: 900px) 45vw, min(${90/columns}vw, ${1280/columns}px)`;
}
function picture(src,alt,hero=false,thumbnailSizes){
 if(!src) return `<div class="placeholder" role="img" aria-label="${w(6)}"><span>＋</span>${w(6)}</div>`;
 const loading=hero?' loading="eager" fetchpriority="high"':' loading="lazy"';
 const variants=Object.entries(data.imageVariants?.[src]||{}).sort(([a],[b])=>Number(a)-Number(b));
 const sizes=thumbnailSizes||'(max-width: 900px) 90vw, min(45vw, 640px)';
 const srcset=variants.map(([width,path])=>`${root+path} ${width}w`).join(', ');
 const responsive=srcset&&!hero?` srcset="${esc(srcset)}" sizes="auto, ${sizes}"`:'';
 const fallback=thumbnailSizes?(data.imageVariants?.[src]?.['800']||src):src;
 const caption={zh:'产品系列示意，非实物照片',en:'Product family illustration · not an actual product photo',ru:'Иллюстрация серии · не фото товара'}[lang];
 return `<img src="${esc(root+fallback)}" alt="${esc(alt)}"${loading}${responsive}>${src.startsWith('images/generated/')?`<span class="image-caption">${caption}</span>`:''}`;
}
const link=p=>root+'catalog.html?product='+encodeURIComponent(p.id);
function card(item,url,extra='',linkImage=false,sizes=cardSizes(3)){
 const name=esc(tr(item.title||item.name));
 const media=picture(item.image,tr(item.title||item.name),false,sizes);
 const imageLink=linkImage&&url&&item.image?`<a class="card-image-link" href="${esc(url)}">${media}</a>`:media;
 const title=url?`<a href="${esc(url)}">${name}</a>`:name;
 return `<article class="card"><div class="media${item.image?'':' is-empty'}">${imageLink}</div><div class="card-body"><h3>${title}</h3><p>${esc(tr(item.description))}</p>${extra}</div></article>`;
}

function sections(){
 const preferred={galvanized_wire:'GW-001',industrial_filtration:'FT-005',custom_fabrication:'CF-001',metal_mesh:'MX-001'};
 const label={zh:'查看系列全部产品',en:'View all products in this series',ru:'Все изделия этой серии'}[lang];
 const products=new Map(data.products.map(p=>[p.id,p]));
 function categoryCard(category,sizes){
  const series=root+'catalog.html?category='+encodeURIComponent(category.id);
  const items=data.products.filter(p=>p.category===category.id);
  const representative=items.find(p=>p.id===preferred[category.id])||items[0];
  return representative?card(category,link(representative),`<a class="tag" href="${esc(series)}">${label}</a>`,true,sizes):card(category,series,'',true,sizes);
 }
 function itemCard(item,sizes){
  const items=(item.productIds||[]).map(id=>products.get(id)).filter(Boolean);
  const tags=items.map(p=>`<a class="tag" href="${esc(link(p))}">${esc(tr(p.name))}</a>`).join('');
  return card(item,items.length?link(items[0]):null,tags,true,sizes);
 }
 return data.sections.filter(s=>s.visible).map(s=>{
  const renderCard=s.type==='categories'?categoryCard:itemCard;
  const cards=(s.type==='categories'?data.categories:s.items).map(item=>renderCard(item,cardSizes(s.columns)));
  return `<section id="${esc(s.id)}" class="content-section ${s.type==='applications'?'tinted':''}" style="--columns:${s.columns};--ratio:${s.ratio}"><div class="wrap"><div class="section-heading"><h2>${esc(tr(s.title))}</h2><p>${esc(tr(s.description))}</p></div><div class="cards">${cards.join('')}</div></div></section>`;
 }).join('');
}

function catalog(){let params=new URLSearchParams(location.search),legacy={'galvanized-wire.html':'galvanized_wire','wire-mesh.html':'wire_mesh','barbed-wire.html':'barbed_wire'},category=params.get('category')||legacy[location.pathname.split('/').pop()],product=data.products.find(p=>p.id===params.get('product'));
if(product){
 const inquiry=root+'contact.html?product='+encodeURIComponent(product.id+' '+tr(product.name));
 const enquiry=product.specs.enquiry;
 const enquiryText=tr(enquiry?.value||enquiry);
 const label={zh:'询价时请提供',en:'Include in your enquiry',ru:'Что указать в запросе'}[lang];
 const brief=enquiryText?`<section class="quote-brief"><h2>${label}</h2><p>${esc(enquiryText)}</p><a class="button" href="${esc(inquiry)}">${w(4)}</a></section>`:'';
 const rows=Object.entries(product.specs).filter(([k])=>k!=='enquiry'||!enquiryText)
  .map(([k,v])=>`<tr><th>${esc(TRANSLATIONS[lang]?.[k]||tr(v.label)||k)}</th><td>${esc(tr(v.value||v))}</td></tr>`).join('');
 return `<main class="wrap page"><a href="${root}catalog.html?category=${encodeURIComponent(product.category)}">${w(12)}</a><div class="detail"><div class="media">${picture(product.image,tr(product.name))}</div><div><span class="eyebrow">${esc(product.id)}</span><h1>${esc(tr(product.name))}</h1><p>${esc(tr(product.description))}</p>${brief}<h2>${w(8)}</h2><table>${rows}</table><a class="button" href="${esc(inquiry)}">${w(4)}</a></div></div></main>`;
}
const items=data.products.filter(p=>!category||p.category===category);return `<main class="wrap page"><span class="eyebrow">WIRE PORTAL / COLLECTION</span><h1>${esc(tr(data.categories.find(c=>c.id===category)?.title)||w(1))}</h1><div class="filters"><a class="tag ${!category?'selected':''}" href="${root}catalog.html">${w(7)}</a>${data.categories.map(c=>`<a class="tag ${category===c.id?'selected':''}" href="${root}catalog.html?category=${encodeURIComponent(c.id)}">${esc(tr(c.title))}</a>`).join('')}</div><div class="cards">${items.length?items.map(p=>card(p,link(p),`<span class="eyebrow">${esc(p.id)}</span><p>${Object.entries(p.specs).slice(0,2).map(([k,v])=>esc(tr(v.value||v))).join(' · ')}</p><a href="${esc(link(p))}">${w(8)}</a>`)).join(''):`<p>${w(9)}</p>`}</div></main>`}
function contactMethods(){
 const [phoneTitle,emailTitle,whatsappNote]={
  zh:['联系电话','联系邮箱','WhatsApp 同号'],
  en:['Phone','Email','Also on WhatsApp'],
  ru:['Телефон','Электронная почта','Этот же номер в WhatsApp']
 }[lang];
 const values=key=>(data.site[key+'s']??[data.site[key]||'']).map(value=>value.trim()).filter(Boolean);
 const dial=value=>value.replace(/[ ().-]/g,'');
 const digits=value=>dial(value).replace(/^\+/,'');
 const whatsapp=digits(data.site.whatsapp||'');
 const product=new URLSearchParams(location.search).get('product');
 const subject=encodeURIComponent(w(4)+(product?' · '+product:''));
 const phones=values('phone').map(phone=>{
  const number=dial(phone);
  const link=/^\+?[0-9]{3,15}$/.test(number)?`<a data-contact-copy href="tel:${number}">${esc(phone)}</a>`:esc(phone);
  const note=whatsapp&&digits(phone)===whatsapp?`<span class="contact-note">${whatsappNote}</span>`:'';
  return `<li>${link}${note}</li>`;
 });
 const emails=values('email').map(email=>`<li><a data-contact-copy href="mailto:${encodeURIComponent(email)}?subject=${subject}">${esc(email)}</a></li>`);
 const groups=[[phoneTitle,phones],[emailTitle,emails]].filter(([,rows])=>rows.length)
  .map(([title,rows])=>`<section class="contact-method"><h3>${title}</h3><ul>${rows.join('')}</ul></section>`).join('');
 return groups?`<div class="contact-methods">${groups}</div>`:'';
}
function contactLinks(){
 const [chatTitle,profilesTitle]={
  zh:['在线聊天','企业动态'],en:['Chat with us','Company updates'],
  ru:['Написать нам','Новости компании']
 }[lang];
 const chat=[], profiles=[];
 const phone=String(data.site.whatsapp||'').replace(/[ ()+-]/g,'');
 if(/^[1-9]\d{6,14}$/.test(phone)){
  const product=new URLSearchParams(location.search).get('product');
  chat.push(['WhatsApp','https://wa.me/'+phone+'?text='+encodeURIComponent(w(4)+(product?' · '+product:''))]);
 }
 for(const [key,label] of [['linkedin','LinkedIn'],['telegram','Telegram'],['facebook','Facebook'],['instagram','Instagram'],['youtube','YouTube']]){
  try{
   const url=new URL(data.site[key]);
   if(url.protocol==='https:'&&!url.username&&!url.password)(key==='telegram'?chat:profiles).push([label,url.href]);
  }catch{}
 }
 return [['chat',chatTitle,chat],['profiles',profilesTitle,profiles]].filter(([, ,links])=>links.length)
  .map(([kind,title,links])=>`<section class="contact-channel contact-channel--${kind}"><h3>${title}</h3><div>${links.map(([label,url])=>`<a class="social-link" href="${esc(url)}">${label}</a>`).join('')}</div></section>`).join('');
}
function hero(){
 const showNeeds=data.sections.some(s=>s.id==='find-by-need'&&s.visible&&s.items.length);
 const firstLink=showNeeds?'#find-by-need':'catalog.html';
 const firstLabel=showNeeds?{zh:'按需求找产品',en:'Find products for your job',ru:'Подобрать продукцию'}[lang]:w(5);
 const title=tr(data.site.heroTitle);
 const src=data.site.heroImage;
 const winding=src==='images/factory-illustrations/galvanized-wire-hero.jpg';
 const alt=winding?{zh:'镀锌丝收线设备与线轴插画',en:'Illustration of a galvanized wire winding machine and reel',ru:'Иллюстрация намоточного станка и катушки оцинкованной проволоки'}[lang]:title;
 const note=winding?{zh:'根据本厂收线实景创作的插画',en:'Illustration based on our factory’s winding station',ru:'Иллюстрация по фото намоточного участка нашего завода'}[lang]:'';
 return `<section class="hero-new"><div class="wrap hero-grid"><div><h1>${esc(title)}</h1><p>${esc(tr(data.site.heroText))}</p><div class="actions"><a class="button" href="${firstLink}">${firstLabel}</a><a class="button secondary" href="contact.html">${w(4)}</a></div></div><div class="hero-media media">${picture(src,alt,true)}${note?`<span class="image-caption">${note}</span>`:''}</div></div></section>`;
}
function render(){document.documentElement.lang=lang==='zh'?'zh-CN':lang;const contact=location.pathname.endsWith('contact.html'),catalogue=location.pathname.includes('/products/')||location.pathname.endsWith('catalog.html');document.title=(contact?w(3):catalogue?w(1):tr(data.site.heroTitle))+' | '+tr(data.site.brand);
$('#app').innerHTML=`<header class="site-header"><div class="wrap nav"><a class="brand" href="${root}index.html"><img class="brand-logo" src="${root}images/branding/ouke-logo-v1.png" alt="OUKE" width="576" height="192"><span class="brand-name">${esc(tr(data.site.brand))}</span></a><nav aria-label="Navigation"><a href="${root}index.html">${w(0)}</a><a href="${root}catalog.html">${w(1)}</a><a href="${root}index.html#about">${w(2)}</a><a href="${root}contact.html">${w(3)}</a></nav><div class="languages">${['zh','en','ru'].map((l,i)=>`<button data-lang="${l}" aria-pressed="${lang===l}" class="${lang===l?'selected':''}">${['中文','EN','RU'][i]}</button>`).join('')}</div></div></header>`+(contact?`<main class="wrap page contact"><span class="eyebrow">LET’S TALK</span><h1>${w(3)}</h1><p>${esc(tr(data.site.about))}</p><div class="contact-panel"><h2>${esc(tr(data.site.brand))}</h2>${contactMethods()+contactLinks()||`<p>${w(11)}</p>`}</div></main>`:catalogue?catalog():`<main>${hero()}${sections()}<section id="about" class="about"><div class="wrap"><span class="eyebrow">${esc(tr(data.site.brand))}</span><h2>${w(2)}</h2><p>${esc(tr(data.site.about))}</p><a class="button" href="contact.html">${w(4)}</a></div></section></main>`)+`<footer><div class="wrap footer-grid"><div class="brand"><img class="brand-logo" src="${root}images/branding/ouke-logo-v1.png" alt="OUKE" width="576" height="192"><span class="brand-name">${esc(tr(data.site.brand))}</span></div><div><a href="${root}catalog.html">${w(1)}</a><a href="${root}contact.html">${w(3)}</a></div><p>© ${new Date().getFullYear()} ${esc(tr(data.site.brand))}</p></div></footer>`;
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;try{localStorage.setItem('lang',lang)}catch{}render()});document.querySelectorAll('img').forEach(img=>img.onerror=()=>{img.parentElement.innerHTML=picture('',img.alt)});if(new URLSearchParams(location.search).get('preview')==='1')document.querySelectorAll('a').forEach(a=>{const href=a.getAttribute('href');if(href&&!href.startsWith('mailto:')){const url=new URL(href,location.href);if(url.origin===location.origin){url.searchParams.set('preview','1');a.href=url.href}}})}
if(new URLSearchParams(location.search).get('preview')==='1'){fetch(root+'api/draft').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{data=d;render();const b=document.createElement('div');b.className='preview-banner';b.textContent='草稿预览 · 尚未发布';document.body.prepend(b)}).catch(()=>{render();alert('草稿预览需要通过本地管理服务打开')})}else render();
})();
