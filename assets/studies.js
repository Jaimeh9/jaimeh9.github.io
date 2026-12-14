// The thumbnails link to the uncropped files even when scripting is unavailable.
(function researchImages(){
  const dialog = document.querySelector('#viewer');
  if (!dialog?.showModal) return;
  const root = document.documentElement;
  const zh = root.lang.startsWith('zh');
  const photos = [...document.querySelectorAll('.publication .art')];
  const stage = dialog.querySelector('.image-stage');
  const title = dialog.querySelector('#image-title');
  const venue = dialog.querySelector('.viewer-venue');
  const count = dialog.querySelector('.image-count');
  const zoom = dialog.querySelector('.viewer-zoom');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let set=[], index=0, origin, activeImage, enlarged=false, touch, lastSwipe=-1000;

  function magnify(value, centerX=.5, centerY=.5) {
    enlarged=value;
    stage.classList.toggle('zoomed',value);
    const label=zh ? (value?'缩小':'放大') : (value?'Zoom out':'Zoom in');
    zoom.title=label;
    zoom.setAttribute('aria-pressed',String(value));
    zoom.setAttribute('aria-label',label);
    if(value){
      stage.scrollLeft=stage.scrollWidth*centerX-stage.clientWidth/2;
      stage.scrollTop=stage.scrollHeight*centerY-stage.clientHeight/2;
    } else {
      stage.scrollTop=stage.scrollLeft=0;
    }
  }

  function present(position,direction=0) {
    index=(position+set.length)%set.length;
    const photo=set[index];
    const thumb=photo.querySelector('img');
    const item=photo.closest('.publication');
    const link=item.querySelector('h3 a');
    title.querySelector('span').textContent=link.textContent;
    title.href=link.href;
    venue.textContent=item.querySelector('.venue > span').textContent;
    count.textContent=(index+1)+' / '+set.length;
    dialog.querySelector('.image-nav').hidden=set.length<2;
    dialog.style.setProperty('--ratio',thumb.getAttribute('width')/thumb.getAttribute('height'));
    stage.dataset.paper=photo.dataset.paper;
    const image=new Image();
    image.alt=thumb.alt;
    image.draggable=false;
    image.src=thumb.currentSrc||thumb.src;
    stage.replaceChildren(image);
    activeImage=image;
    magnify(false);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    if(image.src!==photo.href) {
      const full=new Image();
      full.src=photo.href;
      full.decode().then(()=>{
        if(activeImage===image) image.src=full.src;
      }).catch(()=>{}); // Keep the existing thumbnail on an interrupted connection.
    }
    if(direction && !reduced.matches && !document.querySelector('.hero.still')){
      image.animate([{opacity:.5,transform:'translateX('+direction*11+'px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
    }
  }

  photos.forEach(photo=>{
    photo.setAttribute('aria-haspopup','dialog');
    photo.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||event.button!==0)return;
      event.preventDefault();
      origin=photo;
      set=photos.filter(a=>!a.closest('.publication').hidden);
      present(set.indexOf(photo));
    });
  });
  const step=n=>present(index+n,n);
  dialog.querySelector('.previous').onclick=()=>step(-1);
  dialog.querySelector('.next').onclick=()=>step(1);
  dialog.querySelector('.viewer-close').onclick=()=>dialog.close();
  zoom.onclick=()=>magnify(!enlarged);
  dialog.addEventListener('keydown',event=>{
    if (event.key==='ArrowLeft'||event.key==='ArrowRight') {
      event.preventDefault();
      step(event.key==='ArrowLeft'?-1:1);
    }
  });
  stage.addEventListener('click',event=>{
    if(performance.now()-lastSwipe<350)return;
    const box=stage.getBoundingClientRect();
    magnify(!enlarged,(event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
  });
  stage.addEventListener('touchstart',event=>{
    touch=!enlarged && event.touches.length===1?event.touches[0]:null;
  },{passive:true});
  stage.addEventListener('touchend',event=>{
    if(!touch)return;
    const dx=event.changedTouches[0].clientX-touch.clientX;
    const dy=event.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>45 && Math.abs(dx)>1.5*Math.abs(dy)) {
      lastSwipe=performance.now();
      step(dx<0?1:-1);
    }
    touch=null;
  },{passive:true});
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    activeImage=null;
    stage.replaceChildren();
    origin?.focus({preventScroll:true});
  });
})();
