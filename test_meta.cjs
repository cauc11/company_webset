// Consent logic only. No third-party requests are made by these tests.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('js/meta-consent.js','utf8');
function render({preview=false,choice=null,origin='https://example.org',lang='zh',id='123456789'}={}){
 const element=()=>({children:[],append(...items){this.children.push(...items)},setAttribute(){},focus(){},addEventListener(name,handler){this[name]=handler}});
 const head=element(),body=element(),footer=element(),window=element();
 const fields={'meta[name="ouke-pixel"]':{content:id},'meta[name="ouke-policy"]':{content:'https://example.org/privacy'},
   'link[rel="canonical"]':{href:'https://example.org/'+lang+'/contact.html'},'.footer-links':footer};
 const document={head,body,documentElement:{lang},querySelector:s=>fields[s],createElement:element};
 const localStorage={getItem:()=>choice,setItem:(k,v)=>{choice=v}};
 vm.runInNewContext(source,{document,window,URL,URLSearchParams,localStorage,location:{origin,protocol:'https:',search:preview?'?preview=1':''}});
 return {head,body,window,footer,panel:body.children[0]};
}
for(const opts of [{preview:true},{origin:'https://other.example.org'},{id:''}]){
 const ctx=render(opts);assert.equal(ctx.head.children.length,0);assert.equal(ctx.panel,undefined);
}
for(const lang of ['zh','en','ru']){
 const {head,window,panel,footer}=render({lang});
 assert.equal(head.children.length,0);assert.equal(window.fbq,undefined);
 panel.children[1].click();assert.equal(head.children.length,0);
 footer.children[0].click();panel.children[2].click();assert.equal(head.children.length,1);
 assert.equal(window.fbq.queue.at(-1)[1],'PageView');
 footer.children[0].click();panel.children[1].click();assert.equal(window.fbq.queue.at(-1)[1],'revoke');
 assert.equal(render({lang,choice:'no'}).head.children.length,0);
 assert.equal(render({lang,choice:'yes'}).head.children.length,1);
}
console.log('PASS: Meta opt-in, decline, revocation, preview and host restrictions');
