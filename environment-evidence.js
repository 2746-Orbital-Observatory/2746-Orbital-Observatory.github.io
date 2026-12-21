(() => {
 const picker=document.getElementById('driver-filter'), count=document.getElementById('driver-count');
 const cases=[...document.querySelectorAll('#environment-inputs [data-driver]')];
 function update(){let n=0;for(const c of cases){c.hidden=picker.value!=='all'&&picker.value!==c.dataset.driver;if(!c.hidden)n ++;}count.textContent=n+(n===1?' pathway':' pathways');}
 picker.addEventListener('change',update);update();
})();
