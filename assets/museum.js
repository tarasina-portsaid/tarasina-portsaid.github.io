(function(){
  var D=JSON.parse(document.getElementById('mud-data').textContent||'[]');
  var lb=document.getElementById('mudlb'), im=document.getElementById('mudlbi'),
      cap=document.getElementById('mudlbcap'), org=document.getElementById('mudlborig'),
      num=document.getElementById('mudlbn'), cur=0, lastFocus=null;
  function show(i){
    if(i<0||i>=D.length) return; cur=i; var d=D[i];
    im.src=d.src; im.alt=d.cap||''; cap.textContent=d.cap||'';
    org.textContent=d.orig||''; num.textContent=d.n;
  }
  function open(i){ lastFocus=document.activeElement; show(i); lb.hidden=false; document.body.style.overflow='hidden';
    document.getElementById('mudlbc').focus(); }
  function close(){ lb.hidden=true; document.body.style.overflow=''; if(lastFocus) lastFocus.focus(); }
  document.querySelectorAll('.mud-facade').forEach(function(btn){
    btn.addEventListener('click', function(ev){
      if(btn.tagName==='A') ev.preventDefault();
      var box=btn.parentNode, f=document.createElement('iframe');
      f.src=btn.getAttribute('data-embed');
      f.title=btn.getAttribute('aria-label')||'';
      f.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');
      f.setAttribute('allowfullscreen','');
      f.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
      box.innerHTML=''; box.appendChild(f);
      var tries=0;
      var iv=setInterval(function(){
        try{
          f.contentWindow.postMessage(JSON.stringify({event:'listening',id:'mud'}),'*');
          f.contentWindow.postMessage(JSON.stringify({event:'command',func:'playVideo',args:[]}),'*');
        }catch(e){}
        if(++tries>5) clearInterval(iv);
      },1200);
    });
  });
  document.querySelectorAll('.mud-fig').forEach(function(b){
    b.addEventListener('click', function(){ open(parseInt(b.dataset.i,10)||0); });
  });
  document.getElementById('mudlbc').addEventListener('click', close);
  document.getElementById('mudlbp').addEventListener('click', function(){ show(cur+1); });
  document.getElementById('mudlbnx').addEventListener('click', function(){ show(cur-1); });
  document.addEventListener('keydown', function(e){
    if(lb.hidden) return;
    if(e.key==='Escape') close();
    else if(e.key==='ArrowLeft') show(cur+1);
    else if(e.key==='ArrowRight') show(cur-1);
    else if(e.key==='Home') show(0);
    else if(e.key==='End') show(D.length-1);
  });
  var els=[].slice.call(document.querySelectorAll('.mud-card, .mud-cmp'));
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){ es.forEach(function(en){ if(en.isIntersecting) en.target.classList.add('in'); }); },{rootMargin:'0px 0px 18% 0px', threshold:0.01});
    els.forEach(function(el){ io.observe(el); });
  } else { els.forEach(function(el){ el.classList.add('in'); }); }
  var counter=document.getElementById('mud-cur'), badge=counter?counter.parentNode:null;
  if('IntersectionObserver' in window && counter){
    var seen=0;
    var io2=new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(en.isIntersecting){ counter.textContent=en.target.dataset.pos; seen++; }
        else { seen=Math.max(0,seen-1); }
      });
      if(badge) badge.style.opacity = seen>0 ? '1' : '0';
    },{threshold:0.4});
    els.forEach(function(el){ io2.observe(el); });
    if(badge) badge.style.opacity='0';
  }
})();
