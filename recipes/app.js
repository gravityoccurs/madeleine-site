"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=Acct.esc;
Acct.init("rec");
let toastT;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2600)};
const copyText=async t=>{try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement("textarea");a.style.cssText="position:fixed;opacity:0";a.value=t;document.body.append(a);a.select();try{document.execCommand("copy")}catch{}a.remove()}};
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)/4294967296};
const grad=s=>{const h=Math.floor(hash(String(s))*360);return"linear-gradient(135deg,hsl("+h+" 70% 46%),hsl("+((h+55)%360)+" 75% 34%))"};

// ---------- look ----------
let prefs={t:"ember",calm:false,sort:"new",...Acct.rd("rec-prefs",{})};
const savePrefs=()=>Acct.wr("rec-prefs",prefs);
function applyLook(){const r=document.documentElement;if(prefs.t&&prefs.t!=="steel")r.dataset.t=prefs.t;else delete r.dataset.t;prefs.calm?r.setAttribute("data-calm",""):r.removeAttribute("data-calm");
 $$("#themes .dot").forEach(d=>d.setAttribute("aria-pressed",String(prefs.t===d.dataset.t)));$("#calm").checked=!!prefs.calm;$("#sort").value=prefs.sort}
$("#gear").onclick=e=>{e.stopPropagation();const s=$("#set");s.hidden=!s.hidden;$("#gear").setAttribute("aria-expanded",String(!s.hidden))};
document.addEventListener("click",e=>{const s=$("#set");if(!s.hidden&&!e.target.closest("#set,#gear")){s.hidden=true;$("#gear").setAttribute("aria-expanded","false")}});
$("#themes").addEventListener("click",e=>{const d=e.target.closest(".dot");if(!d)return;prefs.t=d.dataset.t;savePrefs();applyLook()});
$("#calm").onchange=e=>{prefs.calm=e.target.checked;savePrefs();applyLook()};
$("#sort").onchange=e=>{prefs.sort=e.target.value;savePrefs();shown=48;animate=true;drawList()};

// ---------- numbers, units, and reading recipes ----------
const UF={"¼":.25,"½":.5,"¾":.75,"⅓":1/3,"⅔":2/3,"⅛":.125,"⅜":.375,"⅝":.625,"⅞":.875};
function toNum(v){if(v==null||v==="")return null;if(typeof v==="number")return isFinite(v)&&v>=0?v:null;
 let s=String(v).trim().replace(/[–—]/g,"-").replace(/\bto\b/gi,"-").split("-")[0].trim();if(!s)return null;let tot=0,any=false;
 for(const p of s.split(/\s+/)){let m;if(/^\d+\/\d+$/.test(p)){const[a,b]=p.split("/");if(+b){tot+=a/b;any=true}else return null}
  else if((m=/^(\d*\.?\d+)([¼½¾⅓⅔⅛⅜⅝⅞])$/.exec(p))){tot+=+m[1]+UF[m[2]];any=true}
  else if(UF[p]){tot+=UF[p];any=true}else if(/^\d*\.?\d+$/.test(p)){tot+=+p;any=true}else return null}
 return any?Math.round(tot*1000)/1000:null}
const mins=x=>{const n=toNum(x);if(n!=null)return Math.round(n);const m=/(\d+)/.exec(String(x||""));return m?+m[1]:0};
const FR=[[0,""],[1/8,"⅛"],[1/4,"¼"],[1/3,"⅓"],[3/8,"⅜"],[1/2,"½"],[5/8,"⅝"],[2/3,"⅔"],[3/4,"¾"],[7/8,"⅞"],[1,""]];
function fmtAmount(x){if(x==null)return"";let w=Math.floor(x+1e-9),f=x-w,best=FR[0],d=9;for(const r of FR){const e=Math.abs(f-r[0]);if(e<d){d=e;best=r}}
 if(d>0.045)return String(Math.round(x*10)/10);if(best[0]===1){w+=1;best=FR[0]}
 const fs=best[1];if(!w&&!fs)return"0";return(w?w:"")+(fs?(w?" ":"")+fs:"")}
