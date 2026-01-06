// ===============================
// シューティングゲーム本体（完全最終修正版）
// ===============================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
let cw, ch;
function resizeCanvas(){
const rect=canvas.getBoundingClientRect();
canvas.width =rect.width;
canvas.height=rect.height;
cw=canvas.width;
ch=canvas.height;
}
window.addEventListener("resize",resizeCanvas);
resizeCanvas();

// PC 判定
const isPC = !/iPhone|iPad|Android/i.test(navigator.userAgent);

// 画像
const cursorImg=new Image();
cursorImg.src="その他/マウスカーソル.png";
function loadImage(src){
const img=new Image();
img.src=src;
return img;
}

const images = {
player: loadImage("character/自分.gif"),
enemy1: loadImage("character/敵1.png"),
enemy2: loadImage("character/敵2.png"),
enemy3: loadImage("character/敵3.png"),
enemy4: loadImage("character/敵4.png"),
enemy5: loadImage("character/敵5.png"),
ally: loadImage("character/仲間.png"),
bulletEnemy: loadImage("その他/攻撃.png"),
bulletPlayer:loadImage("その他/攻撃2.png"),
enemyDeath: loadImage("その他/攻撃アニメーション.gif"),
playerDead: loadImage("その他/自分の負けアニメーション.gif"),
itemHeal: loadImage("item/回復.png"),
itemSpeed: loadImage("item/移動速度.png"),
itemAtk: loadImage("item/プレゼント.png"),
itemBarrier: loadImage("item/バリア.png"),
itemCake: loadImage("item/ケーキ.png"),
itemCarrot: loadImage("item/にんじん.png"),
};

// 入力
const keys={};
window.addEventListener("keydown",e=>{
keys[e.code]=true;
if(e.code==="Escape"){
if(!isSettingsOpen){
isSettingsOpen=true;
pausedStateBeforeSettings=state;
if(state===STATE.PLAYING || state===STATE.BOSS_INTRO || state===STATE.COUNTDOWN || state===STATE.STAGE_TRANS){
pauseStartTime=performance.now();
}
bgmGame.pause();
bgmTitle.pause();
bgmBoss.pause();
}else{
isSettingsOpen=false;
if(
pausedStateBeforeSettings===STATE.PLAYING ||
pausedStateBeforeSettings===STATE.BOSS_INTRO ||
pausedStateBeforeSettings===STATE.STAGE_TRANS ||
pausedStateBeforeSettings===STATE.COUNTDOWN
){
const paused=(performance.now()-pauseStartTime)/1000;
pausedElapsedTime+=paused;
state=STATE.COUNTDOWN;
countdownTime=3;
countdownNumber=3;
countdownScale=1;
if(stage===5) playBGM(bgmBoss);
else playBGM(bgmGame);
}else if(
pausedStateBeforeSettings===STATE.TITLE ||
pausedStateBeforeSettings===STATE.DIFFICULTY
){
playBGM(bgmTitle);
}
}
}
if(e.code==="KeyP") toggleFullscreen();
});
window.addEventListener("keyup",e=>{keys[e.code]=false;});

// マウス
const mouse={x:0,y:0};
const mouseState={down:false};
canvas.addEventListener("mousemove",e=>{
if(useGamepad && state===STATE.PLAYING) return;
const rect=canvas.getBoundingClientRect();
let mx=(e.clientX-rect.left)*(canvas.width/rect.width);
let my=(e.clientY-rect.top )*(canvas.height/rect.height);
mx=Math.max(0,Math.min(canvas.width ,mx));
my=Math.max(0,Math.min(canvas.height,my));
mouse.x=mx;
mouse.y=my;
});
canvas.addEventListener("mousedown",()=>{mouseState.down=true;});
canvas.addEventListener("mouseup",()=>{mouseState.down=false;});
canvas.addEventListener("mouseleave",()=>{mouseState.down=false;});
canvas.addEventListener("click",handleClick);

// スマホUI
const dpadBtns=[...document.querySelectorAll(".dpad-btn")];
const shootBtn=document.getElementById("shootBtn");
const touchMove={up:false,down:false,left:false,right:false};
const touchShoot={down:false};
function setDpad(dir,on){
if(!(dir in touchMove)) return;
touchMove[dir]=on;
dpadBtns.forEach(b=>{
if(b.dataset.dir===dir) b.classList.toggle("active",on);
});
}

dpadBtns.forEach(btn=>{
const dir=btn.dataset.dir;
const start=ev=>{ev.preventDefault();setDpad(dir,true);};
const end =ev=>{ev.preventDefault();setDpad(dir,false);};
btn.addEventListener("touchstart",start);
btn.addEventListener("touchend",end);
btn.addEventListener("touchcancel",end);
btn.addEventListener("mousedown",start);
btn.addEventListener("mouseup",end);
btn.addEventListener("mouseleave",end);
});

const shootStart=ev=>{
ev.preventDefault();
touchShoot.down=true;
if(shootBtn) shootBtn.classList.add("active");
};
const shootEnd=ev=>{
ev.preventDefault();
touchShoot.down=false;
if(shootBtn) shootBtn.classList.remove("active");
};
if(shootBtn){
shootBtn.addEventListener("touchstart",shootStart);
shootBtn.addEventListener("touchend",shootEnd);
shootBtn.addEventListener("touchcancel",shootEnd);
shootBtn.addEventListener("mousedown",shootStart);
shootBtn.addEventListener("mouseup",shootEnd);
shootBtn.addEventListener("mouseleave",shootEnd);
}

// ジャイロ
let tiltGamma=0;
if(window.DeviceOrientationEvent){
window.addEventListener("deviceorientation",ev=>{
tiltGamma=(ev.gamma||0);
});
}

// サウンド
const seShoot = document.getElementById("seShoot");
const seHit = document.getElementById("seHit");
const seHitPlayer = document.getElementById("seHitPlayer");
const bgmGame = document.getElementById("bgmGame");
const bgmTitle = document.getElementById("bgmTitle");
const bgmBoss = document.getElementById("bgmBoss");
const seClick = document.getElementById("seClick");
const seStage = document.getElementById("seStage");
const seGameover = document.getElementById("seGameover");
const seClear = document.getElementById("seClear");
const seHeal = document.getElementById("seHeal");
const seSpeed = document.getElementById("seSpeed");
const seAtkUp = document.getElementById("seAtkUp");
const seBarrier = document.getElementById("seBarrier");
const seCake = document.getElementById("seCake");
const seCarrot = document.getElementById("seCarrot");
const seAllyM = document.getElementById("seAllyM");
const seAllyF = document.getElementById("seAllyF");
const seAllyMDead = document.getElementById("seAllyMDead");
const seAllyFDead = document.getElementById("seAllyFDead");

[seHit,seShoot,seHitPlayer,seClick,seStage,seGameover,seClear,seAtkUp,seBarrier,seCake,seAllyM,seAllyF,seAllyMDead,seAllyFDead].forEach(a=>{
if(!a) return;
if(a===seHit) a.volume=0.3;
else a.volume=0.7;
});

if(seSpeed) seSpeed.volume=0.3;
if(seHeal) seHeal.volume=1.0;
if(seCarrot) seCarrot.volume=1.0;

function playSE(a){
if(!a) return;
a.currentTime=0;
a.play().catch(()=>{});
}

function playBGM(bgm){
bgmTitle.pause();
bgmGame.pause();
bgmBoss.pause();
if(!bgm) return;
bgm.currentTime=0;
bgm.play().catch(()=>{});
}

function fadeOutInBGM(from,to,dur=3){
if(!to) return;
const stepTime=0.05;
const steps=Math.max(1,dur/stepTime);
const fromStart=from?from.volume:0;
const toStart=to.volume;
let n=0;
from?.play().catch(()=>{});
to.play().catch(()=>{});
const id=setInterval(()=>{
n++;
const r=Math.min(1,n/steps);
if(from) from.volume=fromStart*(1-r);
to.volume=toStart*r;
if(r>=1){
clearInterval(id);
if(from){
from.pause();
from.volume=fromStart;
}
to.volume=toStart;
}
},stepTime*1000);
}

function toggleFullscreen(){
if(!document.fullscreenElement) canvas.requestFullscreen?.();
else document.exitFullscreen?.();
}

// 設定
let isSettingsOpen=false;
let bgmVolume=0.7;
let seVolume=0.7;
let fixedFire=false;
let pausedStateBeforeSettings=null;
let pauseStartTime=0;
let pausedElapsedTime=0;
let mouseSensitivity=1.0;
let controllerSensitivity=1.0;
let controllerRotateSpeed=2.0;
let gyroEnabled=true;

const settingsUI={
bgmSlider:{x:0,y:0,w:0,h:8},
seSlider:{x:0,y:0,w:0,h:8},
mouseSlider:{x:0,y:0,w:0,h:8},
padSlider:{x:0,y:0,w:0,h:8},
padRotSlider:{x:0,y:0,w:0,h:8},
gyroToggle:{x:0,y:0,w:40,h:20},
fixedFireToggle:{x:0,y:0,w:40,h:20},
backButton:{x:0,y:0,w:160,h:40},
titleButton:{x:0,y:0,w:160,h:40},
};

function updateSettingsLayout(){
settingsUI.bgmSlider.x=cw*0.3;
settingsUI.bgmSlider.y=ch*0.20;
settingsUI.bgmSlider.w=cw*0.4;
settingsUI.seSlider.x=cw*0.3;
settingsUI.seSlider.y=ch*0.28;
settingsUI.seSlider.w=cw*0.4;
settingsUI.mouseSlider.x=cw*0.3;
settingsUI.mouseSlider.y=ch*0.36;
settingsUI.mouseSlider.w=cw*0.4;
settingsUI.padSlider.x=cw*0.3;
settingsUI.padSlider.y=ch*0.44;
settingsUI.padSlider.w=cw*0.4;
settingsUI.padRotSlider.x=cw*0.3;
settingsUI.padRotSlider.y=ch*0.52;
settingsUI.padRotSlider.w=cw*0.4;
settingsUI.gyroToggle.x=cw*0.3;
settingsUI.gyroToggle.y=ch*0.60;
settingsUI.fixedFireToggle.x=cw*0.3;
settingsUI.fixedFireToggle.y=ch*0.68;
settingsUI.backButton.x=cw*0.3;
settingsUI.backButton.y=ch*0.78;
settingsUI.titleButton.x=cw*0.5;
settingsUI.titleButton.y=ch*0.78;
}
updateSettingsLayout();
window.addEventListener("resize",updateSettingsLayout);

