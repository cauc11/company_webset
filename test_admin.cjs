const fs=require('fs'),vm=require('vm'),assert=require('assert');
const nodes=new Map();function node(s){if(!nodes.has(s))nodes.set(s,{innerHTML:'',textContent:'',value:'',classList:{toggle(){}},dataset:{},disabled:false});return nodes.get(s)}
const tabs=['layout','categories','products','site'].map(tab=>({...node(tab),dataset:{tab}}));
const ctx={console,URL,Blob,setTimeout,crypto:require('crypto').webcrypto,window:{addEventListener(){}},document:{querySelector:node,querySelectorAll:s=>s==='[data-tab]'?tabs:[]},fetch:async url=>({json:async()=>url==='/api/session'?{token:'test'}:JSON.parse(fs.readFileSync('data/draft.json','utf8'))})};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/i18n.js','utf8'),ctx);vm.runInContext(fs.readFileSync('js/admin.js','utf8'),ctx);
setImmediate(()=>{
 assert(node('#editor').innerHTML.includes('首页布局'));
 const defaults={zh:'WhatsApp / 电话',en:'WhatsApp / Phone',ru:'WhatsApp / Телефон'};
 for(const tab of tabs){
  tab.onclick();
  for(const lang of ['zh','en','ru']){
   node('#language').onchange({target:{value:lang}});
   const html=node('#editor').innerHTML;
   assert(html.length>100&&!html.includes('undefined'));
   if(tab.dataset.tab==='site'){
    assert(html.includes('WhatsApp 显示名称'));
    assert(html.includes('data-path="site.whatsappLabel.'+lang+'"'));
    assert(html.includes('placeholder="例如 '+defaults[lang]+'"'));
   }
  }
 }
 console.log('PASS: editor views and WhatsApp display names in three languages');
});
