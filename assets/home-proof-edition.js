"use strict";

for(const root of document.querySelectorAll('[data-trail]')){
 const tabs=[...root.querySelectorAll('[role=tab]')];
 const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
 function select(i,focus=false){
  tabs.forEach((tab,k)=>{tab.setAttribute('aria-selected',String(i===k));tab.tabIndex=i===k?0:-1;panels[k].hidden=i!==k;});
  if(focus)tabs[i].focus();
 }
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>select(i));
  tab.addEventListener('keydown',e=>{
   let target;
   if(e.key==='ArrowRight')target=(i+1)%tabs.length;
   if(e.key==='ArrowLeft')target=(i+tabs.length-1)%tabs.length;
   if(e.key==='Home')target=0;
   if(e.key==='End')target=tabs.length-1;
   if(target!==undefined){e.preventDefault();select(target,true);}
  });
 });
 select(0);
 root.classList.add('enhanced');
}