// 状態
const STATE={
TITLE:"title",
DIFFICULTY:"difficulty",
STAGE_TITLE:"stage_title",
COUNTDOWN:"countdown",
PLAYING:"playing",
STAGE_TRANS:"stage_trans",
BOSS_INTRO:"boss_intro",
BOSS_DEFEATED:"boss_defeated",
GAMEOVER:"gameover",
CLEAR:"clear",
MAINT:"maintenance",
};

let state=STATE.TITLE;
let difficulty="normal";
let stage=1;
let score=0;
let timeStart=0;
let stageTitle={text:"",x:0,y:0,phase:0,timer:0};
let countdownTime=0;
let countdownScale=1;
let countdownNumber=3;
let bossDefeatedTimer=0;

// プレイヤー
let player={
x:0,y:0,
w:64*2.5,
h:64*2.5,
vx:0,vy:0,
hp:1000,
hpDisplay:1000,
maxHp:1000,
atk:100,
shootTimer:0,
dead:false,
angle:-Math.PI/2,
visualAngle:-Math.PI/2,
barrierTime:0,
barrierBlink:0,
};

let bullets=[];
let enemies=[];
let enemyBullets=[];
let items=[];
let shake=0;
let warpTime=0;
let enemiesTotal=0;
let enemiesLeft=0;
let enemyCountJumpTimer=0;
let boss=null;
let bossHealTimer=0;
let bossShotTime=0;
let bossSpinTime=0;
let bossDropY=0;

const stars=[];
for(let i=0;i<100;i++){
stars.push({x:Math.random(),y:Math.random(),s:Math.random()*2+0.5,spd:Math.random()*0.3+0.1});
}

const enemyDeathAnims=[];
let playerDeathAnim=null;
const floatingTexts=[];
const scorePops=[];

let healItemTimer=0;
let barrierItemTimer=0;
let carrotItemTimer=0;
let atkItemTimer=0;
let cakeItemTimer=0;
let moveItemTimer=0;
let speedItemTimer=0;
let shootIntervalBase=0.6;
let shootIntervalCurrent=shootIntervalBase;
let enemiesKilledThisStage=0;
let bigEnemiesKilled=0;

const stats={
totalShots:0,
totalHits:0,
totalDamaged:0,
totalItems:0,
bigEnemiesTotal:3,
};

// 仲間
const allies=[];
let allySpawnTimer=0;
const speechBubbles=[];
const voiceQueue=[];
let isPlayingVoice=false;
let allySpawnDone=false;

// チート
let cheatAutoAim=false;

// ゲームパッド
let useGamepad=false;
let gamepadIndex=null;
let gamepadState={
lx:0,ly:0,
rx:0,ry:0,
r2:false,
l2:false,
opt:false,
l1:false,r1:false,
dpadUp:false,dpadDown:false,dpadLeft:false,dpadRight:false,
cross:false,
circle:false,
};

let prevOptPressed=false;
let settingsSelectedIndex=0;
let prevDpadUp=false,prevDpadDown=false,prevCross=false,prevCircle=false;

window.addEventListener("gamepadconnected",e=>{
useGamepad=true;
gamepadIndex=e.gamepad.index;
mouse.x=player.x;
mouse.y=player.y-100;
});

window.addEventListener("gamepaddisconnected",e=>{
if(gamepadIndex===e.gamepad.index){
useGamepad=false;
gamepadIndex=null;
}
});

function pollGamepad(){
if(!useGamepad) return;
const pads=navigator.getGamepads?navigator.getGamepads():[];
const gp=pads[gamepadIndex];
if(!gp) return;
const axes=gp.axes;
const btn=gp.buttons;
const dead=0.2;
const na=v=>Math.abs(v)<dead?0:v;
gamepadState.lx = na(axes[0]||0);
gamepadState.ly = na(axes[1]||0);
gamepadState.rx = na((axes[2]||0));
gamepadState.ry = na((axes[3]||0));
gamepadState.r2 = btn[7]?.pressed || false;
gamepadState.l2 = btn[6]?.pressed || false;
gamepadState.opt = btn[9]?.pressed || false;
gamepadState.l1 = btn[4]?.pressed || false;
gamepadState.r1 = btn[5]?.pressed || false;
gamepadState.dpadUp = btn[12]?.pressed || false;
gamepadState.dpadDown = btn[13]?.pressed || false;
gamepadState.dpadLeft = btn[14]?.pressed || false;
gamepadState.dpadRight = btn[15]?.pressed || false;
gamepadState.cross = btn[0]?.pressed || false;
gamepadState.circle = btn[1]?.pressed || false;

if(state===STATE.PLAYING && !player.dead){
const speed = 300 * mouseSensitivity;
mouse.y += gamepadState.ry * speed / 60;
mouse.y = Math.max(player.y-150,Math.min(player.y+150,mouse.y));
mouse.x = player.x;
}
}

function setStageEnemies(){
if(stage===1){
enemiesTotal=enemiesLeft=50;
}else if(stage===2){
enemiesTotal=enemiesLeft=20;
}else if(stage===3){
enemiesTotal=enemiesLeft=25;
}else if(stage===4){
enemiesTotal=enemiesLeft=3;
stats.bigEnemiesTotal=3;
}else if(stage===5){
enemiesTotal=enemiesLeft=Infinity;
}
}

function addScorePop(v){
scorePops.push({value:v,time:1.5});
}

function addSpeechBubble(x,y,text,duration=2){
speechBubbles.push({x,y,text,time:duration});
}

function queueVoice(audio){
voiceQueue.push(audio);
}

function processVoiceQueue(){
if(isPlayingVoice || voiceQueue.length===0) return;
isPlayingVoice=true;
const audio=voiceQueue.shift();
audio.onended=()=>{
isPlayingVoice=false;
processVoiceQueue();
};
playSE(audio);
}

function resetGame(){
stage=1;
score=0;
player.hp=player.maxHp=1000;
player.hpDisplay=player.hp;
player.atk=100;
player.x=cw*0.2;
player.y=ch*0.5;
player.vx=player.vy=0;
player.dead=false;
player.angle=player.visualAngle=-Math.PI/2;
player.barrierTime=0;
player.barrierBlink=0;
bullets=[];
enemies=[];
enemyBullets=[];
items=[];
boss=null;
bossHealTimer=0;
bossShotTime=0;
bossSpinTime=0;
bossDropY=0;
bossDefeatedTimer=0;
shake=0;
warpTime=0;
enemyDeathAnims.length=0;
playerDeathAnim=null;
floatingTexts.length=0;
scorePops.length=0;
speechBubbles.length=0;
shootIntervalCurrent=shootIntervalBase;
speedItemTimer=0;
enemiesKilledThisStage=0;
bigEnemiesKilled=0;
healItemTimer=barrierItemTimer=carrotItemTimer=atkItemTimer=cakeItemTimer=moveItemTimer=0;
stats.totalShots=0;
stats.totalHits=0;
stats.totalDamaged=0;
stats.totalItems=0;
pausedElapsedTime=0;
allies.length=0;
allySpawnTimer=0;
voiceQueue.length=0;
isPlayingVoice=false;
allySpawnDone=false;
cheatAutoAim=false;
setStageEnemies();
startStageTitle(stage);
}

function startStageTitle(n){
state=STATE.STAGE_TITLE;
stageTitle.text=(n===5?"STAGE 5 FINAL":"STAGE "+n);
stageTitle.y=ch*0.4;
stageTitle.x=cw+300;
stageTitle.phase=0;
stageTitle.timer=0;
if(n===5){
fadeOutInBGM(bgmGame,bgmBoss,3);
player.maxHp=2000;
player.hp=Math.min(player.hp,player.maxHp);
player.hpDisplay=player.hp;
}
}

function handleClickGeneric(x,y){
if(isSettingsOpen){handleSettingsClick(x,y);return;}

if(state===STATE.TITLE){
const bw=300,bh=50;
const bx=cw*0.5-bw/2;
const by1=ch*0.5-40;
const by2=by1+70;
if(x>=bx && x<=bx+bw && y>=by1 && y<=by1+bh){
playSE(seClick);
state=STATE.DIFFICULTY;
}else if(x>=bx && x<=bx+bw && y>=by2 && y<=by2+bh){
playSE(seClick);
state=STATE.MAINT;
setTimeout(()=>{state=STATE.TITLE;},2000);
}
}else if(state===STATE.DIFFICULTY){
const bw=120,bh=40;
const baseX=cw*0.5-(bw*5+20*4)/2;
const by=ch*0.5;
for(let i=0;i<5;i++){
const x1=baseX+i*(bw+20);
if(x>=x1 && x<=x1+bw && y>=by && y<=by+bh){
if(i===0){
playSE(seClick);
window.location.href="簡単.js";
return;
}else if(i===1){
playSE(seClick);
difficulty="normal";
resetGame();
timeStart=performance.now();
playBGM(bgmGame);
}else{
playSE(seClick);
state=STATE.MAINT;
setTimeout(()=>{state=STATE.TITLE;},2000);
}
}
}
const backBtnW=120,backBtnH=40;
const backBtnX=cw*0.5-backBtnW/2;
const backBtnY=by+70;
if(x>=backBtnX && x<=backBtnX+backBtnW && y>=backBtnY && y<=backBtnY+backBtnH){
playSE(seClick);
state=STATE.TITLE;
}


if(x>=tx1 && x<=tx1+bw && y>=ty1 && y<=ty1+bh){
playSE(seClick);
state=STATE.TITLE;
playBGM(bgmTitle);
}
if(
state===STATE.CLEAR &&
x>=dx1 && x<=dx1+bw &&
y>=dy1 && y<=dy1+bh
){
playSE(seClick);
state=STATE.DIFFICULTY;
}
}
}

