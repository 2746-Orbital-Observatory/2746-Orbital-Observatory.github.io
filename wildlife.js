(() => {
 const filter=document.getElementById('wild-filter');
 const count=document.getElementById('wild-count');
 const cards=Array.from(document.querySelectorAll('#wildlife [data-kind]'));
 function render(){
  let n=0;
  for(const card of cards){card.hidden=(filter.value!=='all'&&card.dataset.kind!==filter.value);if(!card.hidden)n++;}
  count.textContent=n+(n===1?' case':' cases');
 }
 filter.addEventListener('change',render);render();
})();
