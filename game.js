(() => {
  const canvas = document.querySelector('#world'), ctx = canvas.getContext('2d');
  const mini = document.querySelector('#minimap'), mctx = mini.getContext('2d');
  const $ = (s) => document.querySelector(s);
  const ui = { speed: $('#speed'), gear: $('#gear'), car: $('#car-name'), sub: $('#car-sub'), location: $('#location'), mission: $('#mission-distance'), fill: $('#progress-fill'), mapSpeed: $('#map-speed'), interaction: $('#interaction'), ititle: $('#interaction-title'), icopy: $('#interaction-copy'), phone: $('#phone-overlay'), shop: $('#shop-overlay'), toast: $('#toast'), cash: $('#cash') };
  const cars = [
    {name:'KIRIN GT-R',sub:'SPORT · 2025',color:'#e34e3d',top:'#f38167',power:1},
    {name:'LAMBORGHINI AVENTADOR',sub:'SUPERCAR · ITALIA',color:'#c9aa36',top:'#f1d35e',power:1.18},
    {name:'BUGATTI CHIRON',sub:'HYPERCAR · FRANCE',color:'#2980b5',top:'#56b4d8',power:1.28},
    {name:'FERRARI 488',sub:'SUPERCAR · ROSSO',color:'#c83c34',top:'#f16a53',power:1.15},
    {name:'BMW M4 COMPETITION',sub:'COUPE · M DIVISION',color:'#93a8ad',top:'#d6e2e5',power:1.04},
    {name:'NISSAN SKYLINE',sub:'CLASSIC · JAPAN',color:'#465eaa',top:'#7188d5',power:.97}
  ];
  const state = {running:false, distance:0, speed:0, lateral:0, steer:0, fuel:86, cash:18400, car:0, outfit:0, damage:0, call:false, route:false, visited:{}, lastCrash:0, toastTimer:0, brake:false, gas:false, left:false, right:false, lastTime:0};
  const routeLength=17200, viewDistance=1800;
  const shops = [
    {id:'konbini',at:820,title:'KONBINI · 7-ELEVEN',type:'food',desc:'A bright little konbini, open all night. Grab a bite or stock up for the road.',items:[['🍙','Onigiri','A classic salmon rice ball',280],['🍜','Cup ramen','Hot miso noodles',420],['🧃','Matcha latte','A little pick-me-up',350],['⛽','Top up fuel','Fill your tank',1200]]},
    {id:'boutique',at:2680,title:'KOMOREBI BOUTIQUE',type:'dress',desc:'Easy layers and little treasures, picked out by a local stylist.',items:[['👕','Shibuya streetwear','A fresh city look',2400],['🧥','Hakone mountain fit','Warm, relaxed and ready to roam',3200],['👗','Evening in Tokyo','A lovely date-night outfit',4800]]},
    {id:'cafe',at:4820,title:'YAMA NO KISSA',type:'cafe',desc:'Coffee, soft music and a view that makes you stay a little longer.',items:[['☕','Pour-over coffee','Single-origin, locally roasted',680],['🍰','Matcha cheesecake','Made fresh this morning',720],['📞','Call Yuki','Let her know you are on your way',0]]},
    {id:'fuel',at:7020,title:'FUJI DRIVE SERVICE',type:'fuel',desc:'A friendly pit stop. Check your car before the coast.',items:[['🔧','Quick repair','Fix your car after a scrape',1800],['⛽','Full tank','You will need it for the coast',1600],['🧽','Wash & shine','Get your car looking fresh',800]]},
    {id:'coastcafe',at:10850,title:'AOI BEACH CAFE',type:'cafe',desc:'Yuki is waiting on the terrace, just above the shore.',items:[['🌸','Meet Yuki','Take a little break together',0],['🥤','Two yuzu sodas','One for you, one for Yuki',980],['🍱','Beachside bento','Fresh lunch for two',1600]]},
    {id:'coastshop',at:13200,title:'SEASIDE MARKET',type:'food',desc:'Local snacks and small gifts from the fishing village.',items:[['🍡','Mitarashi dango','Sweet soy-glazed rice dumplings',520],['🐚','Shell charm','A tiny keepsake for Yuki',1100],['🧃','Cold ramune','The original marble soda',300]]}
  ];
  const traffic=[{at:1250,lane:-.46},{at:1930,lane:.45},{at:3470,lane:.47},{at:4110,lane:-.45},{at:5700,lane:.48},{at:6350,lane:-.42},{at:8170,lane:.44},{at:9320,lane:-.42},{at:11940,lane:.45},{at:14500,lane:-.43}];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function resize(){const dpr=Math.min(window.devicePixelRatio||1,1.7),w=innerWidth,h=innerHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
  window.addEventListener('resize',resize);resize();
  function hash(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
  function currentDistance(){return state.distance%routeLength}
  function region(d=currentDistance()){if(d<3900)return'HAKONE MOUNTAIN PASS';if(d<7400)return'OLD POST TOWN';if(d<9900)return'FUJI FOOTHILLS';if(d<14000)return'SHIZUOKA · PACIFIC COAST';return'IZU PENINSULA';}
  function zone(d=currentDistance()){return d<3900?'mountain':d<7400?'village':d<9900?'fuji':'coast'}
  function curveAt(d){return Math.sin(d/1150)*175+Math.sin(d/390)*31+Math.sin(d/2450)*85}
  function projection(z,w,h){const t=clamp(1-z/viewDistance,0,1), y=h*.36+Math.pow(t,1.5)*h*.72;const bend=curveAt(currentDistance()+z)-curveAt(currentDistance());return{x:w/2+bend*Math.pow(t,.8),y,t}}
  function drawSky(w,h){
    const g=ctx.createLinearGradient(0,0,0,h*.59);g.addColorStop(0,'#8ab9bc');g.addColorStop(.5,'#c2d6cc');g.addColorStop(1,'#f0c7a2');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const sunX=w*.73,sunY=h*.22;const glow=ctx.createRadialGradient(sunX,sunY,2,sunX,sunY,h*.18);glow.addColorStop(0,'rgba(255,231,187,.72)');glow.addColorStop(1,'rgba(255,226,184,0)');ctx.fillStyle=glow;ctx.fillRect(sunX-h*.2,sunY-h*.2,h*.4,h*.4);
    // distant layered Japanese ranges
    const z=zone();const far=ctx.createLinearGradient(0,h*.18,0,h*.43);far.addColorStop(0,'#889f9d');far.addColorStop(1,'#6b8580');ctx.fillStyle=far;ctx.beginPath();ctx.moveTo(0,h*.39);
    for(let x=0;x<=w+20;x+=20){let peak=Math.sin(x*.013)*.04+Math.sin(x*.031)*.022;ctx.lineTo(x,h*(.32+peak));}ctx.lineTo(w,h*.47);ctx.lineTo(0,h*.47);ctx.closePath();ctx.fill();
    if(z==='mountain'||z==='fuji'){
      const cx=w*(.66+Math.sin(currentDistance()/2500)*.035),base=h*.405,peak=h*(z==='fuji'?.18:.26),half=z==='fuji'?w*.125:w*.18;
      ctx.fillStyle='rgba(76,105,104,.64)';ctx.beginPath();ctx.moveTo(cx-half,base);ctx.lineTo(cx,peak);ctx.lineTo(cx+half,base);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(242,237,222,.78)';ctx.beginPath();ctx.moveTo(cx-w*.025,peak+h*.043);ctx.lineTo(cx,peak);ctx.lineTo(cx+w*.028,peak+h*.051);ctx.lineTo(cx+w*.012,peak+h*.042);ctx.lineTo(cx,peak+h*.055);ctx.closePath();ctx.fill();
      ctx.fillStyle='#80968a';ctx.beginPath();ctx.moveTo(0,h*.43);for(let x=0;x<=w+25;x+=25)ctx.lineTo(x,h*(.36+Math.sin(x*.008+currentDistance()/4500)*.045+Math.sin(x*.019)*.018));ctx.lineTo(w,h*.53);ctx.lineTo(0,h*.53);ctx.closePath();ctx.fill();
    } else if(z==='coast'){
      ctx.fillStyle='#85aaa8';ctx.fillRect(0,h*.39,w,h*.13);ctx.fillStyle='rgba(244,222,185,.45)';ctx.fillRect(0,h*.435,w,2);
      for(let i=0;i<35;i++){let x=(i*117+currentDistance()*.025)%w;ctx.fillStyle='rgba(241,239,216,.17)';ctx.fillRect(x,h*.43+(i%5)*6,16+(i%4)*8,1)}
      ctx.fillStyle='#678477';ctx.beginPath();ctx.moveTo(0,h*.43);for(let x=0;x<=w+30;x+=30)ctx.lineTo(x,h*(.39+Math.sin(x*.013+currentDistance()/3000)*.03));ctx.lineTo(w,h*.52);ctx.lineTo(0,h*.52);ctx.closePath();ctx.fill();
    }else{
      ctx.fillStyle='#637e71';ctx.fillRect(0,h*.405,w,h*.13);
      for(let x=0;x<w;x+=46){const y=h*.405+hash(Math.floor(x/46))*h*.07;ctx.fillStyle='#374f47';ctx.beginPath();ctx.arc(x,y,12+hash(x)*12,0,Math.PI*2);ctx.fill();}
    }
    // warm horizon haze
    const haze=ctx.createLinearGradient(0,h*.36,0,h*.55);haze.addColorStop(0,'rgba(255,224,190,0)');haze.addColorStop(.65,'rgba(247,215,177,.27)');haze.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=haze;ctx.fillRect(0,h*.34,w,h*.22);
  }
  function drawRoad(w,h){
    const seg=45, count=Math.ceil(viewDistance/seg);
    for(let i=count-1;i>=0;i--){const z1=i*seg,z2=(i+1)*seg,p1=projection(z1,w,h),p2=projection(z2,w,h);const half1=24+p1.t*w*.43,half2=24+p2.t*w*.43;
      const village=zone(currentDistance()+z1)==='village';ctx.fillStyle=(Math.floor((currentDistance()+z1)/90)%2?'#52705b':'#597963');ctx.beginPath();ctx.moveTo(0,p1.y);ctx.lineTo(w,p1.y);ctx.lineTo(w,p2.y);ctx.lineTo(0,p2.y);ctx.closePath();ctx.fill();
      // shoulders and road surface
      ctx.fillStyle=village?'#bea98e':'#9b9984';ctx.beginPath();ctx.moveTo(p1.x-half1*1.2,p1.y);ctx.lineTo(p1.x+half1*1.2,p1.y);ctx.lineTo(p2.x+half2*1.2,p2.y);ctx.lineTo(p2.x-half2*1.2,p2.y);ctx.closePath();ctx.fill();
      ctx.fillStyle=(Math.floor((currentDistance()+z1)/90)%2?'#343a3c':'#383e40');ctx.beginPath();ctx.moveTo(p1.x-half1,p1.y);ctx.lineTo(p1.x+half1,p1.y);ctx.lineTo(p2.x+half2,p2.y);ctx.lineTo(p2.x-half2,p2.y);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(255,238,198,.8)';ctx.lineWidth=Math.max(.7,p1.t*2.2);ctx.beginPath();ctx.moveTo(p1.x-half1*.94,p1.y);ctx.lineTo(p2.x-half2*.94,p2.y);ctx.moveTo(p1.x+half1*.94,p1.y);ctx.lineTo(p2.x+half2*.94,p2.y);ctx.stroke();
      if(Math.floor((currentDistance()+z1)/28)%2===0){ctx.fillStyle=`rgba(246,235,202,${.28+p1.t*.5})`;const lw=Math.max(1,p1.t*5);ctx.fillRect(p1.x-lw/2,p1.y,lw,Math.max(1,p2.y-p1.y));}
      if(i%4===0){ctx.fillStyle='rgba(255,255,255,.09)';ctx.fillRect(p1.x-half1*.65,p1.y,Math.max(1,half1*.12),Math.max(1,p2.y-p1.y))}
    }
  }
  function polygon(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
  function tree(x,y,s,kind=0){
    if(s<.008)return;const ground=y, trunk=s*.13;
    if(kind===2){ // cherry tree
      ctx.fillStyle='#51483d';ctx.fillRect(x-trunk/2,ground-s*.48,trunk,s*.48);
      for(let i=0;i<6;i++){ctx.fillStyle=['#e6a6a1','#dfa0a0','#f0b7a6'][i%3];ctx.beginPath();ctx.arc(x+(hash(i+x)*.35-.17)*s,ground-s*(.53+hash(i+3)*.18),s*(.19+hash(i+6)*.09),0,Math.PI*2);ctx.fill()}return;
    }
    if(kind===1){ // pine tiers
      ctx.fillStyle='#584d39';ctx.fillRect(x-trunk/2,ground-s*.57,trunk,s*.57);
      for(let i=0;i<4;i++){let yy=ground-s*(.28+i*.14),ww=s*(.52-i*.085);polygon([[x-ww,yy],[x,yy-s*.3],[x+ww,yy]],['#20473e','#285346','#315d4c','#214a3f'][i])}return;
    }
    ctx.fillStyle='#5d5142';ctx.fillRect(x-trunk/2,ground-s*.43,trunk,s*.43);
    const col=kind===3?'#4f6850':'#28503e';for(let i=0;i<3;i++){ctx.fillStyle=kind===3?['#b3a18c','#c5b49d','#9d8d77'][i]:['#315e49','#3a6b50','#467757'][i];ctx.beginPath();ctx.arc(x+(hash(x+i*77)-.5)*s*.32,ground-s*(.42+i*.17),s*(.22-i*.035),0,Math.PI*2);ctx.fill()}
  }
  function house(x,y,s,kind=0){
    if(s<.015)return;const body=kind===1?'#e6d5b6':kind===2?'#f2e8d2':'#cfbfa7', roof=kind===1?'#665c50':'#493f39';const bw=s*.74,bh=s*.53;
    ctx.fillStyle='rgba(15,27,20,.2)';ctx.beginPath();ctx.ellipse(x,y+2,bw*.75,s*.13,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=body;ctx.fillRect(x-bw/2,y-bh,bw,bh);polygon([[x-bw*.61,y-bh],[x,y-s*.94],[x+bw*.61,y-bh]],roof);
    ctx.fillStyle='#66594c';ctx.fillRect(x-s*.07,y-s*.32,s*.14,s*.32);
    ctx.fillStyle='#96b6ae';ctx.fillRect(x-bw*.34,y-bh*.69,s*.15,s*.13);ctx.fillRect(x+bw*.19,y-bh*.69,s*.15,s*.13);
    if(kind===2){ctx.fillStyle='#bf3e36';ctx.fillRect(x-bw*.52,y-s*.18,bw*1.04,s*.13);ctx.fillStyle='white';ctx.font=`${s*.1}px sans-serif`;ctx.textAlign='center';ctx.fillText('KONBINI',x,y-s*.085)}
  }
  function drawSign(x,y,s,text,color='#eee5ce'){
    if(s<.02)return;ctx.fillStyle='#635b4c';ctx.fillRect(x-s*.025,y-s*.48,s*.05,s*.48);ctx.fillStyle=color;ctx.fillRect(x-s*.37,y-s*.54,s*.74,s*.23);ctx.strokeStyle='rgba(52,56,49,.5)';ctx.strokeRect(x-s*.37,y-s*.54,s*.74,s*.23);ctx.fillStyle='#33423a';ctx.textAlign='center';ctx.font=`700 ${Math.max(5,s*.08)}px sans-serif`;ctx.fillText(text,x,y-s*.39);
  }
  function sceneryObject(obj,w,h){const z=obj.z,p=projection(z,w,h),side=obj.side,edge=24+p.t*w*.43;const x=p.x+side*(edge+18+p.t*w*.05);const y=p.y;const s=(.016+p.t*.87)*(obj.scale||1);
    if(obj.kind==='shop'){house(x,y,s,obj.shop.type==='food'?2:1);drawSign(x,y-s*.4,s*.9,obj.shop.type==='dress'?'STYLE':obj.shop.type==='cafe'?'CAFE':obj.shop.type==='fuel'?'SERVICE':'STORE',obj.shop.type==='dress'?'#efd2b7':'#ece6d7');}
    else if(obj.kind==='town')house(x,y,s*.92,obj.variant%3);
    else if(obj.kind==='tree')tree(x,y,s,obj.variant%4);
    else if(obj.kind==='lantern'){ctx.fillStyle='#3f4a41';ctx.fillRect(x-s*.025,y-s*.7,s*.05,s*.7);ctx.fillStyle='#efb87a';ctx.fillRect(x-s*.12,y-s*.77,s*.24,s*.12);ctx.fillStyle='rgba(248,190,116,.25)';ctx.beginPath();ctx.arc(x,y-s*.7,s*.22,0,Math.PI*2);ctx.fill();}
  }
  function buildScenery(){const out=[];for(let z=90;z<viewDistance;z+=82){const abs=Math.floor(currentDistance()+z);const h=hash(Math.floor(abs/82));if(h>.72)continue;const segment=Math.floor(abs/82);const d=(abs%routeLength);let kind='tree',variant=Math.floor(h*14);if(d>3900&&d<7400&&h>.36&&h<.7)kind='town';if(h>.91)kind='lantern';out.push({z,side:hash(segment*7)>0.5?1:-1,kind,variant,scale:.65+hash(segment*13)*.65});}
    shops.forEach(shop=>{let z=shop.at-currentDistance();if(z<0)z+=routeLength;if(z>0&&z<viewDistance)out.push({z,side:shop.id==='cafe'||shop.id==='coastcafe'?1:-1,kind:'shop',shop,scale:1.2})});return out.sort((a,b)=>b.z-a.z)}
  function drawTraffic(w,h){const d=currentDistance();traffic.forEach((t,i)=>{let z=t.at-d;if(z<0)z+=routeLength;if(z<=25||z>viewDistance)return;const p=projection(z,w,h),half=24+p.t*w*.43,x=p.x+t.lane*half*1.1,s=.12+p.t*.92;drawTrafficCar(x,p.y,s,i);});}
  function drawTrafficCar(x,y,s,i){const w=31*s,h=44*s,c=['#d9ded6','#657d8d','#c7a755','#687568'][i%4];ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x,y,w*.8,h*.14,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#242a2c';ctx.fillRect(x-w*.56,y-h*.7,w*.18,h*.56);ctx.fillRect(x+w*.38,y-h*.7,w*.18,h*.56);ctx.fillStyle=c;polygon([[x-w*.48,y-h*.65],[x-w*.39,y-h*.92],[x+w*.39,y-h*.92],[x+w*.48,y-h*.65],[x+w*.53,y-h*.12],[x-w*.53,y-h*.12]],c);polygon([[x-w*.32,y-h*.68],[x-w*.25,y-h*.86],[x+w*.25,y-h*.86],[x+w*.32,y-h*.68]],'#526b70');ctx.fillStyle='#c94338';ctx.fillRect(x-w*.43,y-h*.3,w*.2,h*.09);ctx.fillRect(x+w*.23,y-h*.3,w*.2,h*.09);}
  function drawPlayer(w,h){const car=cars[state.car],s=clamp(w/900,.72,1.2);const x=w/2+state.lateral*w*.22,y=h*.82;const cw=75*s,ch=115*s;ctx.save();ctx.translate(x,y);ctx.rotate(state.steer*.045);if(state.damage>0){ctx.shadowColor='rgba(239,102,71,.6)';ctx.shadowBlur=state.damage*2}
    // soft contact shadow
    ctx.fillStyle='rgba(9,16,17,.34)';ctx.beginPath();ctx.ellipse(0,-2,cw*.75,ch*.17,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#171b1c';ctx.fillRect(-cw*.54,-ch*.62,cw*.16,ch*.46);ctx.fillRect(cw*.38,-ch*.62,cw*.16,ch*.46);
    polygon([[-cw*.48,-ch*.13],[-cw*.5,-ch*.58],[-cw*.39,-ch*.88],[-cw*.26,-ch*.98],[cw*.26,-ch*.98],[cw*.39,-ch*.88],[cw*.5,-ch*.58],[cw*.48,-ch*.13]],car.color,'rgba(255,255,255,.35)');
    polygon([[-cw*.34,-ch*.62],[-cw*.27,-ch*.83],[-cw*.16,-ch*.9],[cw*.16,-ch*.9],[cw*.27,-ch*.83],[cw*.34,-ch*.62]],'#27393d','rgba(225,240,231,.48)');
    ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,-ch*.88);ctx.lineTo(0,-ch*.63);ctx.stroke();
    ctx.fillStyle=car.top;polygon([[-cw*.48,-ch*.55],[0,-ch*.6],[cw*.48,-ch*.55],[cw*.44,-ch*.26],[cw*.37,-ch*.17],[-cw*.37,-ch*.17],[-cw*.44,-ch*.26]],car.top);
    ctx.fillStyle='#ffe3b5';ctx.fillRect(-cw*.39,-ch*.26,cw*.19,ch*.045);ctx.fillRect(cw*.2,-ch*.26,cw*.19,ch*.045);
    ctx.fillStyle=state.brake||state.speed<8?'#ff645b':'#c72f30';ctx.shadowColor='#ff5145';ctx.shadowBlur=state.brake?11:4;ctx.fillRect(-cw*.43,-ch*.5,cw*.19,ch*.085);ctx.fillRect(cw*.24,-ch*.5,cw*.19,ch*.085);ctx.shadowBlur=0;
    ctx.fillStyle='#282d2e';ctx.fillRect(-cw*.33,-ch*.2,cw*.66,ch*.045);ctx.fillStyle='rgba(238,240,223,.85)';ctx.fillRect(-cw*.16,-ch*.195,cw*.32,ch*.025);
    if(state.damage>25){ctx.strokeStyle='rgba(255,238,183,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cw*.26,-ch*.68);ctx.lineTo(cw*.08,-ch*.43);ctx.lineTo(cw*.3,-ch*.34);ctx.stroke()}
    ctx.restore();}
  function drawMini(){const w=mini.width,h=mini.height;mctx.clearRect(0,0,w,h);mctx.fillStyle='rgba(16,29,31,.55)';mctx.fillRect(0,0,w,h);mctx.strokeStyle='rgba(211,232,218,.26)';mctx.lineWidth=9;mctx.beginPath();for(let i=0;i<=70;i++){const x=w*(.17+i/70*.65),y=h*(.82-i/70*.66)+Math.sin(i*.13+currentDistance()/600)*11;i?mctx.lineTo(x,y):mctx.moveTo(x,y)}mctx.stroke();mctx.strokeStyle='#c2eed3';mctx.lineWidth=2;mctx.beginPath();for(let i=0;i<=70;i++){const x=w*(.17+i/70*.65),y=h*(.82-i/70*.66)+Math.sin(i*.13+currentDistance()/600)*11;i?mctx.lineTo(x,y):mctx.moveTo(x,y)}mctx.stroke();mctx.fillStyle='#f2a67a';mctx.beginPath();mctx.arc(w*.5,h*.52,4.5,0,Math.PI*2);mctx.fill();mctx.fillStyle='#d9e6dc';mctx.font='9px sans-serif';mctx.fillText('N',w*.5-3,12);}
  function draw(){const w=innerWidth,h=innerHeight;ctx.clearRect(0,0,w,h);drawSky(w,h);drawRoad(w,h);const scenery=buildScenery();scenery.forEach(o=>sceneryObject(o,w,h));drawTraffic(w,h);drawPlayer(w,h);drawMini();}
  function nearbyShop(){const d=currentDistance();let best=null,dist=Infinity;for(const s of shops){let delta=s.at-d;if(delta>routeLength/2)delta-=routeLength;if(delta<-routeLength/2)delta+=routeLength;const a=Math.abs(delta);if(a<dist){best=s;dist=a}}return dist<165?{shop:best,dist}:null}
  function updateUI(){const sp=Math.round(state.speed);ui.speed.textContent=String(sp).padStart(3,'0');ui.gear.textContent=state.speed<2?'P':state.brake?'R':sp<24?'1':sp<52?'2':sp<92?'3':'4';ui.car.textContent=cars[state.car].name;ui.sub.textContent=cars[state.car].sub;ui.location.textContent=region();ui.mapSpeed.textContent=`${sp} KM/H`;$('#fuel-fill').style.width=`${state.fuel}%`;const left=Math.max(0,12400-currentDistance());ui.mission.textContent=state.route?(left<0?'Yuki is waiting at the coast':`${(Math.max(0,10850-currentDistance())/1000).toFixed(1)} km to Yuki's café`):`${(left/1000).toFixed(1)} km to the coast`;ui.fill.style.width=`${clamp(100-currentDistance()/12400*100,0,100)}%`;
    const near=nearbyShop();if(near){ui.interaction.classList.remove('hidden');ui.ititle.textContent=near.shop.title;ui.icopy.textContent=near.dist<60?'Park nearby · press E to visit':'Roadside stop ahead';}else ui.interaction.classList.add('hidden');ui.cash.textContent=`¥ ${state.cash.toLocaleString('en-US')}`;}
  function toast(message){ui.toast.textContent=message;ui.toast.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>ui.toast.classList.remove('show'),2500)}
  function openShop(shop){if(state.speed>27){toast('Slow down and pull over before visiting.');return}$('#shop-title').textContent=shop.title;$('#shop-desc').textContent=shop.desc;const list=$('#shop-items');list.innerHTML='';shop.items.forEach(([emoji,name,desc,cost])=>{const row=document.createElement('div');row.className='shop-item';row.innerHTML=`<span class="item-emoji">${emoji}</span><div class="item-copy"><b>${name}</b><small>${desc}</small></div><button class="buy">${cost?`¥${cost.toLocaleString()}`:'FREE'}</button>`;row.querySelector('button').onclick=()=>buyItem(shop,name,cost);list.append(row)});ui.shop.classList.remove('hidden')}
  function buyItem(shop,name,cost){if(cost>state.cash){toast('Not quite enough yen for that one.');return}state.cash-=cost;ui.cash.textContent=`¥ ${state.cash.toLocaleString('en-US')}`;
    if(name==='Top up fuel'||name==='Full tank'){state.fuel=100;toast('Tank topped up. Have a lovely drive!')}
    else if(name==='Quick repair'){state.damage=0;toast('All fixed up. Back on the road!')}
    else if(name==='Wash & shine'){state.damage=0;toast('Freshly washed and looking good.')}
    else if(shop.type==='dress'){state.outfit++;toast(`New look unlocked: ${name}. Looking great!`)}
    else if(name==='Call Yuki'){ui.shop.classList.add('hidden');callFriend();return}
    else if(name==='Meet Yuki'){ui.shop.classList.add('hidden');state.route=false;toast('Yuki: I am so glad you made it! The view is perfect.');state.cash+=1200}
    else toast(`${name} added to your bag. Enjoy!`);
    ui.shop.classList.add('hidden');}
  function interact(){const near=nearbyShop();if(!near){toast('Nothing nearby to explore. Follow the road a little farther.');return}if(near.dist>70){toast('Pull in closer to the roadside stop.');return}openShop(near.shop)}
  function callFriend(){ui.phone.classList.add('hidden');state.call=true;toast('Calling Yuki… “I can see the ocean! Save me a seat.”');}
  function togglePhone(){if(!ui.shop.classList.contains('hidden'))return;ui.phone.classList.toggle('hidden')}
  function changeCar(){state.car=(state.car+1)%cars.length;toast(`Now driving: ${cars[state.car].name}`)}
  function crash(){if(performance.now()-state.lastCrash<1800)return;state.lastCrash=performance.now();state.damage=Math.min(100,state.damage+20);state.speed*=.42;state.lateral*=.52;toast(state.damage>70?'Big scrape! Find a service station for repairs.':'Scrape! Watch the traffic and keep to your lane.');}
  function tick(time){const dt=Math.min((time-state.lastTime)/1000||0,.05);state.lastTime=time;
    if(state.running&&ui.phone.classList.contains('hidden')&&ui.shop.classList.contains('hidden')){
      const max=154*cars[state.car].power*(1-state.damage*.0017);if(state.gas||keys.has('w')||keys.has('arrowup'))state.speed=Math.min(max,state.speed+38*dt);else if(state.brake||keys.has('s')||keys.has('arrowdown'))state.speed=Math.max(0,state.speed-88*dt);else state.speed=Math.max(0,state.speed-9*dt);
      state.steer=(state.left||keys.has('a')||keys.has('arrowleft')?-1:0)+(state.right||keys.has('d')||keys.has('arrowright')?1:0);
      state.lateral+=state.steer*dt*(.4+state.speed/100);state.lateral*=Math.pow(.985,dt*60);state.lateral=clamp(state.lateral,-1.35,1.35);
      if(Math.abs(state.lateral)>.9&&state.speed>35){state.speed=Math.max(0,state.speed-34*dt);if(Math.random()<dt*1.7)crash()}
      state.distance+=state.speed*dt*1.25;state.fuel=Math.max(0,state.fuel-dt*state.speed*.00019);if(state.fuel===0)state.speed=Math.max(0,state.speed-30*dt);
      for(const car of traffic){let delta=car.at-currentDistance();if(delta<-routeLength/2)delta+=routeLength;if(delta>routeLength/2)delta-=routeLength;if(Math.abs(delta)<32&&Math.abs(state.lateral-car.lane)<.3&&state.speed>30)crash()}
    }
    draw();updateUI();requestAnimationFrame(tick);
  }
  const keys=new Set();window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);if(k==='q')togglePhone();if(k==='e')interact();if(k==='c')changeCar();if(k==='escape'){ui.phone.classList.add('hidden');ui.shop.classList.add('hidden')}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  $('#phone-button').onclick=togglePhone;$('#start-button').onclick=()=>{$('#start-screen').classList.add('hidden');state.running=true;toast('Take it easy on the curves. The coast is waiting.')};$('#call-yuki').onclick=callFriend;$('#route-btn').onclick=()=>{state.route=true;ui.phone.classList.add('hidden');toast('Route set: Yuki’s beach café · Shizuoka coast')};document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{ui.phone.classList.add('hidden');ui.shop.classList.add('hidden')});
  [['mobile-gas','gas'],['mobile-brake','brake'],['mobile-left','left'],['mobile-right','right']].forEach(([id,key])=>{const b=$('#'+id);const down=e=>{e.preventDefault();state[key]=true},up=e=>{e.preventDefault();state[key]=false};b.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,up))});
  let touchX=null;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchX=e.clientX});canvas.addEventListener('pointermove',e=>{if(touchX!==null&&e.pointerType==='touch'){state.lateral=clamp(state.lateral+(e.clientX-touchX)/innerWidth*1.9,-1.3,1.3);touchX=e.clientX}});canvas.addEventListener('pointerup',()=>touchX=null);
  requestAnimationFrame(tick);
})();
