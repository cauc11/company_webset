// Exercise actual selection, search restore and quote code without network or a browser dependency.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const scripts=['enquiry','buyer'].map(n=>fs.readFileSync('js/'+n+'.js','utf8'));
const store=new Map();
function page(lang='zh',history={},storage=true,preview=false){
  function element(tag){
    const handlers={},attrs={};
    return {tag,children:[],value:'',dataset:{},textContent:'',hidden:false,open:false,
      setAttribute(k,v){attrs[k]=v},getAttribute:k=>attrs[k],
      addEventListener(k,fn){(handlers[k]??=[]).push(fn)},
      fire(k,event={}){for(const fn of handlers[k]||[])fn(event)},
      append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},
      querySelector:()=>null,showModal(){this.open=true},close(){this.open=false}};
  }
  const body=element('body'),window=element('window'),input=element('input'),filter=element('button');
  const products=['GW-008','FT-005'].map(id=>({id,name:id+' '+lang,specs:[]}));
  window.OUKE_PRODUCTS=products;
  const cards=products.map(p=>Object.assign(element('article'),{dataset:{item:p.id},textContent:p.name}));
  const picks=products.map(p=>Object.assign(element('button'),{dataset:{pick:p.id}}));
  filter.dataset.uses='["GW-008"]';
  const nodes={'.collection':body,'.search input':input,'.search':element('label'),'.found':element('p'),'.use-filter':element('div')};
  const lists={'[data-item]':cards,'[data-pick]':picks,'[data-uses]':[filter]};
  const document=Object.assign(element('document'),{
    documentElement:{lang},body,createElement:element,querySelector:s=>nodes[s],querySelectorAll:s=>lists[s]||[],
    dispatchEvent(e){assert(!JSON.stringify(e).includes('100 coils'))}
  });
  const sessionStorage={getItem(k){if(!storage)throw Error('blocked');return store.get(k)??null},
    setItem(k,v){if(!storage)throw Error('blocked');store.set(k,v)},removeItem(k){store.delete(k)}};
  const location=new URL('https://example.test/shop/'+lang+'/catalog.html'+(preview?'?preview=1':''));
  history.replaceState=s=>history.state=s;
  const ctx=vm.createContext({window,document,location,sessionStorage,history,URL,URLSearchParams,requestAnimationFrame:fn=>fn(),
    CustomEvent:class{constructor(type,args){this.detail=args.detail}}});
  for(const script of scripts)vm.runInContext(script,ctx);
  const [bar,modal]=body.children;
  const prepare=()=>{bar.children[2].fire('click');return modal.children[1].children[0]};
  return {window,history,input,filter,cards,picks,bar,modal,prepare};
}
const p=page();
p.input.value='GW008';p.input.fire('input');p.filter.fire('click');
assert.deepEqual(p.cards.map(c=>c.hidden),[false,true]);
p.picks.forEach(b=>b.fire('click'));
const text='GW-008 100 coils\nFT-005 6 pcs\n0.38 mm';
const edit=p.prepare();edit.value=text;edit.fire('input');p.modal.close();
assert.equal(p.prepare().value,text);
assert(!p.modal.children[2].children[1].href.includes('coils'));
assert(!JSON.stringify(p.history).includes('coils'));
const back=page('zh',p.history);
back.input.value='';back.window.fire('pageshow',{persisted:true});
assert.equal(back.input.value,'GW008');
assert.equal(back.filter.getAttribute('aria-pressed'),'true');
assert.deepEqual(back.cards.map(c=>c.hidden),[false,true]);
assert.equal(back.prepare().value,text);
assert.notEqual(page('ru').prepare().value,text);
assert(page('en').prepare().value.includes('GW-008'));
assert.equal(page('zh',{},true,true).bar.hidden,true);
assert.equal(page().prepare().value,text);
back.modal.close();back.bar.children[1].fire('click');
const fresh=page();
fresh.picks.forEach(b=>b.fire('click'));
assert.notEqual(fresh.prepare().value,text);
const blocked=page('en',{},false);
blocked.picks[0].fire('click');
const temp=blocked.prepare();temp.value=text;temp.fire('input');blocked.modal.close();
assert.equal(blocked.prepare().value,text);
console.log('PASS: search and filters on back, tab drafts, clear, language and preview isolation, blocked storage');
