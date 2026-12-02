const startScreen=document.getElementById('start-screen');
let begun=false;
function setMenu(open){startScreen.hidden=!open;document.querySelector('main').inert=open;document.querySelector('header').inert=open}
function enterGame(fresh=false){if(fresh)load(0);else if(!begun)load(saved.unlocked);begun=true;setMenu(false);document.getElementById('home').focus()}
function openMenu(){setMenu(true);document.getElementById('continue').disabled=!begun&&saved.unlocked===0;document.getElementById('continue').textContent=begun?'返回游戏':'继续旅途';document.getElementById('begin').focus()}
document.getElementById('begin').onclick=()=>enterGame(true);
document.getElementById('continue').onclick=()=>enterGame();
document.getElementById('home').onclick=openMenu;
document.getElementById('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('status').textContent='当前浏览器暂不支持全屏，仍可正常游玩。'}};
document.addEventListener('keydown',e=>{if(!startScreen.hidden){if(e.key==='Enter'&&e.target===document.body){e.preventDefault();enterGame(true)}else if(moves[e.key]||[' ','z','r'].includes(e.key.toLowerCase())){if(e.target instanceof HTMLButtonElement&&[' ','Enter'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation()}}else if(e.key==='Escape'){e.preventDefault();openMenu()}},true);
openMenu();

document.getElementById('notes-toggle').onclick=()=>{const open=document.body.classList.toggle('notes-open');document.getElementById('notes-toggle').setAttribute('aria-expanded',String(open))};