function handleClick(e){
const rect=canvas.getBoundingClientRect();
const x=(e.clientX-rect.left)*(canvas.width/rect.width);
const y=(e.clientY-rect.top )*(canvas.height/rect.height);
handleClickGeneric(x,y);
}

function handleSettingsClick(x,y){
const s1=settingsUI.bgmSlider;
if(y>=s1.y-10 && y<=s1.y+s1.h+10 && x>=s1.x && x<=s1.x+s1.w){
bgmVolume=(x-s1.x)/s1.w;
bgmVolume=Math.max(0,Math.min(1,bgmVolume));
if(bgmGame) bgmGame.volume = bgmVolume;
if(bgmTitle) bgmTitle.volume= bgmVolume;
if(bgmBoss) bgmBoss.volume = bgmVolume;
}
const s2=settingsUI.seSlider;
if(y>=s2.y-10 && y<=s2.y+s2.h+10 && x>=s2.x && x<=s2.x+s2.w){
seVolume=(x-s2.x)/s2.w;
seVolume=Math.max(0,Math.min(1,seVolume));
[
seShoot,seHit,seHitPlayer,seClick,seStage,seGameover,
seClear,seAtkUp,seBarrier,seCake,
seAllyM,seAllyF,seAllyMDead,seAllyFDead
].forEach(a=>{if(a)a.volume=seVolume;});
if(seSpeed) seSpeed.volume=seVolume*0.5;
if(seHeal) seHeal.volume=Math.min(1.0,seVolume*1.5);
if(seCarrot) seCarrot.volume=Math.min(1.0,seVolume*1.5);
}
if(isPC){
const sm=settingsUI.mouseSlider;
if(y>=sm.y-10 && y<=sm.y+sm.h+10 && x>=sm.x && x<=sm.x+sm.w){
const v=(x-sm.x)/sm.w;
mouseSensitivity=0.3+v*1.7;
}
}
const sp=settingsUI.padSlider;
if(y>=sp.y-10 && y<=sp.y+sp.h+10 && x>=sp.x && x<=sp.x+sp.w){
const v=(x-sp.x)/sp.w;
controllerSensitivity=0.3+v*1.7;
}
const sr=settingsUI.padRotSlider;
if(y>=sr.y-10 && y<=sr.y+sr.h+10 && x>=sr.x && x<=sr.x+sr.w){
const v=(x-sr.x)/sr.w;
controllerRotateSpeed=0.5+v*3.0;
}
const gt=settingsUI.gyroToggle;
if(x>=gt.x && x<=gt.x+gt.w && y>=gt.y && y<=gt.y+gt.h){
gyroEnabled=!gyroEnabled;
}
const ft=settingsUI.fixedFireToggle;
if(x>=ft.x && x<=ft.x+ft.w && y>=ft.y && y<=ft.y+ft.h){
fixedFire=!fixedFire;
}
const b=settingsUI.backButton;
if(
pausedStateBeforeSettings &&
pausedStateBeforeSettings!==STATE.TITLE &&
pausedStateBeforeSettings!==STATE.DIFFICULTY &&
x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h
){
playSE(seClick);
isSettingsOpen=false;
const paused=(performance.now()-pauseStartTime)/1000;
pausedElapsedTime+=paused;
state=STATE.COUNTDOWN;
countdownTime=3;
countdownNumber=3;
countdownScale=1;
if(stage===5) playBGM(bgmBoss);
else playBGM(bgmGame);
return;
}
const t=settingsUI.titleButton;
if(x>=t.x && x<=t.x+t.w && y>=t.y && y<=t.y+t.h){
playSE(seClick);
isSettingsOpen=false;
state=STATE.TITLE;
playBGM(bgmTitle);
}
}

function updateSettingsWithGamepad(){
if(gamepadState.dpadUp && !prevDpadUp){
settingsSelectedIndex=(settingsSelectedIndex+1+2)%2;
}
if(gamepadState.dpadDown && !prevDpadDown){
settingsSelectedIndex=(settingsSelectedIndex+1)%2;
}
if(gamepadState.circle && !prevCircle){
if(settingsSelectedIndex===0){
isSettingsOpen=false;
const paused=(performance.now()-pauseStartTime)/1000;
pausedElapsedTime+=paused;
state=STATE.COUNTDOWN;
countdownTime=3;
countdownNumber=3;
countdownScale=1;
if(stage===5) playBGM(bgmBoss);
else playBGM(bgmGame);
}else if(settingsSelectedIndex===1){
isSettingsOpen=false;
state=STATE.TITLE;
playBGM(bgmTitle);
}
}
if(gamepadState.cross && !prevCross){
isSettingsOpen=false;
if(
pausedStateBeforeSettings===STATE.PLAYING ||
pausedStateBeforeSettings===STATE.BOSS_INTRO ||
pausedStateBeforeSettings===STATE.STAGE_TRANS ||
pausedStateBeforeSettings===STATE.COUNTDOWN
){
if(stage===5) playBGM(bgmBoss);
else playBGM(bgmGame);
}else if(
pausedStateBeforeSettings===STATE.TITLE ||
pausedStateBeforeSettings===STATE.DIFFICULTY
){
playBGM(bgmTitle);
}
}
prevDpadUp=gamepadState.dpadUp;
prevDpadDown=gamepadState.dpadDown;
prevCircle=gamepadState.circle;
prevCross=gamepadState.cross;
}

let lastTime=performance.now();
function loop(ts){
const dtRaw=(ts-lastTime)/1000;
lastTime=ts;
const dt=Math.min(dtRaw,0.04);
pollGamepad();
update(dt);
draw();
requestAnimationFrame(loop);
}
playBGM(bgmTitle);
requestAnimationFrame(loop);

function update(dt){
stars.forEach(s=>{
s.x-=s.spd*dt;
if(s.x<0){s.x=1;s.y=Math.random();}
});

processVoiceQueue();

if(state===STATE.PLAYING){
if((keys["ShiftLeft"]||keys["ShiftRight"]) && keys["KeyP"] && keys["KeyM"]){
stage=4;
enemies.forEach(e=>enemyDeathAnims.push({x:e.x,y:e.y,time:0.4}));
enemies.length=0;
enemyBullets.length=0;
bigEnemiesKilled=0;
setStageEnemies();
startStageTitle(stage);
keys["KeyM"]=false;
}
if((keys["ShiftLeft"]||keys["ShiftRight"]) && keys["KeyP"] && keys["KeyN"]){
cheatAutoAim=!cheatAutoAim;
if(cheatAutoAim){
player.atk=1000000;
player.maxHp=1000000;
player.hp=1000000;
shootIntervalCurrent=shootIntervalBase/100;
}else{
player.atk=100;
player.maxHp=1000;
player.hp=1000;
shootIntervalCurrent=shootIntervalBase;
}
keys["KeyN"]=false;
}
}

if(useGamepad){
if(gamepadState.opt && !prevOptPressed){
if(!isSettingsOpen){
isSettingsOpen=true;
pausedStateBeforeSettings=state;
if(state===STATE.PLAYING || state===STATE.BOSS_INTRO || state===STATE.COUNTDOWN || state===STATE.STAGE_TRANS){
pauseStartTime=performance.now();
}
bgmGame.pause();
bgmTitle.pause();
bgmBoss.pause();
}else{
isSettingsOpen=false;
if(
pausedStateBeforeSettings===STATE.PLAYING ||
pausedStateBeforeSettings===STATE.BOSS_INTRO ||
pausedStateBeforeSettings===STATE.STAGE_TRANS ||
pausedStateBeforeSettings===STATE.COUNTDOWN
){
const paused=(performance.now()-pauseStartTime)/1000;
pausedElapsedTime+=paused;
state=STATE.COUNTDOWN;
countdownTime=3;
countdownNumber=3;
countdownScale=1;
if(stage===5) playBGM(bgmBoss);
else playBGM(bgmGame);
}else if(
pausedStateBeforeSettings===STATE.TITLE ||
pausedStateBeforeSettings===STATE.DIFFICULTY
){
playBGM(bgmTitle);
}
}
}
prevOptPressed=gamepadState.opt;
if(gamepadState.circle){
handleClickGeneric(mouse.x,mouse.y);
}
}

if(isSettingsOpen || state===STATE.GAMEOVER || state===STATE.CLEAR || state===STATE.BOSS_DEFEATED){
shake=0;
}

if(isSettingsOpen){
if(useGamepad) updateSettingsWithGamepad();
return;
}

if(
state===STATE.TITLE || state===STATE.MAINT ||
state===STATE.DIFFICULTY || state===STATE.GAMEOVER ||
state===STATE.CLEAR
){
return;
}

if(state===STATE.STAGE_TITLE || state===STATE.STAGE_TRANS){
updateStageTitle(dt);
return;
}

if(state===STATE.COUNTDOWN){
updateCountdown(dt);
return;
}

if(state===STATE.BOSS_INTRO){
warpTime+=dt;
shake=10;
if(!boss) initBoss();
if(bossDropY<boss.y){
bossDropY+=1200*dt;
if(bossDropY>=boss.y){
bossDropY=boss.y;
shake=20;
}
}
if(warpTime>2.5){
warpTime=0;
shake=0;
state=STATE.PLAYING;
}
return;
}

if(state===STATE.BOSS_DEFEATED){
bossDefeatedTimer+=dt;
if(bossDefeatedTimer>=4){
state=STATE.CLEAR;
pauseStartTime=performance.now();
playSE(seClear);
bgmBoss.pause();
}
return;
}

updatePlayer(dt);
updateBullets(dt);
updateEnemies(dt);
updateEnemyBullets(dt);
updateItems(dt);
updateDeathAnimations(dt);
updateFloatingTexts(dt);
updateSpeechBubbles(dt);
if(stage===5){
if(boss) updateBoss(dt);
updateAllies(dt);
}
checkCollisions();

if(shake>0) shake-=dt*20;

player.hpDisplay+=(player.hp-player.hpDisplay)*Math.min(10*dt,1);
enemies.forEach(e=>{
if(e.hpDisplay==null) e.hpDisplay=e.hp;
e.hpDisplay+=(e.hp-e.hpDisplay)*Math.min(10*dt,1);
});
if(boss){
if(boss.hpDisplay==null) boss.hpDisplay=boss.hp;
boss.hpDisplay+=(boss.hp-boss.hpDisplay)*Math.min(10*dt,1);
}

if(speedItemTimer>0){
speedItemTimer-=dt;
if(speedItemTimer<=0) shootIntervalCurrent=cheatAutoAim?(shootIntervalBase/100):shootIntervalBase;
}

if(player.barrierTime>0){
player.barrierTime-=dt;
if(player.barrierTime<=2) player.barrierBlink+=dt*10;
if(player.barrierTime<=0){
player.barrierTime=0;
player.barrierBlink=0;
}
}

for(let i=scorePops.length-1;i>=0;i--){
scorePops[i].time -= dt;
if(scorePops[i].time<=0) scorePops.splice(i,1);
}

if(stage<5){
if(stage===4 && bigEnemiesKilled>=stats.bigEnemiesTotal){
enemies.forEach(e=>enemyDeathAnims.push({x:e.x,y:e.y,time:0.4}));
enemies.length=0;
enemyBullets.length=0;
enemiesKilledThisStage=0;
const bonus=4000;
score+=bonus;
addScorePop(bonus);
playSE(seStage);
stage=5;
setStageEnemies();
startStageTitle(stage);
}else if(stage!==4 && enemiesKilledThisStage>=enemiesTotal){
enemies.forEach(e=>enemyDeathAnims.push({x:e.x,y:e.y,time:0.4}));
enemies.length=0;
enemyBullets.length=0;
enemiesKilledThisStage=0;
bigEnemiesKilled=0;
const bonus=[1000,2000,3000][stage-1]||0;
score+=bonus;
addScorePop(bonus);
playSE(seStage);
stage++;
if(stage>5) stage=5;
setStageEnemies();
startStageTitle(stage);
}
}else if(stage===5 && boss && boss.hp<=0 && state!==STATE.BOSS_DEFEATED){
const bonus=10000;
score+=bonus;
addScorePop(bonus);
state=STATE.BOSS_DEFEATED;
bossDefeatedTimer=0;
pauseStartTime=performance.now();
}
}

