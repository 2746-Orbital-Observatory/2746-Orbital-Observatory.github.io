(() => {
 const nav=document.querySelector('.archive-nav');
 if(!nav)return;
 const masthead=nav.closest('.archive-masthead');
 const measure=()=>document.documentElement.style.setProperty('--archive-menu-height',Math.ceil(masthead.getBoundingClientRect().height)+'px');
 if(masthead){
  measure();
  if('ResizeObserver' in window)new ResizeObserver(measure).observe(masthead);
  else window.addEventListener('resize',measure);
 }
 const groups=[...nav.querySelectorAll('.nav-group')];
 const closeExcept=(active)=>{for(const g of groups)if(g!==active)g.open=false;};
 for(const g of groups){
  g.querySelector('summary').addEventListener('click',()=>{if(!g.open)closeExcept(g);});
  g.addEventListener('toggle',()=>{if(g.open)closeExcept(g);});
  g.addEventListener('click',ev=>{
   const a=ev.target.closest('a[href]');
   if(a){
    const href=a.getAttribute('href');
    if(href.startsWith('#')){
     const target=document.getElementById(href.slice(1));
     if(target)requestAnimationFrame(()=>{target.tabIndex=-1;target.focus({preventScroll:true});});
    }
    closeExcept();
   }
  });
 }
 document.addEventListener('click',ev=>{if(!nav.contains(ev.target))closeExcept();});
 nav.addEventListener('keydown',ev=>{
  if(ev.key!=='Escape')return;
  const g=groups.find(x=>x.open);
  if(g){ev.preventDefault();g.open=false;g.querySelector('summary').focus();}
 });
})();
