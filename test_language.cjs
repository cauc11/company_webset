const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
function route({saved=null,languages,language,blocked=false,pathname='/index.html',search='',hash=''}={}){
 let result;
 const ctx={window:{SITE_DATA:{},SEO_ROUTES:{home:'index.html',catalog:'catalog.html',contact:'contact.html',products:{'GW-001':'product-gw-001.html'},categories:{galvanized_wire:'category-wire.html'}}},location:{pathname,search,hash,replace:value=>result=value},navigator:{languages,language},localStorage:{getItem:()=>{if(blocked)throw Error('Blocked');return saved}},URLSearchParams};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/site.js','utf8'),ctx);return result;
}
assert.equal(route({languages:['zh-CN','en']}),'zh/index.html');
assert.equal(route({languages:['zh-TW']}),'zh/index.html');
assert.equal(route({languages:['ru-RU','en']}),'ru/index.html');
assert.equal(route({languages:['en-US','ru']}),'en/index.html');
assert.equal(route({languages:['fr-FR','ru']}),'ru/index.html');
assert.equal(route({languages:['de-DE']}),'en/index.html');
assert.equal(route({languages:[],language:'RU_ru'}),'ru/index.html');
assert.equal(route(), 'en/index.html');
assert.equal(route({saved:'zh',languages:['ru']}),'zh/index.html');
assert.equal(route({saved:'bad',languages:['ru']}),'ru/index.html');
assert.equal(route({blocked:true,languages:['ru']}),'ru/index.html');
assert.equal(route({languages:['ru'],pathname:'/company/catalog.html',search:'?product=GW-001',hash:'#specs'}),'ru/product-gw-001.html#specs');
assert.equal(route({languages:['en'],pathname:'/products/galvanized-wire.html'}),'../en/category-wire.html');
assert.equal(route({languages:['en'],pathname:'/contact.html',search:'?product=GW-001'}),'en/contact.html?product=GW-001');
let stored='zh',click;
const link={addEventListener:(event,fn)=>{click=fn},getAttribute:()=> 'en'};
const ctx={document:{documentElement:{lang:'ru'},querySelectorAll:selector=>selector==='.languages a'?[link]:[]},location:{search:'',replace:()=>{throw Error('Explicit language redirected')}},localStorage:{setItem:(key,value)=>{stored=value}},URLSearchParams};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/localized.js','utf8'),ctx);
assert.equal(stored,'zh');click();assert.equal(stored,'en');
console.log('PASS: browser preference order, regional tags, fallback, remembered choice, unavailable storage, legacy routes and explicit language URLs');
