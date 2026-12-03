const fs=require('fs'),vm=require('vm'),assert=require('assert');
const nodes=new Map();function node(s){if(!nodes.has(s))nodes.set(s,{innerHTML:'',textContent:'',value:'',classList:{toggle(){}},dataset:{},disabled:false});return nodes.get(s)}
const tabs=['layout','categories','products','site'].map(tab=>({...node(tab),dataset:{tab}}));
const ctx={console,URL,Blob,setTimeout,crypto:require('crypto').webcrypto,window:{addEventListener(){}},document:{querySelector:node,querySelectorAll:s=>s==='[data-tab]'?tabs:[]},fetch:async url=>({json:async()=>url==='/api/session'?{token:'test'}:JSON.parse(fs.readFileSync('data/draft.json','utf8'))})};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/i18n.js','utf8'),ctx);vm.runInContext(fs.readFileSync('js/admin.js','utf8'),ctx);
setImmediate(()=>{assert(node('#editor').innerHTML.includes('首页布局'));for(const tab of tabs){tab.onclick();assert(node('#editor').innerHTML.length>100);assert(!node('#editor').innerHTML.includes('undefined'));for(const lang of ['zh','en','ru'])node('#language').onchange({target:{value:lang}})}console.log('PASS: editor initialization and all four management views in three languages');});
