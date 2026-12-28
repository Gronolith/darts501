const $=s=>document.querySelector(s);
const state={players:[{name:"Játékos 1",score:501,darts:[]},{name:"Játékos 2",score:501,darts:[]}],mode:"double",scoreMode:"manual",current:0,winner:-1,history:[],editing:false,currentDarts:[],games:[],pendingTurn:false};
const SAVE_KEY="darts501-pwa-v5";
const targets=[];
for(let n=1;n<=20;n++){targets.push({v:n,n:String(n),kind:"S"},{v:2*n,n:"D"+n,kind:"D"},{v:3*n,n:"T"+n,kind:"T"});}
targets.push({v:25,n:"25",kind:"S"},{v:50,n:"Bull",kind:"D"});
const endRank={"D20":0,"D16":1,"D18":2,"D10":3,"D12":4,"D8":5,"Bull":6};
function routesFor(score,mode,maxDarts=3){
 const found=[];const add=ds=>{if(ds.reduce((s,d)=>s+d.v,0)!==score)return;const last=ds.at(-1);if(mode==="double"&&last.kind!=="D")return;const finish=endRank[last.n]??(last.kind==="D"?7:10);const setup=ds.slice(0,-1).reduce((s,d)=>s+(d.kind==="T"?0:d.kind==="D"?1:2),0);const t20=ds.slice(0,-1).filter(d=>d.n==="T20").length;found.push({ds,rank:finish*10+setup-t20});};
 if(maxDarts>=1)for(const a of targets)add([a]);
 if(maxDarts>=2)for(const a of targets)for(const b of targets)add([a,b]);
 if(maxDarts>=3)for(const a of targets)for(const b of targets){const rem=score-a.v-b.v;if(rem>0)for(const d of targets)if(d.v===rem)add([a,b,d]);}
 const seen=new Set();return found.sort((a,b)=>a.rank-b.rank||a.ds.length-b.ds.length||a.ds.map(x=>x.n).join().localeCompare(b.ds.map(x=>x.n).join())).filter(r=>{const k=r.ds.map(x=>x.n).join(" → ");if(seen.has(k))return false;seen.add(k);return true;}).slice(0,8);
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));}catch(e){}}
function load(){try{let x=JSON.parse(localStorage.getItem(SAVE_KEY));if(!x)x=JSON.parse(localStorage.getItem("darts501-pwa-v4"))||JSON.parse(localStorage.getItem("darts501-pwa-v1"));if(x&&Array.isArray(x.players)&&x.players.length){Object.assign(state,x);state.players.forEach(p=>{if(!Array.isArray(p.darts))p.darts=[];if(!p.stats)p.stats={points:p.darts.reduce((a,b)=>a+b,0),darts:p.darts.length}});if(!Array.isArray(state.games))state.games=[];if(!Array.isArray(state.currentDarts))state.currentDarts=[];state.pendingTurn=false;}}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function average(p){const st=p.stats||{points:(p.darts||[]).reduce((a,b)=>a+b,0),darts:(p.darts||[]).length};if(!st.darts)return "–";return (st.points*3/st.darts).toFixed(1);}
function render(){
 $("#players").innerHTML=state.players.map((p,i)=>`<article class="player-card ${i===state.current&&state.winner<0?"current":""}"><div class="player-top"><div class="player-identity"><input class="player-name-input" data-player-name="${i}" maxlength="24" aria-label="${i+1}. játékos neve" value="${esc(p.name)}">${i===state.current&&state.winner<0?'<div class="player-meta">Most dob</div>':i===state.winner?'<div class="player-meta">🏆 Győztes</div>':""}<div class="player-average">Átlag: ${average(p)} · ${p.stats?.darts||p.darts?.length||0} nyíl</div></div>${state.editing&&state.players.length>1&&state.winner<0?`<button class="remove-player" data-remove="${i}">Eltávolítás</button>`:""}</div><div class="player-score">${p.score}</div><div class="progress"><span style="width:${Math.max(0,Math.min(100,p.score/501*100))}%"></span></div></article>`).join("");
 $("#turnName").textContent=state.players[state.current]?.name||"Nincs játékos";
 const pending=state.currentDarts.reduce((s,d)=>s+d.v,0),remaining=(state.players[state.current]?.score??501)-pending;
 $("#remainingScore").textContent=state.pendingTurn?state.players[state.current].score:Math.max(0,remaining);
 $("#editPlayers").textContent=state.editing?"Kész":"Szerkesztés";
 document.querySelectorAll(".segment").forEach(b=>b.classList.toggle("active",b.dataset.mode===state.mode));
 document.querySelectorAll(".score-mode").forEach(b=>b.classList.toggle("active",b.dataset.scoreMode===state.scoreMode));
 $("#manualScoring").classList.toggle("hidden",state.scoreMode!=="manual");$("#boardScoring").classList.toggle("hidden",state.scoreMode!=="board");
 $("#ruleHint").textContent=state.mode==="double"?"Duplával vagy Bull-lal kell pontosan nullára érni.":"Bármilyen pontos nullázás elfogadott.";
 $("#undoBtn").disabled=!state.history.length;const over=state.winner>=0;
 $("#submitThrow").disabled=over||state.pendingTurn||(state.scoreMode==="manual"?(!$("#throwScore").value.trim()||Number($("#throwScore").value)<0||Number($("#throwScore").value)>180||!Number.isInteger(Number($("#throwScore").value))):state.currentDarts.length===0);
 $("#winnerPanel").classList.toggle("hidden",!over);if(over)$("#winnerName").textContent=state.players[state.winner]?.name||"Győztes";
 $("#confirmTurn").classList.toggle("hidden",!state.pendingTurn);
 const checkoutScore=state.pendingTurn?state.players[state.current].score:remaining,show=!over&&checkoutScore>0&&checkoutScore<=170;
 $("#checkoutSection").classList.toggle("hidden",!show);
 if(show){const dartsLeft=state.pendingTurn?Math.max(0,3-state.currentDarts.length):3;const routes=routesFor(checkoutScore,state.mode,dartsLeft);$("#checkoutScore").textContent=checkoutScore+" pont";$("#checkoutBadge").textContent=routes.length?"Kiszállható":"Nincs kiszálló";$("#checkoutBadge").className="pill "+(routes.length?"pill-green":"");$("#checkoutIntro").textContent=routes.length?"Ajánlott útvonalak – a preferált dupla befejezésekkel előre sorolva.":"Már nem tudsz kiszállni.";$("#checkoutRoutes").innerHTML=routes.length?routes.map((r,i)=>`<div class="route ${i===0?"best":""}"><div class="route-label">${i===0?"ELSŐ AJÁNLÁS":"ALTERNATÍVA "+i}</div><div class="route-text">${r.ds.map(d=>d.n).join(" → ")}</div></div>`).join(""):'<div class="route"><div class="route-text">Nincs háromnyilas befejezés</div></div>';}
 renderDartTurn();renderGames();save();
}
function showStatus(msg){const el=$("#status");el.textContent=msg;el.classList.remove("hidden");}
function pushHistory(){state.history.push({players:state.players.map(p=>({...p,darts:[...(p.darts||[])]})),current:state.current,winner:state.winner});if(state.history.length>60)state.history.shift();}
function turnDescription(darts,total){return darts.length?darts.map(d=>d.label).join(" + ")+" = "+total:total+" pont";}
function finalizeThrow(value,darts=[]){
 const p=state.players[state.current],remaining=p.score-value;pushHistory();
 p.stats=p.stats||{points:(p.darts||[]).reduce((a,b)=>a+b,0),darts:(p.darts||[]).length};
 const thrown=darts.length?darts.length:3;
 p.stats.darts+=thrown;
 if(remaining<0||(state.mode==="double"&&remaining===1)||(remaining===0&&state.mode==="double"&&(!darts.length||!String(darts.at(-1).label).startsWith("D")&&!String(darts.at(-1).label).includes("Bull")))){showStatus(remaining===1?"Bust! 1 pont maradt, ez nem kiszállható.":remaining===0?"Bust! Double Out módban az utolsó nyílnak duplának vagy Bull-nak kell lennie.":"Bust! Túldobás, a pontszám nem változik.");state.current=(state.current+1)%state.players.length;}
 else {p.score=remaining;p.stats.points+=value;p.darts=p.darts||[];if(darts.length)p.darts.push(...darts.map(d=>d.v));if(remaining===0){state.winner=state.current;showStatus("Sikeres kiszálló! Gratulálunk!");}else{showStatus(turnDescription(darts,value)+" pont levonva.");state.current=(state.current+1)%state.players.length;}}
 $("#throwScore").value="";state.currentDarts=[];state.pendingTurn=false;
 if(state.winner>=0){state.games.unshift({date:new Date().toISOString(),players:state.players.map(p=>({name:p.name,score:p.score,average:average(p)})),winner:state.players[state.winner].name,mode:state.mode});state.games=state.games.slice(0,100);}
 render();if(navigator.vibrate)navigator.vibrate(35);
}
function submitThrow(){
 if(state.pendingTurn)return;
 const input=$("#throwScore"),value=state.scoreMode==="board"?state.currentDarts.reduce((s,d)=>s+d.v,0):Number(input.value.trim());
 if(state.scoreMode==="manual"&&!input.value.trim())return;
 if(!Number.isInteger(value)||value<0||value>180)return;
 state.pendingValue=value;state.pendingTurn=true;$("#confirmSummary").textContent=state.scoreMode==="board"?turnDescription(state.currentDarts,value):value+" pont (manuálisan megadva)";
 if(state.scoreMode==="manual"&&state.mode==="double"&&state.players[state.current].score-value===0){$("#confirmSummary").textContent+=" · Figyelem: manuális módban az utolsó nyíl duplája nem ellenőrizhető; a biztos ellenőrzéshez használd a virtuális táblát.";}
 render();
}
$("#submitThrow").addEventListener("click",submitThrow);
$("#confirmTurnBtn").addEventListener("click",()=>{if(!state.pendingTurn)return;const ds=[...state.currentDarts],value=state.pendingValue??ds.reduce((s,d)=>s+d.v,0);if(state.scoreMode==="manual"&&state.mode==="double"&&state.players[state.current].score-value===0){showStatus("Double Out kiszálló ellenőrzéséhez válaszd a Virtuális táblát, és rögzítsd az utolsó dupla/Bull nyilat.");state.pendingTurn=false;render();return;}finalizeThrow(value,ds);state.pendingValue=null;});
$("#editTurn").addEventListener("click",()=>{state.pendingTurn=false;renderDartTurn();render();});
$("#throwScore").addEventListener("input",()=>{const v=Number($("#throwScore").value);$("#submitThrow").disabled=!$("#throwScore").value.trim()||!Number.isInteger(v)||v<0||v>180;});
$("#throwScore").addEventListener("keydown",e=>{if(e.key==="Enter")submitThrow();});
document.querySelectorAll(".segment").forEach(b=>b.addEventListener("click",()=>{state.mode=b.dataset.mode;showStatus("Játékszabály módosítva.");render();}));
document.querySelectorAll(".score-mode").forEach(b=>b.addEventListener("click",()=>{state.scoreMode=b.dataset.scoreMode;state.currentDarts=[];state.pendingTurn=false;$("#throwScore").value="";showStatus(state.scoreMode==="board"?"Virtuális tábla bekapcsolva.":"Összeg beírása bekapcsolva.");render();}));
$("#addPlayerForm").addEventListener("submit",e=>{e.preventDefault();const input=$("#playerName"),name=input.value.trim();if(!name||state.winner>=0)return;state.players.push({name,score:501,darts:[],stats:{points:0,darts:0}});input.value="";showStatus("Játékos hozzáadva.");render();});
$("#editPlayers").addEventListener("click",()=>{state.editing=!state.editing;render();});
$("#players").addEventListener("input",e=>{const input=e.target.closest("[data-player-name]");if(!input)return;const i=Number(input.dataset.playerName);if(!state.players[i])return;state.players[i].name=input.value;$("#turnName").textContent=state.players[state.current]?.name||"Nincs játékos";if(state.winner===i)$("#winnerName").textContent=input.value||"Győztes";save();});
$("#players").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(!b)return;const i=Number(b.dataset.remove);if(state.players.length<=1)return;state.players.splice(i,1);state.current=0;state.history=[];render();});
$("#undoBtn").addEventListener("click",()=>{const h=state.history.pop();if(!h)return;state.players=h.players;state.current=h.current;state.winner=h.winner;state.currentDarts=[];state.pendingTurn=false;showStatus("Előző művelet visszavonva.");render();});
function newGame(){state.players=state.players.map(p=>({...p,score:501,darts:[],stats:{points:0,darts:0}}));state.current=0;state.winner=-1;state.history=[];state.currentDarts=[];state.pendingTurn=false;$("#throwScore").value="";showStatus("Új játék indul!");render();}
$("#newGameBtn").addEventListener("click",newGame);$("#newGameWinner").addEventListener("click",newGame);
const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function point(r,a){return [160+r*Math.cos(a),160+r*Math.sin(a)];}
function wedgePath(r1,r2,a1,a2){const p1=point(r2,a1),p2=point(r2,a2),p3=point(r1,a2),p4=point(r1,a1);return `M${p1[0]},${p1[1]} A${r2},${r2} 0 0 1 ${p2[0]},${p2[1]} L${p3[0]},${p3[1]} A${r1},${r1} 0 0 0 ${p4[0]},${p4[1]} Z`;}
function renderDartBoard(){let html='<circle cx="160" cy="160" r="153" fill="#202522"/>';order.forEach((num,i)=>{const a1=(-90-9+i*18)*Math.PI/180,a2=(-90+9+i*18)*Math.PI/180,even=i%2===0;const rings=[[88,135,"S",num],[67,88,"T",num*3],[30,67,"S",num],[135,150,"D",num*2]];rings.forEach(([r1,r2,k,v])=>{const col=k==="T"||k==="D"?(even?"#c7473c":"#2f7657"):(even?"#222a28":"#f0e9d8");html+=`<path class="sector" data-score="${v}" data-label="${k}${num}" d="${wedgePath(r1,r2,a1,a2)}" fill="${col}"/>`;});const pt=point(143,(-90+i*18)*Math.PI/180);html+=`<text class="number" x="${pt[0]}" y="${pt[1]}">${num}</text>`;});html+='<circle class="sector" data-score="25" data-label="Outer Bull" cx="160" cy="160" r="30" fill="#2f7657"/><circle class="sector" data-score="50" data-label="Bull" cx="160" cy="160" r="15" fill="#c7473c"/><circle cx="160" cy="160" r="2" fill="#fff" pointer-events="none"/>';$("#dartBoard").innerHTML=html;}
function renderDartTurn(){const total=state.currentDarts.reduce((s,d)=>s+d.v,0);$("#dartTotal").textContent=total;$("#dartCount").textContent=state.currentDarts.length+" / 3 nyíl";$("#dartValues").innerHTML=[0,1,2].map(i=>`<span>${state.currentDarts[i]?esc(state.currentDarts[i].label)+" · "+state.currentDarts[i].v:"–"}</span>`).join("");$("#undoDart").disabled=!state.currentDarts.length||state.winner>=0||state.pendingTurn;$("#missDart").disabled=state.currentDarts.length>=3||state.winner>=0||state.pendingTurn;$("#dartBoard").style.pointerEvents=state.pendingTurn?"none":"auto";}
function addDart(v,label){if(state.winner>=0||state.pendingTurn||state.currentDarts.length>=3)return;state.currentDarts.push({v,label});renderDartTurn();renderCheckoutPreview();save();const p=state.players[state.current],left=p.score-state.currentDarts.reduce((a,d)=>a+d.v,0),last=state.currentDarts.at(-1),legal=state.mode==="straight"||(last.kind==="D"||last.label==="Bull");if(left<=0||(state.mode==="double"&&left===1)||(left===0&&legal)||state.currentDarts.length===3)submitThrow();}
function renderCheckoutPreview(){const p=state.players[state.current];if(!p)return;const score=p.score-state.currentDarts.reduce((s,d)=>s+d.v,0);const dartsLeft=3-state.currentDarts.length;const show=score>0&&score<=170&&state.winner<0;$("#checkoutSection").classList.toggle("hidden",!show);if(show){const routes=routesFor(score,state.mode,dartsLeft);$("#checkoutScore").textContent=score+" pont";$("#checkoutBadge").textContent=routes.length?"Kiszállható":"Nincs kiszálló";$("#checkoutBadge").className="pill "+(routes.length?"pill-green":"");$("#checkoutRoutes").innerHTML=routes.map((r,i)=>`<div class="route ${i===0?"best":""}"><div class="route-label">${i===0?"ELSŐ AJÁNLÁS":"ALTERNATÍVA "+i}</div><div class="route-text">${r.ds.map(d=>d.n).join(" → ")}</div></div>`).join("")||'<div class="route"><div class="route-text">Már nem tudsz kiszállni.</div></div>';}}
$("#dartBoard").addEventListener("click",e=>{const target=e.target.closest("[data-score]");if(!target)return;addDart(Number(target.dataset.score),target.dataset.label);});
$("#missDart").addEventListener("click",()=>addDart(0,"Mellé"));
$("#undoDart").addEventListener("click",()=>{if(state.pendingTurn)return;state.currentDarts.pop();renderDartTurn();renderCheckoutPreview();save();});
function renderGames(){const el=$("#gameHistory");if(!state.games.length){el.innerHTML='<p class="history-empty">Még nincs befejezett játék.</p>';return;}el.innerHTML=state.games.map(g=>`<details class="history-game"><summary>${esc(g.winner)} győzött · ${new Date(g.date).toLocaleString("hu-HU")}</summary><ul>${g.players.map(p=>`<li><strong>${esc(p.name)}</strong> – ${p.score===0?"Győztes":"501-ről indult"} · átlag: ${esc(p.average)}</li>`).join("")}</ul></details>`).join("");}
load();renderDartBoard();render();let deferredPrompt=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").classList.remove("hidden");});$("#installBtn").addEventListener("click",async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("#installBtn").classList.add("hidden");});
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
