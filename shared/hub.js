/* A small tab on the left edge that goes back to the hub.
   Only shows when the page was opened from the hub's Home Screen app, where there is no browser back button. */
(function(){
 var on=false;try{on=sessionStorage.getItem("from-hub")==="1"}catch(e){}
 var app=navigator.standalone===true||matchMedia("(display-mode: standalone)").matches;
 if(!on||!app||document.getElementById("hubBack"))return;
 var a=document.createElement("a");a.id="hubBack";a.href="/hub/";a.setAttribute("aria-label","Back to the hub");a.title="Back to the hub";
 a.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
 a.style.cssText="position:fixed;left:0;top:50%;margin-top:-30px;z-index:2147483000;width:28px;height:60px;display:grid;place-items:center;border-radius:0 18px 18px 0;background:rgba(24,20,44,.55);border:1px solid rgba(255,255,255,.28);border-left:0;-webkit-backdrop-filter:blur(14px) saturate(170%);backdrop-filter:blur(14px) saturate(170%);box-shadow:0 8px 22px -10px rgba(0,0,0,.6);-webkit-tap-highlight-color:transparent";
 document.body.appendChild(a);
})();
