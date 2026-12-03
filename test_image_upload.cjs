const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
async function run({width=4000,height=3000,size=4000000,sizes=[400000],mime='image/webp',invalid=false,type='image/jpeg'}={}) {
  let revoked=false, drawn, calls=0;
  const canvas={getContext:()=>({drawImage:(image,x,y,w,h)=>{drawn=[w,h]}}),toBlob:callback=>callback({size:sizes[Math.min(calls++,sizes.length-1)],type:mime})};
  const ctx={URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{revoked=true}},Image:class {naturalWidth=width;naturalHeight=height;set src(v){queueMicrotask(()=>invalid?this.onerror():this.onload())}},document:{createElement:()=>canvas}};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/image-upload.js','utf8'),ctx);
  const file={size,type};
  try {const result=await ctx.prepareUploadImage(file);return {result,drawn,calls,revoked,file};}
  catch(e){assert(revoked || type==='image/gif' || size>30*1024*1024);throw e;}
}
(async()=>{
  let r=await run();assert.deepEqual(r.drawn,[1600,1200]);assert.equal(r.result.blob.size,400000);assert(r.revoked);
  r=await run({width:1000,height:3000});assert.deepEqual(r.drawn,[533,1600]);
  r=await run({width:400,height:300,size:10000});assert.deepEqual(r.drawn,[400,300]);assert.equal(r.result.blob,r.file);
  r=await run({sizes:[900000,700000,450000]});assert.equal(r.calls,3);assert.equal(r.result.blob.size,450000);
  r=await run({mime:'image/png',sizes:[800000]});assert.equal(r.calls,1);assert.equal(r.result.blob.type,'image/png');
  await assert.rejects(run({invalid:true}),/无法读取图片/);
  await assert.rejects(run({type:'image/gif'}),/请选择/);
  await assert.rejects(run({size:31*1024*1024}),/30MB/);
  console.log('PASS: resize, portrait aspect ratio, no upscale, size fallback, quality steps, PNG fallback, cleanup and invalid uploads');
})().catch(e=>{console.error(e);process.exitCode=1});