const UN={cup:"cup",cups:"cup",c:"cup",tbsp:"tbsp",tbsps:"tbsp",tbs:"tbsp",tablespoon:"tbsp",tablespoons:"tbsp",tsp:"tsp",tsps:"tsp",teaspoon:"tsp",teaspoons:"tsp",oz:"oz",ounce:"oz",ounces:"oz",lb:"lb",lbs:"lb",pound:"lb",pounds:"lb",g:"g",gram:"g",grams:"g",kg:"kg",ml:"ml",l:"l",liter:"l",liters:"l",clove:"clove",cloves:"clove",can:"can",cans:"can",pinch:"pinch",pinches:"pinch",dash:"dash",dashes:"dash",slice:"slice",slices:"slice",stick:"stick",sticks:"stick",package:"package",packages:"package",pkg:"package",piece:"piece",pieces:"piece",head:"head",heads:"head",bunch:"bunch",bunches:"bunch",sprig:"sprig",sprigs:"sprig",stalk:"stalk",stalks:"stalk",handful:"handful",handfuls:"handful",sheet:"sheet",sheets:"sheet",fillet:"fillet",fillets:"fillet",quart:"quart",quarts:"quart",pint:"pint",pints:"pint",gallon:"gallon",gallons:"gallon",jar:"jar",jars:"jar",bottle:"bottle",bottles:"bottle",bag:"bag",bags:"bag"};
const PL={cup:"cups",clove:"cloves",can:"cans",pinch:"pinches",dash:"dashes",slice:"slices",stick:"sticks",package:"packages",piece:"pieces",head:"heads",bunch:"bunches",sprig:"sprigs",stalk:"stalks",handful:"handfuls",sheet:"sheets",fillet:"fillets",quart:"quarts",pint:"pints",gallon:"gallons",jar:"jars",bottle:"bottles",bag:"bags"};
const normUnit=u=>{const k=String(u||"").trim().toLowerCase().replace(/\.$/,"");return Object.hasOwn(UN,k)?UN[k]:k.slice(0,20)};
const unitFor=(u,a)=>a!=null&&a>1&&PL[u]?PL[u]:u;
const ingText=(i,f=1)=>{const a=i.amount==null?null:i.amount*f;return[a==null?"":fmtAmount(a),a==null||!i.unit?"":unitFor(i.unit,a),i.item].filter(Boolean).join(" ")+(i.note?", "+i.note:"")};
function parseIngLine(line){let s=String(line).trim().replace(/^[-*•]\s+/,"");if(!s)return null;
 const m=/^((?:\d+\s+)?\d+\/\d+|\d*\.?\d+\s?[¼½¾⅓⅔⅛⅜⅝⅞]|\d*\.?\d+|[¼½¾⅓⅔⅛⅜⅝⅞])(?:\s*[-–]\s*(?:\d+\s+)?\d+(?:\/\d+)?)?(?=\s|$)/.exec(s);let amount=null,unit="",rest=s;
 if(m){amount=toNum(m[1]);rest=s.slice(m[0].length).trim();const w=/^(\S+)\s*/.exec(rest);if(w){const k=w[1].toLowerCase().replace(/[.,]$/,"");if(Object.hasOwn(UN,k)){unit=UN[k];rest=rest.slice(w[0].length)}}rest=rest.replace(/^of\s+/i,"")}
 let item=rest,note="";const i=rest.search(/[,(]/);if(i>0){item=rest.slice(0,i).trim();note=rest.slice(i).replace(/^,\s*/,"").replace(/^\((.*)\)$/,"$1").trim()}
 item=item.trim();return item?{group:"",amount,unit,item,note}:null}
const linesToIng=text=>{const out=[];let g="";for(const l of String(text).split(/\n/)){if(/^\s*#/.test(l)){g=l.replace(/^\s*#+\s*/,"").trim().slice(0,40);continue}const p=parseIngLine(l);if(p){p.group=g;out.push(p)}}return out};
const ingToLines=ing=>{let g=null,out=[];for(const i of ing){if((i.group||"")!==g){g=i.group||"";if(g)out.push("## "+g)}out.push(ingText(i))}return out.join("\n")};
const cleanSteps=text=>String(text).split(/\n+/).map(s=>s.trim().replace(/^(?:step\s*)?\d+[.):]\s*/i,"")).filter(Boolean);
// Swaps: other things that can stand in for an ingredient, each with its own amount for the whole recipe.
const oneSub=y=>{if(typeof y==="string"){const p=parseIngLine(y);return p&&{amount:p.amount,unit:p.unit,item:p.item.slice(0,140),note:p.note.slice(0,200)}}
 if(!y||typeof y!=="object")return null;const t=v=>String(v??"").trim(),item=t(y.item||y.name||y.use||y.ingredient);return item?{amount:toNum(y.amount??y.qty??y.quantity),unit:normUnit(y.unit),item:item.slice(0,140),note:t(y.note||y.notes||y.effect).slice(0,200)}:null};
const readSubs=v=>(Array.isArray(v)?v:v?[v]:[]).map(oneSub).filter(Boolean).slice(0,5);
const withSubs=(i,subs)=>{const {subs:_,...rest}=i;return subs&&subs.length?{...rest,subs}:rest};
const nameKey=t=>String(t||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
function fromObj(o){const t=x=>String(x??"").trim(),arr=Array.isArray(o.ingredients)?o.ingredients:Array.isArray(o.ing)?o.ing:[],ing=[];let g="";
 for(const x of arr){if(typeof x==="string"){if(/^\s*#/.test(x)){g=x.replace(/^\s*#+\s*/,"").trim();continue}const p=parseIngLine(x);if(p){p.group=g;ing.push(p)}}
  else if(x&&typeof x==="object"){const item=t(x.item||x.name||x.ingredient);if(item)ing.push({group:t(x.group||x.section).slice(0,40),amount:toNum(x.amount??x.qty??x.quantity),unit:normUnit(x.unit),item:item.slice(0,140),note:t(x.note||x.notes||x.prep).slice(0,140),...(z=>z.length?{subs:z}:{})(readSubs(x.subs||x.substitutions||x.substitutes))})}}
 const sr=Array.isArray(o.steps)?o.steps:Array.isArray(o.instructions)?o.instructions:typeof o.steps==="string"?o.steps.split(/\n+/):typeof o.instructions==="string"?o.instructions.split(/\n+/):[];
 const steps=sr.map(s=>t(s&&typeof s==="object"?s.text||s.step:s).replace(/^(?:step\s*)?\d+[.):]\s*/i,"")).filter(Boolean);
 const tags=(Array.isArray(o.tags)?o.tags:String(o.tags||"").split(",")).map(x=>t(x).toLowerCase().slice(0,24)).filter(Boolean);
 return{title:t(o.title||o.name).slice(0,120),desc:t(o.description||o.desc).slice(0,400),servings:Math.min(999,mins(o.servings??o.serves)),prep:Math.min(9999,mins(o.prepMinutes??o.prep)),cook:Math.min(9999,mins(o.cookMinutes??o.cook)),tags:[...new Set(tags)].slice(0,12),ing:ing.slice(0,120),steps:steps.slice(0,80),tips:(Array.isArray(o.tips)?o.tips.map(t).join("\n"):t(o.tips)).slice(0,3000)}}
function readJson(text,what){let s=String(text||"").trim();if(!s)return{};
 const f=/```(?:json)?\s*([\s\S]*?)```/i.exec(s);if(f)s=f[1].trim();const a=s.indexOf("{"),b=s.lastIndexOf("}");if(a<0||b<a)return{err:"I can’t find "+what+" in that. Paste Gemini’s whole answer, including the { at the start and the } at the end."};
 s=s.slice(a,b+1);let o=null;
 for(const fix of [x=>x,x=>x.replace(/,\s*([}\]])/g,"$1"),x=>x.replace(/,\s*([}\]])/g,"$1").replace(/[\u201C\u201D]/g,'"').replace(/[\u2018\u2019]/g,"'")]){try{o=JSON.parse(fix(s));break}catch{}}
 if(!o||typeof o!=="object")return{err:"I found something that looks like "+what+", but I can’t read it. Make sure you copied the whole code block, then paste it again."};
 return{o}}
function parseRecipeText(text){const {o,err}=readJson(text,"a recipe");if(!o)return err?{err}:{};
 const rec=fromObj(o);if(!rec.title)return{err:"The recipe doesn’t have a title."};if(!rec.ing.length)return{err:"I couldn’t find an ingredients list in that."};if(!rec.steps.length)return{err:"I couldn’t find any steps in that."};
 return{rec}}
const fmtTime=m=>!m?"":m<60?m+" min":Math.floor(m/60)+" hr"+(m%60?" "+m%60+" min":"");
const SUBRULES=`Substitution rules:
- "subs" has up to 3 things that would really work in this dish, best one first. Use [] if nothing works well.
- Give the substitute's own "amount" for the whole recipe, adjusted if it isn't a 1 to 1 swap. "amount" must be a plain number (0.5, not 1/2), or null if there is none.
- "unit" is one word, lowercase and singular (cup, tbsp, tsp, oz, lb). Use "" if there is none.
- "note" is one short sentence on how it changes the dish or what to do differently.`;
const PROMPT=what=>`${/https?:\/\//i.test(what)?"Open this link and give me the recipe on that page, keeping its amounts and steps. If you can't open it, say so instead of guessing: "+what:"Write me a recipe for "+(what||"[DESCRIBE THE DISH OR WHAT I WANT]")}.

Use American English, US measurements (cups, tablespoons, teaspoons, ounces, pounds), and Fahrenheit.

Reply with ONLY one JSON code block in exactly this format, with no other text before or after it:

{
  "title": "Recipe name",
  "description": "One sentence about the dish.",
  "servings": 4,
  "prepMinutes": 15,
  "cookMinutes": 30,
  "tags": ["dinner", "chicken"],
  "ingredients": [
    { "group": "", "amount": 1.5, "unit": "cup", "item": "all-purpose flour", "note": "sifted",
      "subs": [
        { "amount": 1.75, "unit": "cup", "item": "cake flour", "note": "Softer, more tender crumb." }
      ] }
  ],
  "steps": [
    "Preheat the oven to 400°F.",
    "Next step."
  ],
  "tips": "Optional storage or serving tips."
}

Rules:
- "amount" must be a plain number. Use decimals (0.5, not 1/2). Use null if there is no amount, like "salt to taste".
- "unit" is one word, lowercase and singular (cup, tbsp, tsp, oz, lb, clove, can). Use "" if there is none.
- "group" is a heading like "Sauce" or "Topping" for ingredients that belong together. Use "" if there are no groups.
- "tags" are short lowercase words (meal type, main ingredient, cuisine).
- Put one action in each step. Do not number the steps.

${SUBRULES}`;

const ingPlain=i=>[i.amount==null?"":i.amount,i.unit,i.item].filter(x=>x!=="").join(" ")+(i.note?" ("+i.note+")":"");
const SUBPROMPT=(x,need)=>`I'm making "${x.title}"${x.servings?" (serves "+x.servings+")":""}. Give me good substitutions for its ingredients.
${need?"\nKeep in mind: "+need+"\n":""}
Ingredients:
${x.ing.map((i,n)=>(n+1)+". "+ingPlain(i)).join("\n")}

How it's made:
${x.steps.map(t=>"- "+t).join("\n")}

Use American English and US measurements (cups, tablespoons, teaspoons, ounces, pounds).

Reply with ONLY one JSON code block in exactly this format, with no other text before or after it:

{
  "substitutions": [
    { "n": 1, "ingredient": "heavy cream", "subs": [
      { "amount": 1, "unit": "cup", "item": "half-and-half", "note": "Lighter, slightly thinner sauce." }
    ] }
  ]
}

${SUBRULES}
- "n" is the ingredient's number in the list above.`;
function parseSubs(text,x){const {o,err}=readJson(text,"substitutions");if(!o)return err?{err}:{};
 const arr=Array.isArray(o)?o:o.substitutions||o.subs||o.ingredients;if(!Array.isArray(arr))return{err:"I couldn’t find any substitutions in that."};
 const map={},names=x.ing.map(i=>nameKey(i.item));
 for(const e of arr){if(!e||typeof e!=="object")continue;const subs=readSubs(e.subs||e.substitutes||e.options);if(!subs.length)continue;const k=nameKey(e.ingredient||e.item||e.name);let n=Math.round(+e.n)-1;
  const like=j=>names[j]!==undefined&&k&&(names[j].includes(k)||k.includes(names[j]));if(!(n>=0&&n<names.length)||(k&&!like(n))){const j=names.findIndex((_,q)=>like(q));if(j>=0)n=j;else if(k||!(n>=0&&n<names.length))continue}
  if(!map[n])map[n]=subs}
 return Object.keys(map).length?{map}:{err:"None of those matched this recipe’s ingredients. Make sure it’s the answer for “"+x.title+"”."}}

// ---------- data ----------
const col=Acct.collection("rec",{onChange:()=>refresh(),dedupe:x=>String(x.title||"").trim().toLowerCase()});
const shop=Acct.collection("shop",{onChange:()=>{drawBadge();if(view==="shop")drawShop()}});
Acct.mount($("#acct"));
let q="",flt="all",tag="",shown=48,animate=true,view="list",cur={id:"",serv:0},listScroll=0,allTags=false;
const checks={},stepsDone={};
const totalMin=x=>(x.prep||0)+(x.cook||0);
const scaleFor=x=>cur.id===x.id&&cur.serv&&x.servings?cur.serv/x.servings:1;
const stars=n=>"★★★★★".slice(0,n)+"☆☆☆☆☆".slice(0,5-n);
function recipes(){const s=q.trim().toLowerCase();let a=col.all();
 if(flt==="fav")a=a.filter(x=>x.fav);if(flt==="cooked")a=a.filter(x=>x.cooked>0);
 if(tag)a=a.filter(x=>(x.tags||[]).includes(tag));
 if(s)a=a.filter(x=>(x.title+" "+x.desc+" "+(x.tags||[]).join(" ")+" "+x.ing.map(i=>i.item).join(" ")).toLowerCase().includes(s));
 const by={new:(x,y)=>(y.added||0)-(x.added||0),az:(x,y)=>x.title.localeCompare(y.title,undefined,{sensitivity:"base"}),quick:(x,y)=>(totalMin(x)||9e9)-(totalMin(y)||9e9)||x.title.localeCompare(y.title),cooked:(x,y)=>(y.last||0)-(x.last||0)||x.title.localeCompare(y.title),rated:(x,y)=>(y.rating||0)-(x.rating||0)||x.title.localeCompare(y.title)};
 return a.sort(by[prefs.sort]||by.new)}
let quiet=false;
function refresh(){if(quiet)return;if(view==="list")drawList();else if(view==="detail"){if(!(document.activeElement&&document.activeElement.matches("textarea,input")))drawDetail()}drawBadge()}
function drawBadge(){const n=shop.all().filter(x=>!x.done).length,b=$("#shopn");b.hidden=!n;b.textContent=n}

// ---------- list ----------
const cardHTML=(x,i)=>'<article class="rc glass" data-id="'+esc(x.id)+'" style="--i:'+(i%16)+'"><a class="rimg" href="#/r/'+esc(x.id)+'" aria-label="Open '+esc(x.title)+'">'+(x.img?'<img src="'+x.img+'" alt="" loading="lazy" decoding="async">':'<span class="rph" style="background:'+grad(x.title)+'">'+esc((x.title[0]||"?").toUpperCase())+'</span>')+'</a>'
 +'<button class="fv" type="button" data-act="fav" aria-pressed="'+!!x.fav+'" aria-label="Favorite">'+(x.fav?"♥":"♡")+'</button>'
 +'<div class="rt"><a class="rn" href="#/r/'+esc(x.id)+'">'+esc(x.title)+'</a><small>'+esc([fmtTime(totalMin(x)),x.servings?"Serves "+x.servings:""].filter(Boolean).join(" · "))+(x.rating?' <span class="stars">'+stars(x.rating)+"</span>":"")+'</small>'
 +'<div class="rtags">'+(x.tags||[]).slice(0,3).map(t=>"<span>"+esc(t)+"</span>").join("")+"</div></div></article>";
const emptyHTML=()=>'<section class="empty glass"><h2>Your recipe box is empty</h2><p>Ask Gemini for a recipe in a special format, paste the answer here, and it’s saved with a photo you choose, a serving scaler, and a cook mode for the kitchen.</p><div class="rowf"><button class="btn pri" type="button" data-act="add">Add your first recipe</button></div></section>';
let list=[];
function drawList(){drawBars();list=recipes();const g=$("#grid");g.classList.toggle("anim",animate);animate=false;
 if(!col.all().length){g.innerHTML=emptyHTML();$("#more").textContent="";return}
 if(!list.length){g.innerHTML='<p class="none">No recipes match. Try another tag, or clear the search.</p>';$("#more").textContent="";return}
 g.innerHTML=list.slice(0,shown).map(cardHTML).join("");more()}
const more=()=>{$("#more").textContent=list.length>shown?"Showing "+shown+" of "+list.length+". Keep scrolling for more.":""};
new IntersectionObserver(es=>{if(es[0].isIntersecting&&view==="list"&&list.length>shown){const from=shown;shown+=48;$("#grid").insertAdjacentHTML("beforeend",list.slice(from,shown).map((x,i)=>cardHTML(x,i)).join(""));more()}},{rootMargin:"600px"}).observe($("#more"));
function drawBars(){const all=col.all(),n={all:all.length,fav:all.filter(x=>x.fav).length,cooked:all.filter(x=>x.cooked>0).length};if(flt!=="all"&&!n[flt])flt="all";
 $("#views").innerHTML=[["all","All"],["fav","Favorites"],["cooked","Cooked"]].filter(([k])=>k==="all"||n[k]).map(([k,l])=>'<button data-v="'+k+'" aria-pressed="'+(flt===k)+'">'+l+(n[k]?" <em>"+n[k]+"</em>":"")+"</button>").join("");
 const cnt={};all.forEach(x=>(x.tags||[]).forEach(t=>cnt[t]=(cnt[t]||0)+1));if(tag&&!cnt[tag])tag="";
 let ts=Object.entries(cnt).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));const total=ts.length;if(!allTags)ts=ts.slice(0,14);if(tag&&!ts.some(t=>t[0]===tag))ts.push([tag,cnt[tag]]);
 $("#chips").innerHTML=ts.map(([t,c])=>'<button class="tg" type="button" data-tag="'+esc(t)+'" aria-pressed="'+(tag===t)+'">'+esc(t)+" <em>"+c+"</em></button>").join("")+(total>14?'<button class="tg" type="button" data-more="1">'+(allTags?"Fewer":"+"+(total-14)+" more")+"</button>":"");
 $("#tagList").innerHTML=Object.keys(cnt).map(t=>'<option value="'+esc(t)+'">').join("")}
