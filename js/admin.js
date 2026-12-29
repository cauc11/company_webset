(()=>{'use strict';
let data,token,lang='zh',tab='layout',dirty=false,history=[],drag=null,busy=false;
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),clone=v=>JSON.parse(JSON.stringify(v)),tri=()=>({zh:'',en:'',ru:''}),id=()=>crypto.randomUUID(),title=o=>o?.[lang]||o?.zh||'未命名',path=p=>p.split('.').reduce((o,k)=>o[k],data);
function status(text,type=''){ $('#status').textContent=text;$('#status').className=type }
function checkpoint(){history.push(clone(data));if(history.length>30)history.shift();dirty=true;$('#undo').disabled=false;status('有未保存的修改，请保存草稿或发布。','dirty')}
function set(p,v){const keys=p.split('.'),k=keys.pop();let o=data;for(const part of keys)o=o[part];o[k]=v}
function field(label,p,options={}){const value=path(p)??'';return `<label class="${options.wide?'wide':''}">${esc(label)}${options.textarea?`<textarea data-path="${p}">${esc(value)}</textarea>`:`<input ${options.type?`type="${options.type}"`:''} data-path="${p}" value="${esc(value)}"${options.placeholder?` placeholder="${esc(options.placeholder)}"`:''}>`}</label>`}
function translated(label,p,textarea=false,placeholder=''){return field(label+' · '+({zh:'中文',en:'English',ru:'Русский'}[lang]),p+'.'+lang,{textarea,wide:textarea,placeholder})}
function imageField(p){return `<div class="image-edit">${path(p)?`<img src="${esc(path(p))}" alt="图片预览">`:'<div class="empty-image">保留图片位置</div>'}<label>上传 / 替换图片（自动缩小压缩，最长边 1600px）<input type="file" accept="image/jpeg,image/png,image/webp" data-image="${p}"></label><button data-clear="${p}">清空图片</button></div>`}
function orderButtons(list,i){return `<span class="row-actions"><button data-move="${list}" data-index="${i}" data-step="-1" ${i===0?'disabled':''}>上移</button><button data-move="${list}" data-index="${i}" data-step="1" ${i===path(list).length-1?'disabled':''}>下移</button><button class="danger" data-delete="${list}" data-index="${i}">删除</button></span>`}
function entry(list,i,name,body){return `<details class="entry" data-list="${list}" data-index="${i}"><summary><span class="handle" draggable="true" title="拖动调整顺序" aria-label="拖动调整顺序">⠿</span><strong>${esc(name)}</strong>${orderButtons(list,i)}</summary>${body}</details>`}
function sectionEditor(s,i){const p='sections.'+i;return entry('sections',i,title(s.title)+(s.visible?'':' · 已隐藏'),`<div class="fields">${translated('模块标题',p+'.title')}${translated('模块说明',p+'.description')}<label>显示列数<select data-path="${p}.columns" data-number>${[1,2,3,4].map(n=>`<option ${s.columns===n?'selected':''}>${n}</option>`).join('')}</select></label><label>图片比例<select data-path="${p}.ratio">${['4/3','1/1','16/9'].map(n=>`<option ${s.ratio===n?'selected':''}>${n}</option>`).join('')}</select></label><label><input type="checkbox" data-path="${p}.visible" ${s.visible?'checked':''}> 在首页显示此模块</label></div>${s.type==='categories'?'<p class="help">分类卡片来自「产品分类」，可在那里增删改和排序。</p>':`<div class="panel-head"><h3>模块内容</h3><button data-add-item="${i}">新增图文项目</button></div>${s.items.map((item,j)=>{const q=p+'.items.'+j;return entry(p+'.items',j,title(item.title),`<div class="fields">${translated('标题',q+'.title')}${translated('介绍',q+'.description',true)}</div>${imageField(q+'.image')}${!['order-guide','purchase-faq'].includes(s.id)?`<p>关联产品（第一个勾选的产品作为图片和标题的链接）</p><div class="check-list">${data.products.map(product=>`<label><input type="checkbox" data-related="${q}.productIds" value="${esc(product.id)}" ${(item.productIds||[]).includes(product.id)?'checked':''}> ${esc(title(product.name))}</label>`).join('')}</div>`:''}`)}).join('')}`}`)}
function categories(){return `<div class="panel-head"><h1>产品分类</h1><button data-add="category" class="primary">新增分类</button></div><p class="help">分类可自由增加，不限于初始三个。分类内有产品时，需先移动或删除产品才能删除分类。</p>${data.categories.map((c,i)=>{const p='categories.'+i;return entry('categories',i,title(c.title),`<div class="fields">${translated('分类名称',p+'.title')}${translated('分类介绍',p+'.description',true)}</div>${imageField(p+'.image')}`)}).join('')}`}
function products(){return `<div class="panel-head"><h1>产品管理 · ${data.products.length}</h1><button data-add="product" class="primary">新增产品</button></div><label>搜索产品<input id="product-search" placeholder="输入名称或产品编号"></label><p class="help">拖动调整产品顺序；展开产品编辑名称、分类、图片和规格。规格名称和值均可分三语填写。</p>${data.products.map((p,i)=>{const q='products.'+i;p.description??={zh:'',en:'',ru:''};return entry('products',i,p.id+' · '+title(p.name),`<div class="fields">${translated('产品名称',q+'.name')}${translated('产品介绍',q+'.description',true)}<label>所属分类<select data-path="${q}.category">${data.categories.map(c=>`<option value="${esc(c.id)}" ${p.category===c.id?'selected':''}>${esc(title(c.title))}</option>`).join('')}</select></label></div><p class="help">产品编号：${esc(p.id)}</p>${imageField(q+'.image')}<div class="panel-head"><h3>产品规格</h3><button data-add-spec="${i}">新增规格</button></div>${Object.entries(p.specs).map(([k,v])=>`<div class="spec">${v.label?translated('规格名称',q+'.specs.'+k+'.label'):`<label>规格名称<input value="${esc(TRANSLATIONS[lang]?.[k]||k)}" data-spec-label="${i}" data-key="${esc(k)}"></label>`}${translated('规格值',q+'.specs.'+k+(v.value?'.value':''))}<button class="danger" data-del-spec="${i}" data-key="${esc(k)}">删除规格</button></div>`).join('')}`)}).join('')}`}
function guideTable(block,p){
 const rows=block.table||[];
 const controls=rows.length?'<span class="help">首行为列标题，三种语言共用行数。</span>':'';
 const cells=rows.map((row,n)=>`<div class="guide-row">${row.map((cell,c)=>translated(n===0?'列标题 '+(c+1):rowLabel(rows[0][c],c),p+'.table.'+n+'.'+c)).join('')}
  ${n===0?'':`<button class="danger" data-delete="${p}.table" data-index="${n}">删除行</button>`}</div>`).join('');
 return `<div class="guide-row-editor"><div class="panel-head"><strong>三列对照表</strong>
  <div><button data-guide-insert="row" data-at="${p}.table">${rows.length?'新增数据行':'添加表格'}</button>
  ${rows.length?`<button class="danger" data-drop-table="${p}.table">移除表格</button>`:''}</div></div>${controls}${cells}</div>`;
}
function rowLabel(cell,c){return cell?.[lang]||('第 '+(c+1)+' 列')}
function guideBlock(block,p,i){
 const q=p+'.blocks.'+i;
 return entry(p+'.blocks',i,(i+1)+'. '+title(block.heading),
  `<div class="fields guide-paragraph">${translated('小标题',q+'.heading') }${translated('正文（段落间空一行）',q+'.text',true)}
   <label>测量示意图<select data-path="${q}.diagram">${[['','不显示'],['spool','线轴尺寸'],['filter','滤芯尺寸']].map(([v,name])=>`<option value="${v}" ${block.diagram===v?'selected':''}>${name}</option>`).join('')}</select></label>
  </div>${imageField(q+'.image')}${guideTable(block,q)}`)
}
function guideEditor(a,i){
 const p='guides.'+i;
 return entry('guides',i,(a.visible?'':'已隐藏 · ')+title(a.title),`
  <div class="fields">
   <label><input type="checkbox" data-path="${p}.visible" ${a.visible?'checked':''}> 显示文章（提交发布后生效）</label>
   <button data-guide-preview="${i}">保存并预览此文</button>
   ${field('网址简称（共用，发布后请勿随意改动）',p+'.slug',{wide:true})}
   <p class="help wide">仅用小写英文字母、数字和连接短横线，如 wire-spool-dimensions。切换左侧语言填写各语言的标题、摘要和正文，未完成的文章请先隐藏。</p>
   ${translated('文章标题（同步搜索标题）',p+'.title')}
   ${translated('开篇摘要（同步列表、搜索和分享摘要）',p+'.description',true)}
  </div>
  <h3>封面及分享图片</h3>${imageField(p+'.image')}
  <div class="panel-head"><h3>文章内容</h3><button data-guide-insert="block" data-at="${p}.blocks">新增段落</button></div>
  ${a.blocks.map((b,n)=>guideBlock(b,p,n)).join('')}
  <div class="fields">${translated('可复制的询价示例',p+'.enquiry',true)}</div>
  <h3>关联产品</h3><p class="help">文章和产品页会互相链接。勾选次序决定产品在文末的排列顺序。</p>
  <div class="check-list">${data.products.map(product=>`<label><input type="checkbox" data-related="${p}.productIds" value="${esc(product.id)}" ${a.productIds.includes(product.id)?'checked':''}>${esc(product.id)} · ${esc(title(product.name))}</label>`).join('')}</div>
  <div class="panel-head"><h3>技术参考</h3><button data-guide-insert="source" data-at="${p}.sources">新增参考资料</button></div>
  ${(a.sources||[]).map((ref,n)=>`<div class="guide-source">${translated('来源名称',p+'.sources.'+n+'.label')}${field('公开 HTTPS 地址',p+'.sources.'+n+'.url',{type:'url'})}<button class="danger" data-delete="${p}.sources" data-index="${n}">删除来源</button></div>`).join('')}
 `)
}
function guidePanel(){
 const articles=data.guides||[];
 return `<div class="panel-head"><h1>技术指南 · ${articles.length}</h1><div><button data-guide-preview="all">预览指南列表</button> <button data-guide-insert="article" data-at="guides" class="primary">新增文章</button></div></div>
  <p class="help">拖动「⠿」可调整文章和段落顺序。新增文章默认隐藏。所有文章均隐藏时，访客页面自动移除指南入口。文中图片和关联产品为三语共用。</p>
  ${articles.map(guideEditor).join('')}`
}
function bindGuides(){
 // Keep collapsed titles and visibility in sync without losing focus in other inputs.
 document.querySelectorAll('[data-path^="guides."]').forEach(input=>{
  if(!/\.(visible|title\.\w+|heading\.\w+)$/.test(input.dataset.path))return;
  input.addEventListener('change',()=>{
   const item=input.closest('details.entry'),i=Number(item.dataset.index),list=item.dataset.list;
   const record=path(list)[i];
   const name=list==='guides'?(record.visible?'':'已隐藏 · ')+title(record.title):(i+1)+'. '+title(record.heading);
   item.querySelector('summary strong').textContent=name;
  })
 });
 document.querySelectorAll('[data-guide-insert]').forEach(b=>b.onclick=()=>{
  const type=b.dataset.guideInsert,p=b.dataset.at;
  checkpoint();
  if(!path(p))set(p,[]);
  const arr=path(p),block=()=>({heading:tri(),text:tri(),image:'',diagram:'',table:[]});
  if(type==='article')arr.push({slug:'guide-'+Date.now().toString(36),visible:false,title:tri(),description:tri(),image:'',blocks:[block()],enquiry:tri(),productIds:[],sources:[]});
  if(type==='block')arr.push(block());
  if(type==='source')arr.push({label:tri(),url:''});
  if(type==='row'){if(!arr.length)arr.push([tri(),tri(),tri()]);arr.push([tri(),tri(),tri()])}
  refresh();
  const n=arr.length-1;
  const item=document.querySelector(`details[data-list="${p}"][data-index="${n}"]`);
  if(item){item.open=true;item.scrollIntoView({block:'start'})}
  else document.querySelector(`[data-path^="${p}.${n}."]`)?.focus();
 });
 document.querySelectorAll('[data-drop-table]').forEach(b=>b.onclick=()=>{
   if(confirm('移除此段落全部三语表格内容？可撤销。')){checkpoint();set(b.dataset.dropTable,[]);refresh()}
 });
 document.querySelectorAll('[data-guide-preview]').forEach(b=>b.onclick=async()=>{
   const list=data.guides||[],idx=b.dataset.guidePreview,a=list[idx];
   if(idx==='all'?!list.some(g=>g.visible):!a?.visible){status('请先勾选要预览的文章「显示文章」。此操作仅影响草稿，保存草稿不会上线。','error');return}
   const win=window.open('about:blank','guide-preview');
   try{
     await save();
     if(win)win.location.href=lang+'/guides/'+(a?a.slug:'index')+'.html?preview=1';
     else status('请允许浏览器弹出预览窗口后重试。','error')
   }catch(err){win?.close();status(err.message,'error')}
 });
}
const contactFields={phones:{legacy:'phone',label:'联系电话',type:'tel'},emails:{legacy:'email',label:'邮箱',type:'email'}};
function contactEntries(key){
 const {legacy,label,type}=contactFields[key];
 const site=data.site;
 site[key]??=site[legacy]?[site[legacy]]:[];
 return `<section class="wide contact-editor"><div class="panel-head"><h3>${label}</h3><button type="button" data-add-contact="${key}">添加${label}</button></div>${site[key].map((_,i)=>`<div class="contact-editor-row">${field(label+' '+(i+1),'site.'+key+'.'+i,{type})}<button type="button" class="danger" data-delete="site.${key}" data-index="${i}" aria-label="删除${label} ${i+1}">删除</button></div>`).join('')}</section>`;
}
function whatsappFields(){
 data.site.whatsappLabel??=tri();
 const shared={zh:'WhatsApp / 电话',en:'WhatsApp / Phone',ru:'WhatsApp / Телефон'}[lang];
 return `${field('WhatsApp 号码（如 +86 138 0000 0000）','site.whatsapp')}
 ${translated('WhatsApp 显示名称','site.whatsappLabel',false,'例如 '+shared)}
 <p class="help wide">显示名称仅用于「联系我们」。切换「当前编辑语言」可分别填写。留空时，与联系电话同号显示「${shared}」，不同号显示「WhatsApp」。</p>`;
}
function validateContacts(){
 for(const [key,{legacy,label}] of Object.entries(contactFields)){
  if(!Array.isArray(data.site[key]))continue;
  const values=data.site[key].map(value=>value.trim()).filter(Boolean);
  const normalized=values.map(value=>key==='phones'?value.replace(/[ ().-]/g,''):value.toLowerCase());
  const pattern=key==='phones'?/^\+?[0-9]{3,15}$/:/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if(normalized.some(value=>!pattern.test(value)))throw Error('请检查'+label+'格式');
  if(new Set(normalized).size!==normalized.length)throw Error(label+'不能重复');
  data.site[key]=values;
  data.site[legacy]=values[0]||'';
 }
}
function render(){if(!data)return;if(typeof data.site.brand==='string')data.site.brand={zh:data.site.brand,en:'',ru:''};$('#undo').disabled=!history.length;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$('#editor').innerHTML=tab==='layout'?`<div class="panel-head"><h1>首页布局</h1><div><select id="section-type"><option value="categories">产品分类模块</option><option value="applications">应用场景模块</option><option value="quality">制造与品质模块</option></select><button data-add="section">新增模块</button></div></div><p class="help">拖动模块调整首页顺序。首屏和企业介绍在「企业与三语文案」中维护。首页的工厂、选型、验收和交付快捷入口会随对应模块一起隐藏。上传实拍后，配图说明会自动更新。</p>${data.sections.map(sectionEditor).join('')}`:tab==='categories'?categories():tab==='products'?products():tab==='guides'?guidePanel():`<div class="panel"><h1>企业与三语文案</h1><div class="fields">${translated('企业 / 品牌名称','site.brand')}${field('正式网站地址（用于搜索收录，如 https://www.company.com）','site.publicUrl',{type:'url'})}<p class="help wide">填写实际部署地址，可包含子目录。留空时三语页面标记为不收录；填写后发布，自动生成 canonical、hreflang 和 sitemap.xml。更换域名后需重新发布并部署。三语名称与文案仍需分别填写。</p><p class="help">切换左侧编辑语言可分别填写品牌名称；英文或俄文留空时显示中文名称。</p><p class="help wide">电话和邮箱按录入顺序显示，三种语言共用。推荐填写带国家代码的号码，例如 +86 138 0000 0000。空白项不会发布。</p>${contactEntries('phones')}${contactEntries('emails')}<h3 class="wide">海外联系方式</h3><p class="help wide">填写后显示在「联系我们」，留空则隐藏。WhatsApp 填含国家代码的号码；其他平台粘贴完整 HTTPS 主页或聊天链接。三种语言共用同一组账号。Facebook 主页显示在联系页和页脚，点击即可访问。</p>${whatsappFields()}${field('LinkedIn 企业主页链接','site.linkedin',{type:'url'})}${field('Telegram 联系链接（https://t.me/用户名）','site.telegram',{type:'url'})}${field('Facebook 企业主页链接','site.facebook',{type:'url'})}${field('Instagram 主页链接','site.instagram',{type:'url'})}${field('YouTube 频道链接','site.youtube',{type:'url'})}<h2 class="wide">Meta 域名与广告统计（可选）</h2><p class="help wide">官网链接与分享卡片无需填写以下字段。域名验证只填 Meta 标签的 content 值。广告统计需同时填写 Pixel ID 和已发布的隐私政策链接，访客明确同意后才加载。清空 ID 即停用。请勿填写密码或访问令牌。</p>${field('Meta 域名验证码','site.metaDomainVerification')}${field('Meta Pixel ID','site.metaPixelId')}${field('隐私政策网址','site.privacyUrl',{type:'url',wide:true})}${translated('首屏标题','site.heroTitle')}${translated('首屏说明','site.heroText',true)}${translated('企业介绍','site.about',true)}</div><h3>首屏图片</h3>${imageField('site.heroImage')}</div>`;bind()}
function refresh(){const open=[...document.querySelectorAll('details[open]')].map(e=>e.dataset.list+':'+e.dataset.index);render();document.querySelectorAll('details').forEach(e=>{e.open=open.includes(e.dataset.list+':'+e.dataset.index)})}
function move(list,from,to){const a=path(list);if(to<0||to>=a.length||from===to)return;checkpoint();a.splice(to,0,a.splice(from,1)[0]);if(tab==='guides'&&list!=='guides')refresh();else render()}
async function api(url,body,binary=false){const response=await fetch(url,{method:'POST',headers:{'X-Editor-Token':token,...(!binary?{'Content-Type':'application/json'}:{})},body:binary?body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw Error(result.error||'保存失败');return result}
function validate(){validateContacts();const publicUrl=(data.site.publicUrl||'').trim().replace(/\/$/,'');if(publicUrl){let url;try{url=new URL(publicUrl)}catch{throw Error('请填写完整的正式网站 HTTPS 地址')}if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||/\s/.test(publicUrl))throw Error('正式网站地址必须使用 HTTPS，且不能带参数、空格或账号密码')}data.site.publicUrl=publicUrl;for(const key of ['linkedin','telegram','facebook','instagram','youtube']){const value=(data.site[key]||'').trim();if(value){let url;try{url=new URL(value)}catch{throw Error(key+' 请填写完整 HTTPS 链接')}if(url.protocol!=='https:'||url.username||url.password)throw Error(key+' 请使用不含账号密码的 HTTPS 链接')}if(key==='facebook'&&value&&!/^https:\/\/(?:(?:www|m)\.)?facebook\.com\/[^\s\\]+$/i.test(value))throw Error('请填写 Facebook 企业主页完整地址');data.site[key]=value}const wa=(data.site.whatsapp||'').trim();if(wa&&!/^\+?[1-9][0-9 ()-]{5,24}$/.test(wa))throw Error('WhatsApp 请填写带国家代码的电话号码');if(wa&&!/^[1-9]\d{6,14}$/.test(wa.replace(/[ ()+-]/g,'')))throw Error('WhatsApp 号码应包含 7–15 位数字和国家代码');data.site.whatsapp=wa;if(data.site.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.site.email))throw Error('请填写有效的联系邮箱，或将邮箱留空');for(const c of data.categories)if(!c.title.zh.trim())throw Error('请填写所有分类的中文名称');for(const p of data.products)if(!p.name.zh.trim())throw Error('请填写所有产品的中文名称')}
async function save(publish=false){if(busy)throw Error('正在处理，请稍后');validate();refresh();busy=true;try{await api(publish?'/api/publish':'/api/save',data);dirty=false;status(publish?(data.site.publicUrl?'已发布三语静态页面及站点地图。请导出 ZIP 并上传服务器。':'已发布三语静态页面。正式网站地址未填写，当前标记为不收录；上线前请填写并重新发布。'):'草稿已保存到磁盘，访客网站尚未更新。')}finally{busy=false}}
function bind(){document.querySelectorAll('[data-path]').forEach(el=>el.onchange=()=>{checkpoint();set(el.dataset.path,el.type==='checkbox'?el.checked:el.hasAttribute('data-number')?Number(el.value):el.value)});
if(tab==='guides')bindGuides();
document.querySelectorAll('[data-spec-label]').forEach(el=>el.onchange=()=>{checkpoint();const p=data.products[+el.dataset.specLabel],k=el.dataset.key,v=p.specs[k];p.specs[k]={label:{zh:TRANSLATIONS.zh[k]||k,en:TRANSLATIONS.en[k]||k,ru:TRANSLATIONS.ru[k]||k},value:v};p.specs[k].label[lang]=el.value;refresh()});
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=e=>{e.preventDefault();move(b.dataset.move,+b.dataset.index,+b.dataset.index+Number(b.dataset.step))});
document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=e=>{e.preventDefault();const list=b.dataset.delete,i=+b.dataset.index,a=path(list);if(list==='categories'&&data.products.some(p=>p.category===a[i].id)){status('此分类还有产品，请先在产品管理中移动或删除这些产品。','error');return}if(!confirm('确定删除此项目？可以通过「撤销」恢复。'))return;checkpoint();if(list==='products'){(data.guides||[]).forEach(g=>{g.productIds=g.productIds.filter(id=>id!==a[i].id)});data.sections.forEach(s=>s.items.forEach(item=>{item.productIds=(item.productIds||[]).filter(id=>id!==a[i].id)}))}a.splice(i,1);if(tab==='guides'&&list!=='guides')refresh();else render()});
document.querySelectorAll('[data-add-contact]').forEach(button=>button.onclick=()=>{
 const key=button.dataset.addContact, values=data.site[key];
 checkpoint();
 values.push('');
 refresh();
 document.querySelector(`[data-path="site.${key}.${values.length-1}"]`)?.focus();
});
document.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>{checkpoint();set(b.dataset.clear,'');refresh()});
document.querySelectorAll('[data-image]').forEach(el=>el.onchange=async()=>{const file=el.files[0];if(!file||busy)return;const target=el.dataset.image;busy=true;const controls=[...document.querySelectorAll('button,input,select,textarea')].map(control=>[control,control.disabled]);controls.forEach(([control])=>control.disabled=true);document.body.inert=true;try{status('正在缩小、压缩并上传图片…');const prepared=await prepareUploadImage(file);const result=await api('/api/upload',prepared.blob,true);checkpoint();set(target,result.path);refresh();const size=n=>n>=1024*1024?(n/1024/1024).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';status('图片已处理：'+prepared.originalWidth+'×'+prepared.originalHeight+' → '+prepared.width+'×'+prepared.height+'；'+size(prepared.originalSize)+' → '+size(prepared.blob.size)+'。请保存草稿或发布。','dirty')}catch(e){status(e.message,'error');el.value=''}finally{busy=false;document.body.inert=false;controls.forEach(([control,disabled])=>{if(control.isConnected)control.disabled=disabled})}});
document.querySelectorAll('[data-related]').forEach(el=>el.onchange=()=>{checkpoint();const p=el.dataset.related,ids=path(p)||[];set(p,el.checked?[...new Set([...ids,el.value])]:ids.filter(v=>v!==el.value))});
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{if(b.dataset.add==='product'&&!data.categories.length){status('请先新增产品分类。','error');return}checkpoint();if(b.dataset.add==='category')data.categories.push({id:id(),title:tri(),description:tri(),image:''});if(b.dataset.add==='product')data.products.push({id:'P-'+Date.now().toString(36).toUpperCase(),name:tri(),category:data.categories[0].id,image:'',specs:{}});if(b.dataset.add==='section')data.sections.push({id:id(),type:$('#section-type').value,title:tri(),description:tri(),visible:true,columns:3,ratio:'4/3',items:[]});render();const entries=document.querySelectorAll('details.entry');if(entries.length){entries[entries.length-1].open=true;entries[entries.length-1].scrollIntoView({block:'center'})}});
document.querySelectorAll('[data-add-item]').forEach(b=>b.onclick=()=>{checkpoint();data.sections[+b.dataset.addItem].items.push({id:id(),title:tri(),description:tri(),image:'',productIds:[]});refresh();const s=document.querySelector(`[data-list="sections"][data-index="${b.dataset.addItem}"]`);s.open=true;const items=s.querySelectorAll('details');if(items.length)items[items.length-1].open=true});
document.querySelectorAll('[data-add-spec]').forEach(b=>b.onclick=()=>{checkpoint();data.products[+b.dataset.addSpec].specs['custom_'+Date.now()]={label:tri(),value:tri()};refresh()});
document.querySelectorAll('[data-del-spec]').forEach(b=>b.onclick=()=>{checkpoint();delete data.products[+b.dataset.delSpec].specs[b.dataset.key];refresh()});
document.querySelectorAll('.handle').forEach(h=>{h.ondragstart=e=>{const entry=h.closest('.entry');drag={list:entry.dataset.list,index:+entry.dataset.index};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',JSON.stringify(drag));entry.classList.add('dragging')};h.ondragend=()=>{drag=null;document.querySelectorAll('.dragging,.drag-over').forEach(e=>e.classList.remove('dragging','drag-over'))}});
document.querySelectorAll('.entry').forEach(entry=>{entry.ondragover=e=>{if(drag&&drag.list===entry.dataset.list){e.preventDefault();e.stopPropagation();entry.classList.add('drag-over')}};entry.ondragleave=()=>entry.classList.remove('drag-over');entry.ondrop=e=>{if(drag&&drag.list===entry.dataset.list){e.preventDefault();e.stopPropagation();move(drag.list,drag.index,+entry.dataset.index);drag=null}}});
if($('#product-search'))$('#product-search').oninput=e=>{document.querySelectorAll('[data-list="products"]').forEach(el=>{el.hidden=!el.querySelector('strong').textContent.toLowerCase().includes(e.target.value.toLowerCase())})};}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});$('#language').onchange=e=>{lang=e.target.value;refresh()};$('#undo').onclick=()=>{if(history.length){data=history.pop();dirty=true;render();status('已撤销，保存后生效。','dirty')}};
$('#save').onclick=()=>save().catch(e=>status(e.message,'error'));$('#publish').onclick=()=>{if(confirm('将当前内容发布到本地访客网站？线上服务器需上传导出包后更新。'))save(true).catch(e=>status(e.message,'error'))};
$('#preview').onclick=async()=>{const win=window.open('about:blank','site-preview');try{await save();if(win)win.location.href='index.html?preview=1';else status('浏览器阻止了预览窗口，请允许弹出窗口后重试。','error')}catch(e){win?.close();status(e.message,'error')}};
$('#export').onclick=async e=>{
 e.preventDefault();
 if(busy){status('保存或发布正在进行中，请完成后再导出。','dirty');return}
 try{
   const response=await fetch('/api/session',{cache:'no-store'});
   if(!response.ok)throw Error('无法核对发布版本，请检查本地服务。');
   const session=await response.json();
   if(session.token!==token)throw Error('管理服务已重启，请先备份当前草稿并刷新管理页。');
   if(busy)return;
   if((dirty||session.unpublished!==false)&&!confirm('当前草稿有未发布的修改。导出的 ZIP 只包含上一次发布到本地的版本。\n\n要导出最新内容，请点「取消」，先点「发布到本地网站」，再导出 ZIP。\n\n仍要导出上一次发布的版本吗？'))return;
   window.location.assign($('#export').href);
 }catch(error){status(error.message,'error')}
};
$('#backup').onclick=()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download='wire-portal-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('#import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const imported=JSON.parse(await file.text());if(!confirm('用此备份替换当前草稿？已发布网站保持不变。'))return;await api('/api/save',imported);checkpoint();data=imported;dirty=false;render();status('备份已导入并保存为草稿。请确认图片文件也已迁移。')}catch(err){status('导入失败：'+err.message,'error')}e.target.value=''};
window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
Promise.all([fetch('/api/session').then(r=>r.json()),fetch('/api/draft').then(r=>r.json())]).then(([session,draft])=>{token=session.token;data=draft;render();status('草稿已载入。编辑内容保存到本机项目；发布后可导出静态网站。')}).catch(()=>{status('管理服务未启动。请双击项目中的「启动管理.cmd」，通过打开的地址访问管理页面。','error');document.querySelectorAll('button').forEach(b=>b.disabled=true)});
})();
