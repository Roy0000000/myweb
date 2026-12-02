(() => {
  const scene = document.querySelector(".island");
  const root = document.documentElement;
  const themeButton = document.querySelector(".theme-switch");
  const windButton = scene.querySelector(".wind-action");
  const lamp = scene.querySelector(".lantern");
  const read = scene.querySelector(".lamp-read");
  const hint = scene.querySelector(".lamp-instruction");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi,n));
  let night = root.dataset.theme === "night";
  let themeReadyAt = 0;

  function updateSwitch() {
    themeButton.setAttribute("aria-pressed", String(night));
    themeButton.querySelector("span").textContent = night ? "天明" : "入夜";
    themeButton.querySelector("use").setAttribute("href", night ? "#sun" : "#moon");
  }
  const menu = document.querySelector("#themeMenu");
  const disclosure = document.querySelector(".theme-policy");
  const controls = disclosure.parentElement;
  controls.addEventListener("pointerdown", () => { controls.dataset.input = "pointer"; });
  document.addEventListener("keydown", () => { delete controls.dataset.input; });
  const choices = [...menu.querySelectorAll("input")];
  let mode = savedThemeMode();
  function closeMenu(restoreFocus = false) {
    menu.hidden = true;
    disclosure.setAttribute("aria-expanded", "false");
    if (restoreFocus) disclosure.focus();
  }
  disclosure.onclick = () => {
    if (!menu.hidden) return closeMenu(true);
    menu.hidden = false;
    disclosure.setAttribute("aria-expanded", "true");
    menu.querySelector(":checked").focus();
  };
  document.addEventListener("pointerdown", event => {
    if (!event.target.closest(".theme-controls")) closeMenu();
  });
  menu.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu(true);
  });
  document.addEventListener("focusin", event => {
    if (!event.target.closest(".theme-controls")) closeMenu();
  });
  function refreshTheme() {
    const theme = resolveTheme(mode);
    if (root.dataset.theme !== theme) {
      root.dataset.theme = theme;
      night = theme === "night";
      themeReadyAt = performance.now() + (motion.matches ? 0 : 1350);
      schedule();
    }
    updateSwitch();
    const selected = choices.find(choice => choice.value === mode) || choices[0];
    selected.checked = true;
    disclosure.title = selected.parentElement.textContent;

  }
  function saveMode(value) {
    mode = value;
    try { localStorage.setItem("xifeng-theme", mode); } catch {}
    refreshTheme();
  }
  themeButton.addEventListener("click", () => { closeMenu(); saveMode(night ? "day" : "night"); });
  menu.addEventListener("change", event => saveMode(event.target.value));
  menu.addEventListener("click", event => {
    if (event.target.matches("input")) closeMenu(true);
  });
  systemDark.addEventListener("change", refreshTheme);
  document.addEventListener("visibilitychange", refreshTheme);
  window.addEventListener("storage", event => {
    if (event.key === "xifeng-theme" || event.key === null) {
      mode = savedThemeMode();
      refreshTheme();
    }
  });
  function checkClock() {
    refreshTheme();
    window.setTimeout(checkClock, 60000 - Date.now() % 60000);
  }
  // Pointer clicks can latch the handle. A drag drops it on release.
  let carrying = false, press = null, lampFrame = 0, previousTick = 0;
  let lampX = .84, lampY = .69, targetX = lampX, targetY = lampY;
  let tilt = 0, angularSpeed = 0;
  function placeLamp() {
    scene.style.setProperty("--lamp-x", (lampX*100)+"%");
    scene.style.setProperty("--lamp-y", (lampY*100)+"%");
    lamp.style.setProperty("--swing", tilt+"deg");
  }
  function swing(now) {
    const dt = Math.min(.032,(now-previousTick)/1000 || .016);
    previousTick = now;
    const smooth = motion.matches ? 1 : 1-Math.exp(-15*dt);
    const dx = (targetX-lampX)*smooth;
    lampX += dx;
    lampY += (targetY-lampY)*smooth;
    angularSpeed += (-tilt*62-angularSpeed*8)*dt + dx*scene.clientWidth*.31;
    tilt = motion.matches ? 0 : clamp(tilt+angularSpeed*dt,-32,32);
    placeLamp();
    if (Math.abs(targetX-lampX)+Math.abs(targetY-lampY)>.00015 || Math.abs(tilt)+Math.abs(angularSpeed)>.08) {
      lampFrame = requestAnimationFrame(swing);
    } else { lampFrame = 0; }
  }
  function aim(x,y) {
    targetX=clamp(x,34/scene.clientWidth,1-34/scene.clientWidth);
    targetY=clamp(y,33/scene.clientHeight,1-92/scene.clientHeight);
    if (!lampFrame) { previousTick=performance.now(); lampFrame=requestAnimationFrame(swing); }
  }
  function point(event) {
    const r=scene.getBoundingClientRect();
    return {x:(event.clientX-r.left)/r.width,y:(event.clientY-r.top)/r.height};
  }
  function hold(value) {
    carrying=value;
    lamp.setAttribute("aria-pressed",String(value));
    lamp.setAttribute("aria-label",value ? "放下提灯" : "拎起提灯");
    scene.classList.toggle("carrying",value);
    hint.textContent=value ? "点草坡放下 · Esc 归位" : "";
  }
  function home() { press=null; hold(false); aim(.84,.69); }
  lamp.addEventListener("pointerdown",event=>{
    if (event.button!==0 || !event.isPrimary) return;
    event.preventDefault();
    lamp.dataset.input = "pointer";
    lamp.focus({preventScroll:true});
    const p=point(event);
    press={id:event.pointerId,x:event.clientX,y:event.clientY,drag:false,wasHeld:carrying};
    lamp.setPointerCapture(event.pointerId);
    hold(true); aim(p.x,p.y-.025);
  });
  scene.addEventListener("pointermove",event=>{
    if (!carrying || !event.isPrimary || (press && event.pointerId!==press.id)) return;
    if (press && Math.hypot(event.clientX-press.x,event.clientY-press.y)>6) press.drag=true;
    const p=point(event);
    if (!press || press.drag) aim(p.x,p.y+23/scene.clientHeight);
  });
  lamp.addEventListener("pointerup",event=>{
    if (!press || event.pointerId!==press.id) return;
    if (press.drag || press.wasHeld) hold(false);
    press=null;
  });
  lamp.addEventListener("pointercancel",home);
  lamp.addEventListener("blur",()=>{ delete lamp.dataset.input; });
  lamp.addEventListener("click",event=>{
    if (event.detail!==0) return;
    hold(!carrying);
    if (carrying) aim(lampX,lampY-.04);
  });
  lamp.addEventListener("keydown",event=>{
    delete lamp.dataset.input;
    if (!carrying || !event.key.startsWith("Arrow")) return;
    event.preventDefault();
    aim(targetX+({ArrowRight:.03,ArrowLeft:-.03}[event.key] || 0),targetY+({ArrowDown:.03,ArrowUp:-.03}[event.key] || 0));
  });
  document.addEventListener("keydown",event=>{ if (event.key==="Escape" && carrying) home(); });
  window.addEventListener("blur",()=>{ if (carrying) home(); });
  document.addEventListener("pointerdown",event=>{
    if (!carrying || lamp.contains(event.target) || read.contains(event.target)) return;
    if (scene.contains(event.target) && !event.target.closest("a,button")) {
      const p=point(event); aim(p.x,p.y);
    }
    hold(false);
  },true);
  read.addEventListener("click",()=>{
    hold(false);
    const book=libraryShelf.find(item=>item.id==="moonlight");
    const index=book?.pieces.findIndex(item=>item.title==="无题（其二）");
    if (index>=0) openReader(book.id,index);
  });

  const canvas = scene.querySelector(".meadow");
  const ctx=canvas.getContext("2d");
  let width=1,height=1,stems=[],gusts=[];
  let time=0,lastFrame=0,frame=0,sceneVisible=true,resetTimer;
  let pointer=null;
  function fit(canvas,width,height,ratio) {
    canvas.width=Math.max(1,Math.round(width*ratio));
    canvas.height=Math.max(1,Math.round(height*ratio));
  }
  const foreground=scene.querySelector(".foreground-wave");
  const field=foreground.getContext("2d");
  const daylight=scene.querySelector(".landscape");
  const moonlight=new Image();
  moonlight.src="assets/coastal-night.webp";
  const plates=[daylight,moonlight].map(()=>document.createElement("canvas"));
  function cacheField(){
    const h=Math.round(height*.36);
    fit(foreground,width,h,1);
    const position=parseFloat(getComputedStyle(daylight).objectPosition)/100;
    [daylight,moonlight].forEach((image,i)=>{
      if (!image.naturalWidth) return;
      const plate=plates[i];
      plate.width=width;plate.height=h;
      const zoom=Math.max(width/image.naturalWidth,height/image.naturalHeight);
      const w=image.naturalWidth*zoom,fullHeight=image.naturalHeight*zoom;
      plate.getContext("2d").drawImage(image,(width-w)*position,(height-fullHeight)/2-height+h,w,fullHeight);
    });
  }
  Promise.allSettled([daylight.decode(),moonlight.decode()]).then(cacheField);
  let fieldActive=false;
  function rippleField(){
    if (!field) return;
    if (!gusts.length || motion.matches || performance.now()<themeReadyAt) {
      if (fieldActive) field.clearRect(0,0,foreground.width,foreground.height);
      fieldActive=false;return;
    }
    const plate=plates[Number(night)], h=plate.height;
    if (plate.width!==width || !h) return;
    // First island demo: sample six-pixel bands of the painted foreground.
    // The soft upper edge meets the stationary coastline.
    for(let x=0;x<width;x+=6){
      const offset=gustAt(x/width)*6;
      const band=Math.min(6.4,width-x);
      const source=clamp(x-offset,0,width-band);
      field.drawImage(plate,source,0,band,h,x,0,band,h);
    }
    fieldActive=true;
  }
  function layout() {
    width=scene.clientWidth; height=scene.clientHeight;
    cacheField();
    const dpr=Math.min(devicePixelRatio||1,1.5);
    fit(canvas,width,height,dpr); ctx?.setTransform(dpr,0,0,dpr,0,0);

    let seed=73861;
    const random=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
    stems=Array.from({length:Math.ceil(width/4)},()=>({
      x:random()*width,y:height*(1.015+random()*.065),length:28+random()*60,
      lean:4+random()*17,seedHead:random()>.7
    }));
    schedule();
  }

  let trail=[], autoWind=null;
  function startFlow(x,y){
    return {points:[{x,y,s:0}],next:18,phase:Math.random()*Math.PI*2};
  }
  function advanceFlow(flow,x,y,now){
    const points=flow.points, last=points[points.length-1];
    const distance=Math.hypot(x-last.x,y-last.y);
    if(distance<3) return;
    const s=last.s+distance;
    points.push({x,y,s});
    while(flow.next<=s){
      const random=Math.random;
      trail.push({flow,s:flow.next,born:now,phase:flow.phase+flow.next*.017+(random()-.5)*2.6,
        spin:1.4+random()*1.6,speed:72+random()*75,radius:12+random()*28,
        release:.40+random()*.42,life:.97+random()*.66,lateral:(random()-.5)*100,
        lift:15+random()*28,size:6+random()*4,color:Math.floor(random()*4)});
      flow.next+=30+Math.random()*27;
    }
    if(trail.length>22) trail.splice(0,trail.length-22);
    while(points.length>2 && points[1].s<s-2200) points.shift();
  }
  function tracePointer(event) {
    if(carrying || motion.matches){pointer=null;return;}
    const r=scene.getBoundingClientRect(), samples=event.getCoalescedEvents?.() || [];
    for(const sample of samples.length?samples:[event]){
      const x=sample.clientX-r.left,y=sample.clientY-r.top;
      if(!pointer){pointer=startFlow(x,y);continue;}
      const last=pointer.points[pointer.points.length-1],dx=x-last.x;
      advanceFlow(pointer,x,y,performance.now());
      if(Math.hypot(dx,y-last.y)>3 && (!gusts.length || time-gusts[gusts.length-1].start>.1)){
        gusts=gusts.slice(-5);gusts.push({x:x/width,y:y/height,direction:dx<0?-1:1,start:time,strength:1});
      }
    }
  }
  function drawTrail(now){
    trail=trail.filter(p=>now-p.born<p.life*1000);
    for(const p of trail){
      const age=Math.max(0,(now-p.born)/1000);
      const path=p.flow.points,head=path[path.length-1];
      if(!p.free){
        const s=Math.min(head.s,p.s+age*p.speed);
        let j=path.length-1;
        while(j>1 && path[j-1].s>s) j--;
        const a=path[j-1],b=path[j],f=clamp((s-a.s)/(b.s-a.s),0,1);
        const tangent=Math.atan2(b.y-a.y,b.x-a.x);
        const tx=Math.cos(tangent),ty=Math.sin(tangent);
        const phase=p.phase+age*p.spin;
        // Project a tilted ring around the local wind axis onto the screen.
        // The depth component changes apparent size and which face catches light.
        const depth=Math.sin(phase),normal=p.radius*Math.cos(phase),along=depth*p.radius*.34;
        p.x=a.x+(b.x-a.x)*f+along*tx-normal*ty;
        p.y=a.y+(b.y-a.y)*f+along*ty+normal*tx;
        p.angle=tangent;p.depth=depth;
        if(age>p.release || head.s-s>155+p.radius*2){
          const vt=p.speed*.48+.34*p.radius*p.spin*Math.cos(phase);
          const vn=-p.radius*p.spin*depth*.55+p.lateral;
          p.free={time:age,x:p.x,y:p.y,vx:tx*vt-ty*vn,vy:ty*vt+tx*vn};
        }
      }
      if(p.free){
        const dt=age-p.free.time, travel=(1-Math.exp(-1.5*dt))/1.5;
        p.x=p.free.x+p.free.vx*travel+p.lateral*dt*dt*.45;
        p.y=p.free.y+p.free.vy*travel-p.lift*dt*dt;
      }
      const phase=p.phase+age*p.spin;
      const scale=p.size*(.86+.20*p.depth);
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle+.82*Math.cos(phase)+age*.35);
      ctx.scale(scale,scale*(.40+.42*Math.abs(Math.sin(phase+.5))));
      ctx.globalAlpha=(.67+.24*p.depth)*clamp((p.life-age)/.48,0,1)*clamp(age/.07,0,1);
      ctx.fillStyle=palettes[Number(night)][p.color];
      ctx.beginPath();ctx.moveTo(-1,0);ctx.bezierCurveTo(-.4,-.2,.45,-1.3,1,-.4);
      ctx.bezierCurveTo(1.3,.45,.05,.9,-1,0);ctx.fill();
      ctx.globalAlpha*=.43;ctx.fillStyle="#b27970";ctx.beginPath();ctx.moveTo(-1,0);
      ctx.quadraticCurveTo(.12,.40,1,-.4);ctx.quadraticCurveTo(.22,.9,-1,0);ctx.fill();ctx.restore();
    }
  }
  function breeze(x,y,direction,strength){
    if(motion.matches) return;
    gusts=gusts.slice(-5);gusts.push({x,y,direction,strength,start:time});
    autoWind={x,y,direction,start:time,flow:startFlow(x*width,y*height)};
    schedule();
  }
  function gustAt(x){
    let bend=0;
    for(const gust of gusts){
      const distance=(x-gust.x)*width*gust.direction;
      const arrival=time-gust.start-distance/(width*.78);
      if(distance > -45 && arrival>=0 && arrival<.9){
        bend+=gust.direction*Math.sin(arrival/.9*2*Math.PI)*Math.sin(arrival/.9*Math.PI);
      }
    }
    return Math.tanh(bend);
  }
  function blades() {
    const grass=new Path2D(), seeds=new Path2D();
    for(const stem of stems) {
      // Two equal-length segments can rotate in the wind without stretching.
      const rest=Math.atan2(stem.lean,stem.length);
      const gust=gustAt(stem.x/width);
      const baseAngle=rest*.45+gust*.20, tipAngle=rest*1.55+gust*.70;
      const half=stem.length/2;
      const midX=stem.x+half*Math.sin(baseAngle), midY=stem.y-half*Math.cos(baseAngle);
      const tipX=midX+half*Math.sin(tipAngle), tipY=midY-half*Math.cos(tipAngle);
      grass.moveTo(stem.x,stem.y);
      grass.quadraticCurveTo(midX,midY,tipX,tipY);
      if(stem.seedHead) {
        seeds.moveTo(tipX,tipY);
        seeds.ellipse(tipX,tipY,1.4,5.5,tipAngle,0,Math.PI*2);
      }
    }
    ctx.strokeStyle=night?"#71827875":"#aeab668f";ctx.stroke(grass);
    ctx.fillStyle=night?"#9caa9280":"#dbca8ba1";ctx.fill(seeds);
  }
  const palettes=[["#ffedbd","#f5b0a0","#fff8df","#e59f76"],["#fff2be","#efb979","#c6d1f6","#efd6c5"]];
  scene.addEventListener("pointermove",tracePointer,{passive:true});
  scene.addEventListener("pointerleave",()=>{pointer=null;});
  scene.addEventListener("pointerdown",event=>{
    if (!carrying && !event.target.closest("a,button")) {
      const p=point(event);breeze(p.x,p.y,p.x>.64?-1:1,1.2);
    }
  },{passive:true});
  windButton.addEventListener("click",()=>{
    breeze(.012,.76,1,1.65);
    windButton.lastChild.textContent="风起了";
    clearTimeout(resetTimer);
    resetTimer=setTimeout(()=>{windButton.lastChild.textContent="送一阵风";},2100);
  });

  function draw(now) {
    frame=0;
    if(document.hidden || !sceneVisible) {lastFrame=0;return;}
    if(!motion.matches && lastFrame && now-lastFrame<14) {schedule();return;}
    const dt=lastFrame?Math.min(.065,(now-lastFrame)/1000):.032;
    lastFrame=now;
    if(!motion.matches) time+=dt;
    if(sceneVisible && ctx) {
      gusts=gusts.filter(g=>time-g.start<2.25);

      ctx.clearRect(0,0,width,height);
      if(autoWind){
        const age=time-autoWind.start;
        if(age>2.5) autoWind=null;
        else advanceFlow(autoWind.flow,(autoWind.x+autoWind.direction*.43*age)*width,
          (autoWind.y-.09*Math.sin(age*2.1))*height,now);
      }
      rippleField(); blades(); drawTrail(now);
    }
    if(!motion.matches) schedule();
  }
  function schedule(){ if(!frame && !document.hidden && sceneVisible) frame=requestAnimationFrame(draw); }
  new ResizeObserver(layout).observe(scene);
  const visibility=new IntersectionObserver(entries=>{
    for (const e of entries) {
      sceneVisible=e.isIntersecting;
    }
    schedule();
  });
  visibility.observe(scene);
  document.addEventListener("visibilitychange",()=>{lastFrame=0;schedule();});
  motion.addEventListener("change",()=>{gusts=[];autoWind=null;pointer=null;trail=[];schedule();});
  layout();
  checkClock();
})();