$("#q").addEventListener("input",e=>{q=e.target.value;shown=48;if(view!=="list")location.hash="#/";else drawList()});
document.addEventListener("keydown",e=>{if(e.key==="/"&&!/input|textarea|select/i.test((document.activeElement||{}).tagName)&&!document.querySelector("dialog[open]")&&!ck){e.preventDefault();$("#q").focus()}});
$("#views").addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(!b)return;flt=b.dataset.v;shown=48;animate=true;drawList()});
$("#chips").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.more)allTags=!allTags;else tag=tag===b.dataset.tag?"":b.dataset.tag;shown=48;animate=true;drawList()});
$("#grid").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b)return;if(b.dataset.act==="add")return openAdd();
 if(b.dataset.act==="fav"){const id=b.closest(".rc").dataset.id,x=col.get(id);col.patch(id,{fav:x.fav?0:1})}});
$("#add").onclick=openAdd;

// ---------- how to use ----------
let page=0;
function tour(n){const s=$$("#dHelp section");page=Math.max(0,Math.min(n,s.length-1));s.forEach((x,i)=>x.hidden=i!==page);$("#hB").hidden=!page;$("#hF").textContent=page===s.length-1?"Done":"Next";$("#hN").textContent="Page "+(page+1)+" of "+s.length;$("#dHelp").scrollTop=0}
const openTour=()=>{tour(0);Acct.wr("rec-tour",1);$("#dHelp").showModal()};
$("#help").onclick=openTour;$("#hX").onclick=()=>$("#dHelp").close();$("#hB").onclick=()=>tour(page-1);
$("#hF").onclick=()=>page===$$("#dHelp section").length-1?$("#dHelp").close():tour(page+1);
// First visit with an empty box: show it once.
col.ready.then(()=>{if(!col.all().length&&!Acct.rd("rec-tour",0))openTour()});