function updateSpeechBubbles(dt){
for(let i=speechBubbles.length-1;i>=0;i--){
speechBubbles[i].time-=dt;
if(speechBubbles[i].time<=0){
speechBubbles.splice(i,1);
}
}
}

function updateStageTitle(dt){
const speed=cw*1.2;
if(stageTitle.phase===0){
stageTitle.x-=speed*dt;
if(stageTitle.x<=cw/2){
stageTitle.x=cw/2;
stageTitle.phase=1;
stageTitle.timer=2;
}
}else if(stageTitle.phase===1){
stageTitle.timer-=dt;
if(stageTitle.timer<=0) stageTitle.phase=2;
}else if(stageTitle.phase===2){
stageTitle.x-=speed*dt;
if(stageTitle.x<-300){
stageTitle.phase=0;
if(stage===5){
state=STATE.BOSS_INTRO;
boss=null;
bossDropY=-300;
}else{
setupCountdown();
}
}
}
}

function setupCountdown(){
state=STATE.COUNTDOWN;
countdownTime=3;
countdownNumber=3;
countdownScale=1;
player.angle=player.visualAngle=-Math.PI/2;
spawnStageEnemiesInit();
}

function updateCountdown(dt){
countdownTime-=dt;
const whole=Math.ceil(countdownTime);
countdownNumber=Math.max(1,whole);
countdownScale=1.5+(3-countdownTime)*0.3;
if(countdownTime<=0){
state=STATE.PLAYING;
if(stage===5 && !allySpawnDone){
allySpawnDone=true;
setTimeout(()=>{
if(state===STATE.PLAYING && stage===5){
spawnAlly("M");
}
},500);
setTimeout(()=>{
if(state===STATE.PLAYING && stage===5){
spawnAlly("F");
}
},2500);
}
}
}

function updatePlayer(dt){
if(player.dead) return;
let accel=0.45;
const friction=0.86;

const speedBoost=(keys["ShiftLeft"]||keys["ShiftRight"]||gamepadState.l2);
if(speedBoost) accel=0.65;

if(keys["KeyW"]||keys["ArrowUp"]||touchMove.up) player.vy-=accel;
if(keys["KeyS"]||keys["ArrowDown"]||touchMove.down)player.vy+=accel;
if(keys["KeyA"]||keys["ArrowLeft"]||touchMove.left)player.vx-=accel;
if(keys["KeyD"]||keys["ArrowRight"]||touchMove.right)player.vx+=accel;

if(useGamepad){
player.vx += gamepadState.lx * accel*1.6;
player.vy += gamepadState.ly * accel*1.6;
}

player.vx*=friction;
player.vy*=friction;
player.x+=player.vx;
player.y+=player.vy;

const margin=60;
if(player.x<margin) player.x=margin;
if(player.y<margin) player.y=margin;
if(player.x>cw-margin) player.x=cw-margin;
if(player.y>ch-margin) player.y=ch-margin;

if(!fixedFire){
if(!useGamepad){
let dx=(mouse.x-player.x);
let dy=(mouse.y-player.y);
let targetAngle=Math.atan2(dy,dx);
player.angle=targetAngle+Math.PI/2;
}else{
if(gyroEnabled){
const gammaNorm = Math.max(-45,Math.min(45,tiltGamma));
const rot = (gammaNorm/45)*controllerRotateSpeed;
player.angle += rot*dt;
}else{
let rotDir=0;
if(gamepadState.l1) rotDir-=1;
if(gamepadState.r1) rotDir+=1;
player.angle += rotDir*controllerRotateSpeed*dt;
}
}
}else{
player.angle=-Math.PI/2;
}

const diff=((player.angle-player.visualAngle+Math.PI*3)%(Math.PI*2))-Math.PI;
player.visualAngle+=diff*Math.min(10*dt,1);

player.shootTimer+=dt;
const triggerKeyboard = keys["Space"]||mouseState.down||touchShoot.down;
const triggerPad = useGamepad && gamepadState.r2;
const trigger = triggerKeyboard || triggerPad;
if(player.shootTimer>shootIntervalCurrent && trigger){
const dir=player.visualAngle-Math.PI/2;
const s=700;
const vx=Math.cos(dir)*s;
const vy=Math.sin(dir)*s;
bullets.push({x:player.x,y:player.y,vx,vy,w:20,h:20,homing:cheatAutoAim});
player.shootTimer=0;
stats.totalShots++;
playSE(seShoot);
}
}

function spawnAlly(type){
const isMale = (type==="M");
const y = ch*0.5 + (isMale?-80:80);
allies.push({
x:-80,
y,
vx:200,vy:0,
angle:-Math.PI/2,
visualAngle:-Math.PI/2,
hp:10000,
maxHp:10000,
hpDisplay:10000,
shootTimer:0,
type,
entering:true,
targetX:cw*0.25,
});
}

function updateAllies(dt){
if(stage!==5 || state!==STATE.PLAYING) return;

allySpawnTimer += dt;
if(allySpawnTimer>=60){
allySpawnTimer = 0;
setTimeout(()=>{
if(state===STATE.PLAYING && stage===5){
spawnAlly("M");
}
},500);
setTimeout(()=>{
if(state===STATE.PLAYING && stage===5){
spawnAlly("F");
}
},2500);
}

allies.forEach(a=>{
if(a.entering){
a.x += a.vx*dt;
if(a.x >= a.targetX){
a.x = a.targetX;
a.entering = false;
if(a.type==="M"){
addSpeechBubble(a.x+40,a.y,"さあ！行くぞ！",2.5);
queueVoice(seAllyM);
}else{
addSpeechBubble(a.x+40,a.y,"負けられないわ！",2.5);
queueVoice(seAllyF);
}
}
}else{
const offset = a.type==="M"?0:Math.PI;
a.y += Math.sin(performance.now()/400 + offset)*40*dt;
if(a.y<60) a.y=60;
if(a.y>ch-60) a.y=ch-60;
}

const targetX = boss ? (boss.x+boss.w/2) : (cw*0.7);
const targetY = boss ? (boss.y+boss.h/2) : (ch*0.5);
const dx = targetX - a.x;
const dy = targetY - a.y;
const ang = Math.atan2(dy,dx);
a.angle = ang + Math.PI/2;
const diff=((a.angle-a.visualAngle+Math.PI*3)%(Math.PI*2))-Math.PI;
a.visualAngle += diff*Math.min(10*dt,1);

a.shootTimer += dt;
if(a.shootTimer>shootIntervalCurrent){
const dir=a.visualAngle-Math.PI/2;
const s=700;
const vx=Math.cos(dir)*s;
const vy=Math.sin(dir)*s;
bullets.push({x:a.x,y:a.y,vx,vy,w:20,h:20,fromAlly:true});
a.shootTimer=0;
}

a.hpDisplay+=(a.hp-a.hpDisplay)*Math.min(10*dt,1);
});

for(let i=allies.length-1;i>=0;i--){
if(allies[i].hp<=0){
const a=allies[i];
if(a.type==="M"){
queueVoice(seAllyMDead);
addSpeechBubble(a.x,a.y,"くっ...やられた！",1.5);
}else{
queueVoice(seAllyFDead);
addSpeechBubble(a.x,a.y,"きゃあ...!",1.5);
}
allies.splice(i,1);
}
}
}
function spawnStageEnemiesInit(){
enemies=[];
enemiesKilledThisStage=0;
bigEnemiesKilled=0;
if(stage===1){
for(let i=0;i<5;i++) spawnEnemy();
}else if(stage===2){
for(let i=0;i<3;i++) spawnEnemy();
}else if(stage===3){
for(let i=0;i<3;i++) spawnEnemy();
}else if(stage===4){
spawnBigEnemy();
}
}

function getEnemyImageForStage(){
if(stage===1) return images.enemy1;
if(stage===2) return images.enemy2;
if(stage===3) return images.enemy3;
if(stage===4) return images.enemy4;
return images.enemy5;
}

