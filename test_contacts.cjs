const fs=require('fs'),vm=require('vm'),assert=require('assert');
function render(site,lang='zh'){
 const data=JSON.parse(fs.readFileSync('data/published.json','utf8'));
 const {phones,emails,whatsappLabel,...base}=data.site;
 data.site={...base,email:'',phone:'',whatsapp:'',linkedin:'',telegram:'',facebook:'',instagram:'',youtube:'',...site};
 const app={innerHTML:''},ctx={window:{SITE_DATA:data},location:{pathname:'/contact.html',search:'?product=GW-001'},localStorage:{getItem:()=>lang},document:{documentElement:{},querySelector:()=>app,querySelectorAll:()=>[]},URL,URLSearchParams};
 vm.createContext(ctx);for(const file of ['js/i18n.js','js/site.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);return app.innerHTML;
}
for(const lang of ['zh','en','ru']){
 const html=render({whatsapp:'+86 138 0000 0000',linkedin:'https://www.linkedin.com/company/example/',telegram:'https://t.me/example',facebook:'https://www.facebook.com/example',instagram:'https://www.instagram.com/example/',youtube:'https://www.youtube.com/@example'},lang);
 const body=html.split('<main')[1].split('</main>')[0];
 assert.equal((body.match(/data-contact-copy/g)||[]).length,5);
 assert.equal((body.match(/<a /g)||[]).length,1);
 assert(body.includes('href="https://www.facebook.com/example"'));
 assert(!/<form |mailto:|wa\.me\/|tel:/.test(body));
 assert(body.includes('>+8613800000000</bdi>'));
 assert(body.includes('LinkedIn')&&body.includes('Telegram')&&body.includes('Instagram'));
}
assert(!render({}).includes('data-contact-copy'));
assert(!render({linkedin:'javascript:alert(1)',telegram:'https://user:password@example.com',whatsapp:'bad'}).includes('data-contact-copy'));
console.log('PASS: Facebook Page and five copy-only channels in three languages, hidden empty and unsafe values');

for(const [lang,name] of Object.entries({zh:'测试企业',en:'Example Company',ru:'Пример компании'})){
 const html=render({brand:{zh:'测试企业',en:'Example Company',ru:'Пример компании'}},lang);
 assert(html.includes(name));assert(!html.includes('[object Object]'));
}
assert(render({brand:{zh:'中文企业',en:'',ru:''}},'ru').includes('中文企业'));
assert(render({brand:'Legacy Brand'},'en').includes('Legacy Brand'));
console.log('PASS: multilingual brand, Chinese fallback and legacy brand');

const multiple={
 phone:'+86 10 5555 0000', email:'old@example.com',
 phones:['+86 138 0000 0000','+86 10 5555 0001'],
 emails:['sales@example.com','orders@example.com'], whatsapp:'+8613800000000'
};
for(const lang of ['zh','en','ru']){
 const html=render(multiple,lang);
 assert(html.includes('>+8613800000000</bdi>')&&html.includes('>+86 10 5555 0001</bdi>'));
 assert(html.includes('>sales@example.com</bdi>')&&html.includes('>orders@example.com</bdi>'));
 assert.equal((html.match(/data-contact-copy/g)||[]).length,4);
 const groups=Array.from(html.matchAll(/<dl class="contact-group">(.*?)<\/dl>/gs),
  group=>Array.from(group[1].matchAll(/<bdi[^>]*>(.*?)<\/bdi>/g),m=>m[1]));
 assert.deepStrictEqual(groups,[['+8613800000000','+86 10 5555 0001'],multiple.emails]);
 assert(!html.includes('old@example.com')&&!html.includes('>+86 10 5555 0000</bdi>'));
}
assert(!render({...multiple,phones:[],emails:[],whatsapp:''}).includes('contact-group'));
assert.equal(render({...multiple,phones:[],whatsapp:''}).match(/class="contact-group"/g).length,1);
assert(render({phone:multiple.phone,email:multiple.email}).includes('>old@example.com</bdi>'));
const custom={...multiple,whatsappLabel:{zh:' 外贸 <销售> ',en:'Export sales',ru:' '}};
assert(render(custom).includes('外贸 &lt;销售&gt;</dt>'));
assert(render(custom,'en').includes('Export sales</dt>'));
assert(render(custom,'ru').includes('WhatsApp / Телефон</dt>'));
assert(render({...custom,phones:[]},'ru').includes('WhatsApp</dt>'));
assert(!render({...custom,whatsapp:''},'en').includes('Export sales'));
console.log('PASS: shared WhatsApp number, legacy contacts, localized custom labels and defaults');

async function checkCopy(mobile,allowClipboard,value='sales@example.com',lang='en'){
 let action,feedback,selected=false;
 const text={textContent:value}, label={textContent:'Copy'},writes=[];
 const field={querySelector:()=>text,append:el=>{feedback=el}};
 const button={hidden:true,closest:()=>field,querySelector:()=>label,classList:{add(){},remove(){}},
   addEventListener:(type,handler)=>{if(type==='click')action=handler}};
 const ctx={
  clearTimeout(){},setTimeout(){},navigator:{userAgent:mobile?'iPhone':'Desktop',clipboard:{writeText:async value=>{
   if(!allowClipboard)throw Error('Clipboard unavailable');writes.push(value);
  }}},
  document:{documentElement:{lang},querySelectorAll:()=>[button],
   createElement:()=>({classList:{add(){},remove(){}},setAttribute(){}}),
   createRange:()=>({selectNodeContents(node){assert.equal(node,text)}})},
  window:{getSelection:()=>({removeAllRanges(){},addRange(){selected=true}})}
 };
 vm.runInNewContext(fs.readFileSync('js/contact-actions.js','utf8'),ctx);
 assert(!button.hidden);
 await action();
 if(allowClipboard){assert.deepEqual(writes,[value]);assert.equal(label.textContent,{en:'Copied',zh:'已复制',ru:'Скопировано'}[lang])}
 else{assert(selected);assert(feedback.textContent.includes({en:'selected',zh:'选中',ru:'выделен'}[lang]))}
}
const checks=[checkCopy(true,true),checkCopy(false,true),checkCopy(false,false),checkCopy(true,false)];
for(const guide of JSON.parse(fs.readFileSync('data/draft.json','utf8')).guides||[]){
 for(const lang of ['zh','en','ru']){
  checks.push(checkCopy(false,true,guide.enquiry[lang],lang),checkCopy(true,false,guide.enquiry[lang],lang));
 }
}
Promise.all(checks)
 .then(()=>console.log('PASS: contact and guide text, multilingual copy and manual selection fallback'))
 .catch(error=>{console.error(error);process.exitCode=1});