// ---------- routing ----------
function show(v){if(view==="list"&&v!=="list")listScroll=scrollY;view=v;$("#listv").hidden=v!=="list";$("#detail").hidden=v!=="detail";$("#shopv").hidden=v!=="shop"}
function route(){const h=location.hash;let m;
 if((m=/^#\/r\/([\w-]+)/.exec(h))&&col.get(m[1])){if(cur.id!==m[1])cur={id:m[1],serv:col.get(m[1]).servings||0};show("detail");drawDetail();scrollTo(0,0)}
 else if(h==="#/shop"){show("shop");drawShop();scrollTo(0,0)}
 else{const was=view;show("list");drawList();if(was!=="list")scrollTo(0,listScroll)}}
addEventListener("hashchange",route);

// ---------- one recipe ----------
// Which swap is in use, remembered on this device: { recipeId: { ingredientName: substituteName } }
let picks=Acct.rd("rec-swaps",{});const openSw=new Set();
const picked=(x,i)=>{const n=picks[x.id]&&picks[x.id][nameKey(i.item)];return n&&(i.subs||[]).find(y=>nameKey(y.item)===n)||null};
const using=(x,i)=>{const y=picked(x,i);return y?{amount:y.amount,unit:y.unit,item:y.item,note:"",group:i.group}:i};
const swapHTML=(x,i,n,f)=>{const p=picked(x,i);return'<div class="swl" id="sw'+n+'">'+(p?'<button type="button" class="swo" data-use="'+n+':-1"><b>'+esc(ingText(i,f))+'</b><small>Go back to the original</small></button>':"")+i.subs.map((y,k)=>'<button type="button" class="swo" data-use="'+n+":"+k+'" aria-pressed="'+(y===p)+'"><b>'+esc(ingText({...y,note:""},f))+"</b>"+(y.note?"<small>"+esc(y.note)+"</small>":"")+"</button>").join("")+"</div>"};
const ingHTML=(x,f,big)=>{let g=null,h="";const ck=checks[x.id]||(checks[x.id]=new Set());
 x.ing.forEach((i,n)=>{if((i.group||"")!==g){g=i.group||"";if(g)h+='<h3 class="gh">'+esc(g)+"</h3>"}const y=picked(x,i),has=(i.subs||[]).length,op=has&&openSw.has(x.id+":"+n),row='<label class="ing'+(big?" big":"")+'"><input type="checkbox" data-k="'+n+'"'+(ck.has(String(n))?" checked":"")+"><span>"+esc(ingText(using(x,i),f))+(y?'<small class="inst">instead of '+esc(i.item)+"</small>":"")+"</span></label>";
  h+=has?'<div class="ingw">'+row+'<button type="button" class="swb'+(y?" on":"")+'" data-sw="'+n+'" aria-expanded="'+!!op+'" aria-label="Substitutions for '+esc(i.item)+'">'+(y?"Swapped":"Swap")+"</button></div>"+(op?swapHTML(x,i,n,f):""):row});return h};
function drawIngs(){const id=ck?ck.id:cur.id,x=col.get(id);if(x)$$(".ings").forEach(g=>g.innerHTML=ingHTML(x,scaleFor(x),g.classList.contains("bigs")))}
document.addEventListener("click",e=>{const b=e.target.closest("[data-sw],[data-use]");if(!b)return;const id=ck?ck.id:cur.id,x=col.get(id);if(!x)return;
 if(b.dataset.sw){const k=id+":"+b.dataset.sw;openSw.has(k)?openSw.delete(k):openSw.add(k);drawIngs();$$('[data-sw="'+b.dataset.sw+'"]').pop().focus({preventScroll:true});return}
 const [n,k]=b.dataset.use.split(":").map(Number),i=x.ing[n],y=i&&i.subs&&i.subs[k],key=nameKey(i.item),mine=picks[id]||(picks[id]={});
 if(!y||picked(x,i)===y)delete mine[key];else mine[key]=nameKey(y.item);if(!Object.keys(mine).length)delete picks[id];Acct.wr("rec-swaps",picks);openSw.delete(id+":"+n);drawIngs();toast(mine[key]?"Using "+y.item:"Back to "+i.item)});
const durations=t=>{const out=[],seen=new Set(),re=/(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi;let m;
 while((m=re.exec(t))){const n=+(m[2]||m[1]),u=m[3].toLowerCase()[0],s=Math.round(n*(u==="h"?3600:u==="m"?60:1));if(s>0&&s<=86400&&!seen.has(s)){seen.add(s);out.push({s,l:(m[2]||m[1])+" "+(u==="h"?"hr":u==="m"?"min":"sec")})}}return out};
const chipsHTML=t=>durations(t).map(d=>'<button class="tchip" type="button" data-a="timer" data-s="'+d.s+'" data-l="'+esc(d.l)+'">⏱ '+esc(d.l)+"</button>").join("");
function drawDetail(){const x=col.get(cur.id);if(!x){location.hash="#/";return}
 const f=scaleFor(x),sd=stepsDone[x.id]||(stepsDone[x.id]=new Set());
 $("#detail").innerHTML='<div class="dbar"><a class="btn sq" href="#/" aria-label="Back to all recipes">←</a><span class="spacer"></span><button class="btn sm" data-a="fav" aria-pressed="'+!!x.fav+'">'+(x.fav?"♥ Saved":"♡ Favorite")+'</button><button class="btn sm" data-a="edit">Edit</button></div>'
 +'<div class="dhero glass">'+(x.img?'<img src="'+x.img+'" alt="">':'<span class="rph big" style="background:'+grad(x.title)+'">'+esc((x.title[0]||"?").toUpperCase())+"</span>")+"</div>"
 +"<h1 class=\"dtitle\">"+esc(x.title)+"</h1>"+(x.desc?'<p class="ddesc">'+esc(x.desc)+"</p>":"")
 +'<div class="dmeta">'+[x.prep?["Prep",fmtTime(x.prep)]:null,x.cook?["Cook",fmtTime(x.cook)]:null,totalMin(x)&&x.prep&&x.cook?["Total",fmtTime(totalMin(x))]:null,x.servings?["Serves",x.servings]:null].filter(Boolean).map(([k,v])=>"<span><small>"+k+"</small><b>"+esc(v)+"</b></span>").join("")+"</div>"
 +((x.tags||[]).length?'<div class="rtags dtags">'+x.tags.map(t=>"<span>"+esc(t)+"</span>").join("")+"</div>":"")
 +'<div class="actrow"><button class="btn pri" data-a="cook">Start cooking</button><button class="btn" data-a="shop">Add to shopping list</button><button class="btn" data-a="made">I made this</button><button class="btn" data-a="copy">Copy recipe</button></div>'
 +'<div class="dcols"><section class="panel"><h2>Ingredients</h2>'
 +(x.servings?'<div class="scaler"><button class="btn sq sm" data-a="sdec" aria-label="Fewer servings">−</button><span>Serves <b id="sv">'+(cur.serv||x.servings)+'</b></span><button class="btn sq sm" data-a="sinc" aria-label="More servings">+</button>'+(cur.serv!==x.servings?'<button class="btn sm" data-a="sreset">Reset</button>':"")+"</div>":"")
 +'<div class="ings">'+ingHTML(x,f)+'</div><button class="btn sm swask" data-a="subs">'+(x.ing.some(i=>(i.subs||[]).length)?"Ask Gemini for different swaps":"Get substitutions from Gemini")+'</button></section><section class="panel"><h2>Steps</h2><ol class="stl">'+x.steps.map((s,n)=>'<li class="st'+(sd.has(String(n))?" done":"")+'" data-n="'+n+'"><span class="sn">'+(n+1)+'</span><div class="stx"><span>'+esc(s)+"</span>"+(chipsHTML(s)?'<div class="tchips">'+chipsHTML(s)+"</div>":"")+"</div></li>").join("")+"</ol></section></div>"
 +(x.tips?'<section class="panel"><h2>Tips</h2><p class="tips">'+esc(x.tips)+"</p></section>":"")
 +'<section class="panel"><h2>My notes</h2><div class="rate" role="group" aria-label="Rating">'+[1,2,3,4,5].map(n=>'<button type="button" data-a="rate" data-n="'+n+'" aria-pressed="'+(x.rating>=n)+'" aria-label="'+n+' star'+(n>1?"s":"")+'">★</button>').join("")+'</div><p class="mute cooked">'+(x.cooked?"Made "+x.cooked+" time"+(x.cooked>1?"s":"")+", last on "+new Date(x.last).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"Not made yet")+'</p><textarea id="myn" rows="3" maxlength="2000" placeholder="What you’d change next time">'+esc(x.mynote||"")+"</textarea></section>"}
$("#detail").addEventListener("click",e=>{const b=e.target.closest("[data-a]"),x=col.get(cur.id);
 if(!b){const li=e.target.closest(".st");if(li&&x){const sd=stepsDone[x.id]||(stepsDone[x.id]=new Set()),n=li.dataset.n;sd.has(n)?sd.delete(n):sd.add(n);li.classList.toggle("done")}return}
 if(!x)return;const a=b.dataset.a;
 if(a==="fav")col.patch(x.id,{fav:x.fav?0:1});
 else if(a==="edit")openEditor(x);
 else if(a==="subs")openSubs(x);
 else if(a==="cook")openCook(x.id);
 else if(a==="shop")addToShop(x);
 else if(a==="made"){const r=col.patch(x.id,{cooked:(x.cooked||0)+1,last:Date.now()});toast("Logged. Made "+r.cooked+" time"+(r.cooked>1?"s":""))}
 else if(a==="copy"){const f=scaleFor(x);copyText(x.title+(x.servings?"\nServes "+(cur.serv||x.servings):"")+"\n\nIngredients\n"+x.ing.map(i=>"- "+ingText(using(x,i),f)).join("\n")+"\n\nSteps\n"+x.steps.map((s,n)=>(n+1)+". "+s).join("\n")+(x.tips?"\n\nTips\n"+x.tips:""));toast("Copied")}
 else if(a==="sdec"||a==="sinc"){cur.serv=Math.max(1,Math.min(99,(cur.serv||x.servings)+(a==="sinc"?1:-1)));drawDetail()}
 else if(a==="sreset"){cur.serv=x.servings;drawDetail()}
 else if(a==="rate"){const n=+b.dataset.n;col.patch(x.id,{rating:x.rating===n?0:n})}
 else if(a==="timer")startTimer(b.dataset.l,+b.dataset.s)});
$("#detail").addEventListener("change",e=>{const x=col.get(cur.id);if(!x)return;if(e.target.matches(".ing input")){const ck=checks[x.id]||(checks[x.id]=new Set()),k=e.target.dataset.k;e.target.checked?ck.add(k):ck.delete(k)}
 if(e.target.id==="myn"&&e.target.value!==(x.mynote||"")){quiet=true;try{col.patch(x.id,{mynote:e.target.value.trim()})}finally{quiet=false}}});

// ---------- timers ----------
let timers=[],tint=0,actx=null;
// On iPhone and iPad the button hands off to the Clock app through a Shortcut named "Recipe Timer" (input: seconds).
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function startTimer(label,s){
 if(IOS){location.href="shortcuts://run-shortcut?name="+encodeURIComponent("Recipe Timer")+"&input=text&text="+Math.round(s);return}
 try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume&&actx.resume()}catch{}
 timers.push({id:Date.now()+Math.random(),label,end:Date.now()+s*1000,done:false});drawTimers();if(!tint)tint=setInterval(tickT,500);toast("Timer started: "+label)}
function beep(n=3){try{if(!actx)return;for(let k=0;k<n;k++){const o=actx.createOscillator(),g=actx.createGain(),t0=actx.currentTime+k*.45;o.connect(g);g.connect(actx.destination);o.frequency.value=880;g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.35,t0+.03);g.gain.exponentialRampToValueAtTime(.0001,t0+.35);o.start(t0);o.stop(t0+.4)}}catch{}}
function tickT(){for(const t of timers)if(!t.done&&Date.now()>=t.end){t.done=true;toast(t.label+" timer is done");try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch{}beep()}
 drawTimers();if(!timers.length){clearInterval(tint);tint=0}}
function drawTimers(){$("#timers").innerHTML=timers.map(t=>{const l=Math.max(0,Math.ceil((t.end-Date.now())/1000));return'<div class="tm'+(t.done?" done":"")+'"><b>'+esc(t.label)+"</b><span>"+(t.done?"Done":Math.floor(l/60)+":"+String(l%60).padStart(2,"0"))+'</span><button type="button" data-t="'+t.id+'" aria-label="Dismiss timer">×</button></div>'}).join("")}
$("#timers").addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(!b)return;timers=timers.filter(t=>String(t.id)!==b.dataset.t);drawTimers()});