function spawnEnemy(){
let hp=100;
if(stage===2) hp=200;
else if(stage===3 || stage===4) hp=500;
const baseSpeed=120;
const speed=(baseSpeed/3)*2;
const angle=Math.random()*Math.PI*2;
enemies.push({
x:cw+50,
y:80+Math.random()*(ch-160),
vx:-Math.abs(Math.cos(angle)*speed),
vy:Math.sin(angle)*speed,
w:40,h:40,
hp,
hpDisplay:hp,
maxHp:hp,
shootTimer:0,
rot:angle,
rotSpeed:(Math.random()-0.5)*2.0,
big:false,
});
}

function spawnBigEnemy(){
const baseSpeed=140;
const speed=(baseSpeed/3)*2;
const angle=Math.random()*Math.PI*2;
enemies.push({
x:cw+80,
y:ch*0.3+(Math.random()-0.5)*ch*0.2,
vx:-Math.abs(Math.cos(angle)*speed),
vy:Math.sin(angle)*speed,
w:140,h:140,
hp:8000,
hpDisplay:8000,
maxHp:8000,
shootTimer:0,
rot:angle,
rotSpeed:1.0,
big:true,
});
}

function countBigEnemies(){return enemies.filter(e=>e.big).length;}

let enemySpawnTimer=0;
function updateEnemies(dt){
enemySpawnTimer+=dt;
const baseSpawnInterval=1.5;
if(stage<=3 && enemySpawnTimer>baseSpawnInterval){
spawnEnemy();
enemySpawnTimer=0;
}
if(stage===4 && enemySpawnTimer>baseSpawnInterval){
if(countBigEnemies()+bigEnemiesKilled<stats.bigEnemiesTotal){
spawnBigEnemy();
}
enemySpawnTimer=0;
}
if(stage===5 && enemySpawnTimer>baseSpawnInterval){
if(enemies.length<5){
spawnEnemy();
}
enemySpawnTimer=0;
}
if(stage<4){
while(enemies.length<5 && enemiesKilledThisStage<enemiesTotal){
spawnEnemy();
}
}

enemies.forEach(e=>{
const dx=player.x-(e.x+e.w/2);
const dy=player.y-(e.y+e.h/2);
const dist=Math.hypot(dx,dy)||1;
const follow=e.big?40:25;
e.vx+=(dx/dist)*follow*dt;
e.vy+=(dy/dist)*follow*dt;
e.vx+=(Math.random()-0.5)*30*dt;
e.vy+=(Math.random()-0.5)*30*dt;
const maxV=e.big?260:200;
const spd=Math.hypot(e.vx,e.vy);
if(spd>maxV){
e.vx=e.vx/spd*maxV;
e.vy=e.vy/spd*maxV;
}
e.x+=e.vx*dt;
e.y+=e.vy*dt;
if(e.x<20) e.x=20;
if(e.x>cw-60) e.x=cw-60;
if(e.y<40) e.y=40;
if(e.y>ch-80) e.y=ch-80;
e.rot+=e.rotSpeed*dt;
e.shootTimer+=dt;

if(!e.big){
let interval=1.0;
if(stage>=2) interval=0.6;
if(e.shootTimer>interval){
const a=Math.random()*Math.PI*2;
const spdB=250;
enemyBullets.push({
x:e.x+e.w/2,
y:e.y+e.h/2,
vx:Math.cos(a)*spdB*dt,
vy:Math.sin(a)*spdB*dt,
r:10,
homing:false,
homingTime:0,
life:Infinity,
});
e.shootTimer=0;
e.rotSpeed+=(Math.random()-0.5)*0.5;
}
}else{
if(e.shootTimer>1.0){
const dxp=player.x-(e.x+e.w/2);
const dyp=player.y-(e.y+e.h/2);
const distp=Math.hypot(dxp,dyp)||1;
const spdB=380;
enemyBullets.push({
x:e.x+e.w/2,
y:e.y+e.h/2,
vx:(dxp/distp)*spdB*dt,
vy:(dyp/distp)*spdB*dt,
r:12,
homing:true,
homingTime:3,
life:6,
});
e.shootTimer=0;
}
}
});
enemies=enemies.filter(e=>e.x>-150 && e.y>-150 && e.y<ch+150);
}

function updateItems(dt){
items.forEach(i=>{
i.vx+=(Math.random()-0.5)*40*dt;
i.vy+=(Math.random()-0.5)*40*dt;
const maxV=140;
const spd=Math.hypot(i.vx,i.vy);
if(spd>maxV){
i.vx=i.vx/spd*maxV;
i.vy=i.vy/spd*maxV;
}
i.x+=i.vx*dt;
i.y+=i.vy*dt;
if(i.x<20) i.x=20;
if(i.x>cw-20) i.x=cw-20;
if(i.y<60) i.y=60;
if(i.y>ch-60) i.y=ch-60;
i.life-=dt;
if(i.life<=3){
i.blinkTimer+=dt;
i.visible=Math.floor(i.blinkTimer*10)%2===0;
}else i.visible=true;
});
items=items.filter(i=>i.life>0);

if(stage>=1){
healItemTimer+=dt;
if(stage===1 && healItemTimer>10){spawnSpecialItem("heal",1);healItemTimer=0;}
if(stage===2){
carrotItemTimer+=dt;
if(carrotItemTimer>10){spawnSpecialItem("carrot",1);carrotItemTimer=0;}
barrierItemTimer+=dt;
if(barrierItemTimer>6){spawnSpecialItem("barrier",1);barrierItemTimer=0;}
}
if(stage>=3 && stage<5){
carrotItemTimer+=dt;
if(carrotItemTimer>10){spawnSpecialItem("carrot",1);carrotItemTimer=0;}
barrierItemTimer+=dt;
if(barrierItemTimer>6){spawnSpecialItem("barrier",1);barrierItemTimer=0;}
atkItemTimer+=dt;
if(atkItemTimer>3){spawnSpecialItem("atk",1);atkItemTimer=0;}
}
if(stage===5){
healItemTimer+=dt;
if(healItemTimer>10){spawnSpecialItem("heal",1);healItemTimer=0;}
carrotItemTimer+=dt;
if(carrotItemTimer>10){spawnSpecialItem("carrot",1);carrotItemTimer=0;}
barrierItemTimer+=dt;
if(barrierItemTimer>6){spawnSpecialItem("barrier",1);barrierItemTimer=0;}
atkItemTimer+=dt;
if(atkItemTimer>3){spawnSpecialItem("atk",1);atkItemTimer=0;}
cakeItemTimer+=dt;
if(cakeItemTimer>30){spawnSpecialItem("cake",1);cakeItemTimer=0;}
}
moveItemTimer+=dt;
if(moveItemTimer>4){spawnSpecialItem("speed",1);moveItemTimer=0;}
}
}

function spawnSpecialItem(type,count){
for(let k=0;k<count;k++){
const angle = Math.random()*Math.PI*2;
const spd = 40 + Math.random()*60;
items.push({
type,
x:cw*0.3+Math.random()*cw*0.4,
y:ch*0.3+Math.random()*ch*0.4,
vx:Math.cos(angle)*spd,
vy:Math.sin(angle)*spd,
r:20,
life:7,
blinkTimer:0,
visible:true,
});
}
}

function updateBullets(dt){
bullets.forEach(b=>{
if(b.homing && enemies.length>0){
let closestDist=Infinity;
let target=null;
enemies.forEach(e=>{
const dx=(e.x+e.w/2)-b.x;
const dy=(e.y+e.h/2)-b.y;
const d=Math.hypot(dx,dy);
if(d<closestDist){
closestDist=d;
target=e;
}
});
if(target){
const dx=(target.x+target.w/2)-b.x;
const dy=(target.y+target.h/2)-b.y;
const dist=Math.hypot(dx,dy)||1;
const accel=300*dt;
b.vx+=(dx/dist)*accel*dt;
b.vy+=(dy/dist)*accel*dt;
}
}
b.x+=b.vx*dt;
b.y+=b.vy*dt;
});
bullets=bullets.filter(
b=>b.x>-50 && b.x<cw+50 && b.y>-50 && b.y<ch+50
);
}

function updateEnemyBullets(dt){
enemyBullets.forEach(b=>{
if(b.homing && b.homingTime>0){
const dx=player.x-b.x;
const dy=player.y-b.y;
const dist=Math.hypot(dx,dy)||1;
const accel=220*dt;
b.vx+=(dx/dist)*accel*dt;
b.vy+=(dy/dist)*accel*dt;
b.homingTime-=dt;
}
b.x+=b.vx;
b.y+=b.vy;
if(b.life!==Infinity) b.life-=dt;
});
enemyBullets=enemyBullets.filter(
b=>b.x>-50 && b.x<cw+50 && b.y>-50 && b.y<ch+50 && b.life>0
);
}

function initBoss(){
boss={
x:cw-250,
y:ch*0.3,
w:220,
h:220,
hp:30000,
hpDisplay:30000,
maxHp:30000,
shootTimer:0,
angle:0,
vx:120,
vy:80,
};
bossHealTimer=0;
bossShotTime=0;
bossSpinTime=0;
}

let bossSpawnTimer=0;
function updateBoss(dt){
if(!boss) return;
boss.x+=boss.vx*dt;
boss.y+=boss.vy*dt;
if(boss.x<100||boss.x<100)boss.vx=Math.abs(boss.vx);
if(boss.x>cw-100-boss.w||boss.x>cw-100-boss.w)boss.vx=-Math.abs(boss.vx);
if(boss.y<80||boss.y<80)boss.vy=Math.abs(boss.vy);
if(boss.y>ch-160-boss.h||boss.y>ch-160-boss.h)boss.vy=-Math.abs(boss.vy);
boss.angle+=0.7*dt;

bossShotTime+=dt;
bossSpinTime+=dt;

const shotInterval=1/3;
while(bossShotTime>=shotInterval){
bossShotTime-=shotInterval;
bossShootHoming();
}

if(bossSpinTime>=5){
bossSpinTime=0;
bossShootSpin();
}

bossHealTimer+=dt;
bossSpawnTimer+=dt;
const period=30;
if(bossHealTimer>=period){
const heal=boss.maxHp*0.1;
boss.hp=Math.min(boss.maxHp,boss.hp+heal);
bossHealTimer=0;
}
if(bossSpawnTimer>=1.5){
if(enemies.length<5) spawnEnemy();
bossSpawnTimer=0;
}
}

