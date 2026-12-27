import * as THREE from 'three';

const $=(s)=>document.querySelector(s);
const deckCards=[
 {name:'Mosswing Drake',cost:2,atk:3,hp:2,kind:'FOREST WYRM',type:'dragon',colors:['#69a66d','#b4c37b']},
 {name:'Ashen Wolf',cost:2,atk:2,hp:3,kind:'EMBER BEAST',type:'wolf',colors:['#9b5943','#d3a36f']},
 {name:'Void Stalker',cost:3,atk:4,hp:2,kind:'RIFT PREDATOR',type:'stalker',colors:['#68618c','#c09bca']},
 {name:'Golem Sentinel',cost:4,atk:3,hp:5,kind:'STONE WARDEN',type:'golem',colors:['#77766b','#b5b194']},
 {name:'Storm Wisp',cost:1,atk:1,hp:2,kind:'SKY SPIRIT',type:'wisp',colors:['#5c91a1','#a3d2d4']},
 {name:'Sunfang Lion',cost:3,atk:4,hp:3,kind:'SOLAR BEAST',type:'lion',colors:['#b17b3e','#efd27a']},
 {name:'Ebon Manticore',cost:5,atk:6,hp:4,kind:'NIGHT WYRM',type:'manticore',colors:['#424154','#a77091']},
 {name:'Crystal Ram',cost:2,atk:2,hp:4,kind:'EARTH ANCIENT',type:'golem',colors:['#638ba1','#b6d0d1']}
];
let deck=[],enemyDeck=[],hand=[],enemyHand=[],playerSide=[],enemySide=[],mana=1,maxMana=1,enemyMana=1,enemyMaxMana=1,turn=1,playerLife=20,enemyLife=20,selected=null,gameOver=false,busy=false;

