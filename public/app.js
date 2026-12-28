'use strict';
const $=s=>document.querySelector(s), main=$('main'),modal=$('#modal');
const phone=$('meta[name="phone"]')?.content;
const web=window.SalemWeb;
const icons={
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  wifi:'M2 8a16 16 0 0 1 20 0 M5 12a11 11 0 0 1 14 0 M8.5 15.8a5.5 5.5 0 0 1 7 0 M12 19h.01',
  dice:'M4 5l12-3q2-.5 2.5 1.5L22 16q.5 2-1.5 2.5L8 22q-2 .5-2.5-1.5L2 8q-.5-2 2-3ZM7 8.8l.2.7m7-2.7.2.7m-5 8.7.2.7m7-2.7.2.7M12 11.5l.2.7',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
  group:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20a8 6 0 0 1 16 0M17 5q6 3 0 6m2 4q3 1 3 5',
  time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  plus:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 7v10M7 12h10',
  enter:'M11 4h9v16h-9M3 12h12m-5-5 5 5-5 5',
  close:'M5 5l14 14M5 19 19 5',
  sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9h4l6-5v16l-6-5H3zM16 9l6 6m-6 0 6-6',
  mask:'M2 5q10 4 20 0v6q0 4-6 6l-4-2-4 2q-6-2-6-6zM6 10l3 1m6 0 3-1',
  copy:'M9 8h11v13H9zM5 16H3V3h11v2',
  bot:'M3 9q0-2 2-2h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2zM12 7V3h-2M8 12v2m8-2v2',
  eye:'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  cards:'M9 6h11v15H9zM6 18l-3-14 10-2 .4 1',
  sand:'M5 3h14M5 21h14M7 3q-1 6 5 9-6 3-5 9m10-18q1 6-5 9 6 3 5 9',
  full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
};
const icon=n=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[n]}"/></svg>`;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(action,label,cls='',disabled=false)=>`<button type="button" class="${cls}" data-do="${action}" ${disabled?'disabled':''}>${label}</button>`;
const art=n=>`<i class="art" style="--x:${(n%4)*100/3}%;--y:${Math.floor(n/4)*100/3}%"></i>`;
const sheet=(body,cls='')=>`<section class="sheet ${cls}"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>${body}</section>`;
const randomName=()=>pick(['松林','金色','月下','薄雾','花园','夜行','南瓜','橡木','午夜','困困'])+pick(['乌鸦','小猫','猎人','旅人','月桂','药师','诗人','铃铛','狐狸','水手']);
function pick(a){return a[Math.floor(Math.random()*a.length)]}
let name=localStorage.nameTown||randomName();
let code=new URL(location.href).searchParams.get('room')||'';
let session=web?web.resume:JSON.parse(sessionStorage.seat||'null');
if(code&&session?.code!==code) session=null;
let st=null,net=null,ip,connected=false,polling=false,busy=false,sound=localStorage.soundTown!=='0';
const hotspotIP='172.20.10.1';
let manualIP=false;
let selected=null,chosenTarget=null,hide=false,order,swap=null,exchangeSlot=null,deadAt=0,draft='',toastTimer,ctx;
const variants={
  mix:['混洗传染','将所有人选走的暗牌洗混，再各发一张。'],
  silent:['隐瞒阵营','出局时翻开身份牌，但不公告是否曾是女巫。'],
  extra:['增加女巫','4～5 人用 2 张女巫牌，6～12 人用 3 张。'],
  two:['二选一翻牌','被选者还剩 4～5 张暗牌时，指定两张，由被选者决定翻哪张。']
};
function variantNames(){
  return Object.keys(variants).filter(key=>st?.variants?.[key]).map(key=>variants[key][0]);
}
const me=()=>person(st.me), person=id=>st.players.find(t=>t.id===id);
const host=()=>st.me===st.host;
const nickname=id=>esc(person(id)?.name||'');
function toast(msg) {
  if(modal.open){
    let status=modal.querySelector('[role=status]');
    if(!status) {
      status=document.createElement('p');
      status.setAttribute('role','status');
      status.style.color='#ffbe95';
      modal.querySelector('.inside').append(status);
    }
    status.textContent=msg;
    return;
  }
  const t=$('#toast');
  t.textContent=msg;t.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3200);
}
function soundFx(freq=520) {
  if(!sound) return;
  try {
    ctx??=new AudioContext();
    const osc=ctx.createOscillator(),vol=ctx.createGain();
    osc.frequency.value=freq;
    vol.gain.value=.035;
    vol.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.23);
    osc.connect(vol).connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.24);
  }catch{}
}
async function api(payload) {
  if(web)return web.api(payload);
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout?.(6000)});
  if(!r.ok) throw Error();
  const data=await r.json();
  if(!connected) {connected=true;bar()}
  return data;
}
function bar() {
  const status=web?.status();
  const online=status&&!['连接中','等待房主'].includes(status);
  const label=web?status:connected?(st?'':'局域网已连接'):'连接中';
  $('#bar').innerHTML=`<div class="network">${st?'<b>女巫镇</b> <span>·</span> '+st.code:icon(web?.onlyLocal?'cards':'wifi')}<i class="dot ${(web?online:connected)?'':'off'}"></i>${st&&online&&!web?.solo?'':label}</div>
  <div class="tools">${btn('rules',icon('book')+'<span>游戏规则</span>','guide')}${btn('sound',icon(sound?'sound':'mute')+'<span class="sr">音效</span>','circle')}${st?btn('exit',icon('enter')+'<span class="sr">离开</span>','circle'):btn('full',icon('full')+'<span class="sr">全屏</span>','circle')}</div>`;
}
function clearRoom() {
  session=st=null;if(!web)sessionStorage.removeItem('seat');
  cleanURL();
  code='';modal.close();render();
}
function cleanURL(){
  if(location.protocol!=='file:')history.replaceState(null,'',location.pathname);
}
async function request(type,params={}) {
  if(type==='poll'?(busy||polling):busy) return;
  if(type==='poll') polling=true;else busy=true;
  const old=session;
  const opening=web&&['join','create','solo'].includes(type);
  const submit=opening&&$('[data-do="'+type+'"]');
  if(submit){submit.disabled=true;submit.textContent=type==='solo'?'正在准备…':'正在连接 '+web.lines[web.route][0]+'…'}
  try {
    const data=await api({...session,type,serial:st?.serial,rev:st?.rev,...params});
    if(type==='poll'&&old!==session) return;
    if(data.left||(data.expired&&session)) clearRoom();
    if(data.error) {toast(data.error);return}
    if(!data.state||st&&data.state.rev<st.rev) return;
    const s=data.state;
    if(data.token) {
      session={code:s.code,token:data.token};if(!web)sessionStorage.seat=JSON.stringify(session);
      if(['create','join','solo'].includes(type)) {localStorage.nameTown=name;modal.close();cleanURL()}
    }
    if(st?.serial!==s.serial||st?.phase!==s.phase) {
      selected=chosenTarget=order=swap=exchangeSlot=null;
      if(s.phase==='lobby') hide=false;
      if(st&&s.actions?.length) soundFx(860);
      if(st?.phase==='lobby'||s.phase==='lobby') modal.close();
    }
    if(!s.actions?.length) selected=null;
    st=s;deadAt=s.seconds===null?0:Date.now()+s.seconds*1000;
    if(type==='say') draft='';
    render();
  }catch(e){
    if(!(e instanceof TypeError||e.name==='TimeoutError')) console.error(e);
    connected=false;bar();
    if(type!=='poll') toast(web?e.message:phone?'无法连接，请确认开房手机保持游戏界面，所有人连接同一 Wi-Fi。':'无法连接牌桌，请检查网络后重试');
  }finally {
    if(submit?.isConnected){
      submit.disabled=false;
      submit.innerHTML=type==='join'?'进入房间':type==='create'?icon('plus')+'创建房间':icon('bot')+'本机试玩';
    }
    if(type==='poll') polling=false;else busy=false;
  }
}
const flourish=`<svg viewBox="0 0 270 50" class="crown" aria-hidden="true">
  <g fill="#f8d696"><path d="M141 4a19 19 0 1 0 12 27A16 16 0 0 1 141 4"/><path d="M148 5l2 9 7 2-7 2-2 8-2-8-7-2 7-2zM164 1l1 4 4 1-4 1-1 5-1-5-4-1 4-1z"/></g>
  <g id="wing" fill="none" stroke="#e5c58b"><path d="M5 32Q45 31 76 23C108 14 107 38 92 35 78 32 92 19 100 28M69 25Q93 17 111 33"/><path d="M42 27Q56 16 68 24Q56 25 42 27M67 29Q72 36 84 31Q77 27 67 29M69 21Q78 22 84 15Q74 14 69 21" fill="#dfbe85"/><path d="M23 31l6-3 6 2-6 3z"/></g>
  <use href="#wing" transform="translate(270 0) scale(-1 1)"/></svg>`;
