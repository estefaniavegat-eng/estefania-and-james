(function(){
  var S=window.SITE||{}, root=document.documentElement;

  // Countdown
  var target=new Date(S.weddingDate).getTime();
  var el={d:document.getElementById('d'),h:document.getElementById('h'),m:document.getElementById('m'),s:document.getElementById('s')};
  function tick(){
    var t=Math.max(0,target-Date.now());
    el.d.textContent=Math.floor(t/864e5);
    el.h.textContent=String(Math.floor(t/36e5)%24).padStart(2,'0');
    el.m.textContent=String(Math.floor(t/6e4)%60).padStart(2,'0');
    el.s.textContent=String(Math.floor(t/1e3)%60).padStart(2,'0');
  }
  if(el.d && el.h && el.m && el.s){ tick(); setInterval(tick,1000); }

  // Optional RSVP / Registry links (only shown when a URL is set)
  var row=document.getElementById('ctaRow'), any=false;
  document.querySelectorAll('.opt').forEach(function(li){
    var url=S[li.dataset.key]; if(!url) return;
    li.hidden=false; li.querySelector('a').href=url;
    var a=document.createElement('a'); a.className='btn'; a.href=url; a.target='_blank'; a.rel='noopener';
    a.textContent=li.textContent.trim()+' ↗'; row.appendChild(a); any=true;
  });
  if(any) row.hidden=false;

  // Sticky nav: solid after hero
  var nav=document.getElementById('nav');
  function onScroll(){ nav.classList.toggle('solid', document.body.classList.contains('gallery-page') || window.scrollY>window.innerHeight*0.7); }
  onScroll(); addEventListener('scroll',onScroll,{passive:true});

  // Mobile menu
  var burger=document.getElementById('burger');
  burger.addEventListener('click',function(){var o=nav.classList.toggle('open');burger.setAttribute('aria-expanded',o)});
  document.querySelectorAll('#links a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open');burger.setAttribute('aria-expanded','false')})});

  // Active link highlight
  var links=[].slice.call(document.querySelectorAll('#links a[href^="#"]'));
  var spy=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.classList.toggle('active',a.getAttribute('href')==='#'+e.target.id)})}})},{rootMargin:'-45% 0px -50% 0px'});
  document.querySelectorAll('section[id]').forEach(function(s){spy.observe(s)});

  // Reveal on scroll
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
  document.querySelectorAll('.reveal').forEach(function(n){io.observe(n)});

  // Theme switcher (URL ?theme= takes precedence for this visit; clicks still save)
  var sw=document.getElementById('switch');
  if(S.showThemeSwitcher===false){if(sw)sw.remove()}
  else if(sw){
    function mark(){sw.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===root.dataset.theme)})}
    sw.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;root.dataset.theme=b.dataset.t;try{localStorage.setItem('ej-theme',b.dataset.t)}catch(_){}mark()});
    mark();
  }

  // Photo lightbox
  (function(){
    var figs=[].slice.call(document.querySelectorAll('.photos figure'));
    if(!figs.length) return;
    var lb=document.createElement('div');
    lb.className='lightbox';
    lb.hidden=true;
    lb.setAttribute('role','dialog');
    lb.setAttribute('aria-modal','true');
    lb.setAttribute('aria-label','Photo');
    lb.innerHTML='<button class="lb-close" aria-label="Close">×</button><button class="lb-prev" aria-label="Previous">‹</button><img alt=""><button class="lb-next" aria-label="Next">›</button>';
    document.body.appendChild(lb);
    var img=lb.querySelector('img');
    var i=0;
    var items=figs.map(function(f){var el=f.querySelector('img');return {src:el.getAttribute('src'),alt:el.getAttribute('alt')||''}});
    function show(n){
      i=(n+items.length)%items.length;
      img.src=items[i].src; img.alt=items[i].alt;
      lb.hidden=false; document.body.style.overflow='hidden';
    }
    function hide(){ lb.hidden=true; document.body.style.overflow=''; img.removeAttribute('src'); }
    figs.forEach(function(f,n){
      f.setAttribute('tabindex','0');
      f.setAttribute('role','button');
      f.setAttribute('aria-label','View photo: '+(items[n].alt||''));
      f.addEventListener('click',function(){show(n)});
      f.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();show(n)}});
    });
    lb.querySelector('.lb-close').addEventListener('click',hide);
    lb.querySelector('.lb-prev').addEventListener('click',function(e){e.stopPropagation();show(i-1)});
    lb.querySelector('.lb-next').addEventListener('click',function(e){e.stopPropagation();show(i+1)});
    lb.addEventListener('click',function(e){if(e.target===lb)hide()});
    addEventListener('keydown',function(e){
      if(lb.hidden)return;
      if(e.key==='Escape')hide();
      if(e.key==='ArrowLeft')show(i-1);
      if(e.key==='ArrowRight')show(i+1);
    });
  })();

  // Gallery: B&W -> color on hover (desktop) or as each photo scrolls into view (touch), plus lightbox
  (function(){
    var grid=document.getElementById('gallery-grid');
    if(!grid) return;
    var figs=[].slice.call(grid.querySelectorAll('.g-item'));
    if(window.matchMedia('(hover: none)').matches && 'IntersectionObserver' in window){
      var co=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-color');co.unobserve(e.target)}})},{rootMargin:'-18% 0px -18% 0px',threshold:0});
      figs.forEach(function(f){co.observe(f)});
    }
    var lb=document.createElement('div');
    lb.className='lightbox gallery-lb'; lb.hidden=true;
    lb.setAttribute('role','dialog'); lb.setAttribute('aria-modal','true'); lb.setAttribute('aria-label','Photo gallery');
    lb.innerHTML='<button class="lb-close" aria-label="Close">×</button><button class="lb-prev" aria-label="Previous">‹</button><img alt=""><button class="lb-next" aria-label="Next">›</button><div class="lb-count" aria-hidden="true"></div>';
    document.body.appendChild(lb);
    var img=lb.querySelector('img'), count=lb.querySelector('.lb-count'), i=0, lastFocus=null;
    var items=figs.map(function(f){var el=f.querySelector('img');return {src:el.getAttribute('src'),alt:el.getAttribute('alt')||''}});
    function show(n){
      i=(n+items.length)%items.length;
      img.src=items[i].src; img.alt=items[i].alt;
      count.textContent=(i+1)+' / '+items.length;
      lb.hidden=false; document.body.style.overflow='hidden';
      [items[(i+1)%items.length],items[(i-1+items.length)%items.length]].forEach(function(o){var p=new Image();p.src=o.src});
    }
    function hide(){lb.hidden=true;document.body.style.overflow='';img.removeAttribute('src');if(lastFocus)lastFocus.focus()}
    figs.forEach(function(f,n){
      f.setAttribute('tabindex','0'); f.setAttribute('role','button'); f.setAttribute('aria-label','View photo: '+items[n].alt);
      f.addEventListener('click',function(){lastFocus=f;show(n)});
      f.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();lastFocus=f;show(n)}});
    });
    lb.querySelector('.lb-close').addEventListener('click',hide);
    lb.querySelector('.lb-prev').addEventListener('click',function(e){e.stopPropagation();show(i-1)});
    lb.querySelector('.lb-next').addEventListener('click',function(e){e.stopPropagation();show(i+1)});
    lb.addEventListener('click',function(e){if(e.target===lb)hide()});
    addEventListener('keydown',function(e){
      if(lb.hidden)return;
      if(e.key==='Escape')hide();
      if(e.key==='ArrowLeft')show(i-1);
      if(e.key==='ArrowRight')show(i+1);
    });
    var sx=0,sy=0;
    lb.addEventListener('touchstart',function(e){var t=e.changedTouches[0];sx=t.clientX;sy=t.clientY},{passive:true});
    lb.addEventListener('touchend',function(e){var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)show(dx<0?i+1:i-1)},{passive:true});
  })();

  // A cat spies from the bottom corner
  (function(){
    var cat=document.getElementById('catPeek');
    if(!cat) return;
    var busy=false, stayT=0, popT=0, homeDone=false, regDone=false, side='right';
    function setSide(s){side=s;cat.classList.toggle('left',s==='left')}
    function up(){
      busy=true; cat.classList.remove('fast','out'); void cat.offsetWidth; cat.classList.add('up');
      clearTimeout(stayT); stayT=setTimeout(function(){duck(false)},4200);
    }
    function duck(fast){
      clearTimeout(stayT);
      cat.classList.toggle('fast',!!fast);
      cat.classList.remove('up'); cat.classList.add('out');
      setTimeout(function(){busy=false},fast?260:1300);
    }
    function peek(s){
      if(busy){ setTimeout(function(){peek(s)},2500); return }
      setSide(s); setTimeout(up,60);
    }
    cat.addEventListener('click',function(e){
      e.preventDefault(); e.stopPropagation();
      if(!cat.classList.contains('up')) return;
      duck(true);
      var next=side==='right'?'left':'right';
      clearTimeout(popT);
      popT=setTimeout(function(){peek(next)},6000+Math.random()*4000);
    });
    function scrolled(){
      if(homeDone) return;
      var max=document.documentElement.scrollHeight-innerHeight;
      if(max>0 && scrollY>=max*0.5){ homeDone=true; peek('right') }
    }
    addEventListener('scroll',scrolled,{passive:true}); scrolled();
    var reg=document.getElementById('registry');
    if(reg && 'IntersectionObserver' in window){
      var ro=new IntersectionObserver(function(es){es.forEach(function(e){
        if(e.isIntersecting && !regDone){regDone=true; ro.disconnect(); setTimeout(function(){peek('right')},900)}
      })},{threshold:.5});
      ro.observe(reg);
    }
  })();


  // Hero video: pause and show the poster when the guest prefers less motion
  (function(){
    var v=document.querySelector('.hero-video');
    var img=document.querySelector('.hero-fallback');
    if(!v) return;
    function apply(reduce){
      if(reduce){
        v.pause();
        v.removeAttribute('autoplay');
        v.hidden=true;
        if(img) img.hidden=false;
      }else{
        v.hidden=false;
        if(img) img.hidden=true;
        v.play().catch(function(){});
      }
    }
    apply(false);
  })();

})();
