(function behavior(){
  const $ = (s, parent = document) => parent.querySelector(s);
  const all = (s, parent = document) => [...parent.querySelectorAll(s)];
  const root = document.documentElement;
  const zh = root.lang.startsWith('zh');
  root.classList.add('js');
  // Avoid transitioning from the platform's unstyled button / link colors.
  requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.remove('boot')));
  const t = (a,b) => zh ? b : a;
  const header = $('.site-header');
  const nav = $('.site-nav');
  const menu = $('.menu-toggle');
  const links = all('a',nav);
  const sections = links.map(a=>$(a.hash));
  const lang = $('.language');
  const alt = lang.getAttribute('href');
  const years = $('.years');
  const layouts = $('.layouts');
  const paperList = $('.publications');
  const progress = $('.progress');
  const historyLine = $('.timeline');
  const papers = all('.publication');
  const theme = $('.theme');
  const dialog = $('#citation');
  const formats = $('.formats');
  const pre = $('pre',dialog);
  const download = $('.download');
  const status = $('.status',dialog);
  let year = '', current = -1, selected, downloadUrl;
  function setTheme(dark){
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute('aria-pressed',String(dark));
    theme.title = t(dark?'Light mode':'Dark mode',dark?'浅色模式':'深色模式');
    $('meta[name="theme-color"]').content = dark ? '#0b192b' : '#eff7ff';
  }
  setTheme(root.dataset.theme === 'dark');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  let activeSwitch;
  theme.onclick = ()=>{
    const change=()=>{
      setTheme(root.dataset.theme!=='dark');
      try{ localStorage.setItem('jh-theme',root.dataset.theme) }catch{}
    };
    if(!document.startViewTransition || reduce.matches || $('.hero.still')) return change();
    activeSwitch?.skipTransition();
    const box=theme.getBoundingClientRect();
    const x=box.left+box.width/2, y=box.top+box.height/2;
    root.style.setProperty('--origin',x+'px '+y+'px');
    root.style.setProperty('--reach',Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+'px');
    root.classList.add('switching');
    const transition = document.startViewTransition(change);
    // A second click or a backgrounded tab can skip the visual transition.
    transition.ready.catch(()=>{});
    const finish=()=>{if(activeSwitch===transition) root.classList.remove('switching')};
    activeSwitch=transition;
    transition.finished.then(finish, finish);
  };
  function toggleMenu(open) {
    header.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.onclick = ()=>{const open = !header.classList.contains('open'); toggleMenu(open); if(open) links[0].focus({preventScroll:true})};
  document.addEventListener('click',e=>{if(!menu.contains(e.target)) toggleMenu(false)});
  document.addEventListener('focusin',e=>{if(!header.contains(e.target)) toggleMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&header.classList.contains('open')){toggleMenu(false);menu.focus()}
  });
  function slide(group){
    const item = $('[aria-current],[aria-pressed=true]',group);
    if(!item?.offsetWidth) return;
    group.style.setProperty('--pill-w', item.offsetWidth+'px');
    group.style.setProperty('--pill-x', item.offsetLeft+'px');
    group.classList.add('ready');
  }
  function layoutFor(button, animate=false) {
    const mode = button.dataset.layout;
    const moving = animate && !reduce.matches && !$('.hero.still');
    const visible = moving ? papers.filter(p=>!p.hidden) : [];
    const frames = visible.map(p=>{
      const art = $('.art',p);
      art.getAnimations().forEach(a=>a.cancel());
      return art.getBoundingClientRect();
    });
    const narrow = matchMedia('(max-width:530px)').matches;
    paperList.classList.toggle('gallery', mode==='grid');
    for (const image of all('img.study',paperList)) {
      if (!image.dataset.listSizes) image.dataset.listSizes = image.sizes;
      image.sizes = mode==='grid' ? 'auto, (max-width:600px) 90vw, (max-width:760px) 540px, (max-width:1300px) 42vw, 560px' : image.dataset.listSizes;
    }
    all('button', layouts).forEach(b=>{
      b.setAttribute('aria-pressed',String(b===button));
      b.title=b.getAttribute('aria-label');
    });
    if (narrow && animate && button.matches(':focus-visible')) $('[aria-pressed="false"]',layouts).focus({preventScroll:true});
    slide(layouts);
    if (animate) {
      try { localStorage.setItem('jh-layout',mode) } catch {}
      // Keep each artwork in view as it travels between the two layouts.
      visible.forEach((p,i)=>{
        const art=$('.art',p), copy=$('.pub-content',p);
        const a=frames[i], b=art.getBoundingClientRect();
        if (b.top>innerHeight || b.bottom<0 || !a.width || !b.width) return;
        const dx=a.left-b.left, dy=a.top-b.top;
        const ratio=a.width/b.width;
        const from = 'translate(' + dx + 'px,' + dy + 'px) scale(' + ratio + ')';
        const onscreen=a.top<innerHeight && a.bottom>0;
        const opts={duration:510, easing:'cubic-bezier(.22,.78,.26,1)',fill:'backwards'};
        art.animate([{transform:onscreen?from:'translateY(12px)',opacity:onscreen?.84:0,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0',opacity:1}],opts);
        copy.animate([{opacity:0, transform:'translateY(8px)'},{opacity:1,transform:'none'}],{...opts,delay:85,duration:375});
      });
      schedule();
    }
  }
  all('button',layouts).forEach(b=>b.onclick=()=>{
    if(b.getAttribute('aria-pressed')!=='true') layoutFor(b,true);
  });
  let preference;
  try { preference=localStorage.getItem('jh-layout') } catch {}
  layoutFor($(preference==='grid'?'[data-layout="grid"]':'[data-layout="list"]',layouts));
  function languageTarget(){
    lang.setAttribute('href',alt + (year ? '?year='+year : '') + (current>0 ? links[current].hash : ''));
  }
  function update(){
    const top = header.offsetHeight;
    const bounds=historyLine.getBoundingClientRect();
    const progressY=Math.max(0, Math.min(1, (innerHeight*.81-bounds.top) / (bounds.height*.8)));
    historyLine.style.setProperty('--length',progressY.toFixed(3));
    let index = 0;
    const positions = sections.map(s=>s.getBoundingClientRect().top);
    if (scrollY+innerHeight >= root.scrollHeight-2){
      const target = links.findIndex(a=>a.hash===location.hash);
      index = target>=2 && positions[target]>=top-2 ? target : links.length-1;
    } else {
      positions.forEach((y,i)=>{ if(y<=top+Math.min(90,innerHeight*.12)) index=i });
    }
    header.classList.toggle('scrolled',scrollY>12);
    const fraction = Math.max(0,Math.min(1,scrollY/Math.max(1,root.scrollHeight-innerHeight)));
    progress.style.setProperty('--read',(1-fraction).toFixed(4));
    if(current===index) return;
    current=index;
    links.forEach((link,i)=>{
      if(i===index) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    slide(nav);
    languageTarget();
  }
  let queued=false;
  function schedule(){
    if(queued) return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;update()});
  }
  addEventListener('hashchange',schedule);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',()=>{toggleMenu(false);all('.segmented').forEach(slide);schedule()});
  addEventListener('pageshow',schedule);
  document.fonts?.ready.then(()=>{all('.segmented').forEach(slide);schedule()});
  if (!reduce.matches && 'IntersectionObserver' in window) {
    const reveal=new IntersectionObserver(entries=>{
      entries.forEach(({target,isIntersecting,boundingClientRect})=>{
        if(!isIntersecting) return;
        reveal.unobserve(target);
        if(boundingClientRect.top>0 && !$('.hero.still') && !reduce.matches) {
          target.animate([{opacity:.25,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:530,easing:'cubic-bezier(.22,.72,.23,1)'});
        }
      });
    },{threshold:.035});
    for(const el of all('.art,.timeline li,.footer-inner section')){
      if(el.getBoundingClientRect().top>innerHeight) reveal.observe(el);
    }
  }
  function filter(button,animate){
    year = button.dataset.filter;
    all('button',years).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    slide(years);
    const shown=papers.filter(p=>!year||year===p.dataset.year);
    papers.forEach(row=>{
      row.classList.toggle('single-last',shown.length%2===1 && row===shown[shown.length-1]);
      row.hidden = !!year && year!==row.dataset.year;
      row.classList.remove('enter');
    });
    if(animate){
      $('.paper-total').textContent=zh?'显示 '+shown.length+' 篇论文':shown.length+' publications shown';
      const url = new URL(location.href);
      if(year) url.searchParams.set('year',year);
      else url.searchParams.delete('year');
      try{ history.replaceState(null,'',url) }catch{}
      if(reduce.matches || $('.hero.still')){
        languageTarget();schedule();return;
      }
      void years.offsetWidth;
      papers.filter(row=>!row.hidden).forEach((row,i)=>{
        row.style.animationDelay=(i*46)+'ms';
        row.classList.add('enter');
      });
    }
    languageTarget();
    schedule();
  }
  const choices=all('button',years);
  for (const button of choices) button.onclick=()=>{ if(year!==button.dataset.filter) filter(button,true) };
  filter(choices.find(b=>b.dataset.filter===new URLSearchParams(location.search).get('year')) || choices[0],false);
  update();
  const footer=document.querySelector('.site-footer');
  const ns='http://www.w3.org/2000/svg';
  const lines=document.createElementNS(ns,'svg');
  lines.setAttribute('viewBox','0 0 1100 205');
  lines.setAttribute('preserveAspectRatio','none');
  lines.setAttribute('aria-hidden','true');
  lines.classList.add('undertow');
  for(let i=0;i<30;i++){
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d', 'M-10 '+(132+i*4.3)+' C365 '+(40+i*7)+' 520 '+(308-i*5.1)+' 795 '+(114+i*2.7)+' S1040 '+(135-i*3.1)+' 1120 '+(76-i*2.45));
    lines.appendChild(path);
  }
  footer.prepend(lines);
  const copyText=async text=>{
    try{await navigator.clipboard.writeText(text);return true}catch{}
    const input = document.createElement('textarea');
    input.value=text;
    input.style.cssText='position:fixed;opacity:0;left:0;top:0';
    const focus=document.activeElement;
    (dialog.open ? dialog : document.body).append(input);
    input.select();
    let success=false;
    try{success=document.execCommand('copy')}catch{}
    input.remove();
    focus?.focus({preventScroll:true});
    return success;
  };
  function setFormat(button){
    const format=button.dataset.format;
    all('button',formats).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    const bib = format==='bib';
    pre.textContent=$('template.'+format,selected).content.textContent;
    pre.classList.toggle('bib',bib);
    pre.scrollTop=0;
    if(downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl=URL.createObjectURL(new Blob([pre.textContent+'\n'],{type:'text/plain;charset=utf-8'}));
    download.href=downloadUrl;
    download.download='Minghong-Zhang-'+selected.id+(bib?'.bib':'.txt');
    status.textContent='';
    slide(formats);
  }
  all('button',formats).forEach(b=>b.onclick=()=>setFormat(b));
  all('.cite').forEach(b=>b.onclick=()=>{
    selected=b.closest('.publication');
    dialog.showModal();
    setFormat($('button',formats));
  });
  $('.close',dialog).onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if (e.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if(downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl=null;
    $('.cite',selected).focus({preventScroll:true});
  });
  $('.copy-citation').onclick=async()=>{
    status.textContent=await copyText(pre.textContent) ? t('Citation copied','已复制引用') : t('Select the citation above to copy it.','请选择上方内容手动复制。');
  };
  const copy=$('.email-copy'),toast=$('.toast');
  let timeout;
  copy.onclick=async()=>{
    const done=await copyText($('.email').textContent);
    copy.classList.toggle('done',done);
    toast.textContent=done?t('Email address copied','邮箱地址已复制'):t('Select the address to copy it.','请选中邮箱地址手动复制。');
    toast.classList.add('visible');
    clearTimeout(timeout);
    timeout=setTimeout(()=>{copy.classList.remove('done');toast.classList.remove('visible')},2100);
  };
})();