function bossShootHoming(){
if(!boss) return;
const cx=boss.x+boss.w/2;
const cy=boss.y+boss.h/2;
const dx=player.x-cx;
const dy=player.y-cy;
const dist=Math.hypot(dx,dy)||1;
const spd=320;
enemyBullets.push({
x:cx,y:cy,
vx:(dx/dist)*spd/60,
vy:(dy/dist)*spd/60,
r:14,
homing:true,
homingTime:3,
life:8,
});
}

function bossShootSpin(){
if(!boss) return;
const cx=boss.x+boss.w/2;
const cy=boss.y+boss.h/2;
const bulletsCount=24;
for(let i=0;i<bulletsCount;i++){
const a = boss.angle + Math.PI*2 * (i/bulletsCount) * 3;
const spd=260;
enemyBullets.push({
x:cx,y:cy,
vx:Math.cos(a)*spd/60,
vy:Math.sin(a)*spd/60,
r:10,
homing:false,
homingTime:0,
life:5,
});
}
}

function updateDeathAnimations(dt){
for(let i=enemyDeathAnims.length-1;i>=0;i--){
enemyDeathAnims[i].time-=dt;
if(enemyDeathAnims[i].time<=0){
enemyDeathAnims.splice(i,1);
}
}
if(playerDeathAnim){
playerDeathAnim.time-=dt;
if(playerDeathAnim.time<=0) playerDeathAnim=null;
}
}

function addFloatingText(x,y,text,color){
floatingTexts.push({x,y,text,time:1.0,color});
}

function updateFloatingTexts(dt){
for(let i=floatingTexts.length-1;i>=0;i--){
const f=floatingTexts[i];
f.time-=dt;
f.y-=20*dt;
if(f.time<=0){
floatingTexts.splice(i,1);
}
}
}

function rectHit(ax,ay,aw,ah,bx,by,bw,bh){
return ax<bx+bw && ax+aw>bx && ay<by+bh && ay+ah>by;
}

function circleHit(ax,ay,ar,bx,by,br){
const dx=ax-bx,dy=ay-by;
return dx*dx+dy*dy<=(ar+br)*(ar+br);
}

function checkCollisions(){
bullets.forEach((b,bi)=>{
enemies.forEach((e,ei)=>{
if(rectHit(b.x,b.y,b.w,b.h,e.x,e.y,e.w,e.h)){
e.hp-=player.atk;
stats.totalHits++;
playSE(seHit);
addFloatingText(e.x+e.w,e.y-10,"-"+player.atk,"#ff6666");
bullets.splice(bi,1);
if(e.hp<=0){
enemyDeathAnims.push({x:e.x,y:e.y,time:0.3});
enemies.splice(ei,1);
enemiesKilledThisStage++;
if(e.big) bigEnemiesKilled++;
const scoreGain=e.big?500:(100*stage);
score+=scoreGain;
addScorePop(scoreGain);
player.hp=Math.min(player.maxHp,player.hp+50);
playSE(seHeal);
enemiesLeft=Math.max(0,enemiesLeft-1);
enemyCountJumpTimer=0.3;
}
}
});
if(boss && rectHit(b.x,b.y,b.w,b.h,boss.x,boss.y,boss.w,boss.h)){
const cx=boss.x+boss.w/2;
const cy=boss.y+boss.h/2;
const dist=Math.hypot(b.x-cx,b.y-cy);
const dmg=dist<boss.w*0.25?1000:200;
boss.hp-=dmg;
stats.totalHits++;
playSE(seHit);
addFloatingText(cx+boss.w*0.4,boss.y-10,"-"+dmg,"#ff99ff");
bullets.splice(bi,1);
}
});

enemyBullets.forEach((b,bi)=>{
if(!player.dead && circleHit(b.x,b.y,b.r,player.x,player.y,30)){
if(player.barrierTime>0){
enemyBullets.splice(bi,1);
return;
}
const dmg=stage===5?300:100;
player.hp-=dmg;
stats.totalDamaged++;
playSE(seHitPlayer);
addFloatingText(player.x+30,player.y-40,"-"+dmg,"#ff4444");
enemyBullets.splice(bi,1);
const penalty=stage===5?-100:-10;
score=Math.max(0,score+penalty);
addScorePop(penalty);
if(stage===5 && boss){
boss.hp=Math.min(boss.maxHp,boss.hp+100);
}
if(player.hp<=0){
player.hp=0;
player.dead=true;
playerDeathAnim={x:player.x-player.w/2,y:player.y-player.h/2,time:1.0};
state=STATE.GAMEOVER;
pauseStartTime=performance.now();
playSE(seGameover);
bgmBoss.pause();
}
}

allies.forEach(a=>{
if(circleHit(b.x,b.y,b.r,a.x,a.y,30)){
const dmg=stage===5?300:100;
a.hp-=dmg;
enemyBullets.splice(bi,1);
}
});
});

items.forEach((it,ii)=>{
if(circleHit(it.x,it.y,it.r,player.x,player.y,30)){
stats.totalItems++;
const multiplier=stage===5?2:1;
if(it.type==="atk"){
player.atk+=300;
playSE(seAtkUp);
shootIntervalCurrent=cheatAutoAim?(shootIntervalBase/100):(shootIntervalBase*0.7);
speedItemTimer=8*multiplier;
}else if(it.type==="barrier"){
player.barrierTime=5*multiplier;
player.barrierBlink=0;
playSE(seBarrier);
}else if(it.type==="cake"){
player.hp=Math.min(player.maxHp,player.hp+1000);
playSE(seCake);
}else if(it.type==="carrot"){
player.hp=Math.min(player.maxHp,player.hp+400);
playSE(seCarrot);
}else if(it.type==="heal"){
player.hp=Math.min(player.maxHp,player.hp+500);
playSE(seHeal);
}else if(it.type==="speed"){
playSE(seSpeed);
shootIntervalCurrent=cheatAutoAim?(shootIntervalBase/100):(shootIntervalBase*0.5);
speedItemTimer=6*multiplier;
}
items.splice(ii,1);
}
});
}

function draw(){
ctx.save();
const shakeEnabled = (state===STATE.PLAYING || state===STATE.BOSS_INTRO || state===STATE.STAGE_TRANS);
if(shake>0 && shakeEnabled){
const dx=(Math.random()-0.5)*shake;
const dy=(Math.random()-0.5)*shake;
ctx.translate(dx,dy);
}
ctx.clearRect(0,0,cw,ch);
ctx.fillStyle="#000010";
ctx.fillRect(0,0,cw,ch);
ctx.fillStyle="#ffffff";
stars.forEach(s=>{
const x=s.x*cw;
const y=s.y*ch;
ctx.fillRect(x,y,s.s,s.s);
});

if(state===STATE.TITLE){
drawTitle();
}else if(state===STATE.MAINT){
drawMaintenance();
}else if(state===STATE.DIFFICULTY){
drawDifficulty();
}else if(state===STATE.STAGE_TITLE || state===STATE.STAGE_TRANS){
drawPlayingBase();
drawStageTitle();
}else if(state===STATE.COUNTDOWN){
drawPlayingBase();
drawCountdown();
}else if(state===STATE.BOSS_INTRO){
drawPlayingBase();
drawBossIntro();
}else if(state===STATE.PLAYING){
drawPlayingBase();
}else if(state===STATE.BOSS_DEFEATED){
drawPlayingBase();
}else if(state===STATE.GAMEOVER){
drawPlayingBase();
drawGameOver();
}else if(state===STATE.CLEAR){
drawPlayingBase();
drawClear();
}

if(isSettingsOpen) drawSettingsOverlay();
ctx.restore();

if(useGamepad && state===STATE.PLAYING && !player.dead){
ctx.save();
ctx.strokeStyle="rgba(255,255,255,0.3)";
ctx.lineWidth=2;
const aimLen=80;
const aimAngle=player.visualAngle-Math.PI/2;
const ex=player.x+Math.cos(aimAngle)*aimLen;
const ey=player.y+Math.sin(aimAngle)*aimLen;
ctx.beginPath();
ctx.moveTo(player.x,player.y);
ctx.lineTo(ex,ey);
ctx.stroke();
ctx.fillStyle="rgba(255,255,255,0.5)";
ctx.beginPath();
ctx.moveTo(ex,ey);
ctx.lineTo(ex-8*Math.cos(aimAngle-0.3),ey-8*Math.sin(aimAngle-0.3));
ctx.lineTo(ex-8*Math.cos(aimAngle+0.3),ey-8*Math.sin(aimAngle+0.3));
ctx.closePath();
ctx.fill();
ctx.restore();
}

const showCursor = (
(state===STATE.PLAYING || state===STATE.COUNTDOWN || state===STATE.BOSS_INTRO) && !useGamepad
) || (
state===STATE.TITLE || state===STATE.DIFFICULTY || 
state===STATE.GAMEOVER || state===STATE.CLEAR || isSettingsOpen
);

if(showCursor){
ctx.save();
ctx.drawImage(cursorImg, mouse.x - 16, mouse.y - 16, 32, 32);
ctx.restore();
}
}