// ---------- cook mode ----------
let ck=null,wl=null;
async function wake(){try{if("wakeLock"in navigator){wl=await navigator.wakeLock.request("screen");wl.addEventListener("release",()=>{wl=null});if(ck)drawCook()}}catch{}}
const unwake=()=>{try{wl&&wl.release()}catch{}wl=null};
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&ck&&!wl)wake()});
function openCook(id){const x=col.get(id);if(!x||!x.steps.length){toast("This recipe has no steps yet");return}ck={id,i:0,ing:false};$("#cook").hidden=false;document.body.classList.add("cooking");drawCook();wake()}
function closeCook(){ck=null;$("#cook").hidden=true;$("#cook").innerHTML="";document.body.classList.remove("cooking");unwake()}
function drawCook(){const x=col.get(ck.id);if(!x){closeCook();return}const n=x.steps.length,last=ck.i>=n-1;
 $("#cook").innerHTML='<header><button class="btn sm" data-c="close">Close</button><div class="ct"><b>'+esc(x.title)+"</b>"+(wl?"<small>Screen stays on</small>":"")+'</div><button class="btn sm" data-c="ing" aria-pressed="'+ck.ing+'">Ingredients</button></header><div class="cprog"><i style="width:'+((ck.i+1)/n*100)+'%"></i></div>'
 +(ck.ing?'<div class="cdrawer"><h2>Ingredients</h2><div class="ings bigs">'+ingHTML(x,scaleFor(x),true)+"</div></div>":'<main><small>Step '+(ck.i+1)+" of "+n+'</small><p class="cstep">'+esc(x.steps[ck.i])+"</p>"+(chipsHTML(x.steps[ck.i])?'<div class="tchips big">'+chipsHTML(x.steps[ck.i])+"</div>":"")+"</main>")
 +'<footer><button class="btn big" data-c="prev"'+(ck.i?"":" disabled")+">Back</button>"+(last?'<button class="btn pri big" data-c="finish">Finished</button>':'<button class="btn pri big" data-c="next">Next</button>')+"</footer>"}
