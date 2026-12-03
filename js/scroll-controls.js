/* Keyboard-accessible page navigation, shared by static and draft pages. */
(()=>{'use strict';
 if(document.getElementById('scroll-controls'))return;
 const panel=document.createElement('nav');panel.id='scroll-controls';panel.className='scroll-controls';
 const top=document.createElement('button'),bottom=document.createElement('button');
 top.type=bottom.type='button';top.textContent='↑';bottom.textContent='↓';
 panel.append(top,bottom);document.body.append(panel);
 function labels(){
  const lang=(document.documentElement.lang||'en').split('-')[0];
  const text=({zh:['页面快速导航','回到顶部','直达底部'],en:['Page shortcuts','Back to top','Go to bottom'],ru:['Навигация по странице','Наверх','Вниз']})[lang]||['Page shortcuts','Back to top','Go to bottom'];
  panel.setAttribute('aria-label',text[0]);[top,bottom].forEach((b,i)=>{b.title=text[i+1];b.setAttribute('aria-label',text[i+1])});
 }
 function jump(toBottom){
  const height=Math.max(document.documentElement.scrollHeight,document.body.scrollHeight);
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({top:toBottom?Math.max(0,height-window.innerHeight):0,behavior:reduce?'instant':'smooth'});
 }
 top.addEventListener('click',()=>jump(false));bottom.addEventListener('click',()=>jump(true));labels();
 new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
