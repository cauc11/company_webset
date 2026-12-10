(()=>{
  const mobile=navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  if(mobile)return;

  const copyText={
    zh:['点击号码或邮箱即可复制','已复制','请按 Ctrl+C 或 ⌘C 复制选中的内容'],
    en:['Click a phone number or email address to copy it','Copied','Press Ctrl+C or ⌘C to copy the selected text'],
    ru:['Нажмите на номер или адрес, чтобы скопировать','Скопировано','Нажмите Ctrl+C или ⌘C, чтобы скопировать выделенный текст']
  };
  function messages(){
    return copyText[document.documentElement.lang.split('-')[0]] || copyText.en;
  }
  function notice(){
    const group=document.querySelector('.contact-methods');
    if(!group)return null;
    let status=group.nextElementSibling;
    if(!status?.matches('.contact-copy-status')){
      status=document.createElement('p');
      status.className='contact-copy-status';
      status.setAttribute('role','status');
      group.after(status);
    }
    status.textContent=messages()[0];
    return status;
  }
  document.documentElement.dataset.copyContacts='';
  notice();
  document.addEventListener('click',async event=>{
    const link=event.target.closest('a[data-contact-copy]');
    if(!link){
      if(event.target.closest('[data-lang]'))notice();
      return;
    }
    event.preventDefault();
    const value=link.textContent.trim();
    const status=notice();
    if(!status)return;
    const [,copied,manual]=messages();
    try{
      await navigator.clipboard.writeText(value);
      status.textContent=copied+' · '+value;
    }catch{
      const range=document.createRange();
      range.selectNodeContents(link);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent=manual;
    }
  });
})();
