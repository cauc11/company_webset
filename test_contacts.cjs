const fs=require('fs'),vm=require('vm'),assert=require('assert');
function render(site,lang='zh'){
 const data=JSON.parse(fs.readFileSync('data/published.json','utf8'));
 const {phones,emails,...base}=data.site;
 data.site={...base,email:'',phone:'',whatsapp:'',linkedin:'',telegram:'',facebook:'',instagram:'',youtube:'',...site};
 const app={innerHTML:''},ctx={window:{SITE_DATA:data},location:{pathname:'/contact.html',search:'?product=GW-001'},localStorage:{getItem:()=>lang},document:{documentElement:{},querySelector:()=>app,querySelectorAll:()=>[]},URL,URLSearchParams};
 vm.createContext(ctx);for(const file of ['js/i18n.js','js/site.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);return app.innerHTML;
}
for(const lang of ['zh','en','ru']){
 const html=render({whatsapp:'+86 138 0000 0000',linkedin:'https://www.linkedin.com/company/example/',telegram:'https://t.me/example',facebook:'https://www.facebook.com/example',instagram:'https://www.instagram.com/example/',youtube:'https://www.youtube.com/@example'},lang);
 assert.equal((html.match(/class="social-link"/g)||[]).length,6);
 assert(html.includes('https://wa.me/8613800000000?text=')&&html.includes('GW-001'));
 const chat=html.split('contact-channel--chat')[1].split('</section>')[0];
 const profiles=html.split('contact-channel--profiles')[1].split('</section>')[0];
 assert(chat.includes('WhatsApp')&&chat.includes('Telegram')&&!chat.includes('LinkedIn'));
 assert(profiles.includes('LinkedIn')&&!profiles.includes('WhatsApp')&&!profiles.includes('Telegram'));
 assert(!html.includes('target="_blank"'));
}
assert(!render({}).includes('class="social-link"'));
assert(!render({linkedin:'javascript:alert(1)',telegram:'https://user:password@example.com',whatsapp:'bad'}).includes('class="social-link"'));
console.log('PASS: six contact channels, three languages, inquiry prefilling, hidden empty and unsafe links');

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
 assert(html.includes('tel:+8613800000000')&&html.includes('tel:+861055550001'));
 assert(html.includes('mailto:sales%40example.com')&&html.includes('mailto:orders%40example.com'));
 assert.equal((html.match(/data-contact-copy/g)||[]).length,4);
 assert(html.includes('GW-001')&&(html.match(/class="contact-note"/g)||[]).length===1);
 assert(!html.includes('old@example.com')&&!html.includes('tel:+861055550000'));
}
assert(!render({...multiple,phones:[],emails:[]}).includes('class="contact-methods"'));
assert(render({phone:multiple.phone,email:multiple.email}).includes('mailto:old%40example.com'));
console.log('PASS: multiple phones and emails, WhatsApp match, empty lists, legacy fallback');

async function checkCopy({mobile,allowClipboard}){
 const callbacks={}, group={}, writes=[], status={matches:()=>true,setAttribute(){}};
 const link={textContent:'sales@example.com'};
 let prevented=false, selected=false;
 group.after=node=>{group.nextElementSibling=node};
 const ctx={
  navigator:{userAgent:mobile?'iPhone':'Desktop',clipboard:{writeText:async value=>{
   if(!allowClipboard)throw Error('Clipboard unavailable');
   writes.push(value);
  }}},
  document:{documentElement:{lang:'en',dataset:{}},querySelector:()=>group,
   createElement:()=>status,createRange:()=>({selectNodeContents(node){assert.equal(node,link)}}),
   addEventListener:(event,handler)=>{callbacks[event]=handler}},
  window:{getSelection:()=>({removeAllRanges(){},addRange(){selected=true}})}
 };
 vm.runInNewContext(fs.readFileSync('js/contact-actions.js','utf8'),ctx);
 if(mobile){assert(!callbacks.click);return}
 assert(status.textContent.includes('Click'));
 await callbacks.click({target:{closest:()=>link},preventDefault(){prevented=true}});
 assert(prevented);
 if(allowClipboard){assert.deepEqual(writes,['sales@example.com']);assert(status.textContent.includes('Copied'))}
 else{assert(selected);assert(status.textContent.includes('Ctrl+C'))}
}
Promise.all([checkCopy({mobile:true}),checkCopy({allowClipboard:true}),checkCopy({allowClipboard:false})])
 .then(()=>console.log('PASS: desktop copy, selection fallback, and mobile link behavior'))
 .catch(error=>{console.error(error);process.exitCode=1});
