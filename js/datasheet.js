/* Offline A4 datasheet. Browser fonts cover CJK and Cyrillic without a font server.
   The accessible HTML table and browser print layout remain available as text. */
(()=>{
'use strict';
const button=document.querySelector('[data-pdf]'),product=document.querySelector('.product');
if(!button||!product)return;
const lang=document.documentElement.lang;
const title={zh:'产品规格',en:'Specification sheet',ru:'Характеристики'}[lang];
function makePDF(images){
  const parts=[],offsets=[0],encode=new TextEncoder();
  let bytes=0;
  function add(data){
    const part=typeof data==='string'?encode.encode(data):data;
    parts.push(part);bytes+=part.length;
  }
  function obj(id,header,payload){
    offsets[id]=bytes;add(id+' 0 obj\n'+header);
    if(payload){add('\nstream\n');add(payload);add('\nendstream')}
    add('\nendobj\n');
  }
  add('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  images.forEach((image,i)=>{
    const id=3+i*3,command=encode.encode('q 595 0 0 842 0 0 cm /Sheet Do Q');
    obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Sheet '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
    obj(id+1,'<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>',image);
    obj(id+2,'<< /Length '+command.length+' >>',command);
  });
  const xref=bytes;
  add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  offsets.slice(1).forEach(offset=>add(String(offset).padStart(10,'0')+' 00000 n \n'));
  add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
async function download(){
  const canvas=document.createElement('canvas');
  canvas.width=1240;canvas.height=1754;
  const ctx=canvas.getContext('2d'),pages=[],ink='#14323a',accent='#006856';
  let y=0;
  const face=(size,weight=400)=>{ctx.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",Arial,sans-serif'};
  function lines(text,maxWidth){
    let line='';const result=[];
    for(const word of text.split(/(\s+|[\u3000-\u9fff])/u)){
      if(!word)continue;
      if(ctx.measureText(line+word).width>maxWidth&&line){
        // Keep Chinese commas, stops and closing punctuation on the preceding line.
        if(lang==='zh'&&/^[。！、，；：？）】]/u.test(word)){result.push((line+word).trim());line='';continue}
        result.push(line.trim());line='';
      }
      if(ctx.measureText(word).width>maxWidth){
        for(const ch of word){
          if(ctx.measureText(line+ch).width>maxWidth){result.push(line);line=''}
          line+=ch;
        }
      }else line+=word;
    }
    if(line.trim())result.push(line.trim());
    return result.length?result:[''];
  }
  function start(){
    ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);
    ctx.fillStyle=ink;ctx.fillRect(0,0,1240,126);
    ctx.fillStyle='white';face(31,700);ctx.fillText(product.dataset.company,64,76,1100);
    ctx.fillStyle=accent;face(27,600);ctx.fillText(title+'   /   '+product.dataset.product,64,183,1100);
    ctx.fillStyle=ink;face(42,700);y=252;
    for(const line of lines(product.querySelector('h1').textContent,1100)){
      ctx.fillText(line,64,y);y+=52;
    }
  }
  async function finish(){
    ctx.fillStyle=ink;ctx.fillRect(64,1642,1110,2);face(24);
    const canonical=document.querySelector('link[rel="canonical"]');
    if(canonical)ctx.fillText(new URL(canonical.href).hostname,716,1694,375);
    ctx.fillText(product.dataset.email,64,1694,950);ctx.fillText(String(pages.length+1),1135,1694);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.95));
    pages.push(new Uint8Array(await blob.arrayBuffer()));
  }
  start();
  face(26);
  for(const line of lines(product.querySelector('.intro').textContent,1100)){
    if(y>1570){await finish();start();face(26)}
    ctx.fillText(line,64,y);y+=38;
  }
  y+=8;
  for(const row of product.querySelectorAll('tr')){
    face(25,600);const label=lines(row.cells[0].textContent,250);
    face(25);const content=lines(row.cells[1].textContent,786);
    const n=Math.max(label.length,content.length);
    if(y+Math.min(1250,36*n+30)>1600){await finish();start()}
    for(let i=0;i<n;i++){
      if(y+65>1600){await finish();start()}
      ctx.fillStyle='#eff6f3';ctx.fillRect(64,y,288,36+(i===n-1?24:0));
      ctx.fillStyle=accent;face(25,600);ctx.fillText(label[i]||'',80,y+37);
      ctx.fillStyle=ink;face(25);ctx.fillText(content[i]||'',374,y+37);
      y+=36;
    }
    y+=24;ctx.fillStyle='#c8dcd6';ctx.fillRect(64,y,1110,2);
  }
  const photo=product.querySelector('.media img'),list=product.querySelector('.checklist p');
  const withPhoto=photo&&photo.complete&&photo.naturalWidth&&location.protocol!=='file:'&&new URL(photo.src).origin===location.origin;
  if(y<1280&&(list||withPhoto)){
    y+=48;
    if(withPhoto){
      const scale=Math.min(420/photo.naturalWidth,270/photo.naturalHeight);
      ctx.drawImage(photo,64,y,photo.naturalWidth*scale,photo.naturalHeight*scale);
      const note=product.querySelector('.image-caption');
      ctx.fillStyle=ink;face(19);
      if(note)ctx.fillText(note.textContent,64,y+photo.naturalHeight*scale+29,420);
    }
    if(list){
      const left=withPhoto?528:64;
      face(24);
      const text=lines(list.textContent,1160-left);
      if(y+70+text.length*34<1620){
        ctx.fillStyle=accent;face(26,600);
        ctx.fillText(product.querySelector('.checklist summary').textContent,left,y+32,1160-left);
        ctx.fillStyle=ink;face(24);
        text.forEach((line,i)=>ctx.fillText(line,left,y+84+34*i));
      }
    }
  }
  await finish();
  const url=URL.createObjectURL(makePDF(pages)),a=document.createElement('a');
  a.href=url;a.download='OUKE-'+product.dataset.product.replace(/[^\w-]/g,'_')+'-'+lang+'.pdf';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
button.hidden=false;
button.addEventListener('click',async()=>{
  button.disabled=true;
  try{await download()}catch{window.print()}finally{button.disabled=false}
});
})();
