const CARDS=[
 {id:'moss',name:'Mossback Stag',cost:2,power:2,health:3,type:'Beast',text:'Gains +1 power while defending.',palette:['#7aaa63','#20463a']},
 {id:'wisp',name:'Rift Wisp',cost:1,power:1,health:2,type:'Spirit',text:'A quick spark born in the wilds.',palette:['#69e0c1','#276d73']},
 {id:'briar',name:'Briar Sentinel',cost:3,power:3,health:4,type:'Golem',text:'Rooted armor hardens its frame.',palette:['#a9b66b','#36512e']},
 {id:'wyrm',name:'Emberwing',cost:4,power:4,health:3,type:'Drake',text:'Flame follows every wingbeat.',palette:['#ef9a61','#704133']},
 {id:'thorn',name:'Thorn Witch',cost:2,power:2,health:2,type:'Wildkin',text:'Whispers from the old forest.',palette:['#ca79ad','#4d3152']},
 {id:'oak',name:'Ancient of Rhoan',cost:5,power:5,health:6,type:'Ancient',text:'The heart of the shattered wilds.',palette:['#d1b66d','#48623d']}
];

const state={playerLife:20,enemyLife:20,playerMaxMana:1,enemyMaxMana:1,playerMana:1,enemyMana:1,round:1,turn:'player',playerField:[],enemyField:[],hand:[],deck:[],selected:null,playing:false,over:false};

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function cloneCard(c){const base=CARDS.find(x=>x.id===c.id)||c;return {...base,...c,uid:crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2),currentHealth:c.currentHealth??base.health,currentPower:c.currentPower??base.power,ready:c.ready??false}}
function draw(player=true){if(state.deck.length){const c=cloneCard(state.deck.pop());if(player)state.hand.push(c);else state.enemyField.push(cloneCard(c));return c}}

function init(){
 state.deck=shuffle(CARDS.flatMap(c=>[c,c,c,c])).map(c=>c?{...c,palette:[...c.palette]}:cloneCard(CARDS[0]));
 state.hand=[];
 for(let i=0;i<5;i++)draw(true);
 render();
 bind();
}

function bind(){
 document.getElementById('endTurn').addEventListener('click',endTurn);
 document.getElementById('helpBtn').addEventListener('click',()=>document.getElementById('helpModal').classList.add('show'));
 document.getElementById('closeHelp').addEventListener('click',()=>document.getElementById('helpModal').classList.remove('show'));
 document.getElementById('restart').addEventListener('click',()=>location.reload());
 document.getElementById('summonClose').addEventListener('click',()=>document.getElementById('summon').classList.remove('show'));
}

function manaPips(el,count,max){el.innerHTML='';for(let i=0;i<10;i++){const p=document.createElement('span');p.className='pip'+(i<count?' filled':'')+(i>=max?' empty':'');el.appendChild(p)}}

function render(){
 document.getElementById('playerLife').textContent=state.playerLife;
 document.getElementById('enemyLife').textContent=state.enemyLife;
 document.getElementById('enemyLifeFill').style.width=Math.max(0,state.enemyLife/20*100)+'%';
 document.querySelector('.player-info .life-fill').style.width=Math.max(0,state.playerLife/20*100)+'%';
 manaPips(document.getElementById('playerMana'),state.playerMana,state.playerMaxMana);
 manaPips(document.getElementById('enemyMana'),state.enemyMana,state.enemyMaxMana);
 document.getElementById('deckCount').textContent=state.deck.length;
 document.getElementById('handCount').textContent=state.hand.length+' / 8';
 document.getElementById('turnChip').textContent=`${state.turn==='player'?'Your turn':'King’s turn'} · Round ${state.round}`;
 document.getElementById('endTurn').disabled=state.turn!=='player'||state.playing||state.over;
 renderHand();renderZones();
}

function renderHand(){
 const hand=document.getElementById('hand');hand.innerHTML='';
 state.hand.forEach(card=>{
  const el=document.createElement('div');el.className='card'+(state.selected?.uid===card.uid?' selected':'')+(card.cost>state.playerMana?' unavailable':'');
  el.innerHTML=`<div class="cost">${card.cost}</div><div class="card-art ${card.id}"><canvas></canvas></div><div class="card-body"><div class="card-name">${card.name}</div><div class="card-kind">${card.type}</div><div class="card-text">${card.text}</div><div class="card-stats">${card.power} / ${card.health}</div></div>`;
  el.addEventListener('click',()=>playCard(card));drawCardArt(el.querySelector('canvas'),card,'card');hand.appendChild(el);
 });
}

