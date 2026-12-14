(function lightField() {
  const canvas = document.querySelector('#field');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const lens = hero.querySelector('.portrait');
  const photo = lens.querySelector('button');
  const dial = lens.querySelector('.dial');
  const echo = lens.querySelector('.echo');
  const controls = hero.querySelector('.visual-controls');
  const scenes = controls.querySelector('.scenes');
  const toggle = controls.querySelector('.motion');
  const modes = [...controls.querySelectorAll('[data-scene]')];
  const mobile = matchMedia('(max-width:760px)');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const zh = root.lang.startsWith('zh');
  const read = key=>{ try { return localStorage.getItem('jh-'+key) } catch { return null } };
  const save = (key,value)=>{ try { localStorage.setItem('jh-'+key,value) } catch {} };
  const {min,max,cos,sin,exp,PI} = Math;
  const tau = 2*PI;
  const bell = n=>exp(-n*n);
  const unit = n=>max(0,min(1,n));
  const smooth = v=>unit(v)**2*(3-2*unit(v));
  let w=0,h=0,origin=.73,time=0,hit=-5,last=0,handle=0,nextFrame=0;
  let paused=reduce.matches || read('pause')==='yes', inView=false;
  let dots=read('scene')==='dots', cursor=0, target=0, x=.6, y=.5;
  let columns=[], sheen, shaft, edgeLight;
  // Reuse the two row buffers even on high-density screens.
  let edge=new Float32Array(321),next=new Float32Array(321);
  const colors=[
    ['#39b9f8','#2884f5','#476aff','#58a7ff','#1b84fc','#146dfe'],
    ['#72ceff','#57e6ff','#589dff','#7084ff','#59c1ff','#8cd4ff']
  ];
  const night=()=>root.dataset.theme==='dark';
  const gradient=(stops)=>{
    const g=ctx.createLinearGradient(0,0,w,0);
    for(const [at,c] of stops)g.addColorStop(at,c);
    return g;
  };
  function materials(){
    const dark=night();
    const left=mobile.matches?.67:.32;
    const blue=dark?'74,178,255':'21,115,255';
    const lilac=dark?'89,104,255':'61,99,239';
    sheen=gradient([[0,'rgba('+blue+','+left+')'],[.21,'rgba('+lilac+','+(left*.82)+')'],[.53,'rgba('+blue+',.66)'],[.76,'rgba('+lilac+',.83)'],[1,'rgba('+blue+',.95)']]);
    shaft=gradient([[0,'#a2e7ff'],[.36,dark?'#4cb4ff':'#89baff'],[.68,'#6cefff'],[1,dark?'#517aff':'#798fff']]);
    edgeLight=gradient([[0,'#d6fbffb0'],[.24,'#a5ffff'],[.61,'#ffffff'],[.92,'#e8faff'],[1,'#bdffff']]);
  }
  // A projected surface. The two styles share the same geometry and clock.
  function profile(breath){
    const small=mobile.matches;
    const count=dots ? min(320,Math.ceil(w/(small?3.3:5.4))) : min(224,max(108,Math.ceil(w/7)));
    const travel=(time-hit)/1.85;
    for(let i=0;i<=count;i++){
      const u=(i/count)*1.06-.03;
      const col=columns[i] || (columns[i]={});
      const cross=smooth((u-.411)/.227);
      const right=smooth((u-.836)/.19);
      const wave=sin(10*u-.43*time);
      const reach=small?.87:.32+.66*cross;
      const width=small?.121:.044+.082*cross;
      const center=small?
        .56+.051*cos(8*u+.59*breath)-.095*u :
        .902+.047*sin(12*u-1.22)+.013*wave-.251*cross-.32*right
        +.065*bell((u-.78)*8.2);
      const impulse=travel<1?(1-travel)*bell((Math.abs(u-origin)-travel*.64)*13):0;
      const falloff=cursor>.002?cursor*bell((u-x)*7)*bell((center-y)*3.7):0;
      const twist=10.6*u+.45*breath+.32*sin(time*.32);
      col.x=u*w;
      col.center=(center-.12*impulse-.081*falloff)*h;
      col.depth=width*h*(1+.27*breath+.3*falloff);
      col.a=cos(twist)*reach*h;
      col.b=sin(twist)*reach*h;
      col.skew=(small?11:38)*wave;
      col.alpha=small?.86:.35+.65*cross;
      col.flare=impulse+falloff;
    }
    columns.length=count+1;
  }
  function ribbon(){
    const dark=night(), small=mobile.matches;
    const rows=small?68:100,flow=.4*sin(time*.43);
    const frame=columns.length;
    const power=small?.75:1;
    const depthY = off=> .92*off+.28*sin(off*5.6+flow);
    const pos = (c,v)=>{
      const a=v*4.2+flow;
      return c.center + c.depth*depthY(v-.5)+.118*(c.a*cos(a)-c.b*sin(a));
    };
    // Draw a continuous translucent sheet, then pick out individual threads.

    for(let row=0;row<=rows;row++){
      const v=row/rows,off=v-.5;
      const a=.118*cos(v*4.2+flow), b=-.118*sin(v*4.2+flow), depth=depthY(off);
      const reflect = bell((v-.41-.055*sin(time*.5))*13);
      const blue = bell((v-.71)*7.4);
      const sheenLine = bell((v-.84)*31);
      ctx.beginPath();
      for(let i=0;i<frame;i++){
        const c=columns[i];
        const py=c.center+c.depth*depth+c.a*a+c.b*b;
        next[i]=py;
        ctx.lineTo(c.x+c.skew*off,py);
      }
      const fiber = row%6===0;
      ctx.strokeStyle=reflect>.83 || sheenLine>.65 || fiber ? edgeLight : (v<.32 || v>.82 ? shaft:sheen);
      ctx.lineWidth=(fiber?1.05:.46)+(blue+sheenLine)*.25;
      ctx.globalAlpha=min(.93,power*(.08+.17*sin(v*PI)+.42*reflect+.18*blue+.24*sheenLine));
      ctx.stroke();
      if(row){
        for(let i=frame-1;i>=0;i--)ctx.lineTo(columns[i].x+columns[i].skew*(off-1/rows),edge[i]+.2);
        ctx.closePath();
        ctx.fillStyle=reflect>.45||sheenLine>.4 ? edgeLight : (v<.37||v>.805?shaft:sheen);
        ctx.globalAlpha=power*(dark?.58:1)*(.027+.13*sin(v*PI)+.3*blue+.18*reflect+.2*sheenLine);
        ctx.fill();
      }
      const previous=edge;edge=next;next=previous;
    }
    // The highlights follow the surface, including the pointer's ripple.
    for(let i=0;i<(small?72:170);i++){
      // Interpolate along the sheet so the highlights don't snap between samples.
      const u=((i*.6180339+time*(.009+.003*(i%4)))%1)*(frame-1);
      const k=Math.floor(u), f=u-k, c=columns[k], d=columns[k+1];
      const v=(i*.430217)%1;
      const px=c.x+(d.x-c.x)*f+(c.skew+(d.skew-c.skew)*f)*(v-.5);
      const py=pos(c,v)*(1-f)+pos(d,v)*f;
      ctx.globalAlpha=c.alpha*(.55+.44*cos(i*13+time*1.65));
      ctx.fillStyle=dark?'#a6f7ff':(i%3===0?'#7fc1ff':'white');
      ctx.beginPath();ctx.arc(px,py,(.5+(i%8)*.145)*(small?.75:1)+c.flare,0,tau);ctx.fill();
    }
  }
  function particles(){
    const small=mobile.matches;
    const palette=colors[night()?1:0];
    const groups=Array.from({length:48},()=>new Path2D());
    const rows=small?37:55;
    for(let j=0;j<=rows;j++){
      const v=j/rows,off=v-.5;
      const a=.119*cos(4.65*v+.6*sin(time*.46)), b=-.119*sin(4.65*v+.6*sin(time*.46));
      const depth=1.68*off+.24*sin(v*6.3+time*.52);
      const strength=.22+.56*sin(v*PI);
      for(const col of columns){
        const px=col.x+col.skew*off;
        const py=col.center+col.depth*depth+col.a*a+col.b*b;
        const level=min(8,Math.round(9.7*col.alpha*strength*(1+.27*col.flare)));
        if(level===0 || py<0 || py>h+2) continue;
        const radius=(small?.82:1.02)*(.62+.67*v+.62*col.flare);
        const path=groups[Math.floor(v*5.99)*8+level-1];
        path.moveTo(px+radius,py);path.arc(px,py,radius,0,tau);
      }
    }
    groups.forEach((path,i)=>{
      ctx.fillStyle=palette[Math.floor(i/8)];
      ctx.globalAlpha=(1+i%8)/9;
      ctx.fill(path);
    });
  }
  function draw(){
    if(!w||!h)return;
    const breath=sin(time*tau/8);
    ctx.clearRect(0,0,w,h);
    profile(breath);
    if(dots) particles(); else ribbon();
    ctx.globalAlpha=1;
    const pulse=max(0,1-(time-hit)/1.6);
    const angle=breath*10+cursor*(x-origin)*13;
    dial.style.setProperty('--bloom',(1+.012*breath+.039*pulse).toFixed(4));
    dial.style.setProperty('--arc',angle.toFixed(2)+'deg');
  }
  function tick(now){
    const elapsed=now-last;
    // Carry the remainder forward on 60, 90, 120 and 144 Hz displays.
    if(now>=nextFrame-1){
      if(last)time+=min(80,elapsed)*.001;
      nextFrame=max(nextFrame || now,now-12)+1000/30;
      last=now;
      cursor+=(target-cursor)*.11;
      draw();
    }
    handle=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(handle);
    last=nextFrame=0;
    if(!inView || document.hidden)return;
    draw();
    if(!paused)handle=requestAnimationFrame(tick);
  }
  function size(){
    const rect=canvas.getBoundingClientRect(), frame=photo.getBoundingClientRect();
    w=rect.width;h=rect.height;
    if(!w||!h)return;
    const ratio=min(devicePixelRatio,2,Math.sqrt(4800000/(w*h)));
    origin=(frame.left+frame.width/2-rect.left)/w;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    materials();
    if(!inView||document.hidden) draw();
    sync();
  }
  function reset(){
    target=0;
    for(const prop of ['--mx','--my','--glint'])lens.style.removeProperty(prop);
  }
  hero.addEventListener('pointermove',e=>{
    if(paused || e.pointerType!=='mouse' || mobile.matches)return;
    const rect=canvas.getBoundingClientRect();
    x=(e.clientX-rect.left)/w;y=(e.clientY-rect.top)/h;
    target=1;
    lens.style.setProperty('--mx',((x-.5)*13).toFixed(1)+'px');
    lens.style.setProperty('--my',((y-.5)*11).toFixed(1)+'px');
    lens.style.setProperty('--glint',(310+(x-origin)*98+(y-.5)*44).toFixed(1)+'deg');
  },{passive:true});
  hero.addEventListener('pointerleave',reset);
  photo.onclick=()=>{
    if(paused)return;
    hit=time;
    if(!reduce.matches){
      echo.getAnimations().forEach(a=>a.cancel());
      echo.animate([{transform:'scale(1)',opacity:.92},{transform:'scale(1.5)',opacity:0}],{duration:1260,easing:'cubic-bezier(.21,.7,.42,1)'});
    }
  };
  function update(){
    hero.classList.toggle('still',paused);
    photo.disabled=paused;
    toggle.classList.toggle('paused',paused);
    toggle.title=zh?(paused?'播放动画':'暂停动画'):(paused?'Play animation':'Pause animation');
    toggle.setAttribute('aria-label',toggle.title);
    scenes.classList.toggle('dots',dots);
    modes.forEach(b=>{
      b.setAttribute('aria-pressed',String((b.dataset.scene==='dots')===dots));
      b.title=b.getAttribute('aria-label');
    });
    if(paused){reset();cursor=0;hit=-5;echo.getAnimations().forEach(a=>a.cancel())}
    sync();
  }
  toggle.onclick=()=>{paused=!paused;save('pause',paused?'yes':'no');update()};
  modes.forEach(b=>b.onclick=()=>{
    if(b.getAttribute('aria-pressed')==='true')return;
    dots=b.dataset.scene==='dots';
    save('scene',b.dataset.scene);
    update();
    if(!paused && !reduce.matches) canvas.animate([{opacity:.3},{opacity:1}],{duration:420,easing:'ease-out'});
  });
  controls.hidden=false;
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()}).observe(hero);
  new MutationObserver(()=>{materials();sync()}).observe(root,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',()=>{if(reduce.matches){paused=true;update()}});
  size();update();
})();
