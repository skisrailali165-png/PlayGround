(() => {
  const canvas = document.getElementById('scene'), ctx = canvas.getContext('2d');
  const mapCanvas = document.getElementById('map'), mctx = mapCanvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const SAVE_KEY = 'shiosai-save-v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (_) {}
  const state = { speed:0, steer:0, offset:0, distance:Math.max(0,Number(saved.distance)||0), money:Math.max(0,Number.isFinite(Number(saved.money))?Number(saved.money):12450), car:Number.isInteger(saved.car)?saved.car:0, outfit:Number.isInteger(saved.outfit)?saved.outfit:0, ownedCars:Array.isArray(saved.ownedCars)?saved.ownedCars:[0], ownedOutfits:Array.isArray(saved.ownedOutfits)?saved.ownedOutfits:[0], waypoint:Number.isInteger(saved.waypoint)?saved.waypoint:0, waypointProgress:Math.max(0,Number(saved.waypointProgress)||0), paused:false, crashed:false, sound:true, last:performance.now(), saveAt:0, toastTimer:0, keys:{}, control:{}, selected:0 };
  const cars = [
    {name:'Nissan GT-R',model:'R35 · 2022',hp:565,top:315,drive:'AWD',color:'#c94e45',price:0,icon:'🏎️'},
    {name:'Lamborghini Huracán',model:'EVO · 2021',hp:631,top:325,drive:'AWD',color:'#d6a53c',price:8500,icon:'🏎️'},
    {name:'Bugatti Chiron',model:'SPORT · 2020',hp:1479,top:420,drive:'AWD',color:'#3e6f8d',price:32000,icon:'🚘'},
    {name:'Ferrari 488',model:'PISTA · 2019',hp:710,top:340,drive:'RWD',color:'#d95240',price:14500,icon:'🏎️'},
    {name:'BMW M4',model:'COMPETITION · 2023',hp:503,top:290,drive:'RWD',color:'#708c9b',price:6300,icon:'🚙'}
  ];
  const outfits = [{name:'Coastal Casual',detail:'Your everyday look',icon:'👕',price:0},{name:'Sakura Streetwear',detail:'Soft spring layers',icon:'🌸',price:850},{name:'Mountain Hiker',detail:'Ready for the trail',icon:'🥾',price:1200},{name:'Evening in Izu',detail:'Date-night outfit',icon:'✨',price:1800}];
  const foods = [{name:'Shirasu-don set',detail:'Fresh whitebait · local favorite',icon:'🍚',price:980},{name:'Matcha soft serve',detail:'Izu green tea · handmade',icon:'🍦',price:520},{name:'Taiyaki & coffee',detail:'Warm snack by the sea',icon:'☕',price:650},{name:'Sashimi bento',detail:'Today’s catch · ocean view',icon:'🍱',price:1480}];
  const stops = [{name:'Jogasaki Lookout',detail:'3.2 km · Ocean views',icon:'🌊',km:3.2},{name:'Komorebi Boutique',detail:'0.8 km · Clothing',icon:'👘',km:.8},{name:'Umi no Eki',detail:'1.4 km · Local food',icon:'🍣',km:1.4},{name:'Shirahama Beach',detail:'8.6 km · Take a break',icon:'🏖️',km:8.6}];
  state.car=Math.max(0,Math.min(state.car,cars.length-1));state.outfit=Math.max(0,Math.min(state.outfit,outfits.length-1));state.waypoint=Math.max(0,Math.min(state.waypoint,stops.length-1));
  state.ownedCars=[...new Set([0,state.car,...state.ownedCars.filter(i=>Number.isInteger(i)&&i>=0&&i<cars.length)])];
  state.ownedOutfits=[...new Set([0,state.outfit,...state.ownedOutfits.filter(i=>Number.isInteger(i)&&i>=0&&i<outfits.length)])];
  let W=0,H=0,dpr=1;
  function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
  addEventListener('resize',resize); resize();
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function showToast(text){const el=$('toast');el.textContent=text;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),2300)}
  function saveGame(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({money:state.money,car:state.car,outfit:state.outfit,ownedCars:state.ownedCars,ownedOutfits:state.ownedOutfits,distance:state.distance,waypoint:state.waypoint,waypointProgress:state.waypointProgress}))}catch(_){}}
  function pathPoly(points,fill){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
  function mountain(points,color){pathPoly(points,color)}
  function drawBackground(){
    const sky=ctx.createLinearGradient(0,0,0,H*.57);sky.addColorStop(0,'#83b9cc');sky.addColorStop(.58,'#b7d5d3');sky.addColorStop(1,'#e7d8b8');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const sunX=W*.76,sunY=H*.16;const glow=ctx.createRadialGradient(sunX,sunY,2,sunX,sunY,Math.min(W,H)*.18);glow.addColorStop(0,'#fff6d8aa');glow.addColorStop(1,'#fff6d800');ctx.fillStyle=glow;ctx.fillRect(sunX-H*.2,sunY-H*.2,H*.4,H*.4);ellipse(sunX,sunY,15,15,'#fff4d5');
    // soft distant cloud wisps
    ctx.globalAlpha=.42; for(let i=0;i<5;i++){const x=((i*197+W*.13-state.distance*.3)%(W+150))-50,y=H*(.105+(i%3)*.06);ellipse(x,y,37,4,'#fff');ellipse(x+20,y-2,24,4,'#fff')}ctx.globalAlpha=1;
    // Fuji and layered Izu ridges
    const fy=H*.39;mountain([[W*.18,fy],[W*.34,H*.21],[W*.5,fy]],'#819ba0');mountain([[W*.31,fy],[W*.49,H*.13],[W*.68,fy]],'#718e96');mountain([[W*.43,H*.25],[W*.49,H*.13],[W*.55,H*.25],[W*.51,H*.235],[W*.49,H*.25],[W*.47,H*.23]],'#e7e8df');
    mountain([[0,H*.41],[W*.11,H*.31],[W*.2,H*.38],[W*.34,H*.29],[W*.48,H*.4],[W*.65,H*.31],[W*.79,H*.4],[W,H*.3],[W,H*.55],[0,H*.55]],'#799c91');
    mountain([[0,H*.45],[W*.15,H*.36],[W*.26,H*.43],[W*.39,H*.34],[W*.52,H*.43],[W*.71,H*.36],[W*.85,H*.43],[W,H*.34],[W,H*.56],[0,H*.56]],'#557e72');
    // ocean opening to the right, with glints
    pathPoly([[W*.57,H*.405],[W,H*.39],[W,H*.68],[W*.59,H*.68]],'#78aeb1');ctx.globalAlpha=.3;for(let i=0;i<18;i++){const x=W*.64+(i*53%(W*.34)),y=H*.43+(i*37%(H*.19));ctx.fillStyle=i%2?'#e4e6cc':'#fff';ctx.fillRect(x,y,10+(i%5)*5,1)}ctx.globalAlpha=1;
    // far shoreline
    pathPoly([[W*.56,H*.42],[W,H*.405],[W,H*.435],[W*.58,H*.46]],'#ded7b8');
    // lower green valley
    const ground=ctx.createLinearGradient(0,H*.4,0,H);ground.addColorStop(0,'#668975');ground.addColorStop(.5,'#4c765e');ground.addColorStop(1,'#385d4e');ctx.fillStyle=ground;ctx.fillRect(0,H*.43,W,H*.57);
  }
  function centerAt(z){const u=clamp(z,0,1);const bend=Math.sin((state.distance/360)+u*2.7)*.13+Math.sin(state.distance/790+u*5.5)*.045;return W*.5 + bend*W*(.18+u*.88)}
  function roadHalf(z){return W*(.035 + z*.39)}
  function project(z){return H*.405+Math.pow(z,1.52)*H*.71}
  function drawRoad(){
    // alternating roadside shoulders and asphalt, from horizon to camera
    const n=42; for(let i=0;i<n;i++){const z0=i/n,z1=(i+1)/n,y0=project(z0),y1=project(z1),c0=centerAt(z0),c1=centerAt(z1),r0=roadHalf(z0),r1=roadHalf(z1);const alternate=(Math.floor((state.distance/15)+i/2)%2)===0;
      pathPoly([[0,y0],[c0-r0*1.17,y0],[c1-r1*1.17,y1],[0,y1]],alternate?'#5e8068':'#5c7e66');pathPoly([[c0+r0*1.17,y0],[W,y0],[W,y1],[c1+r1*1.17,y1]],alternate?'#5d8068':'#5b7d65');
      pathPoly([[c0-r0*1.17,y0],[c0-r0,y0],[c1-r1,y1],[c1-r1*1.17,y1]],'#e1d5b5');pathPoly([[c0+r0,y0],[c0+r0*1.17,y0],[c1+r1*1.17,y1],[c1+r1,y1]],'#e1d5b5');
      pathPoly([[c0-r0,y0],[c0+r0,y0],[c1+r1,y1],[c1-r1,y1]],alternate?'#494e4d':'#4c5150');
      if(alternate){const lw=Math.max(1,z1*4);pathPoly([[c0-r0*.94,y0],[c0-r0*.91,y0],[c1-r1*.91,y1],[c1-r1*.94,y1]],'#eee0bb');pathPoly([[c0+r0*.91,y0],[c0+r0*.94,y0],[c1+r1*.94,y1],[c1+r1*.91,y1]],'#eee0bb')}
      if(i%3===0){const dash=.018+z1*.012;pathPoly([[c0-dash,y0],[c0+dash,y0],[c1+dash*1.15,y1],[c1-dash*1.15,y1]],'#ece5ca')}
    }
    // guardrail posts trace road edge
    for(let i=1;i<17;i++){const z=i/18,y=project(z),c=centerAt(z),r=roadHalf(z);for(const side of [-1,1]){const x=c+side*r*1.1,sz=1+z*4;ctx.fillStyle='#ded9c8';ctx.fillRect(x-sz*.35,y-sz*3,sz*.7,sz*3);ctx.fillStyle='#e7e2d3';ctx.fillRect(x-sz*.35,y-sz*3,sz*.7,sz*.6)} }
  }
  function drawTree(x,y,s,kind){if(s<.7)return;ctx.save();ctx.translate(x,y);if(kind===0){ctx.fillStyle='#5e4936';ctx.fillRect(-s*.09,-s*.55,s*.18,s*.55);for(let j=0;j<4;j++){const yy=-s*(.45+j*.19);ellipse(0,yy,s*(.42-j*.035),s*.25,j%2?'#557d63':'#47745e')}}else{ctx.fillStyle='#6b5740';ctx.fillRect(-s*.08,-s*.5,s*.16,s*.5);for(let j=0;j<3;j++){pathPoly([[-s*(.34-j*.075),-s*(.17+j*.18)],[0,-s*(.66+j*.18)],[s*(.34-j*.075),-s*(.17+j*.18)]],j===1?'#5e876b':'#527d65')}}ctx.restore()}
  function drawScenery(){
    // roadside shrubs, trees, small houses spaced in depth
    for(let i=0;i<28;i++){let z=((i/28+((state.distance/170)%1))%1);z=.05+z*.91;const y=project(z),scale=4+z*112, c=centerAt(z),r=roadHalf(z),side=i%2?1:-1;const x=c+side*(r*(1.32+(i%3)*.22));drawTree(x,y,scale*(i%4===0?1.5:1),i%3===0?1:0);
      if(i%7===0&&z>.25){const hx=x+side*scale*1.1,hy=y;ctx.fillStyle='#e7d9bb';ctx.fillRect(hx-scale*.38,hy-scale*.48,scale*.76,scale*.5);pathPoly([[hx-scale*.47,hy-scale*.48],[hx,hy-scale*.79],[hx+scale*.47,hy-scale*.48]],'#9a6551');ctx.fillStyle='#72928a';ctx.fillRect(hx-scale*.23,hy-scale*.35,scale*.13,scale*.15);ctx.fillRect(hx+scale*.1,hy-scale*.35,scale*.13,scale*.15)}
    }
    // sakura tree in near roadside occasionally
    const sak=((state.distance/600)%1);if(sak>.05&&sak<.78){let z=.24+sak*.7;drawTree(centerAt(z)-roadHalf(z)*1.5,project(z),8+z*85,0)}
  }
  function drawCar(){const x=W*.5+state.offset*W*.27,y=H*.83;const scale=Math.min(W/900,1.2);ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const color=cars[state.car].color;
    // cast shadow and rear silhouette
    ellipse(0,31,104,19,'#101c203b');ctx.fillStyle='#12191d';ctx.beginPath();ctx.roundRect(-96,-12,22,54,7);ctx.roundRect(74,-12,22,54,7);ctx.fill();
    const body=ctx.createLinearGradient(0,-35,0,48);body.addColorStop(0,'#f1a08a');body.addColorStop(.15,color);body.addColorStop(.66,color);body.addColorStop(1,'#722f34');ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(-92,9);ctx.quadraticCurveTo(-88,-28,-57,-34);ctx.lineTo(-34,-63);ctx.quadraticCurveTo(0,-78,34,-63);ctx.lineTo(59,-34);ctx.quadraticCurveTo(88,-29,93,9);ctx.lineTo(83,38);ctx.quadraticCurveTo(0,51,-84,38);ctx.closePath();ctx.fill();
    // back glass
    ctx.fillStyle='#243b43';ctx.beginPath();ctx.moveTo(-50,-34);ctx.lineTo(-29,-57);ctx.quadraticCurveTo(0,-68,29,-57);ctx.lineTo(51,-34);ctx.quadraticCurveTo(0,-28,-50,-34);ctx.fill();ctx.strokeStyle='#ffffff48';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-24,-56);ctx.lineTo(-13,-34);ctx.moveTo(20,-58);ctx.lineTo(13,-34);ctx.stroke();
    // spoiler and trunk details
    ctx.fillStyle='#8c3736';ctx.fillRect(-63,-20,126,5);ctx.strokeStyle='#f39c84';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-72,1);ctx.quadraticCurveTo(0,10,72,1);ctx.stroke();
    // tail lights
    ctx.fillStyle='#ff5447';ctx.shadowColor='#ff473d';ctx.shadowBlur=9;ctx.beginPath();ctx.roundRect(-82,-3,25,9,3);ctx.roundRect(57,-3,25,9,3);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#ffe5cf';ctx.fillRect(-78,0,13,3);ctx.fillRect(65,0,13,3);
    ctx.fillStyle='#24282a';ctx.beginPath();ctx.roundRect(-64,23,128,12,4);ctx.fill();ctx.fillStyle='#d9d4c6';ctx.fillRect(-13,26,26,5);ctx.fillStyle='#222a2c';ctx.fillRect(-6,27,12,3);ctx.fillStyle='#11191d';ctx.beginPath();ctx.roundRect(-79,37,24,7,3);ctx.roundRect(55,37,24,7,3);ctx.fill();
    // reflections
    ctx.strokeStyle='#ffc1a377';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-84,14);ctx.quadraticCurveTo(-70,24,-58,22);ctx.moveTo(84,14);ctx.quadraticCurveTo(70,24,58,22);ctx.stroke();ctx.restore();
  }
  function drawMap(){const w=mapCanvas.width,h=mapCanvas.height;mctx.clearRect(0,0,w,h);mctx.fillStyle='#31514c';mctx.fillRect(0,0,w,h);mctx.fillStyle='#477c80';mctx.beginPath();mctx.moveTo(w*.68,0);mctx.lineTo(w,h*.04);mctx.lineTo(w,h);mctx.lineTo(w*.57,h*.88);mctx.closePath();mctx.fill();mctx.strokeStyle='#f4ddaf';mctx.lineWidth=8;mctx.lineCap='round';mctx.beginPath();mctx.moveTo(w*.2,h*.85);mctx.bezierCurveTo(w*.55,h*.71,w*.21,h*.48,w*.52,h*.38);mctx.bezierCurveTo(w*.77,h*.3,w*.44,h*.19,w*.55,h*.04);mctx.stroke();mctx.strokeStyle='#fff4d4';mctx.lineWidth=3;mctx.stroke();mctx.fillStyle='#e8836c';mctx.beginPath();mctx.arc(w*(.3+Math.sin(state.distance/1200)*.17),h*.62,5,0,Math.PI*2);mctx.fill();}
  function render(){if(!W||!H)return;ctx.clearRect(0,0,W,H);drawBackground();drawRoad();drawScenery();drawCar();drawMap()}
  function updateUI(){const kmh=Math.round(state.speed);$('speed').textContent=String(kmh).padStart(3,'0');$('speedMeter').style.height=`${clamp(kmh/cars[state.car].top*100,0,100)}%`;const stop=stops[state.waypoint],target=stop.km*1000,pct=Math.floor(clamp(state.waypointProgress/target*100,0,100));$('objectiveProgress').style.width=`${pct}%`;$('objectiveText').textContent=state.waypointProgress>=target?`${stop.name} reached · choose another stop`:`${stop.name} · ${(Math.max(0,target-state.waypointProgress)/1000).toFixed(1)} km`;$('money').textContent=state.money.toLocaleString('en-US');const journey=document.querySelector('.journey-card');if(journey){journey.querySelector('b').textContent=stop.name;journey.querySelector('small').textContent=state.waypointProgress>=target?'Arrived · choose a new destination':`${(Math.max(0,target-state.waypointProgress)/1000).toFixed(1)} km along the coast`}}
  function loop(now){const dt=Math.min((now-state.last)/1000,.05);state.last=now;
    const gas=state.keys.ArrowUp||state.keys.KeyW||state.control.gas, brake=state.keys.ArrowDown||state.keys.KeyS||state.control.brake, left=state.keys.ArrowLeft||state.keys.KeyA||state.control.left, right=state.keys.ArrowRight||state.keys.KeyD||state.control.right, hand=state.keys.Space;
    if(!state.paused&&!state.crashed&&!overlay.classList.contains('show')&&!$('phoneOverlay').classList.contains('show')){if(gas)state.speed+=46*dt;else state.speed-= (brake?95:13)*dt;if(hand)state.speed-=70*dt;state.speed=clamp(state.speed,0,cars[state.car].top);const steer=(right?1:0)-(left?1:0);state.steer+=(steer-state.steer)*Math.min(1,dt*7);state.offset+=state.steer*dt*(.24+state.speed/160);if(!steer)state.offset*=Math.pow(.985,dt*60);state.offset-=Math.sin(state.distance/720)*dt*.012;const traveled=state.speed*dt*.36;state.distance+=traveled;state.waypointProgress+=traveled;
      if(Math.abs(state.offset)>1.08&&state.speed>50){state.crashed=true;state.speed=0;$('crashOverlay').classList.add('show');$('driveHint').style.opacity='.2'}
      const stop=stops[state.waypoint];if(state.waypointProgress>=stop.km*1000&&state.waypointProgress-traveled<stop.km*1000){state.money+=650;showToast(`${stop.name} reached · +¥650`);message('We made it! The view is even better in person ♡');saveGame()}
      if(state.distance>0&&Math.floor(state.distance/900)>Math.floor((state.distance-traveled)/900)){state.money+=250;showToast('Scenic stretch explored · +¥250');saveGame()}
    } else if(state.crashed) state.speed=Math.max(0,state.speed-100*dt);
    updateUI();render();if(now-state.saveAt>5000){saveGame();state.saveAt=now}requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop);
  addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();state.keys[e.code]=true;if(e.code==='KeyC'&&!e.repeat)openCall();if(e.code==='Escape'){closePanels()}});addEventListener('keyup',e=>state.keys[e.code]=false);addEventListener('blur',()=>{state.keys={};state.control={}});
  document.querySelectorAll('.touch-controls button').forEach(b=>{const key=b.dataset.control;const down=e=>{e.preventDefault();state.control[key]=true},up=e=>{e.preventDefault();state.control[key]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up)});
  function setCar(i,notify=true){state.car=i;const c=cars[i];$('carName').innerHTML=`${c.name} <span>${c.model}</span>`;$('carPower').innerHTML=`${c.hp} <small>HP</small>`;$('carTop').innerHTML=`${c.top} <small>KM/H</small>`;$('carDrive').textContent=c.drive;document.querySelector('.car-body').style.background=`linear-gradient(180deg,${c.color},${c.color} 45%,#642c32)`;if(notify)showToast(`${c.name} is ready for the road`);saveGame()}
  setCar(state.car,false);document.querySelector('.driver-avatar span').textContent=['悠','桜','山','夜'][state.outfit];
  const overlay=$('panelOverlay');let panelType='garage';
  function openPanel(type){panelType=type;const choices=$('choices');choices.innerHTML='';overlay.classList.add('show');let list,title,kicker,desc;
    if(type==='garage'){list=cars;title='Choose your ride';kicker='THE LOCAL GARAGE';desc='Made for the long way around.'}
    else if(type==='clothes'){list=outfits;title='A fresh look';kicker='KOMOREBI BOUTIQUE';desc='Pick something that feels like you.'}
    else if(type==='food'){list=foods;title='A taste of Izu';kicker='UMI NO EKI · SEAFOOD MARKET';desc='A little local flavor for the drive.'}
    else {title='Your coastal map';kicker='SHIZUOKA · ROUTE 135';desc='Pick a destination and follow the coast.';list=stops}
    $('panelTitle').textContent=title;$('panelKicker').textContent=kicker;$('panelDescription').textContent=desc;state.selected=type==='garage'?state.car:type==='clothes'?state.outfit:type==='map'?state.waypoint:0;
    const owned=(i)=>type==='garage'?state.ownedCars.includes(i):state.ownedOutfits.includes(i);
    const noteFor=(i)=>{const item=list[i];if(type==='map')return `${item.km.toFixed(1)} km · set this as your next waypoint`;if(type==='garage'||type==='clothes')return owned(i)?(i===(type==='garage'?state.car:state.outfit)?'Currently equipped · owned':'Owned · ready to use'):`${item.price.toLocaleString()} yen · ${state.money>=item.price?'ready to purchase':'earn more yen to unlock'}`;return `${item.price.toLocaleString()} yen · a little local treat`};
    const refreshAction=()=>{$('panelNote').textContent=noteFor(state.selected);const item=list[state.selected];$('panelAction').textContent=type==='map'?'Set as waypoint →':type==='food'?'Order this · ¥'+item.price.toLocaleString()+' →':type==='clothes'?(owned(state.selected)?'Wear this outfit →':'Buy & wear · ¥'+item.price.toLocaleString()+' →'):(owned(state.selected)?'Drive this car →':'Buy this car · ¥'+item.price.toLocaleString()+' →')};
    list.forEach((item,i)=>{const b=document.createElement('button');b.className='choice'+(i===state.selected?' selected':'');const tag=type==='map'?'WAYPOINT':type==='food'?`¥${item.price.toLocaleString()}`:owned(i)?'OWNED':`¥${item.price.toLocaleString()}`;b.innerHTML=`<span class="choice-icon">${item.icon}</span><b>${item.name}</b><small>${item.model||item.detail}</small><span class="price">${tag}</span>`;b.onclick=()=>{state.selected=i;document.querySelectorAll('.choice').forEach((el,j)=>el.classList.toggle('selected',j===i));refreshAction()};choices.appendChild(b)});
    refreshAction();$('panelAction').onclick=()=>{
      const i=state.selected,it=list[i];if(!it)return;
      if(type==='map'){state.waypoint=i;state.waypointProgress=0;updateUI();saveGame();showToast(`${it.name} set as your waypoint`)}
      else if(type==='garage'||type==='clothes'){const ownedItems=type==='garage'?state.ownedCars:state.ownedOutfits;if(!ownedItems.includes(i)){if(it.price>state.money){showToast('Not enough yen yet · explore the coast for bonuses');return}state.money-=it.price;ownedItems.push(i)}if(type==='garage')setCar(i);else{state.outfit=i;document.querySelector('.driver-avatar span').textContent=['悠','桜','山','夜'][i];saveGame();showToast(`${it.name} — looking good!`)}updateUI()}
      else{if(state.money<it.price){showToast('Not enough yen for this treat yet');return}state.money-=it.price;updateUI();saveGame();showToast(`${it.name} — Mika will love this!`);message('I saved you a seat by the window ♡')}
      overlay.classList.remove('show')};
  }
  function closePanels(){overlay.classList.remove('show');$('phoneOverlay').classList.remove('show')}
  $('garageBtn').onclick=()=>openPanel('garage');$('clothingBtn').onclick=()=>openPanel('clothes');$('foodBtn').onclick=()=>openPanel('food');$('mapBtn').onclick=()=>openPanel('map');$('closePanel').onclick=closePanels;overlay.addEventListener('click',e=>{if(e.target===overlay)closePanels()});$('settingsBtn').onclick=()=>{state.paused=!state.paused;showToast(state.paused?'Drive paused · click ⚙ to resume':'Back on the road');$('settingsBtn').style.color=state.paused?'#df8069':''};$('recoverBtn').onclick=()=>{state.crashed=false;state.offset=0;state.speed=0;$('crashOverlay').classList.remove('show');$('driveHint').style.opacity='1';showToast('Easy does it. Enjoy the coast!')};
  function openCall(){$('phoneOverlay').classList.add('show')}$('phoneBtn').onclick=openCall;$('closeCall').onclick=()=>$('phoneOverlay').classList.remove('show');$('declineCall').onclick=()=>{$('phoneOverlay').classList.remove('show');showToast('You can call Mika back anytime · press C')};$('answerCall').onclick=()=>{$('phoneOverlay').classList.remove('show');message('Come get me when you can? I’ll be at the beach café! ♡');showToast('Mika: I’m by the little beach café!')};
  function message(text){$('messageText').textContent=text;$('messagePop').classList.add('show');$('phonePreview').textContent=text;setTimeout(()=>$('messagePop').classList.remove('show'),4500)}$('dismissMessage').onclick=()=>$('messagePop').classList.remove('show');$('soundBtn').onclick=()=>{state.sound=!state.sound;$('soundBtn').textContent=state.sound?'♪ SOUND ON':'♪ SOUND OFF';showToast(state.sound?'Coastal ambience on':'Sound muted')};$('profileBtn').onclick=()=>showToast('Yuki Sato · Level 04 · 2,840 road points');
  // Friendly co-driver checks in after the first few seconds.
  setTimeout(()=>{if(!state.paused){message('Hey! The sea looks incredible today... ♡')}},5000);
})();
