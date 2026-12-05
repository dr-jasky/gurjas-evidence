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

/* Native disclosures keep optional Home detail out of the main reading path.
   Reveal legacy fragment destinations before moving the viewport. */
if(document.body.classList.contains('gh-proof-home')){
 const targetFor=hash=>{
  try{return document.getElementById(decodeURIComponent(hash.slice(1)));}
  catch{return null;}
 };
 const reveal=target=>{
  let changed=false;
  for(let p=target?.parentElement;p;p=p.parentElement){
   if(p.matches('details.edition-fold')&&!p.open){p.open=true;changed=true;}
  }
  return changed;
 };
 const followHash=()=>{
  const t=targetFor(location.hash);
  if(reveal(t))requestAnimationFrame(()=>t.scrollIntoView({block:'start'}));
 };
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href^="#"]');
  if(link)reveal(targetFor(link.getAttribute('href')));
 });
 addEventListener('hashchange',followHash);
 followHash();
}
