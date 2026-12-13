(function tide(){
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  if(!ctx) return;
  const hero = document.querySelector('.hero');
  const portrait = document.querySelector('.portrait');
  const button = document.querySelector('.motion');
  const root=document.documentElement;
  const zh=root.lang.startsWith('zh');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const phone = matchMedia('(max-width:760px)');
  let w=0,h=0,scale=1,paused=reduced.matches,visible=true,frame,previous=0,time=0;
  let mouseX=-2,mouseY=-2,target=0,power=0;
  try{paused=paused||localStorage.getItem('jh-pause')==='yes'}catch{}
  const {sin,cos,exp,PI}=Math;
  const bell=x=>exp(-x*x);
  const limit=x=>Math.min(1,Math.max(0,x));
  const palettes=[
    ['#3989f7','#0f70f3','#1f86ff','#459fff','#169dea','#508afb'],
    ['#70e6ff','#4ac4ff','#6bbcff','#62b2ff','#4687fd','#86b0ff']
  ];
  let tapTime=-5;
  function draw(){
    const night = root.dataset.theme==='dark';
    const small = phone.matches;
    const palette = palettes[night?1:0];
    ctx.clearRect(0,0,w,h);
    const cycle=time*.78;
    const breathe=sin(cycle);
    const rows=small?42:62;
    const cols=Math.min(340, Math.ceil(w/(small?4.2:5)));
    const groups=Array.from({length:48},()=>new Path2D());
    const smooth=x=>limit(x)**2*(3-2*limit(x));
    const center=small?.5:.735;
    for(let i=0;i<=cols;i++){
      const x=i/cols;
      const cross=smooth((x-.385)/.29);
      const bend=sin(9*x+time*.35);
      const baseline=small ? .6+.08*cos(5*x-.6+.46*breathe)-.08*x :
        .92+.027*sin(14*x-1)+.018*bend-.31*cross-.245*smooth((x-.8)/.25);
      const depth=small ? .12 : .038+.113*cross;
      const fold=small?.093:.041+.084*cross;
      const phase=11*x+.85*sin(cycle*.67);
      const pointerX=power>.005?bell((x-mouseX)*7)*power:0;
      const intensity=small?.69: .33+.67*cross;
      const wave=(time-tapTime)/1.65;
      const echo=wave<1?(1-wave)*bell((Math.abs(x-center)-wave*.52)*13):0;
      for(let j=0;j<=rows;j++){
        const v=j/rows;
        const off=v-.5;
        const phaseY=phase+v*4.9;
        let y=baseline + off*depth*(1.9+.38*breathe) + fold*cos(phaseY) + .043*sin(v*5-x*8+time*.44);
        if(pointerX>.003) y-=.067*pointerX*bell((y-mouseY)*4)*(.45+v);
        y-=echo*.087;
        const px=x*w+off*(small?13:32)*bend, py=y*h;
        if(py>h+2||py<0) continue;
        const mask=small ? 1-smooth((y-.67)*6.9) : .08+.92*Math.max(smooth((x-.427)*6.4),smooth((y-.716)*5.54));
        const opacity=mask*intensity*(.22+.52*sin(v*PI)+.11*cos(phaseY)+.28*echo)*limit(9*v+.18)*limit(8*(1-v)+.08);
        const level=Math.min(8,Math.round(opacity*(night?10.5:9.2)));
        if(!level) continue;
        const r=(small?.72:.88)*(.67+v*.65+.12*sin(phaseY)+pointerX*.46+echo*.72);
        const path=groups[Math.floor(v*5.99)*8+level-1];
        path.moveTo(px+r,py);path.arc(px,py,r,0,2*PI);
      }
    }
    groups.forEach((path,i)=>{
      ctx.fillStyle=palette[Math.floor(i/8)];
      ctx.globalAlpha=(1+i%8)/9.6;
      ctx.fill(path);
    });
    ctx.globalAlpha=1;
  }
  function stop(){cancelAnimationFrame(frame);frame=null;previous=0}
  function run(){
    stop();
    draw();
    if(!document.hidden && visible && !paused) frame=requestAnimationFrame(tick);
  }
  function tick(now){
    if(!previous) previous=now;
    const dt=now-previous;
    if(dt>=(phone.matches?39:32)){
      previous=now;
      time+=Math.min(dt,80)*.001;
      power+=(target-power)*.095;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    scale=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    run();
  }
  function leave(){
    target=0;
    portrait.style.removeProperty('--mx');portrait.style.removeProperty('--my');
  }
  hero.addEventListener('pointermove',e=>{
    if(paused||e.pointerType!=='mouse'||phone.matches) return;
    const rect=hero.getBoundingClientRect();
    mouseX=e.clientX/w;mouseY=(e.clientY-rect.top)/h;
    target=1;
    portrait.style.setProperty('--mx',(mouseX-.5)*13+'px');
    portrait.style.setProperty('--my',(mouseY-.5)*11+'px');
  },{passive:true});
  hero.addEventListener('pointerleave',leave);
  portrait.addEventListener('pointerdown',e=>{
    if(paused || reduced.matches || e.button!==0) return;
    tapTime=time;
    const ring=portrait.querySelector('.inner');
    ring.animate([{scale:1,opacity:1},{scale:1.24,opacity:0}],{duration:950,easing:'ease-out'});
  });
  function state(){
    hero.classList.toggle('still',paused);
    button.classList.toggle('paused',paused);
    const label=paused?(zh?'播放动画':'Play animation'):(zh?'暂停动画':'Pause animation');
    button.setAttribute('aria-label',label);
    button.title=label;
    if(paused){leave();power=0}
    run();
  }
  button.onclick=()=>{
    paused=!paused;
    try{localStorage.setItem('jh-pause',paused?'yes':'no')}catch{}
    state();
  };
  button.hidden=false;
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run()}).observe(hero);
  new MutationObserver(run).observe(root,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',run);
  reduced.addEventListener('change',()=>{if(reduced.matches){paused=true;state()}});
  state();
})();
