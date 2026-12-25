const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const W=960,H=540;
let running=false, last=0, gameTime=0, day=1, toastTimer=0;
const keys={}, mouse={x:480,y:270,down:false};
const player={x:480,y:270,r:10,vx:0,vy:0,hp:100,stamina:100,angle:0,attack:0,invulnerable:0,wood:0,stone:0,food:0,bandages:0};
let zombies=[], resources=[], obstacles=[], particles=[];

const rand=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function generateWorld(){
  zombies=[];resources=[];obstacles=[];particles=[];
  for(let i=0;i<18;i++) resources.push({type:i%3===0?'wood':i%3===1?'stone':'food',x:rand(40,W-40),y:rand(40,H-40),taken:false});
  for(let i=0;i<24;i++) obstacles.push({x:rand(20,W-20),y:rand(20,H-20),w:rand(15,42),h:rand(10,28),type:Math.random()<.7?'rock':'car'});
  spawnZombies(7);
}
function spawnZombies(n){for(let i=0;i<n;i++){const side=Math.floor(rand(0,4));let x,y;if(side<2){x=side?W+25:-25;y=rand(20,H-20)}else{x=rand(20,W-20);y=side===2?-25:H+25}zombies.push({x,y,r:10,hp:2,hit:0,speed:rand(24,38),bite:0});}}

function start(){document.getElementById('menu').classList.add('hidden');document.getElementById('game-over').classList.add('hidden');document.getElementById('hud').classList.remove('hidden');if(matchMedia('(pointer:coarse)').matches)document.getElementById('touch-controls').classList.remove('hidden');running=true;Object.assign(player,{x:480,y:270,hp:100,stamina:100,wood:0,stone:0,food:0,bandages:0,attack:0,invulnerable:0});day=1;gameTime=0;generateWorld();last=performance.now();requestAnimationFrame(loop);}

function loop(t){if(!running)return;const dt=Math.min((t-last)/1000,.033);last=t;update(dt);draw();requestAnimationFrame(loop)}

function update(dt){
  gameTime+=dt;if(gameTime>70){gameTime=0;day++;spawnZombies(3);toast('A noite chegou — mortos mais próximos')}
  let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  if(touchMove.x||touchMove.y){dx=touchMove.x;dy=touchMove.y}
  const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
  const sprint=(keys.shift||keys.sprint)&&player.stamina>4&&len>.1;
  const speed=sprint?112:72;if(sprint)player.stamina=Math.max(0,player.stamina-24*dt);else player.stamina=Math.min(100,player.stamina+12*dt);
  player.vx=dx*speed;player.vy=dy*speed;player.x+=player.vx*dt;player.y+=player.vy*dt;
  player.x=Math.max(14,Math.min(W-14,player.x));player.y=Math.max(14,Math.min(H-14,player.y));
  player.angle=Math.atan2(mouse.y-player.y,mouse.x-player.x);player.attack=Math.max(0,player.attack-dt);player.invulnerable=Math.max(0,player.invulnerable-dt);
  if(mouse.down)attack();
  for(const z of zombies){z.hit=Math.max(0,z.hit-dt);z.bite=Math.max(0,z.bite-dt);const d=dist(z,player);if(d>0){const chase=z.speed*(1-Math.min(day,12)*.025);z.x+=(player.x-z.x)/d*chase*dt;z.y+=(player.y-z.y)/d*chase*dt}if(d<21&&z.bite<=0&&player.invulnerable<=0){player.hp-=4+day*.35;player.invulnerable=.45;z.bite=1;for(let i=0;i<6;i++)particles.push({x:player.x,y:player.y,vx:rand(-35,35),vy:rand(-35,35),life:.5,color:'#a94b3c'})}}
  zombies=zombies.filter(z=>z.hp>0);
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
  particles=particles.filter(p=>p.life>0);
  if(player.hp<=0){endGame();return}
  updateHud();
}

function attack(){if(player.attack>0)return;player.attack=.32;for(const z of zombies){if(dist(z,player)<34&&Math.abs(angleDiff(player.angle,Math.atan2(z.y-player.y,z.x-player.x)))<1.15){z.hp--;z.hit=.12;if(z.hp<=0){for(let i=0;i<8;i++)particles.push({x:z.x,y:z.y,vx:rand(-60,60),vy:rand(-60,60),life:.7,color:'#65703c'})}}}}
function angleDiff(a,b){let d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d}

function interact(){let nearest=null,nd=30;for(const r of resources){if(r.taken)continue;const d=dist(r,player);if(d<nd){nearest=r;nd=d}}if(nearest){nearest.taken=true;if(nearest.type==='wood'){player.wood+=rand(1,3)|0}else if(nearest.type==='stone'){player.stone+=rand(1,3)|0}else{player.food++;}toast(nearest.type==='wood'?'Madeira coletada':nearest.type==='stone'?'Pedra coletada':'Comida coletada')}}
function heal(){if(player.bandages>0&&player.hp<100){player.bandages--;player.hp=Math.min(100,player.hp+38);toast('Ferimento tratado')}else if(player.bandages===0)toast('Precisa de um curativo')}