function webOptions(){
  if(web.onlyLocal)return btn('solo',icon('bot')+'开始本机游戏','hero gold')+'<p class="phoneHint">本机离线 · 与电脑玩家同桌</p>';
  return btn('create',icon('plus')+'创建房间','hero gold')+
    btn('joinOpen',icon('enter')+'加入房间','hero navy')+
    `<div class="webActions">${btn('solo',icon('bot')+'本机试玩','plain')}${btn('downloads',icon('download')+'下载本地版','plain')}</div>`;
}
function downloads(){
  openModal('下载本地版',`<p>有网时，大家用 Safari 打开当前网页即可联机。没有互联网时，选一种本地玩法。</p>
    <a href="downloads/salem.zip?v=1.5.1" download class="download">${icon('download')} iPhone 局域网版</a>
    <p class="small">仅房主需要安装 <a href="https://apps.apple.com/cn/app/a-shell-mini/id1543537943" target="_blank" rel="noopener noreferrer">a-Shell mini</a>。在「文件」中解压，移动 salem.py 到「我的 iPhone → a-Shell mini」。打开应用，粘贴运行下面这行命令。</p>
    <code class="launch">python3 ~/Documents/salem.py</code>
    <p class="small">允许访问本地网络，保持开房页面在前台，其他人连同一 Wi-Fi 后扫码加入。若开房手机同时开个人热点，让朋友先连上热点，再在房间点「本机开热点」。</p>
    <a class="download" download href="downloads/salem-lan.zip">${icon('download')} 电脑局域网版</a>
    <p class="small">电脑安装 Node.js 18 或更新版本，解压后运行 start.bat 或 start.command。手机连同一 Wi-Fi 扫码即可玩。</p>
    <a class="download" download href="downloads/salem-offline.zip">${icon('download')} 单机版 HTML 压缩包</a>
    <p class="small">解压后在电脑浏览器打开 salem.html，可离线与电脑玩家对局。也可<a href="downloads/salem.html">直接打开单机版</a>。</p>`);
}
function connectionSettings(){
  openModal('连接设置',`<p>所有人选同一条线路，扫码时自动匹配。开房和加入房间需要互联网。</p>
    ${web.lines.map(([label],i)=>btn('route:'+i,(i===web.route?'✓ ':'')+label,'block '+(i===web.route?'gold':'outline'))).join('')}
    <p class="small">由房主的浏览器主持游戏。公共 MQTT 服务转发加密消息。房号和连接信息可能公开，建议扫码入房，只与认识的玩家同桌。</p>`);
}
function home() {
  main.innerHTML=`<div class="entrance">
  <div class="brand">${flourish}<h1>女巫镇</h1><div class="subtitle"><i></i> SALEM 1692 <i></i></div></div>
  ${sheet(`<label for="name">玩家昵称</label><div class="inputbox">${art(15)}<input id="name" maxlength="10" autocapitalize="off" autocomplete="off" value="${esc(name)}" placeholder="输入你的昵称">${btn('random',icon('dice')+'<span class="sr">随机昵称</span>','plain')}</div>
  ${web?webOptions():`${phone==='guest'?'':btn('create',icon('plus')+'创建房间','hero gold')}
  ${phone==='host'?'<p class="phoneHint">这台 iPhone 同时运行牌桌。<br>请保持此页面打开，勿刷新或锁屏。</p>':btn('joinOpen',icon('enter')+'加入房间',phone?'hero gold':'hero navy')}`}`,web?'login webLogin':'login')}
  ${web&&!web.onlyLocal?btn('lines',icon('wifi')+'联机线路 · '+web.lines[web.route][0]+'　⌄','routeSelect'):''}
  <div class="meta"><span>${icon('group')}2–12 人</span><i>✦</i><span>${icon('time')}20–40 分钟</span><i>✦</i><span>${icon('mask')}身份推理</span></div></div>`;
}
function openModal(title,body,wide=false) {
  modal.className=wide?'wide':'';
  modal.innerHTML=`<div class="modalhead"><h2>${title}</h2>${btn('close',icon('close')+'<span class="sr">关闭</span>','plain')}</div><div class="inside">${body}</div>`;
  modal.showModal();modal.scrollTop=0;
}
function joinOpen(){
  openModal('加入房间',`<label for="joinName">玩家昵称</label><input id="joinName" maxlength="10" value="${esc(name)}" placeholder="输入昵称">
    <label for="code">房间号</label><input id="code" inputmode="numeric" maxlength="4" placeholder="0000" value="${esc(code)}">
    ${btn('join','进入房间','gold block')}<p class="small">${web?'当前线路为 '+web.lines[web.route][0]+'，请和房主保持一致。':'请使用房主分享的局域网地址，并连接同一网络。'}</p>`);
  $('#code').focus();
}
const inviteURL=()=>web?web.invite():`http://${ip}:${net?.port||location.port}/?room=${st.code}`;
async function loadQR() {
  const qr=$('#qr');
  if(!qr||(!web&&!ip))return;
  try{const r=await api({type:'qr',url:inviteURL()});if(r.svg) qr.innerHTML=r.svg}catch{}
}
function webInvite() {
  if(web.solo)return `<div class="practice">${icon('bot')}<h2>本机试玩</h2><p class="small">已加入电脑玩家。<br>可调整人数、选择版本后开局。</p></div>`;
  return `<div class="small">房 间 号</div><strong>${st.code}</strong>
    <div id="qr"></div><h3>扫码加入牌桌</h3>
    <p class="small">线路 ${web.route+1} · ${web.lines[web.route][0]}</p>
    ${btn('copy',icon('copy')+' 复制邀请链接','outline')}
    <p class="small">${host()?'保持网页在前台，开局前核对昵称。':'房主暂离时请等对方回到页面。'}</p>
    ${web.noSave?'<p class="small">当前浏览器无法保存进度，请勿刷新。</p>':''}`;
}
function phoneAddress(){
  const hotspot=ip===hotspotIP;
  return `<div class="addressTools">
    ${btn('hotspot',icon('wifi')+'本机开热点',hotspot?'gold':'outline')}
    ${btn('editIP','手动填 IP','outline')}</div>
    <p class="small">${hotspot?'请朋友在「无线局域网 → 热点旁的 ⓘ」核对「路由器」。若与上方地址不同，点「手动填 IP」修改。':'这台手机也在开个人热点？请朋友先连上热点，再点「本机开热点」。'}</p>
    <p class="phoneHint">请保持此页面打开，勿刷新或锁屏。</p>`;
}
function editIP(){
  const keys=['1','2','3','4','5','6','7','8','9','.','0','删除'];
  openModal('手动填 IP',`<p class="small">本机开热点时，填朋友手机上该热点的「路由器」地址。连接 Wi-Fi 时，填开房手机的「IP 地址」。</p>
    <div class="ipEntry"><input id="phoneIP" type="text" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="15" aria-label="邀请 IP 地址" placeholder="点下方数字填写" value="${ip||''}">
    ${btn('ipKey:clear','清空','plain')}</div>
    <div class="ipPad">${keys.map(k=>btn('ipKey:'+k,k)).join('')}</div>
    ${btn('setIP','更新二维码','gold block')}
    ${btn('autoIP','重新自动识别','plain block')}`);
}
function useIP(address){
  manualIP=true;
  ip=address;
  if(modal.open)modal.close();
  lobby();
}
function lobby() {
  const n=st.players.length;
  const basic=!!st.variants.basic;
  const editionHint=basic?'不发角色牌，无角色技能。保留女巫、警长和村民身份。'
    :n===2||n===3?'每人一张公开角色牌，幽灵模式下技能停用。':'每人一张公开角色牌，标准模式下可使用角色技能。';
  const mode=n<2?'再邀请 1 人或添加电脑':n<4?'幽灵模式 · 自动加入 '+(4-n)+' 名幽灵':'标准模式 · 可选进阶规则';
  const seats=st.players.map((p,i)=>`<div class="seat">
    <span class="avatar">${p.bot?icon('bot'):art([15,11,8,4,0,10,9,3,1,5,7,6][i])}</span>
    <div><b>${esc(p.name)}${p.id===st.me?' · 我':''}</b><small>${p.bot?'电脑':!p.online?'离线':p.id===st.host?'房主':'已入座'}</small></div>
    ${host()&&p.id!==st.me?btn('remove:'+p.id,icon('close')+'<span class="sr">移除</span>','plain'):''}</div>`).join('');
  main.innerHTML=sheet(`<div class="invite">
    ${web?webInvite():`<div class="small">房 间 号</div><strong>${st.code}</strong>
    ${ip?`<div id="qr"></div><h3>扫码加入牌桌</h3><p class="small">${phone==='host'&&ip===hotspotIP?'连上这台 iPhone 的热点后扫码':'同一 Wi-Fi 下扫码或打开邀请链接'}</p>
    ${net?.ips.length>1?`<select id="address">${net.ips.map(a=>`<option ${a===ip?'selected':''}>${a}</option>`).join('')}</select>`:''}
    ${btn('copy',icon('copy')+' 复制邀请链接','outline')}<small class="url">${inviteURL()}</small>`:phone==='host'?'<p>请选择邀请地址以生成二维码</p>':'<p>未识别到局域网地址，请检查网络。</p>'}
    ${phone==='host'?phoneAddress():''}`}</div>
    <div class="seating"><div class="split"><h2>等候入座 <small>${n} / 12</small></h2>${host()?btn('bot',icon('bot')+' 添加电脑','outline',n>=12):''}</div>
    <div class="seats">${seats}${n===1?'<div class="empty">等待加入</div>':''}</div>
    <div class="editions" role="group" aria-label="游戏版本" aria-describedby="editionHint">
      <button type="button" data-do="edition:basic" aria-pressed="${basic}" ${host()?'':'disabled'}>${icon('cards')}基础版</button>
      <button type="button" data-do="edition:roles" aria-pressed="${!basic}" ${host()?'':'disabled'}>${icon('mask')}角色版</button>
    </div>
    <p class="small" id="editionHint" aria-live="polite">${editionHint}</p>
    <div class="start"><h3>${mode}</h3>
    ${n>=4?`<div class="variants">${Object.entries(variants).map(([key,[label,tip]])=>`<button type="button" data-do="variant:${key}" aria-pressed="${!!st.variants[key]}" title="${tip}" ${host()?'':'disabled'}>${st.variants[key]?'✓ ':''}${label}</button>`).join('')}</div>`:'<p class="small">幽灵没有行动回合，可以查验其暗牌，警长可自保。</p>'}
    ${host()?btn('start',n===1?'还需 1 人开局':n<4?'开始幽灵模式':'开始游戏','gold block',n<2||st.players.some(p=>!p.online)):'等待房主开始游戏…'}</div>
    <p class="small">2–3 席幽灵模式 · 4–12 席标准模式 · 电脑占用普通席位</p></div>`,'room');
  loadQR();
}
function rules(){
  openModal('游戏规则',`<div class="rules"><h3>女巫镇 · 第 5 次印刷</h3>
  <p><b>${st?.variants?.basic?'基础版 · 本局已选':'基础版'}</b>　房主可在开局前选择。跳过公开角色和技能，直接进入黎明。女巫、警长和村民身份照常发放。</p>
  <p>从未持有女巫牌的玩家属于村民阵营。只要曾经拿到女巫牌就永久加入女巫阵营。标准局翻出所有女巫牌，村民立即赢。活人全是女巫时女巫立即赢。</p>
  <details ${st?.small?'open':''}><summary>2–3 席 · 幽灵模式</summary>
  <p>2 席加入两个幽灵，3 席加入一个。电脑算作普通席位。每个座位 5 张身份、3 张手牌，整局 1 张女巫和 1 张警长。角色技能全部停用。幽灵没有回合，但可以成为目标。</p>
  <p>可以用整个回合查验一张幽灵暗牌。只有你能看见结果，幽灵剩余暗牌立即洗混。牌堆顶弃两张，遇黑牌照常执行。传染时若某人要交牌给幽灵，由他左边下一名非幽灵玩家代选。</p>
  <p>仅幽灵是女巫时，黎明与夜袭目标随机。警长可自保或放弃。自首和避难仍有效。未挡住的夜袭改由目标左边下一名非幽灵玩家选两张身份翻开，仅剩一张就翻一张。</p>
  <p><b>胜负</b>　翻出女巫牌，村民胜。翻出警长牌、任意玩家或幽灵死亡，或所有非幽灵玩家都成为女巫，女巫胜。最后一种情形下，最后转变的玩家单独落败。夜袭同时翻出女巫与警长时，本桌优先判村民胜。</p></details>
  <details ${st?.small?'':'open'}><summary>4–12 席 · 准备与白天</summary>
  <p>每人 3 张手牌。4–7 人每人 5 张身份牌，8–9 人每人 4 张，10–12 人每人 3 张。4–5 人共 1 张女巫，其余人数共 2 张，每局 1 张警长。身份可以重叠。</p>
  ${st?.variants?.basic?'':'<p>角色版每人另有 1 个公开角色，4–7 人时从两个角色中选一。</p>'}
  <p>女巫秘密指定黑猫，可选自己。黑猫持有者先手，按座号递增轮转。每回合二选一，抽两张并结束，或对其他人打出一张以上的牌再结束。不能直接影响自己。</p>
  <p>红牌留在桌上，满 7 点时，最后出牌者选择目标的一张暗牌翻开，随后清空全部红牌，多余指控不累加。${st?.variants?.basic?'':'角色版中部分技能会改变门槛。'}绿牌用完即弃，拘留留到跳过回合。蓝牌持续生效。</p></details>
  <details><summary>传染、黑猫与夜晚</summary>
  <p>黑牌占抽牌次数，立即结算。抽到传染的人先选黑猫持有者一张身份牌翻开。每人再秘密选择左邻（下一位存活玩家）的一张暗牌，同时交换。警长权力随未公开的警长牌转移。</p>
  <p>入夜后女巫选择任一人，包括自己。警长保护一名他人。公布保护对象后，大家有 30 秒选择是否翻一张自己的牌自首。受保护、自首或持有避难者免疫夜袭。夜后从中断处继续，牌堆耗尽才洗弃牌，夜晚置底。</p>
  <p>女巫秘密投票，多数决定，平票随机。女巫仅在开局及入夜确认同伴。系统代主持，其他人看不到夜间选票。</p></details>
  <details><summary>出局、终局与操作</summary>
  <p>标准局中女巫牌翻出、全部身份公开或夜袭成功均会出局。出局者公开身份与阵营，限一次三个字的遗言。情侣连死若同时使双方落败，由触发致命行动者决定谁先死。夜晚由抽到夜晚牌的人决定。仅剩两人移除所有蓝牌、嫁祸和抢劫。</p>
  <p>白天可秘密交换自己两张暗牌的位置。回合过慢可翻沙漏，30 秒后未出牌则抽二，否则结束。掉线 45 秒后由电脑暂代，原标签页恢复连接即可接回。</p></details>
  <details><summary>进阶规则 · 仅限标准局</summary><p>开局前由房主点选，默认关闭。</p>${Object.entries(variants).map(([key,[label,tip]])=>`<p><b>${label}${st?.variants?.[key]?' · 已选':''}</b>　${tip}</p>`).join('')}</details>
  <details><summary>卡牌图鉴 · 59 张</summary>${[0,1,2,3,4,5,6,7,11,8,9,10,15,-1,-2].map(n=>`<div class="gloss">${art(CARDS[n][3])}<p><b>${CARDS[n][0]} × ${CARDS[n][2]}</b><br>${CARDS[n][1]}</p></div>`).join('')}</details>
  ${st?.variants?.basic?'':`<details><summary>角色图鉴 · 15 位</summary>${JOBS.map(j=>`<p><b>${j[0]} · ${j[2]}</b><br>${j[1]}</p>`).join('')}</details>`}</div>`,true);
}
const phases={opening:'确认角色',dawn:'黎明',day:'白天',night:'夜晚',guard:'警长守护',confess:'自首',cat:'黑猫',exchange:'传染',trial:'审判',bonus:'角色能力',salvage:'牧师取牌',inherit:'分配遗物',order:'整理牌堆',over:'终局',inspect:'查验幽灵',wound:'夜袭翻牌',deathOrder:'情侣连死',pickOne:'二选一翻牌'};
function actionText(a) {
  if(a.type==='job'&&st.small) return '确认入座 · '+JOBS[a.job][0]+'（技能停用）';
  if(a.type==='peek') return icon('eye')+' 查验 '+nickname(a.target);
  if(a.type==='first') return nickname(a.target)+' 先出局 · '+a.result+'胜';
  if(a.type==='pair') return a.slots.map(i=>(i+1)+' 号').join(' ＋ ');
  if(a.type==='pass'&&st.phase==='guard') return '不保护';
  if(a.type==='flip'&&st.phase==='pickOne') return (a.slot+1)+' 号 · '+CARDS[me().ids[a.slot]][0];
  if(a.extra!==undefined) return (a.extra+1)+' 号';
  if(a.type==='job') return `<b>${JOBS[a.job][0]} · ${JOBS[a.job][2]}</b><small>${JOBS[a.job][1]}</small>`;
  if(a.type==='flip') return `${a.slot+1} 号${st.phase==='confess'?' · '+CARDS[me().ids[a.slot]][0]:''}`;
  if(a.type==='target') return nickname(a.target)+(a.target===st.me?'（自己）':'');
  if(a.type==='take')return CARDS[a.n][0];
  if(a.type==='play') return nickname(a.target)+(a.to?' → '+nickname(a.to):'')+(a.equip!==undefined?' · '+CARDS[a.equip][0]:'')+(a.remove?' · 移除'+(a.remove===-1?'证据':a.remove+'张指控'):'')+(a.witness?' · 当作目击':'');
  return {pass:st.phase==='confess'?'不自首':'放弃',draw:icon('cards')+' 抽两张',end:'结束回合',clear:'清除自身指控',bonus:'抽 '+a.num+' 张',free:'免翻牌自首',sort:'重排牌堆',salvage:'从弃牌堆取牌',order:'确认顺序并抽牌'}[a.type];
}
function decisions() {
  const p=me(),info=st.info,phase=st.phase;
  const has=st.actions.length>0;
  const actor=nickname(info.actor),target=nickname(info.target);
  if(phase==='over') {
    const won=st.me!==st.loser&&p.witch===(st.winner==='女巫');
    return `<h2>${st.winner}阵营获胜 · ${won?'你赢了':'你落败了'}</h2><p>${esc(st.reason||'')}${st.loser?'（'+nickname(st.loser)+'）':''}</p>${host()?btn('reset','返回房间再来一局','gold'):'等待房主返回房间'}`;
  }
  const live=st.players.filter(t=>t.alive);
  const left=live[(live.indexOf(p)+1)%live.length]||p;
  const messages={
    opening:st.small?'确认公开角色 · 幽灵模式不使用角色技能':'选择公开角色，确认后不可更换',dawn:'将黑猫交给谁？可选择自己',day:has?'轮到你了':actor+' 正在行动',night:'秘密选择夜袭目标，可选择自己或同伴',guard:st.small?'选择保护对象，可自保或放弃':'选择要保护的其他玩家',
    inspect:'秘密查看 '+target+' 的一张暗牌。随后洗混暗牌，弃掉牌顶两张。',wound:'请选择 '+target+' 要翻开的身份牌组合',deathOrder:'两种死亡顺序将产生不同胜方，请决定谁先出局。',pickOne:'请从指定的两张身份牌中选择一张公开。',
    confess:'翻一张身份牌自首可免疫夜袭，翻到女巫或最后一张仍会出局。',
    cat:'请翻开 '+target+' 的一张身份牌',exchange:'从左邻 '+nickname(left.id)+' 取一张暗牌',trial:'审判 '+target+'，请揭开一张身份牌',
    bonus:'是否发动角色能力？',salvage:'选择弃牌加入手牌',inherit:'选择遗物加入手牌',order:'依次点击两张牌交换位置，左上为牌顶'
  };
  let msg=messages[phase],html='';
  if(!p.alive) msg='你已出局 · 旁观中';
  else if(!has&&phase!=='day') msg=({night:'女巫正在秘密行动',guard:'警长正在秘密行动',dawn:'女巫正在安放黑猫',cat:actor+' 正在为 '+target+' 翻牌',trial:actor+' 正在审判 '+target})[phase]||'等待其他玩家完成选择…';
  if(has) {
    const opts=st.actions;
    if(info.split) msg='请指定 '+target+' 的两张暗牌，由对方选一张公开。';
    const button=a=>btn('answer:'+opts.indexOf(a),actionText(a),a.type==='job'?'job':(['draw','end','order','pass'].includes(a.type)?'gold':'outline'));
    if(phase==='order') {
      order??=[...opts[0].deck];
      html+=`<div class="order">${order.map((n,i)=>btn('order:'+i,(i+1)+' '+CARDS[n][0],swap===i?'gold':'outline')).join('')}</div>`;
    }
    if(phase==='exchange'&&opts[0].proxy) {
      if(exchangeSlot===null) {
        msg='第 1 步 · 从左邻 '+nickname(left.id)+' 取哪张暗牌？';
        html=[...new Set(opts.map(a=>a.slot))].map(s=>btn('slot:'+s,(s+1)+' 号')).join('');
      } else {
        msg='第 2 步 · 代 '+nickname(opts[0].ghost)+' 从 '+nickname(opts[0].proxy)+' 选一张暗牌';
        html=opts.filter(a=>a.slot===exchangeSlot).map(button).join('')+btn('slot:back','上一步','plain');
      }
    } else if(phase==='day'&&selected!==null) {
      const playable=opts.filter(a=>a.type==='play'&&a.n===selected);
      msg=CARDS[selected][0]+' · '+CARDS[selected][1];
      if(!playable.length) html='<small>当前没有合适的目标</small>';
      else if(playable[0].to) {
        if(chosenTarget) html='移给 '+playable.filter(a=>a.target===chosenTarget).map(button).join('');
        else html='从谁移出 '+[...new Set(playable.map(a=>a.target))].map(id=>btn('from:'+id,nickname(id))).join('');
      } else html=playable.map(button).join('');
      html+=btn('cancel','取消','plain');
    } else {
      html+=opts.filter(a=>a.type!=='play').map(button).join('');
      if(phase==='day') msg+=st.played?' · 可继续出牌或结束':st.small?' · 抽牌、出牌或查验幽灵':' · 抽牌或点击手牌打出';
    }
  }
  if(p.alive&&phase==='day'&&!st.seconds) html+=btn('timer',icon('sand')+' 沙漏','plain');
  return `<h3>${msg} <span id="clock"></span></h3><div class="buttons">${html}</div>`;
}
function abilityText(p) {
  if(p.job==null) return '';
  if(st.small) return '幽灵模式下所有角色技能均停用。';
  return JOBS[p.job][1]+(p.job===6&&p.alive?' 当前复制 '+JOBS[p.skill][0]+'，'+JOBS[p.skill][1]:'');
}
function showIdentity() {
  const p=me();
  const allies=st.players.filter(t=>t.id!==p.id&&t.alive&&t.witch===true);
  openModal('我的身份',`<h3>${p.witch?'女巫':'村民'}阵营${p.alive?'':' · 已出局'}</h3>
  <p>${st.small?(p.witch?'让警长牌翻开、让任一座位出局，或让所有非幽灵玩家转变。':'找出女巫牌。别翻到警长，也别让任何人或幽灵出局。'):p.witch?'让所有存活者都属于女巫阵营。':'翻出全部女巫牌。'}${allies.length&&p.witch?'已知同伴为 '+allies.map(t=>esc(t.name)).join('、'):''}</p>
  <div class="myids">${p.ids.map((n,i)=>btn('swap:'+i,art(n)+`<b>${CARDS[n][0]}</b><small>${i+1} · ${p.open[i]?'公开':'暗牌'}</small>`,swap===i?'gold':'',st.phase!=='day'||p.open[i])).join('')}</div>
  ${st.phase==='day'?'<p class="small">依次点击两张暗牌，可秘密交换位置。</p>':''}
  ${p.job!=null?`<h3>${JOBS[p.job][0]} · ${JOBS[p.job][2]}</h3><p>${abilityText(p)}</p>`:''}
  ${st.notes.map(t=>'<p class="small">'+esc(t)+'</p>').join('')}`);
}
function game() {
  const p=me(),phase=st.phase;
  const edition=st.variants.basic?'基础版':'角色版';
  const modes=st.small?['幽灵模式','翻女巫牌村民胜，翻警长牌女巫胜']:variantNames();
  const secret=p.witch?'女巫':'村民';
  const ids=()=>p.ids.map((n,i)=>`<span class="chip ${p.open[i]?'revealed':''}">${i+1} ${CARDS[n][0]}</span>`).join('');
  const seats=st.players.map((t,i)=>`<button data-do="player:${i}" class="player ${!t.alive?'dead':st.info.actor===t.id?'active':''}">
  <div class="split"><b>${i+1}. ${esc(t.name)}${t.id===st.me?' (我)':''}</b><small>${t.ghost?'无回合':!t.online?'离线':t.bot?'电脑':''}</small></div>
  <small>${st.variants.basic?'':(t.job==null?'准备中':JOBS[t.job][0])+' · '}手牌 ${t.count} ${!t.alive?' · 出局':''}${(phase==='over'||!t.alive)?' · '+(t.witch===null?'阵营保密':t.witch?'女巫':'村民'):!hide&&t.witch?' · 女巫':''}</small>
  <div class="backs">${t.ids.map((n,j)=>`<span class="${t.open[j]||phase==='over'?'face':''}">${t.open[j]||phase==='over'?CARDS[n][0][0]:j+1}</span>`).join('')} <em>${t.acc}/${t.limit}</em></div>
  <div class="gear">${t.gear.map(n=>'<span>'+CARDS[n][0]+'</span>').join('')}${t.skip?' 拘留×'+t.skip:''}</div></button>`).join('');
  const hand=st.hand.map((n,i)=>`<button class="playing ${n<=2?'red':[8,9,10,15].includes(n)?'blue':'green'} ${selected===n?'picked':''}" data-do="card:${n}" title="${CARDS[n][1]}">${art(CARDS[n][3])}<b>${CARDS[n][0]}</b><small>${n<=2?'指控 +'+[1,3,7][n]:[8,9,10,15].includes(n)?'持续':'行动'}</small></button>`).join('');
  const talk=phase!=='over'&&(p.alive?['day','trial'].includes(phase):!st.last);
  main.innerHTML=`<div class="board">
  <div class="table">
    <div class="split heading"><h2>第 ${st.day} 天 · ${phases[phase]}</h2><span>${icon('cards')} 余 ${st.remaining} 张</span></div>
    <small>${[edition,...modes].join(' · ')}${phone==='host'?' · 开房手机勿刷新或锁屏':''}</small>
    <div class="private"><div>${btn('identity',icon('eye')+(hide?' 身份':' '+secret+'阵营'),'plain')}${!hide?ids():''}</div>${btn('hide',hide?'显示':'隐藏','plain')}</div>
    ${!hide&&st.notes?.length?`<small class="note">${esc(st.notes[0])}</small>`:''}
    <div class="players">${seats}</div>
    ${sheet(decisions(),'decisions')}
    <div class="split"><h3>我的手牌 <small>${st.hand.length}</small></h3><small>点击卡牌查看或使用</small></div>
    <div class="hand">${hand||(phase==='opening'?'<small>所有人确认角色后发放。</small>':'<small>暂无手牌</small>')}</div>
  </div>
  <aside><h3>小镇纪事</h3><div class="history">${st.history.map(e=>`<p class="${e.author?'chat':''}"><small>${e.author?esc(e.author):'第 '+e.d+' 天'}</small> ${esc(e.text)}</p>`).join('')}</div>
  ${talk?`<div class="talk"><input id="say" maxlength="${p.alive?100:3}" value="${esc(draft)}" placeholder="${p.alive?'和大家讨论…':'三字遗言'}">${btn('say','发送')}</div>`:''}</aside></div>`;
  $('.history').scrollTop=1e6;
  tick();
}
function tick(){
  if($('#clock')&&deadAt) $('#clock').textContent=Math.max(0,Math.ceil((deadAt-Date.now())/1000))+' 秒';
}
function render(){
  const typing=document.activeElement?.id==='say',offset=$('.hand')?.scrollLeft;
  bar();
  document.body.className=!st?'home':st.phase==='lobby'?'lobby':'game';
  if(!st) home();
  else if(st.phase==='lobby') lobby();
  else game();
  if(typing) $('#say')?.focus();
  if(offset&&$('.hand')) $('.hand').scrollLeft=offset;
}
async function handle(action){
  const [op,arg]=action.split(':'),i=Number(arg);
  if(op!=='sound') soundFx();
  switch(op) {
    case 'random':$('#name').value=name=randomName();return;
    case 'rules':return rules();
    case 'sound':sound=!sound;localStorage.soundTown=sound?'1':'0';soundFx();bar();return;
    case 'full':
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
      catch{toast('当前浏览器不支持全屏')} return;
    case 'create':return request(op,{name});
    case 'solo':return request(op,{name});
    case 'downloads':return downloads();
    case 'lines':return connectionSettings();
    case 'route':
      if(busy)return;
      web.setRoute(i);modal.close();home();return;
    case 'joinOpen':return joinOpen();
    case 'join':name=$('#joinName').value;code=$('#code').value.trim();if(!/^\d{4}$/.test(code)) return toast('请输入 4 位房间号');return request(op,{name,code});
    case 'close':swap=null;return modal.close();
    case 'bot':case 'start':case 'timer':return request(op);
    case 'edition':return request('variant',{key:'basic',enabled:arg==='basic'});
    case 'hotspot':return useIP(hotspotIP);
    case 'autoIP':manualIP=false;modal.close();return network();
    case 'editIP':return editIP();
    case 'ipKey':{
      const input=$('#phoneIP');
      const prefix=input.dataset.edited?input.value:'';
      input.value=arg==='clear'?'':arg==='删除'?input.value.slice(0,-1):(prefix+arg).slice(0,15);
      input.dataset.edited='1';
      modal.querySelector('[role=status]')?.remove();
      return;
    }
    case 'setIP':{
      const address=$('#phoneIP').value.trim().normalize('NFKC').replaceAll('。','.'),parts=address.split('.');
      if(parts.length!==4||parts.some(v=>!/^\d{1,3}$/.test(v)||Number(v)>255||String(Number(v))!==v)
         ||[0,127].includes(Number(parts[0]))||Number(parts[0])>=224) return toast('请输入有效的局域网 IPv4 地址');
      return useIP(address);
    }
    case 'variant':return request(op,{key:arg,enabled:!st.variants[arg]});
    case 'slot':exchangeSlot=arg==='back'?null:i;return render();
    case 'remove':
      if(person(arg).bot)return request(op,{target:arg});
      return openModal('移除玩家',`<p>确定移除 ${nickname(arg)}？</p>${btn('kick:'+arg,'确认移除','gold block')}`);
    case 'kick':modal.close();return request('remove',{target:arg});
    case 'copy':
      try{await navigator.clipboard.writeText(inviteURL())}catch{
        const input=document.createElement('textarea');input.value=inviteURL();document.body.append(input);input.select();
        const ok=document.execCommand('copy');input.remove();if(!ok)return toast('请长按下方地址复制');
      }return toast('邀请链接已复制');
    case 'exit':
      if(web?.owner)return openModal('关闭房间',`<p>关闭后本局进度会清空。${web.solo?'':'所有玩家将断开连接。'}</p>${btn('leave','确认关闭房间','gold block')}${!['lobby','over'].includes(st.phase)?btn('abort','结束本局并返回房间','outline block'):''}`);
      return openModal('离开房间',`<p>${['lobby','over'].includes(st.phase)?'确认离开当前房间？':'离开后将由电脑永久接替你的座位。'}</p>${btn('leave','离开房间','gold block')}${host()&&!['lobby','over'].includes(st.phase)?btn('abort','结束全桌对局并返回房间','outline block'):''}`);
    case 'abort':return openModal('结束本局',`<p>全体玩家将返回房间，本局进度会丢失。</p>${btn('reset','确认结束本局','gold block')}`);
    case 'leave':case 'reset':return request(op);
    case 'say':return request('say',{text:draft});
    case 'identity':swap=null;return showIdentity();
    case 'hide':hide=!hide;return render();
    case 'swap':
      if(swap===null){swap=i;return showIdentity()}
      await request('swap',{i:swap,j:i});swap=null;if(st&&st.phase==='day')showIdentity();return;
    case 'order':
      if(swap===null)swap=i;
      else {[order[swap],order[i]]=[order[i],order[swap]];swap=null}
      return render();
    case 'player':{
      const t=st.players[i];
      const ability=abilityText(t)+(t.ghost?' 幽灵不行动，可以查验其身份或对其出牌。':'');
      return openModal(esc(t.name),`${st.variants.basic?'':`<h3>${t.job==null?'尚未确认角色':JOBS[t.job][0]+' · '+JOBS[t.job][2]}</h3>`}
      ${ability?`<p>${ability}</p>`:''}
      <p>指控 ${t.acc} / ${t.limit}　拘留 ${t.skip} 次</p><p>${t.ids.map((n,j)=>(j+1)+' · '+(t.open[j]||st.phase==='over'?CARDS[n][0]:'暗牌')).join('　')}</p>${t.gear.map(n=>'<p>'+CARDS[n][0]+' · '+CARDS[n][1]+'</p>').join('')}`);
    }
    case 'card':
      if(st.phase==='day'&&st.actions.length) {
        selected=i;chosenTarget=null;render();$('.decisions').scrollIntoView({block:'nearest'});return;
      }
      return openModal(CARDS[i][0],`<div class="detail">${art(CARDS[i][3])}<p>${CARDS[i][1]}</p></div>`);
    case 'cancel':selected=chosenTarget=null;return render();
    case 'from':chosenTarget=arg;return render();
    case 'answer':return request('answer',{index:i,deck:order||undefined});
  }
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-do]')?.dataset.do;
  if(action)handle(action);
  if(e.target===modal&&e.target.getBoundingClientRect().top>e.clientY)modal.close();
});
document.addEventListener('input',e=>{
  if(e.target.id==='phoneIP')e.target.dataset.edited='1';
  if(e.target.id==='name')name=e.target.value;
  if(e.target.id==='say')draft=e.target.value;
});
document.addEventListener('change',e=>{if(e.target.id==='address'){ip=e.target.value;lobby()}});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing) return;
  const id=e.target.id;
  if(id==='say')handle('say');
  if(id==='phoneIP')handle('setIP');
  if(['code','joinName'].includes(id))handle('join');
});
async function network(){
  if(web)return;
  try{
    net=await api({type:'network'});
    if(!manualIP)ip=phone==='guest'||net.ips.includes(location.hostname)?location.hostname:net.ips[0];
    if(st?.phase==='lobby')lobby();
  }catch{connected=false;bar()}
}
$('#lights').innerHTML=Array.from({length:28},()=>`<i style="left:${Math.random()*100}%;top:${Math.random()*94}%;animation-delay:-${Math.random()*9}s"></i>`).join('');
if(web)window.addEventListener('salemstatus',bar);
render();network();
if(session)request('poll');
else if(code)joinOpen();
setInterval(()=>{if(session)request('poll');else if(!web&&!connected)network()},900);
setInterval(tick,500);
