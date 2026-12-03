const fs=require('fs'),vm=require('vm'),assert=require('assert');
const data=JSON.parse(fs.readFileSync('data/published.json','utf8'));
assert(data.products.length>0);
for(const lang of ['zh','en','ru'])for(const pathname of ['/index.html','/catalog.html','/contact.html','/products/galvanized-wire.html'])for(const search of ['', '?product=GW-001']){
 const app={innerHTML:''},ctx={window:{SITE_DATA:data},location:{pathname,search},localStorage:{getItem:()=>lang},document:{documentElement:{},querySelector:()=>app,querySelectorAll:()=>[]},URLSearchParams,console};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/i18n.js','utf8'),ctx);vm.runInContext(fs.readFileSync('js/site.js','utf8'),ctx);
 assert(app.innerHTML.includes('site-header'));assert(!app.innerHTML.includes('undefined'));assert(!app.innerHTML.includes('YOUR_FORMSPREE_ID'));
 if(pathname==='/catalog.html'&&search==='')assert.equal((app.innerHTML.match(/<article/g)||[]).length,data.products.length);
 if(pathname==='/products/galvanized-wire.html'&&search==='')assert.equal((app.innerHTML.match(/<article/g)||[]).length,data.products.filter(p=>p.category==='galvanized_wire').length);
 if(pathname==='/catalog.html'&&search)assert(app.innerHTML.includes('<table>'));
}
for(const p of data.products)if(p.image)assert(fs.existsSync(p.image));
console.log('PASS: 24 rendering combinations, product counts, legacy routes, detail pages and image references');