function renderZones(){
 const p=document.getElementById('playerZone'),e=document.getElementById('enemyZone');p.innerHTML='';e.innerHTML='';
 state.playerField.forEach(c=>p.appendChild(creatureEl(c,true)));
 state.enemyField.forEach(c=>e.appendChild(creatureEl(c,false)));
}

function creatureEl(c,player){
 const el=document.createElement('div');el.className='creature'+(c.ready?' ready':'')+(state.selected?.uid===c.uid?' selected':'');
 el.innerHTML=`<div class="creature-art ${c.id}"><canvas></canvas><div class="creature-shadow"></div></div><div class="creature-meta"><div class="creature-name">${c.name}</div><div class="power-row"><span>ATK ${c.currentPower}</span><span>♥ ${c.currentHealth}</span></div></div>`;
 el.addEventListener('click',ev=>{ev.stopPropagation();if(player)selectAttacker(c);else if(state.selected)attack(state.selected,c)});
 drawCardArt(el.querySelector('canvas'),c,'creature');return el;
}

function drawCardArt(canvas,c,mode){
 const dpr=Math.min(window.devicePixelRatio||1,2),w=canvas.clientWidth||140,h=canvas.clientHeight||100;canvas.width=w*dpr;canvas.height=h*dpr;
 const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);const g=ctx.createRadialGradient(w*.5,h*.55,5,w*.5,h*.55,w*.7);g.addColorStop(0,c.palette[0]);g.addColorStop(.55,c.palette[1]);g.addColorStop(1,'#091712');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 ctx.globalAlpha=.25;ctx.strokeStyle='#c8d7a7';ctx.lineWidth=1;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(w*.5,h*.9);ctx.quadraticCurveTo(w*(.15+i*.12),h*.45,w*(.2+i*.1),h*.05);ctx.stroke()}ctx.globalAlpha=1;
 ctx.fillStyle='#07130f';ctx.beginPath();ctx.ellipse(w*.5,h*.78,w*.28,h*.1,0,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.translate(w*.5,h*.52);
 ctx.fillStyle=c.palette[0];ctx.strokeStyle=c.palette[1];ctx.lineWidth=2;
 if(c.id==='moss'||c.id==='briar'||c.id==='oak'||c.id==='wyrm'||c.id==='thorn'||c.id==='wisp'){
  ctx.beginPath();ctx.moveTo(-w*.18,h*.18);ctx.quadraticCurveTo(-w*.28,-h*.12,-w*.05,-h*.28);ctx.quadraticCurveTo(w*.18,-h*.32,w*.22,-h*.05);ctx.quadraticCurveTo(w*.28,h*.16,w*.12,h*.26);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(-w*.16,-h*.18);ctx.lineTo(-w*.28,-h*.38);ctx.lineTo(-w*.06,-h*.25);ctx.moveTo(w*.16,-h*.18);ctx.lineTo(w*.28,-h*.38);ctx.lineTo(w*.07,-h*.25);ctx.stroke();
  ctx.fillStyle='#f2df9b';ctx.beginPath();ctx.arc(-w*.07,-h*.1,2.2,0,7);ctx.arc(w*.07,-h*.1,2.2,0,7);ctx.fill();
 }
 ctx.restore();
}

function playCard(card){
 if(state.turn!=='player'||state.playing||state.over)return toast('Wait for your turn');
 if(card.cost>state.playerMana)return toast('Not enough mana');
 if(state.playerField.length>=5)return toast('Your field is full');
 state.playerMana-=card.cost;state.hand=state.hand.filter(c=>c.uid!==card.uid);
 const summon=cloneCard(card);state.playerField.push(summon);state.selected=null;
 summonEffect(summon);render();
}