function cookGo(d){if(!ck||ck.ing)return;const x=col.get(ck.id);if(!x)return;ck.i=Math.max(0,Math.min(x.steps.length-1,ck.i+d));drawCook()}
$("#cook").addEventListener("click",e=>{const b=e.target.closest("[data-c],[data-a=timer]");if(!b)return;if(b.dataset.a==="timer"){startTimer(b.dataset.l,+b.dataset.s);return}
 const c=b.dataset.c;if(c==="close")closeCook();else if(c==="next")cookGo(1);else if(c==="prev")cookGo(-1);else if(c==="ing"){ck.ing=!ck.ing;drawCook()}
 else if(c==="finish"){const x=col.get(ck.id);closeCook();if(x){const r=col.patch(x.id,{cooked:(x.cooked||0)+1,last:Date.now()});toast("Nice. Logged as made "+r.cooked+" time"+(r.cooked>1?"s":""))}}});
$("#cook").addEventListener("change",e=>{if(!e.target.matches(".ing input")||!ck)return;const ckset=checks[ck.id]||(checks[ck.id]=new Set());e.target.checked?ckset.add(e.target.dataset.k):ckset.delete(e.target.dataset.k)});
document.addEventListener("keydown",e=>{if(!ck)return;if(e.key==="ArrowRight"||e.key===" "&&!e.target.matches("button,input")){e.preventDefault();cookGo(1)}else if(e.key==="ArrowLeft")cookGo(-1);else if(e.key==="Escape")closeCook()});
let tx0=null;$("#cook").addEventListener("touchstart",e=>{tx0=e.touches[0].clientX},{passive:true});$("#cook").addEventListener("touchend",e=>{if(tx0==null)return;const dx=e.changedTouches[0].clientX-tx0;tx0=null;if(Math.abs(dx)>70)cookGo(dx<0?1:-1)},{passive:true});

