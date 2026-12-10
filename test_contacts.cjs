const fs=require('fs'),vm=require('vm'),assert=require('assert');
function render(site,lang='zh'){
 const data=JSON.parse(fs.readFileSync('data/published.json','utf8'));data.site={...data.site,email:'',phone:'',whatsapp:'',linkedin:'',telegram:'',facebook:'',instagram:'',youtube:'',...site};
 const app={innerHTML:''},ctx={window:{SITE_DATA:data},location:{pathname:'/contact.html',search:'?product=GW-001'},localStorage:{getItem:()=>lang},document:{documentElement:{},querySelector:()=>app,querySelectorAll:()=>[]},URL,URLSearchParams};
 vm.createContext(ctx);for(const file of ['js/i18n.js','js/site.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);return app.innerHTML;
}
for(const lang of ['zh','en','ru']){
 const html=render({whatsapp:'+86 138 0000 0000',linkedin:'https://www.linkedin.com/company/example/',telegram:'https://t.me/example',facebook:'https://www.facebook.com/example',instagram:'https://www.instagram.com/example/',youtube:'https://www.youtube.com/@example'},lang);
 assert.equal((html.match(/class="social-link"/g)||[]).length,6);
 assert(html.includes('https://wa.me/8613800000000?text='));assert(html.includes('GW-001'));assert(html.includes('rel="noopener noreferrer"'));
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
 assert(html.includes('GW-001')&&(html.match(/class="contact-note"/g)||[]).length===1);
 assert(!html.includes('old@example.com')&&!html.includes('tel:+861055550000'));
}
assert(!render({...multiple,phones:[],emails:[]}).includes('class="contact-methods"'));
assert(render({phone:multiple.phone,email:multiple.email}).includes('mailto:old%40example.com'));
console.log('PASS: multiple phones and emails, WhatsApp match, empty lists, legacy fallback');
