/* Shared motion helpers: tab-switch transitions, button ripples, scroll reveal. */
(function(){
 const calm=()=>document.documentElement.hasAttribute("data-calm")||matchMedia("(prefers-reduced-motion:reduce)").matches;
 // 1. When someone clicks a tab, filter, chip, or sort, the area that redraws gets a staggered entrance.
 const NAV='.seg button,[role=tab],.tg,.dy,a[href^="#/"],a[href="#"],.tabs button,.chips button';
 let last=0;
 addEventListener("click",e=>{if(e.target.closest&&e.target.closest(NAV)&&!e.target.closest("dialog"))last=performance.now()},true);
 addEventListener("change",e=>{if(e.target.matches&&e.target.matches("select,input[type=search]"))last=performance.now()},true);
 addEventListener("hashchange",()=>{last=performance.now()});
 const ROOTS="#view,#grid,#detail,#shopv,#listv,.rgrid,.wg,.cards,.wrap>main";
 let timer=null;
 function swap(root){
  if(calm())return;
  [...root.children].slice(0,16).forEach((c,i)=>c.style.setProperty("--k",i));
  root.classList.remove("mo-swap");void root.offsetWidth;root.classList.add("mo-swap");
  clearTimeout(root._mo);root._mo=setTimeout(()=>root.classList.remove("mo-swap"),900);
 }
 const mo=new MutationObserver(list=>{
  if(performance.now()-last>350)return;
  const seen=new Set();
  for(const m of list){
   const t=m.target;if(!(t instanceof Element)||seen.has(t))continue;
   if(t.matches(ROOTS)&&m.addedNodes.length){seen.add(t);swap(t)}
  }
 });
 function start(){mo.observe(document.body,{childList:true,subtree:true})}
 if(document.body)start();else addEventListener("DOMContentLoaded",start);

 // 2. Ripple on buttons
 addEventListener("pointerdown",e=>{
  if(calm()||e.button>0)return;
  const b=e.target.closest&&e.target.closest(".btn,.seg button,.tg");
  if(!b||b.disabled||b.closest("dialog textarea"))return;
  const r=b.getBoundingClientRect(),s=document.createElement("span");
  s.className="mo-rip";s.style.left=(e.clientX-r.left)+"px";s.style.top=(e.clientY-r.top)+"px";
  if(getComputedStyle(b).position==="static")b.style.position="relative";
  b.classList.add("mo-host");b.appendChild(s);setTimeout(()=>s.remove(),650);
 },{passive:true});

 // 3. Scroll reveal: any element with data-reveal fades up when it scrolls into view
 const io="IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add("mo-on");io.unobserve(en.target)}}),{rootMargin:"0px 0px -6% 0px",threshold:.08}):null;
 window.Motion={reveal(els){[...els].forEach((el,i)=>{if(!io||calm()||el.classList.contains("mo-on"))return;el.style.setProperty("--k",Math.min(i,8));el.classList.add("mo-rv");io.observe(el)})},swap};
})();