// ---------- shopping list ----------
function addToShop(x){const f=scaleFor(x),have=new Set(shop.all().filter(s=>!s.done).map(s=>s.t.toLowerCase()));let n=0;
 for(const i of x.ing){const t=ingText(using(x,i),f);if(have.has(t.toLowerCase()))continue;have.add(t.toLowerCase());shop.put({t,done:0,r:x.title,added:Date.now()-n});n++}
 toast(n?"Added "+n+" item"+(n>1?"s":"")+" to your shopping list":"Those are already on your list")}
function drawShop(){const a=shop.all().sort((x,y)=>(x.done-y.done)||((y.added||0)-(x.added||0)));
 $("#shopv").innerHTML='<div class="dbar"><a class="btn sq" href="#/" aria-label="Back">←</a><h1 class="dtitle sm">Shopping list</h1></div><section class="panel"><form id="shopf" class="rowf"><input type="text" id="shopi" class="grow" maxlength="160" placeholder="Add something" aria-label="Add an item"><button class="btn pri">Add</button></form>'
 +(a.length?'<div class="shl">'+a.map(s=>'<div class="sl'+(s.done?" done":"")+'"><label><input type="checkbox" data-id="'+esc(s.id)+'"'+(s.done?" checked":"")+"><span>"+esc(s.t)+"</span></label>"+(s.r?"<small>"+esc(s.r)+"</small>":"")+'<button type="button" class="x" data-x="'+esc(s.id)+'" aria-label="Remove">×</button></div>').join("")+'</div><div class="rowf"><button class="btn sm" id="shopcopy" type="button">Copy list</button><button class="btn sm" id="shopclr" type="button">Clear checked</button><button class="btn sm danger" id="shopall" type="button">Clear all</button></div>':'<p class="mute">Nothing here yet. Open a recipe and choose “Add to shopping list”.</p>')+"</section>"}
$("#shopv").addEventListener("submit",e=>{e.preventDefault();const i=$("#shopi"),t=i.value.trim();if(t){shop.put({t,done:0,r:"",added:Date.now()});}});
$("#shopv").addEventListener("change",e=>{const id=e.target.dataset.id;if(id){const s=shop.get(id);s&&shop.put({...s,done:e.target.checked?1:0})}});
$("#shopv").addEventListener("click",e=>{const x=e.target.closest("[data-x]");if(x){shop.remove(x.dataset.x);return}
 if(e.target.id==="shopcopy"){copyText(shop.all().filter(s=>!s.done).map(s=>"- "+s.t).join("\n"));toast("Copied")}
 if(e.target.id==="shopclr"){shop.all().filter(s=>s.done).forEach(s=>shop.remove(s.id))}
 if(e.target.id==="shopall"){const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Really clear all?";setTimeout(()=>{if(b.isConnected){b.dataset.sure="";b.textContent="Clear all"}},4000);return}shop.all().forEach(s=>shop.remove(s.id))}});

// ---------- photos ----------
function photoToJpeg(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{URL.revokeObjectURL(u);let w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)return rej();const k=Math.min(1,1000/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);
  const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);
  let q=.82,d=c.toDataURL("image/jpeg",q);while(d.length>190000&&q>.3){q-=.1;d=c.toDataURL("image/jpeg",q)}
  if(d.length>=220000){const s=.7;c.width=Math.round(w*s);c.height=Math.round(h*s);const g2=c.getContext("2d");g2.fillStyle="#fff";g2.fillRect(0,0,c.width,c.height);g2.drawImage(im,0,0,c.width,c.height);d=c.toDataURL("image/jpeg",.6)}
  d.length<220000?res(d):rej()};im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.src=u})}
function photoCtl(inp,prev,rm,get,set){const sync=()=>{const v=get();prev.hidden=!v;if(v)prev.src=v;rm.hidden=!v};
 inp.onchange=async()=>{const f=inp.files[0];inp.value="";if(!f)return;try{set(await photoToJpeg(f))}catch{toast("I couldn’t use that photo. Try a different one.")}sync()};
 rm.onclick=()=>{set("");sync()};return sync}

// ---------- add from Gemini ----------
let pend=null,aImg="";
const syncA=photoCtl($("#aPhoto"),$("#aPrev"),$("#aNoPhoto"),()=>aImg,v=>aImg=v);
function openAdd(){$("#aWhat").value="";$("#aPaste").value="";$("#aMsg").textContent="";$("#aMsg").className="note";pend=null;aImg="";syncA();$("#aSave").disabled=$("#aReview").disabled=true;$("#aPrompt").hidden=true;$("#aSee").textContent="Show the prompt";$("#dAdd").showModal()}
$("#aWhat").addEventListener("input",()=>{$("#aPrompt").value=PROMPT($("#aWhat").value.trim())});
$("#aSee").onclick=()=>{const p=$("#aPrompt");p.value=PROMPT($("#aWhat").value.trim());p.hidden=!p.hidden;$("#aSee").textContent=p.hidden?"Show the prompt":"Hide the prompt"};
$("#aCopy").onclick=async()=>{await copyText(PROMPT($("#aWhat").value.trim()));const b=$("#aCopy");b.textContent="Copied!";setTimeout(()=>b.textContent="Copy prompt for Gemini",1800)};
$("#aPaste").addEventListener("input",()=>{const t=$("#aPaste").value,m=$("#aMsg"),r=parseRecipeText(t);pend=r.rec||null;
 $("#aSave").disabled=$("#aReview").disabled=!pend;
 if(!t.trim()){m.textContent="";m.className="note"}else if(r.err){m.textContent=r.err;m.className="note bad"}
 else{const sw=r.rec.ing.filter(i=>i.subs).length;m.textContent="Found “"+r.rec.title+"” with "+r.rec.ing.length+" ingredients and "+r.rec.steps.length+" steps."+(sw?" "+sw+(sw===1?" has":" have")+" substitutions.":"");m.className="note good"}});
