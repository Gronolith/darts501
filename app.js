const $=s=>document.querySelector(s);
const state={players:[{name:"Játékos 1",score:501},{name:"Játékos 2",score:501}],mode:"double",current:0,winner:-1,history:[],editing:false};
const SAVE_KEY="darts501-pwa-v1";
const targets=[];
for(let n=1;n<=20;n++){targets.push({v:n,n:String(n),kind:"S"},{v:2*n,n:"D"+n,kind:"D"},{v:3*n,n:"T"+n,kind:"T"});}
targets.push({v:25,n:"25",kind:"S"},{v:50,n:"Bull",kind:"D"});
const endRank={"D20":0,"D16":1,"D18":2,"D10":3,"D12":4,"D8":5,"Bull":6};
function routesFor(score,mode){
  const found=[];const add=ds=>{if(ds.reduce((s,d)=>s+d.v,0)!==score)return;const last=ds.at(-1);if(mode==="double"&&last.kind!=="D")return;
    const finish=endRank[last.n]??(last.kind==="D"?7:10);
    const setup=ds.slice(0,-1).reduce((s,d)=>s+(d.kind==="T"?0:d.kind==="D"?1:2),0);
    const t20=ds.slice(0,-1).filter(d=>d.n==="T20").length;
    found.push({ds,rank:finish*10+setup-t20});
  };
  for(const a of targets)add([a]);
  for(const a of targets)for(const b of targets)add([a,b]);
  for(const a of targets)for(const b of targets){const rem=score-a.v-b.v;if(rem>0){for(const c of targets){if(c.v===rem)add([a,b,c]);}}}
  const seen=new Set();return found.sort((a,b)=>a.rank-b.rank||a.ds.length-b.ds.length||a.ds.map(x=>x.n).join().localeCompare(b.ds.map(x=>x.n).join())).filter(r=>{const k=r.ds.map(x=>x.n).join(" → ");if(seen.has(k))return false;seen.add(k);return true;}).slice(0,8);
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));}catch(e){}}
function load(){try{const x=JSON.parse(localStorage.getItem(SAVE_KEY));if(x&&Array.isArray(x.players)&&x.players.length){Object.assign(state,x);}}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
  $("#players").innerHTML=state.players.map((p,i)=>`<article class="player-card ${i===state.current&&state.winner<0?"current":""}"><div class="player-top"><div><div class="player-name">${esc(p.name)}</div>${i===state.current&&state.winner<0?'<div class="player-meta">Most dob</div>':i===state.winner?'<div class="player-meta">🏆 Győztes</div>':""}</div>${state.editing&&state.players.length>1&&state.winner<0?`<button class="remove-player" data-remove="${i}">Eltávolítás</button>`:""}</div><div class="player-score">${p.score}</div><div class="progress"><span style="width:${Math.max(0,Math.min(100,p.score/501*100))}%"></span></div></article>`).join("");
  $("#turnName").textContent=state.players[state.current]?.name||"Nincs játékos";
  $("#remainingScore").textContent=state.players[state.current]?.score??501;
  $("#editPlayers").textContent=state.editing?"Kész":"Szerkesztés";
  document.querySelectorAll(".segment").forEach(b=>b.classList.toggle("active",b.dataset.mode===state.mode));
  $("#ruleHint").textContent=state.mode==="double"?"Duplával vagy Bull-lal kell pontosan nullára érni.":"Bármilyen pontos nullázás elfogadott.";
  $("#undoBtn").disabled=!state.history.length;
  const over=state.winner>=0;
  $("#submitThrow").disabled=over||!$("#throwScore").value.trim()||Number($("#throwScore").value)<0||Number($("#throwScore").value)>180||!Number.isInteger(Number($("#throwScore").value));
  $("#winnerPanel").classList.toggle("hidden",!over);
  if(over)$("#winnerName").textContent=state.players[state.winner]?.name||"Győztes";
  const score=state.players[state.current]?.score??501;
  const show=!over&&score>0&&score<=170;
  $("#checkoutSection").classList.toggle("hidden",!show);
  if(show){
    const routes=routesFor(score,state.mode);
    $("#checkoutScore").textContent=score+" pont";
    $("#checkoutBadge").textContent=routes.length?"Kiszállható":"Nincs kiszálló";
    $("#checkoutBadge").className="pill "+(routes.length?"pill-green":"");
    $("#checkoutIntro").textContent=routes.length?"Ajánlott útvonalak – a preferált dupla befejezésekkel előre sorolva.":([169,168,166,165,163,162,159].includes(score)?"Klasszikus bogey szám: három nyíllal nem kiszállható.":"Három nyíllal nem található kiszálló. Készíts elő kedvező dupla értéket.");
    $("#checkoutRoutes").innerHTML=routes.length?routes.map((r,i)=>`<div class="route ${i===0?"best":""}"><div class="route-label">${i===0?"ELSŐ AJÁNLÁS":"ALTERNATÍVA "+i}</div><div class="route-text">${r.ds.map(d=>d.n).join(" → ")}</div></div>`).join(""):'<div class="route"><div class="route-text">Nincs háromnyilas befejezés</div></div>';
  }
  save();
}
function showStatus(msg){const el=$("#status");el.textContent=msg;el.classList.remove("hidden");}
function pushHistory(){state.history.push({players:state.players.map(p=>({...p})),current:state.current,winner:state.winner});if(state.history.length>60)state.history.shift();}
function submitThrow(){
  const input=$("#throwScore"),value=input.value.trim();if(!value)return;const n=Number(value);if(!Number.isInteger(n)||n<0||n>180)return;
  const p=state.players[state.current],remaining=p.score-n;pushHistory();
  if(remaining<0||(state.mode==="double"&&remaining===1)){showStatus(remaining===1?"Bust! 1 pont maradt, ez nem kiszállható.":"Bust! Túldobás, a pontszám nem változik.");state.current=(state.current+1)%state.players.length;}
  else if(remaining===0){p.score=0;state.winner=state.current;showStatus("Sikeres kiszálló! Gratulálunk!");}
  else{p.score=remaining;showStatus(n+" pont levonva.");state.current=(state.current+1)%state.players.length;}
  input.value="";render();if(navigator.vibrate)navigator.vibrate(35);
}
$("#submitThrow").addEventListener("click",submitThrow);
$("#throwScore").addEventListener("input",()=>{$("#submitThrow").disabled=!$("#throwScore").value.trim()||!Number.isInteger(Number($("#throwScore").value))||Number($("#throwScore").value)<0||Number($("#throwScore").value)>180;});
$("#throwScore").addEventListener("keydown",e=>{if(e.key==="Enter")submitThrow();});
document.querySelectorAll(".segment").forEach(b=>b.addEventListener("click",()=>{state.mode=b.dataset.mode;showStatus("Játékszabály módosítva.");render();}));
$("#addPlayerForm").addEventListener("submit",e=>{e.preventDefault();const input=$("#playerName"),name=input.value.trim();if(!name||state.winner>=0)return;state.players.push({name,score:501});input.value="";showStatus("Játékos hozzáadva.");render();});
$("#editPlayers").addEventListener("click",()=>{state.editing=!state.editing;render();});
$("#players").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(!b)return;const i=Number(b.dataset.remove);if(state.players.length<=1)return;state.players.splice(i,1);state.current=0;state.history=[];render();});
$("#undoBtn").addEventListener("click",()=>{const h=state.history.pop();if(!h)return;state.players=h.players;state.current=h.current;state.winner=h.winner;showStatus("Előző művelet visszavonva.");render();});
function newGame(){state.players=state.players.map(p=>({...p,score:501}));state.current=0;state.winner=-1;state.history=[];$("#throwScore").value="";showStatus("Új játék indul!");render();}
$("#newGameBtn").addEventListener("click",newGame);$("#newGameWinner").addEventListener("click",newGame);
load();render();
let deferredPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").classList.remove("hidden");});
$("#installBtn").addEventListener("click",async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("#installBtn").classList.add("hidden");});
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
