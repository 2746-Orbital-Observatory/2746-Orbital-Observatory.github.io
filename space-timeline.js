(() => {
 const filter=document.getElementById('space-filter');
 const topic=document.getElementById('space-topic');
 const count=document.getElementById('space-count');
 const cards=Array.from(document.querySelectorAll('#space-timeline [data-solar]'));
 function render(){
  let n=0;
  for(const card of cards){
   card.hidden=(filter.value!=='all'&&card.dataset.solar!==filter.value)||(topic.value!=='all'&&card.dataset.topic!==topic.value);
   if(!card.hidden)n++;
  }
  count.textContent=n+(n===1?' record':' records');
 }
 filter.addEventListener('change',render);topic.addEventListener('change',render);render();
})();