function drawTitle(){
ctx.fillStyle="#ffffff";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.font=`${Math.floor(ch*0.08)}px monospace`;
ctx.fillText("SHOOTING GAME",cw/2,ch*0.3);
const bw=300,bh=50;
const bx=cw*0.5-bw/2;
const by1=ch*0.5-40;
const by2=by1+70;
ctx.fillStyle="#222244";
ctx.fillRect(bx,by1,bw,bh);
ctx.strokeStyle="#00ffff";
ctx.strokeRect(bx,by1,bw,bh);
ctx.fillStyle="#00ffff";
ctx.font=`${Math.floor(ch*0.04)}px monospace`;
ctx.fillText("START",cw/2,by1+bh/2);
ctx.fillStyle="#442222";
ctx.fillRect(bx,by2,bw,bh);
ctx.strokeStyle="#ff0000";
ctx.strokeRect(bx,by2,bw,bh);
ctx.fillStyle="#ff4444";
ctx.fillText("メンテ",cw/2,by2+bh/2);
ctx.font=`${Math.floor(ch*0.03)}px monospace`;
ctx.fillStyle="#aaaaaa";
ctx.fillText("難易度: 普通",cw/2,ch*0.75);
}

function drawMaintenance(){
ctx.fillStyle="#ff4444";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.font=`${Math.floor(ch*0.06)}px monospace`;
ctx.fillText("メンテナンス中",cw/2,ch/2);
}

function drawDifficulty(){
ctx.fillStyle="#ffffff";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.font=`${Math.floor(ch*0.06)}px monospace`;
ctx.fillText("難易度選択",cw/2,ch*0.3);
const bw=120,bh=40;
const baseX=cw*0.5-(bw*5+20*4)/2;
const by=ch*0.5;
const labels=["簡単","普通","難しい","鬼","プロ"];
for(let i=0;i<5;i++){
const x=baseX+i*(bw+20);
const sel=(i===0||i===1);
ctx.fillStyle=sel?"#224422":"#222222";
ctx.fillRect(x,by,bw,bh);
ctx.strokeStyle=sel?"#00ff00":"#888888";
ctx.strokeRect(x,by,bw,bh);
ctx.fillStyle=sel?"#00ff00":"#aaaaaa";
ctx.font=`${Math.floor(ch*0.03)}px monospace`;
ctx.fillText(labels[i],x+bw/2,by+bh/2+2);
}
const backBtnW=120,backBtnH=40;
const backBtnX=cw*0.5-backBtnW/2;
const backBtnY=by+70;
ctx.fillStyle="#442222";
ctx.fillRect(backBtnX,backBtnY,backBtnW,backBtnH);
ctx.strokeStyle="#ff4444";
ctx.strokeRect(backBtnX,backBtnY,backBtnW,backBtnH);
ctx.fillStyle="#ff4444";
ctx.fillText("戻る",backBtnX+backBtnW/2,backBtnY+backBtnH/2+2);
}

function drawStageTitle(){
ctx.save();
ctx.fillStyle="rgba(0,0,0,0.6)";
ctx.fillRect(0,ch*0.35,cw,ch*0.3);
ctx.fillStyle="#ffff88";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.font=`${Math.floor(ch*0.07)}px monospace`;
ctx.fillText(stageTitle.text,stageTitle.x,stageTitle.y);
ctx.restore();
}

function drawCountdown(){
ctx.save();
ctx.fillStyle="rgba(0,0,0,0.4)";
ctx.fillRect(0,0,cw,ch);
ctx.fillStyle="#ffffff";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.font=`${Math.floor(ch*0.15*countdownScale)}px monospace`;
ctx.fillText(`${countdownNumber}`,cw/2,ch/2);
ctx.restore();
}

function drawBossIntro(){
ctx.save();
ctx.fillStyle="rgba(255,0,255,0.2)";
ctx.fillRect(0,0,cw,ch);
ctx.fillStyle="#ffffff";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.font=`${Math.floor(ch*0.07)}px monospace`;
ctx.fillText("ボス出現",cw/2,ch*0.3);
ctx.restore();
}

function drawPlayingBase(){
if(!player.dead){
ctx.save();
ctx.translate(player.x,player.y);
ctx.rotate(player.visualAngle);
ctx.drawImage(images.player,-player.w/2,-player.h/2,player.w,player.h);
if(player.barrierTime>0){
const blink=player.barrierTime<=2?
(Math.floor(player.barrierBlink)%2===0):true;
if(blink){
ctx.strokeStyle="rgba(0,255,255,0.8)";
ctx.lineWidth=4;
ctx.beginPath();
ctx.arc(0,0,player.w*0.7,0,Math.PI*2);
ctx.stroke();
}
}
ctx.restore();
}else if(playerDeathAnim){
ctx.drawImage(images.playerDead,playerDeathAnim.x,playerDeathAnim.y,player.w,player.h);
}

allies.forEach(a=>{
ctx.save();
ctx.translate(a.x,a.y);
ctx.rotate(a.visualAngle);
ctx.drawImage(images.ally,-player.w/2,-player.h/2,player.w,player.h);
ctx.restore();
});

speechBubbles.forEach(sb=>{
ctx.save();
const bx=sb.x;
const by=sb.y-80;
const padding=10;
ctx.font="16px monospace";
const metrics=ctx.measureText(sb.text);
const bw=metrics.width+padding*2;
const bh=30;
ctx.fillStyle="rgba(255,255,255,0.9)";
ctx.fillRect(bx,by,bw,bh);
ctx.strokeStyle="#000";
ctx.lineWidth=2;
ctx.strokeRect(bx,by,bw,bh);
ctx.beginPath();
ctx.moveTo(bx+bw/2,by+bh);
ctx.lineTo(bx+bw/2-10,by+bh+10);
ctx.lineTo(bx+bw/2+10,by+bh);
ctx.closePath();
ctx.fillStyle="rgba(255,255,255,0.9)";
ctx.fill();
ctx.stroke();
ctx.fillStyle="#000";
ctx.textAlign="left";
ctx.textBaseline="middle";
ctx.fillText(sb.text,bx+padding,by+bh/2);
ctx.restore();
});

const enemyImg=getEnemyImageForStage();
enemies.forEach(e=>{
ctx.save();
ctx.translate(e.x+e.w/2,e.y+e.h/2);
ctx.rotate(e.rot||0);
ctx.drawImage(enemyImg,-e.w/2,-e.h/2,e.w,e.h);
ctx.restore();
const ratio=(e.hpDisplay!=null?e.hpDisplay:e.hp)/e.maxHp;
const bw=e.w;
ctx.fillStyle="#000";
ctx.fillRect(e.x,e.y+e.h+4,bw,6);
ctx.fillStyle=ratio>0.5?"#00ff00":ratio>0.2?"#ffff00":"#ff0000";
ctx.fillRect(e.x,e.y+e.h+4,bw*ratio,6);
});

if(boss){
const cx=boss.x+boss.w/2;
const cy=state===STATE.BOSS_INTRO?bossDropY+boss.h/2:(boss.y+boss.h/2);
const shouldBlink = state===STATE.BOSS_DEFEATED;
const blinkPhase = shouldBlink ? (Math.floor(bossDefeatedTimer*5)%2===0) : true;
if(blinkPhase){
ctx.save();
ctx.translate(cx,cy);
ctx.rotate(boss.angle);
ctx.drawImage(images.enemy5,-boss.w/2,-boss.h/2,boss.w,boss.h);
ctx.restore();
}
const ratio=(boss.hpDisplay!=null?boss.hpDisplay:boss.hp)/boss.maxHp;
const bw=cw*0.6;
ctx.fillStyle="#000";
ctx.fillRect(cw*0.2,40,bw,10);
ctx.fillStyle="#ff00ff";
ctx.fillRect(cw*0.2,40,bw*ratio,10);
ctx.fillStyle="#ffffff";
ctx.font="14px monospace";
ctx.textAlign="center";
ctx.textBaseline="bottom";
ctx.fillText(`BOSS HP ${Math.max(0,Math.floor(boss.hp))}`,cw*0.5,38);
}

bullets.forEach(b=>{
ctx.drawImage(images.bulletPlayer,b.x-8,b.y-8,16,16);
});

enemyBullets.forEach(b=>{
ctx.drawImage(images.bulletEnemy,b.x-8,b.y-8,16,16);
});

items.forEach(i=>{
if(!i.visible) return;
let img=null;
if(i.type==="atk") img=images.itemAtk;
else if(i.type==="barrier") img=images.itemBarrier;
else if(i.type==="cake") img=images.itemCake;
else if(i.type==="carrot") img=images.itemCarrot;
else if(i.type==="heal") img=images.itemHeal;
else if(i.type==="speed") img=images.itemSpeed;
if(img) ctx.drawImage(img,i.x-20,i.y-20,40,40);
});

enemyDeathAnims.forEach(a=>{
ctx.drawImage(images.enemyDeath,a.x,a.y,64,64);
});

floatingTexts.forEach(f=>{
ctx.save();
ctx.globalAlpha=Math.max(0,f.time);
ctx.fillStyle=f.color;
ctx.font="16px monospace";
ctx.textAlign="left";
ctx.textBaseline="bottom";
ctx.fillText(f.text,f.x,f.y);
ctx.restore();
});

drawUI();
}

