(() => {
 const $=id=>document.getElementById(id);
 const year=$('joint-year'),spin=$('joint-spin');
 function update(){
  const y=Number(year.value),k=Number(spin.value),t=Math.max(0,Math.min(1,(y-2027)/719));
  const axis=90*(1-t*k/100);
  const flurry=y<1977?null:25.47-15.31*(Math.min(2123,y)-1977)/146;
  $('joint-year-label').textContent=y;
  $('joint-spin-label').textContent=k+'%';
  $('joint-axis').textContent=axis.toFixed(2)+'° N in the globe model. '+(y<=2027?'The added response starts after the reference year.':k===0?'No response is added.':'The change comes from the selected assumption.');
  $('joint-snow').textContent=flurry===null?'Before the starting observation; no projected line shown.':flurry.toFixed(2)+'° N. '+(y===1977?'Observed trace-flurry anchor.':y>2123?'Held at the 2123 endpoint; not a new observation.':'Independent latitude arithmetic.');
  $('joint-mag').textContent=y<2027?'Historical and modeled anchors; the globe interpolates between them.':y===2027?'Reference year for the extrapolation.':y===2746?'Chosen equatorial destination at 1× in this scenario.':'Assumed route toward the 2746 endpoint; not an observation.';
  $('joint-globe').setAttribute('href','maps/animation.html?year='+y+'&coupling='+k);
  $('joint-verdict').textContent=(k===0?'Baseline conclusion: the magnetic path changes, but the modeled physical spin pole does not follow it.':k===100?'Full what-if conclusion: the modeled physical spin pole reaches the chosen equatorial destination by 2746, by assumption.':'Partial-response conclusion: the modeled spin pole moves partway. It does not reach the equator by 2746.')+' The independent flurry calculation still reaches 10.16° N in 2123; reproducing either number does not show that one effect causes the other.';
 }
 for(const el of [year,spin])el.addEventListener('input',update);
 for(const b of document.querySelectorAll('#combined [data-jump]'))b.addEventListener('click',()=>{year.value=b.dataset.jump;update();});
 update();
})();