const arena=$('#arena');
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x090d18,.018);
const camera=new THREE.PerspectiveCamera(34,1,.1,100);
camera.position.set(0,7.8,12.5);camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;arena.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xbad8ff,0x24130e,2.1));
const key=new THREE.DirectionalLight(0xffe7c1,3.4);key.position.set(-5,10,7);key.castShadow=true;scene.add(key);
const rim=new THREE.DirectionalLight(0x6a78d8,2);rim.position.set(8,5,-7);scene.add(rim);
const floor=new THREE.Mesh(new THREE.CircleGeometry(6.8,64),new THREE.MeshStandardMaterial({color:0x1a1d28,roughness:.78,metalness:.15,transparent:true,opacity:.92}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.15;floor.receiveShadow=true;scene.add(floor);const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x0b0f18,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.18;ground.receiveShadow=true;scene.add(ground);
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.RingGeometry(1.55+i*1.5,1.58+i*1.5,64),new THREE.MeshBasicMaterial({color:i%2?0x6d5479:0x9b7b50,transparent:true,opacity:.28,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=-1.12;scene.add(ring)}
const rune=new THREE.Group();for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const m=new THREE.Mesh(new THREE.BoxGeometry(.035,.012,.42),new THREE.MeshBasicMaterial({color:0xb9a267,transparent:true,opacity:.32}));m.position.set(Math.sin(a)*5.2,-1.1,Math.cos(a)*5.2);m.rotation.y=a;rune.add(m)}scene.add(rune);

function makeCreature(card,enemy=false){
 const g=new THREE.Group();const c1=new THREE.Color(card.colors[0]),c2=new THREE.Color(card.colors[1]);
 const mat=new THREE.MeshStandardMaterial({color:c1,roughness:.45,metalness:.12});
 const dark=new THREE.MeshStandardMaterial({color:new THREE.Color(card.colors[0]).multiplyScalar(.55),roughness:.7});
 if(card.type==='golem'||card.type==='manticore'){
  const body=new THREE.Mesh(new THREE.DodecahedronGeometry(.75,1),mat);body.scale.set(1,1.15,.8);body.position.y=.15;body.castShadow=true;g.add(body);
  const head=new THREE.Mesh(new THREE.DodecahedronGeometry(.42,0),mat);head.position.set(0,1.05,.12);head.castShadow=true;g.add(head);
  for(const s of [-1,1]){const horn=new THREE.Mesh(new THREE.ConeGeometry(.09,.6,6),dark);horn.position.set(s*.34,.8,.05);horn.rotation.z=s*.5;g.add(horn)}
 }else{
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.72,5,10),mat);body.position.y=.15;body.castShadow=true;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.35,16,12),mat);head.position.set(0,.92,.12);head.scale.set(.9,1.05,.85);head.castShadow=true;g.add(head);
  for(const s of [-1,1]){
   const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.58,4,8),dark);leg.position.set(s*.22,-.55,.0);leg.rotation.z=s*.12;leg.castShadow=true;g.add(leg);
   const wing=new THREE.Mesh(new THREE.ConeGeometry(.45,1.05,4),new THREE.MeshStandardMaterial({color:c2,roughness:.5,side:THREE.DoubleSide,transparent:true,opacity:.82}));wing.position.set(s*.58,.32,-.05);wing.rotation.z=s*.9;wing.scale.set(.7,1,.25);g.add(wing);
  }
  const snout=new THREE.Mesh(new THREE.ConeGeometry(.16,.38,8),dark);snout.position.set(0,.88,.4);snout.rotation.x=Math.PI/2;g.add(snout);
 }
 if(card.type==='dragon'||card.type==='manticore'||card.type==='wisp'){
  for(const s of [-1,1]){const wing=new THREE.Mesh(new THREE.ConeGeometry(.75,1.7,5),new THREE.MeshStandardMaterial({color:c2,roughness:.5,side:THREE.DoubleSide,transparent:true,opacity:.8}));wing.position.set(s*.75,.55,-.1);wing.rotation.z=s*1.05;wing.scale.set(.55,1,.12);g.add(wing)}
 }
 const eyeMat=new THREE.MeshBasicMaterial({color:enemy?0xff795f:0x86d6cc});for(const s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),eyeMat);eye.position.set(s*.12,1.02,.42);g.add(eye)}
 g.scale.setScalar(card.hp>=5?1.12:.88+(card.atk*.025));g.userData={card,enemy,baseY:enemy?-.2:-.2,phase:Math.random()*6};
 if(enemy){g.rotation.y=Math.PI}
 return g;
}

function summonEffects(pos,enemy=false){
 const group=new THREE.Group();const mat=new THREE.MeshBasicMaterial({color:enemy?0xe66d62:0x75b9bd,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false});
 for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.RingGeometry(.7+i*.28,.74+i*.28,48),mat.clone());ring.rotation.x=-Math.PI/2;ring.position.y=-.95+i*.05;group.add(ring)}
 for(let i=0;i<18;i++){const a=i/18*Math.PI*2;const p=new THREE.Mesh(new THREE.BoxGeometry(.025,.7,.025),mat.clone());p.position.set(Math.sin(a)*1.15,-.55,Math.cos(a)*1.15);p.rotation.z=(Math.random()-.5)*.5;group.add(p)}
 group.position.copy(pos);scene.add(group);group.userData.effect={life:1};return group;
}