function drawUI(){
ctx.textAlign="left";
ctx.textBaseline="top";
ctx.fillStyle="#ffffff";
ctx.font="20px monospace";
ctx.fillText(`SCORE: ${score}`,20,20);

scorePops.forEach(p=>{
const t = 1 - p.time/1.5;
const yOff = -20 - t*20;
ctx.save();
ctx.globalAlpha=Math.max(0,p.time/1.5);
ctx.fillStyle = p.value>=0 ? "#00ff88" : "#ff6666";
ctx.font = "18px monospace";
ctx.fillText(
(p.value>=0?`+${p.value}`:`${p.value}`),
20+150, 20 + yOff
);
ctx.restore();
});

ctx.textAlign="right";
let rest;
let totalText;
if(stage===4){
rest=Math.max(0,stats.bigEnemiesTotal-bigEnemiesKilled);
totalText=stats.bigEnemiesTotal;
}else if(stage===5 && boss){
rest=boss.hp>0?1:0;
totalText=1;
}else{
rest=Math.max(0,enemiesTotal-enemiesKilledThisStage);
totalText=enemiesTotal===Infinity?"∞":enemiesTotal;
}

let size=24;
if(enemyCountJumpTimer>0){
const t=enemyCountJumpTimer/0.3;
const step=t<0.3?1.2:(t<0.6?0.9:1.0);
size=24*step;
enemyCountJumpTimer-=1/60;
if(enemyCountJumpTimer<0) enemyCountJumpTimer=0;
}
ctx.font=`${size}px monospace`;
ctx.fillStyle="#ffcc00";
ctx.fillText(`${rest} / ${totalText}`,cw-20,20);

const gw=cw*0.3,gh=18;
const gx=(cw-gw)/2,gy=ch-40;
const ratio=player.hpDisplay/player.maxHp;
ctx.fillStyle="#000";
ctx.fillRect(gx,gy,gw,gh);
ctx.fillStyle=ratio>0.5?"#00ff00":ratio>0.2?"#ffff00":"#ff0000";
ctx.fillRect(gx,gy,gw*ratio,gh);
ctx.strokeStyle="#fff";
ctx.strokeRect(gx,gy,gw,gh);
ctx.fillStyle="#fff";
ctx.font="16px monospace";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.fillText(`HP ${Math.max(0,Math.floor(player.hp))}`,gx+gw/2,gy+gh/2);

if(stage===5 && allies.length>0){
const allyBarY = ch-70;
allies.forEach((a,idx)=>{
const bx = cw - 200;
const by = allyBarY - idx*30;
const bw = 150;
const bh = 20;
const r = a.hpDisplay/a.maxHp;
ctx.fillStyle="#000";
ctx.fillRect(bx,by,bw,bh);
ctx.fillStyle="#88ff88";
ctx.fillRect(bx,by,bw*r,bh);
ctx.strokeStyle="#fff";
ctx.strokeRect(bx,by,bw,bh);
ctx.fillStyle="#fff";
ctx.font="12px monospace";
ctx.textAlign="center";
ctx.textBaseline="middle";
const label = a.type==="M"?"仲間(男)":"仲間(女)";
ctx.fillText(`${label} ${Math.max(0,Math.floor(a.hp))}`,bx+bw/2,by+bh/2);
});
}

if(state!==STATE.GAMEOVER && state!==STATE.CLEAR && !isSettingsOpen){
ctx.textAlign="left";
ctx.textBaseline="top";
const totalElapsed=(performance.now()-timeStart)/1000-pausedElapsedTime;
const elapsedSec=totalElapsed|0;
const min=(elapsedSec/60)|0;
const sec=(elapsedSec%60)|0;
ctx.font="14px monospace";
ctx.fillStyle="#ffffff";
ctx.fillText(`TIME ${min}:${sec.toString().padStart(2,"0")}`,20,50);
}
}

function drawGameOver(){
ctx.fillStyle="#ff0000";
ctx.font=`${Math.floor(ch*0.08)}px monospace`;
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.fillText("GAME OVER",cw/2,ch*0.25);
const totalElapsed=(pauseStartTime-timeStart)/1000-pausedElapsedTime;
const elapsed=totalElapsed.toFixed(1);
const hitRate=stats.totalShots>0?(stats.totalHits/stats.totalShots*100):0;
ctx.font=`${Math.floor(ch*0.04)}px monospace`;
ctx.fillStyle="#ffffff";
ctx.fillText(`SCORE: ${score}`,cw/2,ch*0.35);
ctx.fillText(`TIME: ${elapsed}s`,cw/2,ch*0.41);
ctx.font="18px monospace";
ctx.fillText(`統計:`,cw/2,ch*0.48);
ctx.font="16px monospace";
ctx.fillText(`攻撃数: ${stats.totalHits}`,cw/2,ch*0.52);
ctx.fillText(`被弾数: ${stats.totalDamaged}`,cw/2,ch*0.56);
ctx.fillText(`アイテム使用数: ${stats.totalItems}`,cw/2,ch*0.60);
ctx.fillText(`発射数: ${stats.totalShots}`,cw/2,ch*0.64);
ctx.fillText(`攻撃率: ${hitRate.toFixed(1)}%`,cw/2,ch*0.68);
drawEndButtons(false);
}

function drawClear(){
ctx.fillStyle="#00ff00";
ctx.font=`${Math.floor(ch*0.08)}px monospace`;
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.fillText("CLEAR!",cw/2,ch*0.18);
const totalElapsed=(pauseStartTime-timeStart)/1000-pausedElapsedTime;
const elapsed=totalElapsed.toFixed(1);
const hitRate=stats.totalShots>0?(stats.totalHits/stats.totalShots*100):0;
ctx.font=`${Math.floor(ch*0.04)}px monospace`;
ctx.fillStyle="#ffffff";
ctx.fillText(`SCORE: ${score}`,cw/2,ch*0.28);
ctx.fillText(`TIME: ${elapsed}s`,cw/2,ch*0.34);
ctx.font="18px monospace";
ctx.fillText(`統計:`,cw/2,ch*0.41);
ctx.font="16px monospace";
ctx.fillText(`攻撃数: ${stats.totalHits}`,cw/2,ch*0.45);
ctx.fillText(`被弾数: ${stats.totalDamaged}`,cw/2,ch*0.49);
ctx.fillText(`アイテム使用数: ${stats.totalItems}`,cw/2,ch*0.53);
ctx.fillText(`発射数: ${stats.totalShots}`,cw/2,ch*0.57);
ctx.fillText(`攻撃率: ${hitRate.toFixed(1)}%`,cw/2,ch*0.61);
drawEndButtons(true);
}

function drawEndButtons(withDiff){
const bw=180,bh=50;
const ry=ch*0.68;
ctx.font="20px monospace";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.fillStyle="#222244";
ctx.fillRect(cw*0.5-bw-20,ry,bw,bh);
ctx.strokeStyle="#00ffff";
ctx.strokeRect(cw*0.5-bw-20,ry,bw,bh);
ctx.fillStyle="#00ffff";
ctx.fillText("リトライ",cw*0.5-bw/2-20,ry+bh/2);

ctx.fillStyle="#442222";
ctx.fillRect(cw*0.5+20,ry,bw,bh);
ctx.strokeStyle="#ff0000";
ctx.strokeRect(cw*0.5+20,ry,bw,bh);
ctx.fillStyle="#ff4444";
ctx.fillText("タイトルへ",cw*0.5+bw/2+20,ry+bh/2);

if(withDiff){
const dx=cw*0.5-bw/2;
const dy=ry+70;
ctx.fillStyle="#224422";
ctx.fillRect(dx,dy,bw,bh);
ctx.strokeStyle="#00ff00";
ctx.strokeRect(dx,dy,bw,bh);
ctx.fillStyle="#00ff00";
ctx.fillText("難易度選択",dx+bw/2,dy+bh/2);
}
}

function drawSettingsOverlay(){
ctx.save();
ctx.fillStyle="rgba(0,0,0,0.7)";
ctx.fillRect(0,0,cw,ch);
ctx.fillStyle="#ffffff";
ctx.font="28px monospace";
ctx.textAlign="center";
ctx.textBaseline="top";
ctx.fillText("設定",cw/2,ch*0.12);

drawSlider(settingsUI.bgmSlider,bgmVolume,"BGM音量");
drawSlider(settingsUI.seSlider,seVolume,"SE音量");
if(isPC){
drawSlider(settingsUI.mouseSlider,(mouseSensitivity-0.3)/1.7,"マウス感度");
}
drawSlider(settingsUI.padSlider,(controllerSensitivity-0.3)/1.7,"コントローラー感度");
drawSlider(settingsUI.padRotSlider,(controllerRotateSpeed-0.5)/3.0,"コントローラー回転速度");

ctx.textAlign="left";
ctx.font="18px monospace";
ctx.fillStyle="#ffffff";
ctx.fillText("ジャイロ操作",
settingsUI.gyroToggle.x,
settingsUI.gyroToggle.y-24);
ctx.strokeStyle="#ffffff";
ctx.strokeRect(
settingsUI.gyroToggle.x,
settingsUI.gyroToggle.y,
settingsUI.gyroToggle.w,
settingsUI.gyroToggle.h
);
if(gyroEnabled){
ctx.fillStyle="#00ff00";
ctx.fillRect(
settingsUI.gyroToggle.x,
settingsUI.gyroToggle.y,
settingsUI.gyroToggle.w,
settingsUI.gyroToggle.h
);
}

ctx.fillText("発射固定",
settingsUI.fixedFireToggle.x,
settingsUI.fixedFireToggle.y-24);
ctx.strokeRect(
settingsUI.fixedFireToggle.x,
settingsUI.fixedFireToggle.y,
settingsUI.fixedFireToggle.w,
settingsUI.fixedFireToggle.h
);
if(fixedFire){
ctx.fillStyle="#00ff00";
ctx.fillRect(
settingsUI.fixedFireToggle.x,
settingsUI.fixedFireToggle.y,
settingsUI.fixedFireToggle.w,
settingsUI.fixedFireToggle.h
);
}

if(
pausedStateBeforeSettings &&
pausedStateBeforeSettings!==STATE.TITLE &&
pausedStateBeforeSettings!==STATE.DIFFICULTY
){
drawButton(settingsUI.backButton,"戻る");
}
drawButton(settingsUI.titleButton,"タイトルへ");
ctx.restore();
}

function drawSlider(slider,value,label){
ctx.save();
ctx.textAlign="left";
ctx.font="18px monospace";
ctx.fillStyle="#ffffff";
ctx.fillText(label,slider.x,slider.y-24);
ctx.fillStyle="#444444";
ctx.fillRect(slider.x,slider.y,slider.w,slider.h);
const knobX=slider.x+slider.w*value;
ctx.fillStyle="#00ffff";
ctx.fillRect(slider.x,slider.y,slider.w*value,slider.h);
ctx.fillStyle="#ffffff";
ctx.fillRect(knobX-6,slider.y-4,12,slider.h+8);
ctx.restore();
}

function drawButton(btn,text){
ctx.save();
ctx.fillStyle="#222244";
ctx.fillRect(btn.x,btn.y,btn.w,btn.h);
ctx.strokeStyle="#00ffff";
ctx.strokeRect(btn.x,btn.y,btn.w,btn.h);
ctx.fillStyle="#00ffff";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.font="18px monospace";
ctx.fillText(text,btn.x+btn.w/2,btn.y+btn.h/2);
ctx.restore();
}