function summonEffect(c){
 const s=document.getElementById('summon');document.getElementById('summonName').textContent=c.name;document.getElementById('summonType').textContent=c.type+' · '+c.currentPower+' / '+c.currentHealth;
 const stage=document.getElementById('summonStage');stage.querySelectorAll('.summon-art').forEach(x=>x.remove());
 const art=document.createElement('canvas');art.className='summon-art';stage.appendChild(art);drawCardArt(art,c,'summon');
 s.classList.add('show');setTimeout(()=>document.getElementById('flash').classList.add('on'),120);setTimeout(()=>document.getElementById('flash').classList.remove('on'),620);
}

function selectAttacker(c){
 if(state.turn!=='player')return;
 if(!c.ready)return toast('This creature is still summoning');
 state.selected=state.selected?.uid===c.uid?null:c;render();
 document.getElementById('centerNote').textContent=state.selected?'Choose an enemy creature or the Hollow King':'Select a creature, then choose a target';
}

function attack(attacker,target){
 if(!attacker||!target||attacker.ready===false)return;
 attacker.ready=false;
 target.currentHealth-=attacker.currentPower;
 attacker.currentHealth-=target.currentPower;
 flashArena();
 if(attacker.currentHealth<=0)state.playerField=state.playerField.filter(c=>c.uid!==attacker.uid);
 if(target.currentHealth<=0)state.enemyField=state.enemyField.filter(c=>c.uid!==target.uid);
 state.selected=null;render();
 if(checkEnd())return;
}

function directAttack(attacker){
 if(!attacker)return;
 attacker.ready=false;state.enemyLife-=attacker.currentPower;state.selected=null;flashArena();render();
 if(checkEnd())return;
}

function flashArena(){const f=document.getElementById('flash');f.classList.add('on');setTimeout(()=>f.classList.remove('on'),220)}
function toast(t){const el=document.getElementById('toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1400)}

function endTurn(){
 if(state.turn!=='player'||state.over)return;
 state.turn='enemy';state.selected=null;render();
 setTimeout(enemyTurn,700);
}

function enemyTurn(){
 if(state.over)return;
 state.enemyMaxMana=Math.min(10,state.round+1);state.enemyMana=state.enemyMaxMana;
 const affordable=shuffle(CARDS.filter(c=>c.cost<=state.enemyMana));
 const card=affordable.find(c=>state.enemyField.length<5&&c.cost<=state.enemyMana);
 if(card&&state.enemyField.length<5){const c=cloneCard(card);c.ready=false;state.enemyField.push(c);state.enemyMana-=c.cost;render();toast('The Hollow King summons '+c.name)}
 setTimeout(()=>{enemyAttack();},700);
}

function enemyAttack(){
 if(state.over)return;
 const attackers=[...state.enemyField];
 attackers.forEach((c,i)=>setTimeout(()=>{
  if(state.over)return;
  c.ready=true;if(state.playerField.length){const target=[...state.playerField].sort((a,b)=>a.currentHealth-b.currentHealth)[0];target.currentHealth-=c.currentPower;c.currentHealth-=target.currentPower;flashArena();if(c.currentHealth<=0)state.enemyField=state.enemyField.filter(x=>x.uid!==c.uid);if(target.currentHealth<=0)state.playerField=state.playerField.filter(x=>x.uid!==target.uid)}else{state.playerLife-=c.currentPower;flashArena()}
  render();checkEnd();
 },i*550));
 setTimeout(playerTurn,attackers.length*550+700);
}

function playerTurn(){
 if(state.over)return;state.round++;state.turn='player';state.playerMaxMana=Math.min(10,state.round);state.playerMana=state.playerMaxMana;
 state.playerField.forEach(c=>c.ready=true);state.enemyField.forEach(c=>c.ready=false);draw(true);draw(true);render();
}

function checkEnd(){
 if(state.enemyLife<=0||state.playerLife<=0){state.over=true;const won=state.enemyLife<=0;const over=document.getElementById('gameOver');document.getElementById('resultTitle').textContent=won?'VICTORY':'DEFEAT';document.getElementById('resultText').textContent=won?'The rift answers to you.':'The Hollow King claims the wilds.';document.getElementById('resultMark').textContent=won?'✦':'☾';over.classList.add('show');return true}return false}

function portraitAttack(){if(state.turn==='player'&&state.selected)directAttack(state.selected)}
document.querySelector('.enemy-info .portrait').addEventListener('click',portraitAttack);

init();