function updateLayout(){
 [...playerSide,...enemySide].forEach((unit)=>{const side=unit.enemy?'enemy':'player';const lane=unit.lane;const laneX=(lane-1)*2.25;unit.mesh.position.x=laneX;unit.mesh.position.z=side==='enemy'?-3.25:2.35;unit.mesh.position.y=-.18});
}
function resize(){const r=arena.getBoundingClientRect();camera.aspect=r.width/r.height;camera.updateProjectionMatrix();renderer.setSize(r.width,r.height,false)}
window.addEventListener('resize',resize);resize();

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function cloneCard(c){return {...c}}
function draw(n=1){for(let i=0;i<n;i++){if(deck.length&&hand.length<7){hand.push(cloneCard(deck.pop()))}}renderHand()}
function drawEnemy(n=1){for(let i=0;i<n;i++){if(enemyDeck.length&&enemyHand.length<7)enemyHand.push(cloneCard(enemyDeck.pop()))}}
function renderHand(){
 $('#hand-count').textContent=hand.length;$('#deck-count').textContent=deck.length;
 const handEl=$('#hand');handEl.innerHTML='';
 hand.forEach((card,idx)=>{const el=document.createElement('article');el.className='card'+(card.cost>mana?' disabled':'')+(selected===idx?' selected':'');el.style.setProperty('--glow',card.colors[0]);el.style.setProperty('--dark',card.colors[0]);el.innerHTML=`<div class="card-top"><span class="card-name">${card.name}</span><span class="cost">${card.cost}</span></div><div class="card-art" data-art="${idx}"></div><div class="card-bottom"><span class="card-kind">${card.kind}</span></div><div class="card-stat"><span class="stat attack">${card.atk}</span><span class="stat health">${card.hp}</span></div>`;
 el.addEventListener('click',()=>selectCard(idx));el.addEventListener('mouseenter',()=>showInspect(card));el.addEventListener('mouseleave',()=>$('#card-inspect').classList.remove('show'));handEl.appendChild(el);createMiniArt(el.querySelector('.card-art'),card)});
}
function showInspect(card){const el=$('#card-inspect');el.textContent=`${card.name} · ${card.kind} — ${card.atk} attack / ${card.hp} vitality`;el.classList.add('show')}

function createMiniArt(el,card){
 const c=document.createElement('canvas');el.appendChild(c);const mini=new THREE.WebGLRenderer({canvas:c,alpha:true,antialias:true});mini.setSize(94,78);const s=new THREE.Scene();const cam=new THREE.PerspectiveCamera(35,94/78,.1,20);cam.position.set(0,.8,4);s.add(new THREE.HemisphereLight(0xffffff,card.colors[0],2));const m=makeCreature(card,false);m.scale.setScalar(.7);m.position.y=-.55;s.add(m);mini.render(s,cam);
}

function selectCard(idx){if(gameOver||busy)return;const card=hand[idx];if(card.cost>mana){toast('Not enough Essence');return}selected=selected===idx?null:idx;renderHand();if(selected!==null){$('#turn-message').textContent=`${card.name} — ${card.cost} Essence to summon`}}

function laneAvailable(enemy=false){const side=enemy?enemySide:playerSide;for(let lane=0;lane<3;lane++){if(!side.some(u=>u.lane===lane))return lane}return -1}
function playSelected(){return false}

function summonPlayer(card,handIdx){const lane=laneAvailable(false);if(lane<0){toast('All three Vanguard lanes are occupied');return false}const mesh=makeCreature(card,false);const unit={card:cloneCard(card),lane,mesh,currentHp:card.hp,enemy:false};playerSide.push(unit);scene.add(mesh);updateLayout();mana-=card.cost;hand.splice(handIdx,1);selected=null;const effect=summonEffects(mesh.position.clone(),false);setTimeout(()=>scene.remove(effect),900);mesh.scale.multiplyScalar(.1);mesh.userData.baseScale=card.hp>=5?1.12:.88+(card.atk*.025);mesh.userData.summoning={life:1};banner(card.name);$('#turn-message').textContent=`${card.name} answers the rift.`;renderAll();return true}

function summonEnemy(card,lane){if(lane===undefined||lane<0||enemySide.some(unit=>unit.lane===lane))return false;const mesh=makeCreature(card,true);const unit={card:cloneCard(card),lane,mesh,currentHp:card.hp,enemy:true};enemySide.push(unit);scene.add(mesh);updateLayout();const effect=summonEffects(mesh.position.clone(),true);setTimeout(()=>scene.remove(effect),900);mesh.scale.multiplyScalar(.1);mesh.userData.baseScale=card.hp>=5?1.12:.88+(card.atk*.025);mesh.userData.summoning={life:1};banner(card.name+' · Enemy',true);return true;}

