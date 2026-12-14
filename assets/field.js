// The surface is sampled as separate points. All rows share a slow, continuous current.
(function particleField() {
  const canvas = document.querySelector('#field');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const portrait = hero.querySelector('.portrait');
  const photo = portrait.querySelector('.portrait-frame');
  const echo = portrait.querySelector('.echo');
  const strokes = hero.querySelectorAll('.signature path');
  const toggle = hero.querySelector('.motion');
  const mobile = matchMedia('(max-width:760px)');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const zh = root.lang.startsWith('zh');
  const {min, max, sin, cos, tanh, exp, round, PI} = Math;
  const bell = n=>exp(-n*n);
  const tau=2*PI;
  const palettes = [
    ['#246cef','#287ef7','#039eed','#137bfb','#4b67fa','#528bee'],
    ['#6787ff','#3797ff','#61e7ff','#42bfff','#738eff','#66c9ff']
  ];
  let time=0, source=.735, impulse=-5, w=0, h=0;
  let visible=false, paused=reduce.matches, handle=0, previous=0, next=0;
  let weight=0, target=0, x=.6, y=.5, targetX=x, targetY=y;
  let columns=[], rows=[];
  let quietLeft=0, quietX=0, quietY=0, feather=1;
  try { paused ||= localStorage.getItem('jh-pause')==='yes' } catch {}

  function sample() {
    const small=mobile.matches;
    const n=min(402,Math.ceil(w/(small?3.7:5.15)));
    const steps=small?31:46;
    columns=Array.from({length:n+1},(_,i)=>{
      const u=i/n*1.12-.06;
      const curve=u-(small?0:.038*bell((u-.332)*6));
      const rise=.5+.5*tanh((curve-.548)*7.2);
      const right=.5+.5*tanh((u-.972)*6.85);
      const base=small ? .566-.121*u :
        .873+.044*bell((curve-.256)*6.7)-.255*rise+.139*bell((u-.812)*6.5)-.333*right;
      const depth=small ? .138 : .059+.135*rise;
      const intensity=small?.81:.42+.58*rise;
      return {u,base,depth,intensity,px:u*w,rise};
    });
    rows=Array.from({length:steps+1},(_,i)=>{
      const s=i/steps, v=s*2-1;
      return {
        v, v2:v*v, shade:Math.floor(s*5.99),
        strength:.068+.86*Math.pow(sin(s*PI),.82),
        radius:(small?.88:1.1)*(.65+.48*s),
        a:sin(v*2.74), b:cos(v*2.74)
      };
    });
  }

  // Use wide curves with different phase delays along the length and depth.
  function surface() {
    const small=mobile.matches;
    const t=time*.39, breath=sin(time*tau/9.5);
    const age=(time-impulse)/2.25;
    const shift=.26*sin(t*.69);
    for(const c of columns) {
      const u=c.u;
      const phase=(small?9.43:10.65)*u+shift;
      const slow=sin(phase-t*.76);
      const cross=cos(u*5.5+t*.58);
      const mid=c.base+(small?.058:.016+c.rise*.024)*sin(phase-1.2+.53*breath)+(small?.017:.012)*slow;
      const pointer=weight>.001 ? weight*bell((u-x)*5.7)*bell((mid-y)*3.2) : 0;
      const pulse=age<1 ? (1-age)**2*(bell((u-source-age*.73)*9)+bell((u-source+age*.73)*9)) : 0;
      const twist=(small?8.65:9.9)*u-.2+.68*breath+.41*cross;
      c.y=h*(mid-.048*pointer-.062*pulse);
      c.height=c.depth*h*(1+.11*slow+.095*breath+.17*pointer);
      c.warp=.41+.19*cos(twist+.42);
      c.sa=.64*sin(twist);c.sb=.64*cos(twist);
      c.sway=(small?21:min(56,w*.041))*cos(phase+.51*breath);
      c.turn=(small?10:min(24,w*.017))*slow;
      c.bright=1+.16*pointer+.21*pulse;
    }
  }

  function draw() {
    if (!w || !h) return;
    ctx.clearRect(0,0,w,h);
    surface();
    const dark=root.dataset.theme==='dark';
    const ink=palettes[dark?1:0];
    const buckets=Array.from({length:ink.length*10},()=>new Path2D());
    for(const row of rows) {
      const {v,v2,a,b,shade,strength,radius}=row;
      for(const c of columns) {
        const px=c.px + c.sway*v + c.turn*(v2-.33);
        if(px < -3 || px > w+3) continue;
        const offset=v*c.warp + c.sa*b + c.sb*a;
        const py=c.y+c.height*offset;
        if(py < -3 || py > h+3) continue;
        // Gently thin the field around the copy and the links, including on tablets.
        let alpha=strength*c.intensity*c.bright;
        if(quietX && px<quietX+feather && py<quietY+feather) {
          const dx=max(0,quietLeft-px,px-quietX),dy=max(0,py-quietY);
          const d=min(1,(dx*dx+dy*dy)/(feather*feather));
          alpha*=.32+.68*d*(2-d);
        }
        const level=min(10,round(10*alpha));
        if(!level) continue;
        const r=radius*c.bright*(.94+.06*c.rise);
        const path=buckets[shade*10+level-1];
        path.moveTo(px+r,py);
        path.arc(px,py,r,0,tau);
      }
    }
    buckets.forEach((path,i)=>{
      ctx.fillStyle=ink[Math.floor(i/10)];
      ctx.globalAlpha=(i%10+1)*(dark?.094:.099);
      ctx.fill(path);
    });
    ctx.globalAlpha=1;
  }
  function tick(now) {
    if (now>=next-1) {
      const elapsed=previous?min(80,now-previous):0;
      time+=elapsed*.001;
      previous=now;
      next=max(next||now,now-12)+1000/30;
      const follow=1-exp(-elapsed/180);
      weight+=(target-weight)*follow;
      x+=(targetX-x)*follow;
      y+=(targetY-y)*follow;
      draw();
    }
    handle=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(handle);
    previous=next=0;
    draw();
    if(visible && !document.hidden && !paused) handle=requestAnimationFrame(tick);
  }
  function resize() {
    const box=canvas.getBoundingClientRect();
    const face=portrait.getBoundingClientRect();
    w=box.width;h=box.height;
    if(!w||!h)return;
    source=(face.left+face.width/2-box.left)/w;
    const links=hero.querySelector('.hero-actions');
    const lastLink=links.lastElementChild;
    quietLeft=links.getBoundingClientRect().left-box.left;
    quietX=mobile.matches?0:lastLink.getBoundingClientRect().right-box.left;
    quietY=links.offsetParent.getBoundingClientRect().top+links.offsetTop+links.offsetHeight-box.top-2;
    feather=min(92,h*.115);
    const ratio=min(devicePixelRatio,2,Math.sqrt(4600000/(w*h)));
    canvas.width=round(w*ratio);
    canvas.height=round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    sample();
    sync();
  }
  function resetPointer() {
    target=0;
    for(const property of ['--mx','--my','--glint'])portrait.style.removeProperty(property);
  }
  hero.addEventListener('pointermove',event=>{
    if(paused || event.pointerType!=='mouse' || mobile.matches)return;
    const rect=canvas.getBoundingClientRect();
    targetX=(event.clientX-rect.left)/w;
    targetY=(event.clientY-rect.top)/h;
    if(weight<.01){x=targetX;y=targetY}
    target=1;
    portrait.style.setProperty('--mx',((targetX-.5)*11).toFixed(1)+'px');
    portrait.style.setProperty('--my',((targetY-.5)*9).toFixed(1)+'px');
    portrait.style.setProperty('--glint',(310+(targetX-source)*86+(targetY-.5)*41).toFixed(1)+'deg');
  },{passive:true});
  hero.addEventListener('pointerleave',resetPointer);
  function clearPortraitFeedback() {
    for (const element of [echo, ...strokes]) {
      element.getAnimations().forEach(animation=>animation.cancel());
    }
  }
  photo.onclick=()=>{
    if(paused)return;
    impulse=time;
    if(!reduce.matches){
      clearPortraitFeedback();
      // Repeat the entrance strokes without the initial page-load delay.
      const easing=getComputedStyle(root).getPropertyValue('--ease').trim();
      strokes.forEach((path,i)=>path.animate(
        {strokeDashoffset:['1','0']},
        {duration:i ? 360 : 1000, delay:i ? 640 : 0, easing, fill:'backwards'}
      ));
      echo.animate([{transform:'scale(1)',opacity:.82},{transform:'scale(1.35)',opacity:0}],{duration:1250,easing:'cubic-bezier(.23,.73,.36,1)'});
    }
  };
  function update() {
    hero.classList.toggle('still',paused);
    photo.disabled=paused;
    toggle.classList.toggle('paused',paused);
    toggle.title=zh?(paused?'播放粒子动画':'暂停粒子动画'):(paused?'Play particle animation':'Pause particle animation');
    toggle.setAttribute('aria-label',toggle.title);
    if(paused){resetPointer();weight=0;impulse=-5;clearPortraitFeedback()}
    sync();
  }
  toggle.onclick=()=>{
    paused=!paused;
    try {localStorage.setItem('jh-pause',paused?'yes':'no')} catch {}
    update();
  };
  toggle.hidden=false;
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
  new MutationObserver(draw).observe(root,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',()=>{if(reduce.matches){paused=true;update()}});
  mobile.addEventListener('change',resetPointer);
  resize();update();
})();
