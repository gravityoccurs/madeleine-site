/* Everyday tools, part 1: QR codes, passwords, unit converter, text toolkit, JSON, diff. */
(function(){
const T=Tools.T;
const {h,icon,toast}=T;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rndInt=n=>{ // unbiased random integer in [0,n)
 const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;let x;do{crypto.getRandomValues(a);x=a[0]}while(x>=lim);return x%n};

/* ---------- QR ---------- */
Tools.add({id:"qr",cat:"everyday",name:"QR code maker",desc:"Make a QR code for a link, text, Wi-Fi network, or contact.",icon:"qr",color:"#e5e7eb",kw:"qr code wifi link url barcode scan contact vcard",
async render(root,ctx){
 await T.load("vendor/qrcode.js");qrcode.stringToBytes=qrcode.stringToBytesFuncs["UTF-8"];
 const o={kind:"url",ecc:"M",fg:"#000000",bg:"#ffffff"};
 const kind=T.seg([["url","Link or text"],["wifi","Wi-Fi"],["card","Contact"]],"url",v=>{o.kind=v;form();gen()});
 const box=h("div",{class:"stack"}),prev=h("div",{class:"qr"}),info=h("p",{class:"note",style:{textAlign:"center"}});
 const inp={};
 const mk=(id,label,props={})=>{const i=h("input",{type:"text",autocomplete:"off",...props,oninput:gen});inp[id]=i;return T.field(label,i)};
 const text=h("textarea",{placeholder:"https://example.com",oninput:gen,style:{minHeight:"90px",fontFamily:"inherit"}});
 const sec=T.sel([["WPA","WPA or WPA2"],["WEP","WEP"],["nopass","No password"]],"WPA",()=>gen());
 const fg=h("input",{type:"color",value:o.fg,oninput:()=>{o.fg=fg.value;gen()}}),bg=h("input",{type:"color",value:o.bg,oninput:()=>{o.bg=bg.value;gen()}});
 const ecc=T.sel([["L","Low"],["M","Medium"],["Q","High"],["H","Highest"]],"M",v=>{o.ecc=v;gen()});
 function form(){
  const f=o.kind==="url"?[T.field("Text or link",text)]:o.kind==="wifi"?[mk("ssid","Network name"),mk("pw","Password",{type:"text"}),T.field("Security",sec)]:[mk("fn","Name"),mk("tel","Phone",{type:"tel"}),mk("em","Email",{type:"email"}),mk("org","Company")];
  box.replaceChildren(...f);
 }
 const esc=s=>s.replace(/([\\;,:"])/g,"\\$1");
 const data=()=>{
  if(o.kind==="url")return text.value;
  if(o.kind==="wifi")return inp.ssid.value?"WIFI:T:"+sec.value+";S:"+esc(inp.ssid.value)+";"+(sec.value==="nopass"?"":"P:"+esc(inp.pw.value)+";")+";":"";
  const l=["BEGIN:VCARD","VERSION:3.0","FN:"+inp.fn.value];if(inp.tel.value)l.push("TEL:"+inp.tel.value);if(inp.em.value)l.push("EMAIL:"+inp.em.value);if(inp.org.value)l.push("ORG:"+inp.org.value);l.push("END:VCARD");return inp.fn.value?l.join("\n"):"";
 };
 let qr=null;
 function gen(){
  const d=data();prev.replaceChildren();
  if(!d){info.textContent="Fill in the details and the code appears here.";qr=null;return}
  try{qr=qrcode(0,o.ecc);qr.addData(d,"Byte");qr.make()}catch{info.textContent="That's too much for one QR code. Try something shorter.";qr=null;return}
  const n=qr.getModuleCount(),m=Math.max(2,Math.floor(300/(n+8)));const c=draw(m);c.style.width="min(300px,100%)";c.style.height="auto";prev.append(c);info.textContent=n+"×"+n+" squares";
 }
 function draw(m){const n=qr.getModuleCount(),q=4,S=(n+q*2)*m;const c=document.createElement("canvas");c.width=c.height=S;const g=c.getContext("2d");g.fillStyle=o.bg;g.fillRect(0,0,S,S);g.fillStyle=o.fg;
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(qr.isDark(r,k))g.fillRect((k+q)*m,(r+q)*m,m,m);return c}
 function svg(){const n=qr.getModuleCount(),q=4,S=n+q*2;let p="";for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(qr.isDark(r,k))p+="M"+(k+q)+" "+(r+q)+"h1v1h-1z";
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+S+" "+S+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="'+o.bg+'"/><path d="'+p+'" fill="'+o.fg+'"/></svg>'}
 root.append(T.panel("",kind.el),T.panel("",box),
  h("div",{class:"panel"},prev,info),
  T.panel("Look",h("div",{class:"grid3"},T.field("Dots",fg),T.field("Background",bg),T.field("Error repair",ecc))),
  h("div",{class:"rowf"},
   h("button",{class:"btn pri",type:"button",onclick:()=>{if(!qr)return toast("Make a code first");const c=draw(Math.max(8,Math.ceil(1024/(qr.getModuleCount()+8))));c.toBlob(b=>T.save(b,"qr-code.png"))}},icon("download"),"Save PNG"),
   h("button",{class:"btn",type:"button",onclick:()=>{if(!qr)return toast("Make a code first");T.save(new Blob([svg()],{type:"image/svg+xml"}),"qr-code.svg")}},"Save SVG")));
 form();gen();
}});

/* ---------- Password generator ---------- */
Tools.add({id:"password",cat:"everyday",name:"Password generator",desc:"Strong random passwords and PINs. Made on your device, never sent anywhere.",icon:"key",color:"#34c78f",kw:"random secure strong pin generate",
render(root){
 const o={mode:"pw",len:20,up:true,lo:true,di:true,sy:true,amb:true};
 const mode=T.seg([["pw","Password"],["pin","PIN"]],"pw",v=>{o.mode=v;len.min=v==="pin"?4:8;len.max=v==="pin"?12:64;o.len=v==="pin"?6:20;len.value=o.len;lv.textContent=o.len;opts.hidden=v==="pin";gen()});
 const len=h("input",{type:"range",min:8,max:64,value:20,oninput:()=>{o.len=+len.value;lv.textContent=o.len;gen()}}),lv=h("b",{},"20");
 const ck=(k,l)=>h("label",{class:"chk"},h("input",{type:"checkbox",checked:o[k],onchange:e=>{o[k]=e.target.checked;gen()}}),l);
 const opts=h("div",{class:"rowf",style:{gap:"16px",marginTop:"12px"}},ck("up","A–Z"),ck("lo","a–z"),ck("di","0–9"),ck("sy","Symbols"),ck("amb","Skip look-alikes (0 O l 1)"));
 const out=h("div",{class:"out copyable",style:{fontSize:"clamp(18px,4vw,26px)",textAlign:"center",padding:"22px 14px",letterSpacing:".02em"},title:"Tap to copy"});
 const meter=h("div",{class:"meter"},h("i")),label=h("p",{class:"note",style:{textAlign:"center"}});
 out.onclick=()=>T.copy(out.textContent);
 function gen(){
  let pool="",need=[],pw;
  if(o.mode==="pin"){pw="";for(let i=0;i<o.len;i++)pw+=rndInt(10);pool="0123456789"}
  else{
   const amb=/[0OIl1|]/g;const sets=[];
   if(o.up)sets.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ");if(o.lo)sets.push("abcdefghijklmnopqrstuvwxyz");if(o.di)sets.push("0123456789");if(o.sy)sets.push("!@#$%^&*-_+=?.,~");
   const S=sets.map(s=>o.amb?s.replace(amb,""):s).filter(Boolean);
   if(!S.length){out.textContent="Pick at least one";label.textContent="";meter.firstChild.style.setProperty("--w","0%");return}
   pool=S.join("");pw=S.map(s=>s[rndInt(s.length)]);
   while(pw.length<o.len)pw.push(pool[rndInt(pool.length)]);
   for(let i=pw.length-1;i>0;i--){const j=rndInt(i+1);[pw[i],pw[j]]=[pw[j],pw[i]]}
   pw=pw.slice(0,Math.max(o.len,S.length)).join("");
  }
  out.textContent=pw;
  const bits=Math.round(pw.length*Math.log2(new Set(pool).size));
  const lvl=bits<40?["Weak","var(--bad)",25]:bits<60?["Fair","var(--warn)",50]:bits<80?["Good","var(--ok)",75]:["Excellent","var(--ok)",100];
  meter.firstChild.style.setProperty("--w",lvl[2]+"%");meter.firstChild.style.setProperty("--mc",lvl[1]);label.textContent=lvl[0]+" · about "+bits+" bits";
 }
 root.append(T.panel("",out,h("div",{style:{margin:"12px 0 6px"}},meter),label),
  T.panel("",mode.el,T.field("Length ",h("div",{class:"rowf"},len,lv)),opts),
  h("div",{class:"rowf"},h("button",{class:"btn pri",type:"button",onclick:gen},icon("rotate"),"New one"),h("button",{class:"btn",type:"button",onclick:()=>T.copy(out.textContent)},"Copy")),
  h("p",{class:"note"},"Save new passwords in a password manager such as iCloud Keychain or Bitwarden right away. This page doesn't keep them."));
 gen();
}});

/* ---------- Unit converter ---------- */
const U={
 Length:{base:"m",u:[["in",.0254],["ft",.3048],["yd",.9144],["mi",1609.344],["mm",.001],["cm",.01],["m",1],["km",1000]],def:["ft","m"]},
 Weight:{u:[["oz",.028349523125],["lb",.45359237],["st",6.35029318],["ton (US)",907.18474],["g",.001],["kg",1],["tonne",1000]],def:["lb","kg"]},
 Volume:{u:[["tsp",4.92892159375e-3],["tbsp",14.78676478125e-3],["fl oz",29.5735295625e-3],["cup",236.5882365e-3],["pint",473.176473e-3],["quart",946.352946e-3],["gallon",3785.411784e-3],["mL",1e-3],["L",1]],def:["cup","mL"]},
 Area:{u:[["sq in",6.4516e-4],["sq ft",.09290304],["sq yd",.83612736],["acre",4046.8564224],["sq mi",2589988.110336],["sq m",1],["hectare",1e4],["sq km",1e6]],def:["sq ft","sq m"]},
 Speed:{u:[["mph",.44704],["km/h",.2777778],["m/s",1],["knot",.514444],["ft/s",.3048]],def:["mph","km/h"]},
 Temperature:{temp:true,u:[["°F"],["°C"],["K"]],def:["°F","°C"]},
 Data:{u:[["B",1],["KB",1e3],["MB",1e6],["GB",1e9],["TB",1e12],["KiB",1024],["MiB",1048576],["GiB",1073741824]],def:["MB","GB"]},
 Time:{u:[["sec",1],["min",60],["hour",3600],["day",86400],["week",604800],["month",2629746],["year",31556952]],def:["hour","min"]},
 Currency:{cur:true,u:[],def:["USD","EUR"]},
};
const toC=(v,u)=>u==="°F"?(v-32)*5/9:u==="K"?v-273.15:v, fromC=(c,u)=>u==="°F"?c*9/5+32:u==="K"?c+273.15:c;
const fmtN=n=>{if(!isFinite(n))return"";const a=Math.abs(n);return a!==0&&(a<1e-6||a>=1e12)?n.toExponential(4):(+n.toPrecision(10)).toLocaleString("en-US",{maximumFractionDigits:8})};
Tools.add({id:"units",cat:"everyday",name:"Unit and currency converter",desc:"Length, weight, cooking, temperature, speed, data, time, and money.",icon:"ruler",color:"#f0b13a",kw:"convert inches feet miles pounds ounces cups celsius fahrenheit mph usd eur dollars metric imperial cooking",
render(root,ctx){
 let cat="Length";let rates=null,rdate="";
 const cats=T.seg(Object.keys(U).map(k=>[k,k]),cat,v=>{cat=v;setup()});
 const aV=h("input",{type:"text",inputmode:"decimal",value:"1",oninput:()=>calc("a")}),bV=h("input",{type:"text",inputmode:"decimal",oninput:()=>calc("b")});
 const aU=h("select",{onchange:()=>calc("a")}),bU=h("select",{onchange:()=>calc("a")});
 const swap=h("button",{class:"btn sq",type:"button","aria-label":"Swap units",onclick:()=>{const t=aU.value;aU.value=bU.value;bU.value=t;calc("a")}},"⇄");
 const all=h("div",{class:"cards",style:{gridTemplateColumns:"repeat(auto-fill,minmax(170px,1fr))"}}),note=h("p",{class:"note"});
 const num=s=>parseFloat(String(s).replace(/,/g,""));
 const base=(v,u)=>{const C=U[cat];if(C.temp)return toC(v,u);if(C.cur)return v/(rates[u]||1);return v*C.u.find(x=>x[0]===u)[1]};
 const from=(b,u)=>{const C=U[cat];if(C.temp)return fromC(b,u);if(C.cur)return b*(rates[u]||1);return b/C.u.find(x=>x[0]===u)[1]};
 function calc(src){
  if(U[cat].cur&&!rates)return;
  const s=src==="b"?[bV,bU]:[aV,aU],d=src==="b"?[aV,aU]:[bV,bU];const v=num(s[0].value);
  if(isNaN(v)){d[0].value="";all.replaceChildren();return}
  const b=base(v,s[1].value);d[0].value=fmtN(from(b,d[1].value));
  const units=U[cat].cur?Object.keys(rates):U[cat].u.map(x=>x[0]);
  all.replaceChildren(...units.filter(u=>u!==s[1].value).slice(0,24).map(u=>h("div",{class:"stat",style:{minWidth:0}},h("b",{style:{fontSize:"17px"}},fmtN(from(b,u))),h("span",{},u))));
 }
 async function setup(){
  const C=U[cat];note.textContent="";
  if(C.cur){
   try{rates=await getRates();}catch{rates=null;note.textContent="Couldn't load exchange rates. Check your connection and try again.";aU.replaceChildren();bU.replaceChildren();all.replaceChildren();return}
   const codes=Object.keys(rates).sort();[aU,bU].forEach(s=>{s.replaceChildren(...codes.map(c=>h("option",{value:c},c)))});note.textContent="Rates from "+rdate+" (European Central Bank). Good for a rough idea, not for a bank transfer."}
  else[aU,bU].forEach(s=>s.replaceChildren(...C.u.map(x=>h("option",{value:x[0]},x[0]))));
  aU.value=C.def[0];bU.value=C.def[1];calc("a");
 }
 async function getRates(){
  const c=T.store.get("tools-rates",null);
  if(c&&Date.now()-c.t<6*3600e3){rdate=c.d;return c.r}
  const r=await fetch("https://api.frankfurter.dev/v1/latest?base=USD");if(!r.ok)throw new Error("x");const j=await r.json();
  const m={USD:1,...j.rates};T.store.set("tools-rates",{t:Date.now(),d:j.date,r:m});rdate=j.date;return m;
 }
 root.append(T.panel("",cats.el),T.panel("",h("div",{class:"rowf"},h("div",{class:"grow"},T.field("From",h("div",{class:"stack",style:{gap:"8px"}},aV,aU))),swap,h("div",{class:"grow"},T.field("To",h("div",{class:"stack",style:{gap:"8px"}},bV,bU))))),note,h("div",{class:"sect"},"Same value in other units"),all);
 setup();
}});

/* ---------- Text toolkit ---------- */
Tools.add({id:"text",cat:"text",name:"Text toolkit",desc:"Word count, change case, tidy up lines, sort, and remove duplicates.",icon:"type",color:"#8a7dff",kw:"word count characters case upper lower title camel snake sort lines duplicates clean trim reading time",
render(root){
 const ta=h("textarea",{placeholder:"Type or paste text here",style:{minHeight:"200px",fontFamily:"inherit",fontSize:"16px"},oninput:stats});
 let prev=null;
 const st=h("div",{class:"rowf"});
 function stats(){
  const t=ta.value,w=(t.match(/\S+/g)||[]).length,ch=t.length,ns=t.replace(/\s/g,"").length,se=(t.match(/[^.!?]+[.!?]+(\s|$)/g)||[]).length||(w?1:0),pa=t.split(/\n\s*\n/).filter(x=>x.trim()).length;
  const rt=Math.max(w?1:0,Math.round(w/230));
  st.replaceChildren(...[["Words",w],["Characters",ch],["No spaces",ns],["Sentences",se],["Paragraphs",pa],["Reading",rt+" min"]].map(([l,v])=>h("div",{class:"stat"},h("b",{},v),h("span",{},l))));
 }
 const apply=fn=>()=>{prev=ta.value;ta.value=fn(ta.value);stats()};
 const words=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim().split(" ").filter(Boolean);
 const title=s=>s.toLowerCase().replace(/(^|[\s(["'—-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());
 const sentence=s=>s.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());
 const lines=fn=>s=>fn(s.split("\n")).join("\n");
 const grp=(title,btns)=>h("div",{class:"panel"},h("h2",{},title),h("div",{class:"rowf"},btns.map(([l,f])=>h("button",{class:"btn sm",type:"button",onclick:apply(f)},l))));
 root.append(T.panel("",ta),st,
  grp("Change case",[["UPPER CASE",s=>s.toUpperCase()],["lower case",s=>s.toLowerCase()],["Title Case",title],["Sentence case",sentence],["camelCase",s=>{const w=words(s);return w.map((x,i)=>i?x[0].toUpperCase()+x.slice(1):x).join("")}],["snake_case",s=>words(s).join("_")],["kebab-case",s=>words(s).join("-")]]),
  grp("Tidy up",[["Trim spaces",lines(a=>a.map(l=>l.replace(/[ \t]+/g," ").trim()))],["Remove blank lines",lines(a=>a.filter(l=>l.trim()))],["Remove duplicate lines",lines(a=>[...new Set(a)])],["Sort A–Z",lines(a=>[...a].sort((x,y)=>x.localeCompare(y,undefined,{numeric:true,sensitivity:"base"})))],["Reverse lines",lines(a=>[...a].reverse())],["Number lines",lines(a=>a.map((l,i)=>(i+1)+". "+l))]]),
  h("div",{class:"rowf"},h("button",{class:"btn pri",type:"button",onclick:()=>T.copy(ta.value)},"Copy text"),h("button",{class:"btn",type:"button",onclick:()=>{if(prev!=null){const c=ta.value;ta.value=prev;prev=c;stats()}}},"Undo"),h("button",{class:"btn danger",type:"button",onclick:()=>{prev=ta.value;ta.value="";stats()}},"Clear")));
 stats();
}});

/* ---------- JSON ---------- */
Tools.add({id:"json",cat:"text",name:"JSON formatter",desc:"Tidy, shrink, sort, and check JSON. Shows where the mistake is.",icon:"code",color:"#34d4f0",kw:"json format pretty minify validate lint sort keys",
render(root){
 const ta=h("textarea",{placeholder:'{"paste":"your JSON here"}',spellcheck:"false",style:{minHeight:"280px"},oninput:check});
 const st=h("p",{class:"note"});let prev=null;
 const ind=T.sel([["2","2 spaces"],["4","4 spaces"],["t","Tab"]],"2");
 const parse=()=>JSON.parse(ta.value);
 function check(){
  if(!ta.value.trim()){st.textContent="";st.className="note";return}
  try{parse();st.textContent="✓ Valid JSON";st.className="note good"}
  catch(e){let m=e.message,pos=(m.match(/position (\d+)/)||[])[1];if(pos!=null){const before=ta.value.slice(0,+pos);const line=before.split("\n").length,col=before.length-before.lastIndexOf("\n");m=m.replace(/ in JSON at position \d+.*/,"")+" (line "+line+", column "+col+")"}st.textContent="✗ "+m;st.className="note badc"}
 }
 const sortKeys=v=>Array.isArray(v)?v.map(sortKeys):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortKeys(v[k])])):v;
 const act=fn=>()=>{try{const r=fn(parse());prev=ta.value;ta.value=r;check()}catch{check();toast("Fix the error first")}};
 const sp=()=>ind.value==="t"?"\t":+ind.value;
 root.append(T.panel("",ta,st),h("div",{class:"rowf"},
  h("button",{class:"btn pri",type:"button",onclick:act(v=>JSON.stringify(v,null,sp()))},"Format"),
  h("button",{class:"btn",type:"button",onclick:act(v=>JSON.stringify(v))},"Minify"),
  h("button",{class:"btn",type:"button",onclick:act(v=>JSON.stringify(sortKeys(v),null,sp()))},"Sort keys"),ind,
  h("button",{class:"btn",type:"button",onclick:()=>T.copy(ta.value)},"Copy"),
  h("button",{class:"btn",type:"button",onclick:()=>{if(prev!=null){const c=ta.value;ta.value=prev;prev=c;check()}}},"Undo")));
}});

/* ---------- Diff ---------- */
function lcsDiff(a,b){
 const n=a.length,m=b.length,w=m+1,t=new Uint32Array((n+1)*w);
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)t[i*w+j]=a[i]===b[j]?t[(i+1)*w+j+1]+1:Math.max(t[(i+1)*w+j],t[i*w+j+1]);
 const out=[];let i=0,j=0;
 while(i<n&&j<m){if(a[i]===b[j]){out.push([0,a[i]]);i++;j++}else if(t[(i+1)*w+j]>=t[i*w+j+1])out.push([-1,a[i++]]);else out.push([1,b[j++]])}
 while(i<n)out.push([-1,a[i++]]);while(j<m)out.push([1,b[j++]]);return out;
}
Tools.add({id:"diff",cat:"text",name:"Compare text",desc:"See exactly what changed between two versions of some text.",icon:"diff",color:"#f0647a",kw:"diff compare difference changes versions text files",
render(root){
 const A=h("textarea",{placeholder:"Original",oninput:run,style:{minHeight:"200px"}}),B=h("textarea",{placeholder:"Changed",oninput:run,style:{minHeight:"200px"}});
 const ws=h("input",{type:"checkbox",onchange:run}),cs=h("input",{type:"checkbox",onchange:run});
 const out=h("div",{class:"out diff"}),sum=h("div",{class:"rowf"});
 const norm=l=>{let x=l;if(ws.checked)x=x.replace(/\s+/g," ").trim();if(cs.checked)x=x.toLowerCase();return x};
 function words(x,y){ // highlight changed words inside a pair of lines
  const ta=x.split(/(\s+)/),tb=y.split(/(\s+)/),d=lcsDiff(ta,tb);const l=h("span",{}),r=h("span",{});
  for(const[k,t]of d){if(k===0){l.append(t);r.append(t)}else if(k<0)l.append(h("mark",{style:{background:"rgba(240,100,122,.4)",color:"inherit",borderRadius:"3px"}},t));else r.append(h("mark",{style:{background:"rgba(52,199,143,.4)",color:"inherit",borderRadius:"3px"}},t))}
  return[l,r];
 }
 function run(){
  const a=A.value.split("\n"),b=B.value.split("\n");out.replaceChildren();sum.replaceChildren();
  if(!A.value&&!B.value)return;
  if(a.length*b.length>6e6){out.textContent="That's a lot of text. Try comparing smaller pieces.";return}
  const d=lcsDiff(a.map(norm),b.map(norm));
  // map back to original lines
  let ia=0,ib=0,add=0,del=0;const rows=d.map(([k,t])=>k===0?[0,a[ia++],ib++]:k<0?[-1,a[ia++]]:[1,b[ib++]]);
  for(let i=0;i<rows.length;i++){
   const r=rows[i];
   if(r[0]===-1&&rows[i+1]&&rows[i+1][0]===1){ // changed line: word highlight
    const[l,rr]=words(r[1],rows[i+1][1]);out.append(h("span",{class:"d"},"− ",l),h("span",{class:"a"},"+ ",rr));del++;add++;i++;continue}
   if(r[0]===-1){out.append(h("span",{class:"d"},"− "+r[1]));del++}
   else if(r[0]===1){out.append(h("span",{class:"a"},"+ "+r[1]));add++}
   else out.append(h("span",{class:"e"},"  "+r[1]));
  }
  sum.append(h("span",{class:"chip ok"},add+" added"),h("span",{class:"chip bad"},del+" removed"),(add||del)?null:h("span",{class:"chip"},"No differences"));
 }
 root.append(h("div",{class:"grid2"},T.panel("Original",A),T.panel("Changed",B)),
  h("div",{class:"rowf"},h("label",{class:"chk"},ws,"Ignore extra spaces"),h("label",{class:"chk"},cs,"Ignore capitals")),sum,out);
}});
})();