function banner(title,enemy=false){$('#banner-title').textContent=title;const b=$('#summon-banner');b.classList.add('show');setTimeout(()=>b.classList.remove('show'),1400)}
function toast(text){const el=$('#arena-toast');el.textContent=text;el.classList.add('show');clearTimeout(el.hideTimer);el.hideTimer=setTimeout(()=>el.classList.remove('show'),1600)}

function renderAll(){renderHand();$('#mana-current').textContent=mana;$('#mana-max').textContent=maxMana;$('#player-life').textContent=playerLife;$('#enemy-life').textContent=enemyLife;$('#turn-label').textContent=`TURN ${turn}`}

$('#end-turn').addEventListener('click',endTurn);
$('#arena').addEventListener('click',(e)=>{if(selected===null)return;const card=hand[selected];if(card)summonPlayer(card,selected)});
$('#rules-button').addEventListener('click',()=>{$('#modal-backdrop').hidden=false});$('#modal-close').addEventListener('click',()=>{$('#modal-backdrop').hidden=true});$('#modal-ok').addEventListener('click',()=>{$('#modal-backdrop').hidden=true});

function endTurn(){if(gameOver||busy)return;busy=true;$('#end-turn').disabled=true;$('#turn-message').textContent='The enemy answers…';resolveCombat(false)}

async function resolveCombat(enemyTurn){
 await delay(350);
 for(const unit of [...playerSide]){if(gameOver)return;await attack(unit,false)}
 if(gameOver)return;
 await delay(450);
 enemyTurnSequence();
}
function enemyLaneScore(card,lane){
  const defender=playerSide.find(unit=>unit.lane===lane);
  if(!defender)return 2.4+card.atk*.35+Math.min(enemyLife,card.atk)*.08;
  const damage=Math.min(card.atk,defender.currentHp);
  const retaliation=Math.min(defender.card.atk,card.hp);
  return 1.5+damage*1.1+(card.atk>=defender.currentHp?2.8:0)-retaliation*.75-(defender.card.atk>=card.hp?1.4:0);
}
function chooseEnemyPlay(){
  let best=null;
  for(let handIndex=0;handIndex<enemyHand.length;handIndex++){
   const card=enemyHand[handIndex];if(card.cost>enemyMana)continue;
   for(let lane=0;lane<3;lane++){
    if(enemySide.some(unit=>unit.lane===lane))continue;
    const score=card.atk*1.25+card.hp*.9-card.cost*.2+enemyLaneScore(card,lane)+Math.random()*.01;
    if(!best||score>best.score)best={handIndex,lane,score};
   }
  }
  return best;
}
async function enemyTurnSequence(){
  await delay(450);
  $('#turn-message').textContent='The Ashen King gathers Essence…';
  let play;
  while(!gameOver&&(play=chooseEnemyPlay())){
   const card=enemyHand.splice(play.handIndex,1)[0];enemyMana-=card.cost;
   summonEnemy(card,play.lane);
   await delay(520);
  }
  if(gameOver)return;
  $('#turn-message').textContent='The Ashen King attacks…';
  for(const unit of [...enemySide]){if(gameOver)return;await attack(unit,true)}
  if(gameOver)return;
  enemyMaxMana=Math.min(10,enemyMaxMana+1);enemyMana=enemyMaxMana;drawEnemy(1);
  await delay(350);nextPlayerTurn();
}
async function attack(unit,enemy){
 const target=enemy?playerSide.find(u=>u.lane===unit.lane):enemySide.find(u=>u.lane===unit.lane);
 const start=unit.mesh.position.clone();
 const targetPos=target?.mesh.position.clone()||new THREE.Vector3(unit.mesh.position.x,0,enemy?5:-5);
 unit.mesh.userData.attack={life:1,start,target:targetPos};
 await delay(600);
 if(target){target.currentHp-=unit.card.atk;unit.currentHp-=target.card.atk;if(unit.currentHp<=0)removeUnit(unit);if(target.currentHp<=0)removeUnit(target)}else if(enemy){playerLife-=unit.card.atk}else{enemyLife-=unit.card.atk}
 renderAll();if(playerLife<=0||enemyLife<=0){finishGame();return}
}
function removeUnit(unit){const side=unit.enemy?enemySide:playerSide;const i=side.indexOf(unit);if(i>=0)side.splice(i,1);if(unit.mesh){burst(unit.mesh.position.clone(),unit.enemy);scene.remove(unit.mesh)}updateLayout()}
function burst(pos,enemy){const g=new THREE.Group();for(let i=0;i<14;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.04,6,6),new THREE.MeshBasicMaterial({color:enemy?0xff7a61:0x7ed2ca}));p.position.copy(pos);p.userData.vel=new THREE.Vector3((Math.random()-.5)*.12,Math.random()*.14,(Math.random()-.5)*.12);g.add(p)}scene.add(g);setTimeout(()=>scene.remove(g),700);g.userData.particles=true}
function finishGame(){gameOver=true;const won=enemyLife<=0;banner(won?'VICTORY':'THE RIFT CLAIMS YOU',!won);$('#turn-message').textContent=won?'Victory — the enemy champion has fallen.':'Defeat — your life has fallen to zero.';$('#end-turn').disabled=false;$('#end-turn').textContent=won?'PLAY AGAIN':'TRY AGAIN';$('#end-turn').onclick=()=>location.reload()}
function nextPlayerTurn(){if(gameOver)return;turn++;maxMana=Math.min(10,turn);mana=maxMana;busy=false;$('#end-turn').disabled=false;$('#end-turn').innerHTML='END TURN <span>↗</span>';$('#turn-message').textContent='Your turn — summon a champion to the rift.';draw(1);renderAll()}
const delay=(ms)=>new Promise(r=>setTimeout(r,ms));

