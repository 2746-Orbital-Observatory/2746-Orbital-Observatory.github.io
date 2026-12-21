(() => {
const data=JSON.parse(document.getElementById('sys-data').textContent);
const controls=Array.from(document.querySelectorAll('#earth-system button[data-link]'));
function show(key){
 const row=data[key];
 if(!row)return;
 for(const [i,id] of ['sys-title','sys-status','sys-value','sys-desc','sys-source'].entries()){
  document.getElementById(id).textContent=row[i];
 }
 document.getElementById('sys-source').setAttribute('href',row[5]);
 for(const b of controls)b.setAttribute('aria-pressed',String(b.dataset.link===key));
}
for(const b of controls)b.addEventListener('click',()=>show(b.dataset.link));
})();
