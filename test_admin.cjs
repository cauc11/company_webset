const fs=require('fs'),vm=require('vm'),assert=require('assert');
const nodes=new Map();function node(s){if(!nodes.has(s))nodes.set(s,{innerHTML:'',textContent:'',value:'',classList:{toggle(){}},dataset:{},disabled:false});return nodes.get(s)}
const tabs=['layout','categories','products','guides','site'].map(tab=>({...node(tab),dataset:{tab}}));
const ctx={console,URL,Blob,setTimeout,crypto:require('crypto').webcrypto,window:{addEventListener(){}},document:{querySelector:node,querySelectorAll:s=>s==='[data-tab]'?tabs:[]},fetch:async url=>({json:async()=>url==='/api/session'?{token:'test'}:JSON.parse(fs.readFileSync('data/draft.json','utf8'))})};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/i18n.js','utf8'),ctx);vm.runInContext(fs.readFileSync('js/admin.js','utf8'),ctx);
setImmediate(async()=>{
 assert(node('#editor').innerHTML.includes('首页布局'));
 const initialFetch=ctx.fetch;
 let warned=false,downloaded=false;
 node('#export').href='/api/export';
 ctx.window.location={assign(url){assert.strictEqual(url,'/api/export');downloaded=true}};
 ctx.fetch=async url=>({ok:true,json:async()=>({token:'test',unpublished:true})});
 ctx.confirm=msg=>{warned=msg.includes('发布到本地网站');return false};
 await node('#export').onclick({preventDefault(){}});
 assert(warned&&!downloaded);
 ctx.fetch=async url=>({ok:true,json:async()=>({token:'test',unpublished:false})});
 await node('#export').onclick({preventDefault(){}});
 assert(downloaded);
 ctx.fetch=initialFetch;
 const defaults={zh:'WhatsApp / 电话',en:'WhatsApp / Phone',ru:'WhatsApp / Телефон'};
 for(const tab of tabs){
  tab.onclick();
  for(const lang of ['zh','en','ru']){
   node('#language').onchange({target:{value:lang}});
   const html=node('#editor').innerHTML;
   assert(html.length>100&&!html.includes('undefined'));
   if(tab.dataset.tab==='guides'){
    assert(html.includes('新增文章')&&html.includes('预览指南列表'));
    if(html.includes('data-list="guides"')){
     assert(html.includes('data-path="guides.0.title.'+lang+'"'));
     assert(html.includes('data-related="guides.0.productIds"'));
    }
   }
   if(tab.dataset.tab==='site'){
    assert(html.includes('WhatsApp 显示名称'));
    assert(html.includes('data-path="site.whatsappLabel.'+lang+'"'));
    assert(html.includes('placeholder="例如 '+defaults[lang]+'"'));
   }
  }
 }
 // Edit a throwaway copy. No network requests or changes to draft.json.
 const inserts={dataset:{}},edit={dataset:{},hasAttribute:()=>false};
 const remove={dataset:{}},preview={dataset:{}},previewWindow={location:{}};
 const count=JSON.parse(fs.readFileSync('data/draft.json','utf8')).guides?.length||0;
 let saved;
 ctx.fetch=async (url,req)=>{
  assert.strictEqual(url,'/api/save');
  saved=JSON.parse(req.body);
  return {ok:true,json:async()=>({ok:true})};
 };
 ctx.confirm=()=>true;
 ctx.window.open=()=>previewWindow;
 ctx.document.querySelector=sel=>sel.startsWith('details[')?{scrollIntoView(){}}:node(sel);
 const controls={'[data-tab]':tabs,'[data-guide-insert]':[inserts],'[data-path]':[edit],
                 '[data-delete]':[remove],'[data-guide-preview]':[preview]};
 ctx.document.querySelectorAll=sel=>controls[sel]||[];
 tabs.find(t=>t.dataset.tab==='guides').onclick();
 const root='guides.'+count;
 function insert(guideInsert,at){inserts.dataset={guideInsert,at};inserts.onclick()}
 insert('article','guides');
 insert('block',root+'.blocks');
 insert('row',root+'.blocks.1.table');
 insert('source',root+'.sources');
 await node('#save').onclick();
 const g=saved.guides[count];
 assert.strictEqual(g.visible,false);
 assert.deepStrictEqual(g.blocks[1].table[0][0],{zh:'',en:'',ru:''});
 assert.strictEqual(g.sources.length,1);
 edit.dataset.path=root+'.visible';edit.type='checkbox';edit.checked=true;edit.onchange();
 edit.dataset.path=root+'.title.en';edit.type='text';edit.value='A new guide';edit.onchange();
 node('#language').onchange({target:{value:'en'}});
 preview.dataset.guidePreview=String(count);
 await preview.onclick();
 assert.strictEqual(previewWindow.location.href,'en/guides/'+g.slug+'.html?preview=1');
 assert.strictEqual(saved.guides[count].title.en,'A new guide');
 remove.dataset={delete:'guides',index:String(count)};remove.onclick({preventDefault(){}});
 await node('#save').onclick();
 assert.strictEqual(saved.guides.length,count);
 node('#undo').onclick();await node('#save').onclick();
 assert.strictEqual(saved.guides[count].title.en,'A new guide');
 console.log('PASS: multilingual editor, WhatsApp names, guide creation, blocks, table, visibility, preview, delete and undo');
});