const newRec=r=>({...r,img:aImg||"",fav:0,added:Date.now(),rating:0,cooked:0,last:0,mynote:"",src:"gemini"});
$("#aSave").onclick=()=>{if(!pend)return;const x=col.put(newRec(pend));$("#dAdd").close();toast("Saved");location.hash="#/r/"+x.id};
$("#aReview").onclick=()=>{if(!pend)return;const r=newRec(pend);$("#dAdd").close();openEditor(null,r)};
$("#aX").onclick=()=>$("#dAdd").close();
$("#aMine").onclick=()=>{$("#dAdd").close();openEditor(null,null)};

// ---------- substitutions for a saved recipe ----------
let subFor="",subMap=null;
function openSubs(x){subFor=x.id;subMap=null;$("#sNeed").value="";$("#sPaste").value="";$("#sMsg").textContent="";$("#sMsg").className="note";$("#sSave").disabled=true;$("#sPrompt").hidden=true;$("#sSee").textContent="Show the prompt";$("#dSubs").showModal()}
const subPrompt=()=>SUBPROMPT(col.get(subFor),$("#sNeed").value.trim());
$("#sNeed").addEventListener("input",()=>{$("#sPrompt").value=subPrompt()});
$("#sSee").onclick=()=>{const p=$("#sPrompt");p.value=subPrompt();p.hidden=!p.hidden;$("#sSee").textContent=p.hidden?"Show the prompt":"Hide the prompt"};
$("#sCopy").onclick=async()=>{await copyText(subPrompt());const b=$("#sCopy");b.textContent="Copied!";setTimeout(()=>b.textContent="Copy prompt for Gemini",1800)};
$("#sPaste").addEventListener("input",()=>{const x=col.get(subFor),t=$("#sPaste").value,m=$("#sMsg"),r=x?parseSubs(t,x):{};subMap=r.map||null;$("#sSave").disabled=!subMap;
 if(!t.trim()){m.textContent="";m.className="note"}else if(r.err){m.textContent=r.err;m.className="note bad"}else{const n=Object.keys(r.map).length;m.textContent="Found substitutions for "+n+" of "+x.ing.length+" ingredients.";m.className="note good"}});
$("#sSave").onclick=()=>{const x=col.get(subFor);if(!x||!subMap)return;col.patch(x.id,{ing:x.ing.map((i,n)=>subMap[n]?withSubs(i,subMap[n]):i)});$("#dSubs").close();drawDetail();toast("Saved. Tap Swap next to an ingredient.")};
$("#sX").onclick=()=>$("#dSubs").close();

// ---------- editor ----------
let ed=null,eImg="";
const syncE=photoCtl($("#ePhoto"),$("#ePrev"),$("#eNoPhoto"),()=>eImg,v=>eImg=v);
function openEditor(x,draft){ed=x?x.id:null;const d=x||draft||{title:"",desc:"",servings:4,prep:0,cook:0,tags:[],ing:[],steps:[],tips:""};eImg=d.img||"";
 $("#eH").textContent=x?"Edit recipe":"New recipe";$("#eT").value=d.title;$("#eD").value=d.desc||"";$("#eS").value=d.servings||"";$("#eP").value=d.prep||"";$("#eC").value=d.cook||"";
 $("#eTags").value=(d.tags||[]).join(", ");$("#eI").value=ingToLines(d.ing||[]);$("#eSt").value=(d.steps||[]).join("\n");$("#eTip").value=d.tips||"";$("#eErr").textContent="";$("#eDel").hidden=!x;$("#eDel").textContent="Delete";$("#eDel").dataset.sure="";syncE();
 $("#dEdit")._base=x||draft||null;$("#dEdit").showModal()}
$("#eX").onclick=()=>$("#dEdit").close();
$("#fEdit").addEventListener("submit",e=>{e.preventDefault();
 const title=$("#eT").value.trim(),ing=linesToIng($("#eI").value),steps=cleanSteps($("#eSt").value),err=$("#eErr");
 if(!title){err.textContent="Give it a name.";return}if(!ing.length){err.textContent="Add at least one ingredient.";return}if(!steps.length){err.textContent="Add at least one step.";return}
 // The editor shows plain lines, so carry each ingredient's swaps over by name.
 const keep=(($("#dEdit")._base||{}).ing||[]).filter(i=>(i.subs||[]).length);for(const i of ing){const o=keep.find(k=>nameKey(k.item)===nameKey(i.item));if(o)i.subs=o.subs}
 const num=(id,mx)=>Math.max(0,Math.min(mx,Math.round(+$(id).value)||0));
 const tags=[...new Set($("#eTags").value.split(",").map(t=>t.trim().toLowerCase().slice(0,24)).filter(Boolean))].slice(0,12);
 const f={title:title.slice(0,120),desc:$("#eD").value.trim().slice(0,400),servings:num("#eS",999),prep:num("#eP",9999),cook:num("#eC",9999),tags,ing:ing.slice(0,120),steps:steps.slice(0,80),tips:$("#eTip").value.trim().slice(0,3000),img:eImg};
 let x;if(ed){x=col.patch(ed,f);if(x&&cur.id===ed)cur.serv=x.servings||0}else x=col.put({fav:0,added:Date.now(),rating:0,cooked:0,last:0,mynote:"",src:"",...($("#dEdit")._base||{}),...f,id:undefined});
 $("#dEdit").close();toast("Saved");if(!ed&&x)location.hash="#/r/"+x.id;else drawDetail()});
$("#eDel").onclick=()=>{const b=$("#eDel");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to delete";setTimeout(()=>{b.dataset.sure="";b.textContent="Delete"},3500);return}
 col.remove(ed);$("#dEdit").close();toast("Deleted");location.hash="#/"};

// ---------- backup ----------
$("#exp").onclick=()=>{const b=new Blob([JSON.stringify({app:"recipes",v:1,when:new Date().toISOString(),recipes:col.all(),shopping:shop.all()},null,1)],{type:"application/json"}),a=document.createElement("a");
 a.href=URL.createObjectURL(b);a.download="recipe-box-backup-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$("#imp").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{const d=JSON.parse(await f.text());if(!d||d.app!=="recipes"||!Array.isArray(d.recipes))throw 0;
 const have=new Set(col.all().map(x=>x.id));let n=0;const recs=[];for(const r of d.recipes){if(!r||!r.id||!r.title||have.has(r.id))continue;recs.push(r);n++}
 col.putMany(recs);if(Array.isArray(d.shopping)){const h=new Set(shop.all().map(x=>x.id));shop.putMany(d.shopping.filter(s=>s&&s.id&&s.t&&!h.has(s.id)))}
 toast(n?"Restored "+n+" recipe"+(n>1?"s":""):"Nothing new in that backup")}catch{toast("That doesn’t look like a Recipe Box backup")}};

// ---------- go ----------
$$("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d&&d.id!=="dEdit")d.close()}));
applyLook();Promise.all([col.ready,shop.ready]).then(()=>{route();drawBadge();Acct.sync()});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