function animate(){requestAnimationFrame(animate);const t=performance.now()/1000;
 scene.traverse(o=>{if(o.userData?.phase!==undefined){o.position.y=o.userData.baseY+Math.sin(t*1.6+o.userData.phase)*.025;o.rotation.z=Math.sin(t*.8+o.userData.phase)*.025}});
 scene.children.forEach(o=>{if(o.userData?.effect){o.userData.effect.life-=.018;o.scale.setScalar(1+(1-o.userData.effect.life)*.25);o.children.forEach(c=>{if(c.material)c.material.opacity=Math.max(0,o.userData.effect.life*.8)});if(o.userData.effect.life<=0)scene.remove(o)}if(o.userData?.summoning){o.userData.summoning.life-=.035;const s=THREE.MathUtils.lerp(.1,1,1-o.userData.summoning.life);o.scale.setScalar(s*o.userData.baseScale||s);o.position.y=-.18+Math.max(0,.2-o.userData.summoning.life*.2);if(o.userData.summoning.life<=0){delete o.userData.summoning}}if(o.userData?.attack){const x=o.userData.attack;x.life-=.035;const p=(1-x.life);const y=Math.sin(p*Math.PI)*1.1;o.position.lerpVectors(x.start,x.target,Math.sin(p*Math.PI/2));o.position.y+=y*.35;if(x.life<=0){o.position.copy(x.start);delete o.userData.attack}}if(o.userData?.particles){o.children.forEach(p=>{p.position.add(p.userData.vel);p.userData.vel.y-=.008;p.material.opacity-=.018})}});
 renderer.render(scene,camera)
}

deck=shuffle(deckCards.map(cloneCard));enemyDeck=shuffle(deckCards.map(cloneCard));
const openingCheap=deck.findIndex(c=>c.cost<=1);if(openingCheap>=0)[deck[openingCheap],deck[deck.length-1]]=[deck[deck.length-1],deck[openingCheap]];
const enemyOpeningCheap=enemyDeck.findIndex(c=>c.cost<=1);if(enemyOpeningCheap>=0)[enemyDeck[enemyOpeningCheap],enemyDeck[enemyDeck.length-1]]=[enemyDeck[enemyDeck.length-1],enemyDeck[enemyOpeningCheap]];
draw(4);drawEnemy(4);enemyMaxMana=1;enemyMana=1;renderAll();animate();
