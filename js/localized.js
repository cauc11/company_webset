/* Static pages remain readable and navigable without JavaScript. */
(()=>{
  const lang=document.documentElement.lang;
  // Visiting a shared language URL must not overwrite a deliberate preference.
  document.querySelectorAll('.languages a').forEach(a=>{
    a.addEventListener('click',()=>{
      const chosen=a.getAttribute('hreflang');
      if(['zh','en','ru'].includes(chosen)){
        try{localStorage.setItem('lang',chosen)}catch{}
      }
    });
  });
  const params=new URLSearchParams(location.search);
  if(params.get('preview')==='1'){
    document.querySelectorAll('a[href]').forEach(a=>{
      const url=new URL(a.href);
      if(url.origin===location.origin && url.protocol===location.protocol){
        url.searchParams.set('preview','1');
        a.href=url.href;
      }
    });
  }
  const label={zh:'图片待添加',en:'Image coming soon',ru:'Изображение готовится'}[lang];
  document.querySelectorAll('img').forEach(img=>{
    const fallback=()=>{const div=document.createElement('div');div.className='placeholder';div.textContent=label;img.replaceWith(div)};
    img.addEventListener('error',fallback);
    if(img.complete&&!img.naturalWidth)fallback();
  });
})();
