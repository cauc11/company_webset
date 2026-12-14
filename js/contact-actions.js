/* Display-only contact details. Never invoke an app or navigate to a profile. */
(()=>{
  'use strict';
  const language=(document.documentElement.lang||'en').split('-')[0];
  const [done,manual]=({
    zh:['已复制','已选中文字，请用系统的复制功能。'],
    en:['Copied','Text selected. Use your device’s Copy command.'],
    ru:['Скопировано','Текст выделен. Используйте команду «Копировать».']
  })[language]||['Copied','Select and copy the text.'];

  document.querySelectorAll('[data-contact-copy]').forEach(button=>{
    const field=button.closest('.copy-field');
    const value=field.querySelector('.contact-value');
    const label=button.querySelector('span');
    const original=label.textContent;
    const status=document.createElement('small');
    status.className='copy-feedback';
    status.setAttribute('role','status');
    field.append(status);
    let timer;
    button.hidden=false;
    button.addEventListener('click',async()=>{
      clearTimeout(timer);
      status.textContent='';
      try{
        await navigator.clipboard.writeText(value.textContent);
        label.textContent=done;
        button.classList.add('copied');
        status.classList.add('voice-only');
        status.textContent=done;
      }catch{
        status.classList.remove('voice-only');
        const selection=window.getSelection();
        if(selection){
          const range=document.createRange();
          range.selectNodeContents(value);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        status.textContent=manual;
      }
      timer=setTimeout(()=>{
        button.classList.remove('copied');
        label.textContent=original;
        status.textContent='';
      },3500);
    });
  });
})();
