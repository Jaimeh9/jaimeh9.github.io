// Five miniature studies in phase, frequency and form.
(() => {
  const { PI, sin, cos, exp } = Math, tau = 2 * PI;
  const palettes = [
    ['#fafcff','#b5ddff','#1632bb','#006aff','#59e9ff'],
    ['#ebffff','#acd9ff','#0056d5','#00a9ee','#64ffe2'],
    ['#fbf9ff','#d3ceff','#3516c2','#5448ff','#86dcff'],
    ['#f3fffe','#abe9f5','#0355a6','#04aeaa','#68ffcd'],
    ['#f9f7ff','#b9c7ff','#4021b6','#674fff','#a5eaff']
  ];

  const darkPalettes = [
    ['#0c203b','#123e73','#418cff','#008fff','#61f2ff'],
    ['#0c2139','#104a60','#277aff','#00c9ff','#7ffff2'],
    ['#171735','#2e2c69','#7257ff','#6885ff','#a4f1ff'],
    ['#0d2334','#104347','#15487e','#21beb6','#8dffe8'],
    ['#151b3e','#183972','#9165ff','#418dff','#bdecff']
  ];
  function paint(canvas, drift = 0) {
    const n = +canvas.dataset.study;
    const ctx = canvas.getContext('2d');
    if (!ctx || !palettes[n]) return;
    const dark = document.documentElement.dataset.theme==='dark';
    const scale = canvas.height / 116;
    const half = canvas.width / scale / 2;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.globalAlpha = 1;
    const [paper, tint, deep, mid, high] = (dark?darkPalettes:palettes)[n];
    const ramp = (x,y,x1,y1, ...colors) => {
      const g = ctx.createLinearGradient(x,y,x1,y1);
      colors.forEach((c,i) => g.addColorStop(i/(colors.length-1), c));
      return g;
    };
    ctx.fillStyle = ramp(12,0,half*2-16,116,paper,tint);
    ctx.fillRect(0,0,half*2,116);
    ctx.translate(half,58);
    ctx.fillStyle=dark?'#beeeff':'#1372d6';
    ctx.globalAlpha=dark?.17:.18;
    ctx.beginPath();
    for(let y=-52;y<=52;y+=6.5)for(let x=-half+4;x<half;x+=6.5) {
      ctx.rect(x,y,.65,.65);
    }
    ctx.fill();
    ctx.globalAlpha=1;
    ctx.lineCap = 'round';

    // Translucent sections along a closed loop.
    function coil(flower) {
      const step = tau / 195;
      const start = flower ? .5 : .06;
      ctx.scale(Math.min(half/87,1.08), .88);
      ctx.translate(-3, 1);
      for(let i = 0; i < 195; i++) {
        const t = start + i*step;
        const a = (flower ? t*2 : t) + drift * .42;
        const r = flower ? 29 + 18*cos(3*t) : 43 + 4*cos(t*3);
        const x = 1.19*r*cos(a), y = .8*r*sin(a);
        const tilt = a + (flower ? .62*cos(t*3+.5) : .47*cos(t*3));
        const w = flower ? 15+4*sin(3*t) : 19+5*sin(3*t+1);
        const h = flower ? 8+4*cos(3*t) : 10 + 7*cos(3*t);
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(tilt);
        ctx.beginPath();
        ctx.ellipse(0,0,w,h,0,0,tau);
        ctx.fillStyle = ramp(-w,0,w,0,deep,mid,high,'#fbffff',mid);
        ctx.globalAlpha = dark ? .18 : .24;
        ctx.fill();
        ctx.globalAlpha = dark ? .92 : .76;
        ctx.strokeStyle = ramp(-w,0,w,0,mid,deep,high,'#ffffff',mid);
        ctx.lineWidth = .52;
        ctx.stroke();
        ctx.restore();
      }
    }

    function breathing() {
      const grad = ramp(-75,18,76,-12,deep,mid,high,mid,deep);
      for(let row=0;row<=78;row++){
        const v = row/39-1;
        ctx.beginPath();
        for(let x=-half-2;x<=half+2;x+=1.5) {
          const phase = (x-16)*.048 + v*1.48 + .85*drift;
          const y = 19*v + 30*sin(phase)*exp(-(x*x)/9300) - 8*cos(.066*x+v*3.4);
          ctx.lineTo(x,y);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = .72;
        ctx.globalAlpha = .78;
        ctx.stroke();
      }
    }

    function terrain() {
      const height = (x,v) => 7 + v*29 - 50*exp(-(((x+7-16*drift)/24-v*.72)**2+((v+.09)*2.3)**2))
        + 10*cos(x*.052-v*4.75+.1-drift*.9) + 3*sin(x*.19 + v*5);
      const shade = ramp(0,-44,0,59,high,mid,deep,tint);
      for(let row=0;row<=48;row++){
        const v = row/24-1;
        ctx.beginPath();
        for(let x=-half-2;x<=half+2;x+=1.5) ctx.lineTo(x, height(x,v));
        ctx.lineTo(half+3,60);
        ctx.lineTo(-half-3,60);
        ctx.fillStyle = shade;
        ctx.globalAlpha = .24;
        ctx.fill();
        ctx.globalAlpha = .87;
        ctx.lineWidth = dark?.39:.46;
        ctx.strokeStyle = row%3 ? '#c6fffc' : '#ffffff';
        ctx.stroke();
        ctx.fillStyle = '#fff';
        for(let x=-half-16;x<=half+16;x+=4) {
          const px = x - 15*v;
          ctx.beginPath();
          ctx.arc(px,height(px,v),.5,0,tau);
          ctx.fill();
        }
      }
    }

    function folds() {
      ctx.rotate(-.46);
      const grad = ramp(-86,0,86,0,high,deep,mid,high,mid,deep,high);
      for(let i=0;i<60;i++) {
        const a = i/59;
        ctx.beginPath();
        for(let x=-half-42;x<=half+42;x++) {
          const phase = x*.051+drift*.73;
          const y = 16*sin(phase-.8) + (a-.5)*78*cos(phase+1.15*a);
          ctx.lineTo(x+19*(a-.5)*sin(phase), y);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = .76;
        ctx.globalAlpha = .9;
        ctx.stroke();
      }
    }
    if(n === 0 || n === 2) coil(n === 2);
    else if(n === 4) folds();
    else if(n === 1) breathing();
    else terrain();
  }
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  document.querySelectorAll('canvas.study').forEach(canvas=>{
    const item=canvas.closest('li');
    let drift=0, frame, last;
    function resize(){
      if(!canvas.clientWidth||!canvas.clientHeight)return;
      const ratio = Math.min(2.5,Math.max(2,devicePixelRatio));
      canvas.width=Math.round(canvas.clientWidth*ratio);
      canvas.height=Math.round(canvas.clientHeight*ratio);
      paint(canvas, drift);
    }
    new ResizeObserver(resize).observe(canvas);
    new MutationObserver(()=>paint(canvas,drift)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    resize();
    function shift(target){
      cancelAnimationFrame(frame);
      if(!motion.matches || document.querySelector('.hero.still')) return;
      const initial=drift;
      let start;
      function move(now){
        if(!start) start=now;
        const p=Math.min(1,(now-start)/850);
        if(!last || now-last>=30 || p===1){
          last=now;
          drift=initial+(target-initial)*(1-(1-p)**3);
          paint(canvas,drift);
        }
        if(p<1) frame=requestAnimationFrame(move);
      }
      frame=requestAnimationFrame(move);
    }
    item.addEventListener('pointerdown',event=>{
      if(event.pointerType==='touch'){
        shift(1);
        setTimeout(()=>shift(0),800);
      }
    },{passive:true});
    item.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')shift(1)});
    item.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')shift(0)});
    item.querySelector('h3 a').addEventListener('focus',()=>shift(1));
    item.querySelector('h3 a').addEventListener('blur',()=>shift(0));
  });
})();