function updateHud(){document.getElementById('health-bar').style.width=player.hp+'%';document.getElementById('stamina-bar').style.width=player.stamina+'%';document.getElementById('health-text').textContent=Math.max(0,Math.ceil(player.hp));document.getElementById('stamina-text').textContent=Math.ceil(player.stamina);document.getElementById('day').textContent=day;document.getElementById('wood-count').textContent=player.wood;document.getElementById('stone-count').textContent=player.stone;document.getElementById('food-count').textContent=player.food;document.getElementById('bandage-count').textContent=player.bandages;document.getElementById('objective').textContent=zombies.length?`INFECTADOS PRÓXIMOS — ${zombies.length}`:'ÁREA LIVRE — PROCURE RECURSOS'}
function toast(s){const el=document.getElementById('toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1400)}

function draw(){ctx.fillStyle='#2f3b2c';ctx.fillRect(0,0,W,H);ctx.globalAlpha=.12;ctx.fillStyle='#9cad78';for(let y=-20;y<H;y+=32){for(let x=(y/32%2)*16-20;x<W;x+=32){ctx.fillRect(x+((y*7)%11),y,2,10)}}ctx.globalAlpha=1;
  for(const o of obstacles){ctx.fillStyle=o.type==='car'?'#4f5549':'#687064';ctx.fillRect(o.x-o.w/2,o.y-o.h/2,o.w,o.h);ctx.fillStyle='#30372f';ctx.fillRect(o.x-o.w/2+3,o.y-o.h/2+3,o.w-6,3)}
  for(const r of resources){if(r.taken)continue;if(r.type==='wood'){ctx.fillStyle='#6f5533';ctx.fillRect(r.x-7,r.y-2,14,5);ctx.fillStyle='#8f7548';ctx.fillRect(r.x-5,r.y-5,10,3)}else if(r.type==='stone'){ctx.fillStyle='#9a9d8d';ctx.beginPath();ctx.moveTo(r.x-8,r.y+5);ctx.lineTo(r.x-5,r.y-6);ctx.lineTo(r.x+5,r.y-7);ctx.lineTo(r.x+9,r.y+5);ctx.fill()}else{ctx.fillStyle='#b9c36e';ctx.beginPath();ctx.arc(r.x,r.y,6,0,7);ctx.fill();ctx.fillStyle='#d9db9a';ctx.fillRect(r.x-1,r.y-3,2,6)}}
  for(const z of zombies){ctx.fillStyle=z.hit?'#d2d4b1':'#718c52';ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#293528';ctx.fillRect(z.x-8,z.y+7,16,5);ctx.fillStyle='#b5c18a';ctx.fillRect(z.x-5,z.y-4,3,3);ctx.fillRect(z.x+3,z.y-4,3,3)}
  ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);ctx.fillStyle='#dfd2a8';ctx.fillRect(-6,-7,12,14);ctx.fillStyle='#344436';ctx.fillRect(-8,-8,16,5);ctx.fillStyle='#b8a58a';ctx.fillRect(-4,-12,8,5);ctx.fillStyle='#9da0a0';ctx.fillRect(5,-2,18,3);if(player.attack>0){ctx.strokeStyle='#e9e4c9';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,24,-.9,.9);ctx.stroke()}ctx.restore();
  for(const p of particles){ctx.globalAlpha=Math.max(0,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3)}ctx.globalAlpha=1;
}
function endGame(){running=false;document.getElementById('hud').classList.add('hidden');document.getElementById('touch-controls').classList.add('hidden');document.getElementById('final-day').textContent=day;document.getElementById('game-over').classList.remove('hidden')}

window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')interact();if(e.key==='5')heal()});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*W;mouse.y=(e.clientY-r.top)/r.height*H});canvas.addEventListener('mousedown',()=>mouse.down=true);window.addEventListener('mouseup',()=>mouse.down=false);
document.getElementById('start-button').addEventListener('click',start);document.getElementById('restart-button').addEventListener('click',start);

const touchMove={x:0,y:0};const joy=document.getElementById('joystick'),stick=document.getElementById('stick');let joyId=null;
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e)});joy.addEventListener('pointerup',()=>{joyId=null;touchMove.x=touchMove.y=0;stick.style.left='36px';stick.style.top='36px'});
function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const l=Math.hypot(dx,dy),m=36;if(l>m){dx*=m/l;dy*=m/l}stick.style.left=(36+dx)+'px';stick.style.top=(36+dy)+'px';touchMove.x=Math.abs(dx)>5?dx/m:0;touchMove.y=Math.abs(dy)>5?dy/m:0;if(l>20)mouse.x=player.x+touchMove.x*100,mouse.y=player.y+touchMove.y*100}
document.getElementById('touch-action').addEventListener('pointerdown',()=>{mouse.down=true});document.getElementById('touch-action').addEventListener('pointerup',()=>mouse.down=false);document.getElementById('touch-interact').addEventListener('click',interact);document.getElementById('touch-heal').addEventListener('click',heal);
