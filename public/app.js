'use strict';
const $=s=>document.querySelector(s), main=$('main'),modal=$('#modal');
const phone=$('meta[name="phone"]')?.content;
const web=window.SalemWeb;
const savedAlias=localStorage.nameTown;
let automaticName=isRolledName(savedAlias,localStorage.nameTownAuto);
let name=automaticName?randomName():savedAlias;
let code=new URL(location.href).searchParams.get('room')||'';
const lanSeats=web?null:seatMemory('seat',GAME.id+'.lan');
let session=web?web.resume:lanSeats.tab();
if(code&&session?.code!==code)session=null;
if(!web&&code&&!session)session=lanSeats.recent(d=>d.code===code);
if(session&&!web)lanSeats.save(session);
let st=null,net=null,ip,connected=false,polling=false,busy=false,sound=localStorage.soundTown!=='0';
const hotspotIP='172.20.10.1';
let manualIP=false;
let selected=null,chosenTarget=null,hide=false,order,swap=null,exchangeSlot=null,deadAt=0,draft='',toastTimer,ctx;
let witchDraft='';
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
const nickname=id=>esc(seatName(person(id)));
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
  const data=await lanRequest(payload);
  if(!connected) {connected=true;bar()}
  return data;
}
function clearRoom(forget=true) {
  session=st=null;
  witchDraft='';
  lanSeats?.release(forget);
  releaseScreen();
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
  if(submit){submit.disabled=true;submit.textContent=type==='solo'?tr("正在准备…"):`${tr("正在连接")} `+web.lines[web.route][0]+'…'}
  try {
    const data=await api({token:session?.token,code:session?.code,type,serial:st?.serial,rev:st?.rev,...params});
    if(old!==session)return;
    if(data.recoveryCode)return displayCode(params.target,data.recoveryCode);
    if(data.needsCode&&$('#recoveryCode')){
      $('#recoveryField').hidden=false;
      $('#recoveryCode').focus();
    }
    if(type==='poll'&&!data.expired&&!data.error)lanSeats?.touch();
    if(data.left||(data.expired&&session)) clearRoom();
    if(data.error) {toast(tr(data.error));return}
    if(!data.state||st&&data.state.rev<st.rev) return;
    const s=data.state;
    if(!st&&type==='poll')cleanURL();
    if(data.token) {
      if(data.token!==session?.token){
        session={code:s.code,token:data.token,name:name.trim()};
        lanSeats?.save(session);
        keepScreenAwake();
      }
      if(['create','join','solo'].includes(type)) {localStorage.nameTown=name;localStorage.nameTownAuto=automaticName?name:"";modal.close();cleanURL()}
    }
    const samePrompt=st?.serial===s.serial&&st?.phase===s.phase;
    if(!samePrompt) {
      witchDraft='';
      selected=chosenTarget=order=swap=exchangeSlot=null;
      if(s.phase==='lobby') hide=false;
      if(st&&s.actions?.length&&!s.council) soundFx(860);
      if(st?.phase==='lobby'||s.phase==='lobby') modal.close();
    }
    if(!s.actions?.length) selected=null;
    // Keep the iPhone keyboard and composing text intact when an ally votes or types.
    const liveUpdate=samePrompt&&st?.council&&s.council&&$('#witchText')&&
      s.host===st.host&&s.history.length===st.history.length&&
      s.players.every((t,i)=>t.bot===st.players[i].bot&&t.online===st.players[i].online);
    st=s;deadAt=s.seconds===null?0:Date.now()+s.seconds*1000;
    if(type==='say') draft='';
    if(type==='witchChat'&&witchDraft===params.text) {
      witchDraft='';
      if($('#witchText'))$('#witchText').value='';
    }
    if(liveUpdate){bar();refreshCouncil();tick();return}
    render();
  }catch(e){
    if(old!==session)return;
    if(!web&&!(e instanceof TypeError||e.name==='AbortError'))console.error(e);
    connected=false;bar();
    if(type!=='poll') toast(web?tr(e.message):phone?tr("无法连接，请确认开房手机保持游戏界面，所有人连接同一 Wi-Fi。"):tr("无法连接牌桌，请检查网络后重试"));
  }finally {
    if(submit?.isConnected){
      submit.disabled=false;
      submit.innerHTML=type==='join'?tr("进入房间"):type==='create'?icon('plus')+tr("创建房间"):icon('bot')+tr("本机试玩");
    }
    if(type==='poll') polling=false;else busy=false;
  }
}
function openModal(title,body,wide=false) {
  modal.className=wide?'wide':'';
  modal.innerHTML=`<div class="modalhead"><h2>${title}</h2>${btn('close',icon('close')+`<span class="sr">${tr("关闭")}</span>`,'plain')}</div><div class="inside">${body}</div>`;
  modal.showModal();modal.scrollTop=0;
}
function joinOpen(){
  openModal(tr("加入房间"),`<label for="joinName">${tr("玩家昵称")}</label><input id="joinName" maxlength="10" value="${esc(name)}" placeholder="${tr("输入昵称")}">
    <label for="code">${tr("房间号")}</label><input id="code" inputmode="numeric" maxlength="4" placeholder="0000" value="${esc(code)}">
    <div id="recoveryField" hidden><label for="recoveryCode">${bi('房主提供的恢复码','Recovery code from host')}</label>
      <input id="recoveryCode" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="00000000"></div>
    ${btn('join',tr("进入房间"),'gold block')}<p class="small">${web?`${tr("当前线路为")} `+web.lines[web.route][0]+tr("，请和房主保持一致。"):tr("请使用房主分享的局域网地址，并连接同一网络。")}</p>`);
  $('#code').focus();
}
const inviteURL=()=>web?web.invite():`http://${ip}:${net?.port||location.port}/?room=${st.code}`;
async function loadQR() {
  const qr=$('#qr');
  if(!qr||(!web&&!ip))return;
  try{const r=await api({type:'qr',url:inviteURL()});if(!r.svg)throw Error();
    qr.innerHTML=r.svg;
  }catch{qr.textContent=bi('二维码不可用，请复制邀请链接','QR unavailable. Copy the invite link.')}
}
function webInvite() {
  if(web.solo)return `<div class="practice">${icon('bot')}<h2>${tr("本机试玩")}</h2><p class="small">${tr("已加入电脑玩家。")}<br>${tr("可调整人数、选择版本后开局。")}</p></div>`;
  return `<div class="small">${tr("房 间 号")}</div><strong>${st.code}</strong>
    <div id="qr"></div><h3>${tr("扫码加入牌桌")}</h3>
    <p class="small">${tr("线路")} ${web.route+1} · ${web.lines[web.route][0]}</p>
    ${btn('copy',icon('copy')+` ${tr("复制邀请链接")}`,'outline')}
    <p class="small">${host()?tr("保持网页在前台，开局前核对昵称。"):tr("房主暂离时请等对方回到页面。")}</p>
    ${web.noSave?`<p class="small">${tr("当前浏览器无法保存进度，请勿刷新。")}</p>`:''}`;
}
function phoneAddress(){
  const hotspot=ip===hotspotIP;
  return `<div class="addressTools">
    ${btn('hotspot',icon('wifi')+tr("本机开热点"),hotspot?'gold':'outline')}
    ${btn('editIP',tr("手动填 IP"),'outline')}</div>
    <p class="small">${hotspot?tr("请朋友在「无线局域网 → 热点旁的 ⓘ」核对「路由器」。若与上方地址不同，点「手动填 IP」修改。"):tr("这台手机也在开个人热点？请朋友先连上热点，再点「本机开热点」。")}</p>
    <p class="phoneHint">${tr("请保持此页面打开，勿刷新或锁屏。")}</p>`;
}
function editIP(){
  const keys=['1','2','3','4','5','6','7','8','9','.','0','backspace'];
  openModal(tr("手动填 IP"),`<p class="small">${tr("本机开热点时，填朋友手机上该热点的「路由器」地址。连接 Wi-Fi 时，填开房手机的「IP 地址」。")}</p>
    <div class="ipEntry"><input id="phoneIP" type="text" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="15" aria-label="${tr("邀请 IP 地址")}" placeholder="${tr("点下方数字填写")}" value="${ip||''}">
    ${btn('ipKey:clear',tr("清空"),'plain')}</div>
    <div class="ipPad">${keys.map(k=>btn('ipKey:'+k,k==='backspace'?tr("删除"):k)).join('')}</div>
    ${btn('setIP',tr("更新二维码"),'gold block')}
    ${btn('autoIP',tr("重新自动识别"),'plain block')}`);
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
  const editionHint=basic?tr("不发角色牌，无角色技能。保留女巫、警长和村民身份。")
    :n===2||n===3?tr("每人一张公开角色牌，幽灵模式下技能停用。"):tr("每人一张公开角色牌，标准模式下可使用角色技能。");
  const mode=n<2?tr("再邀请 1 人或添加电脑"):n<4?`${tr("幽灵模式 · 自动加入")} `+(4-n)+` ${tr("名幽灵")}`:tr("标准模式 · 可选进阶规则");
  const seats=st.players.map((p,i)=>`<div class="seat">
    <span class="avatar">${p.bot?icon('bot'):art([15,11,8,4,0,10,9,3,1,5,7,6][i])}</span>
    <div><b>${esc(seatName(p))}${p.id===st.me?` ${tr("· 我")}`:''}</b><small>${p.bot?tr("电脑"):!p.online?tr("离线"):p.id===st.host?tr("房主"):tr("已入座")}</small></div>
    ${host()&&p.id!==st.me?btn('remove:'+p.id,icon('close')+`<span class="sr">${tr("移除")}</span>`,'plain'):''}</div>`).join('');
  main.innerHTML=sheet(`<div class="invite">
    ${web?webInvite():`<div class="small">${tr("房 间 号")}</div><strong>${st.code}</strong>
    ${ip?`<div id="qr"></div><h3>${tr("扫码加入牌桌")}</h3><p class="small">${phone==='host'&&ip===hotspotIP?tr("连上这台 iPhone 的热点后扫码"):tr("同一 Wi-Fi 下扫码或打开邀请链接")}</p>
    ${net?.ips.length>1?`<select id="address">${net.ips.map(a=>`<option ${a===ip?'selected':''}>${a}</option>`).join('')}</select>`:''}
    ${btn('copy',icon('copy')+` ${tr("复制邀请链接")}`,'outline')}<small class="url">${inviteURL()}</small>`:phone==='host'?`<p>${tr("请选择邀请地址以生成二维码")}</p>`:`<p>${tr("未识别到局域网地址，请检查网络。")}</p>`}
    ${phone==='host'?phoneAddress():''}`}</div>
    <div class="seating"><div class="split"><h2>${tr("等候入座")} <small>${n} / 12</small></h2>${host()?btn('bot',icon('bot')+` ${tr("添加电脑")}`,'outline',n>=12):''}</div>
    <div class="seats">${seats}${n===1?`<div class="empty">${tr("等待加入")}</div>`:''}</div>
    <div class="editions" role="group" aria-label="${tr("游戏版本")}" aria-describedby="editionHint">
      <button type="button" data-do="edition:basic" aria-pressed="${basic}" ${host()?'':'disabled'}>${icon('cards')}${tr("基础版")}</button>
      <button type="button" data-do="edition:roles" aria-pressed="${!basic}" ${host()?'':'disabled'}>${icon('mask')}${tr("角色版")}</button>
    </div>
    <p class="small" id="editionHint" aria-live="polite">${editionHint}</p>
    <div class="start"><h3>${mode}</h3>
    ${n>=4?`<div class="variants">${Object.entries(variants).map(([key,[label,tip]])=>`<button type="button" data-do="variant:${key}" aria-pressed="${!!st.variants[key]}" title="${tip}" ${host()?'':'disabled'}>${st.variants[key]?'✓ ':''}${label}</button>`).join('')}</div>`:`<p class="small">${tr("幽灵没有行动回合，可以查验其暗牌，警长可自保。")}</p>`}
    ${host()?btn('start',n===1?tr("还需 1 人开局"):n<4?tr("开始幽灵模式"):tr("开始游戏"),'gold block',n<2||st.players.some(p=>!p.online)):tr("等待房主开始游戏…")}</div>
    <p class="small">${tr("2–3 席幽灵模式 · 4–12 席标准模式 · 电脑占用普通席位")}</p></div>`,'room');
  loadQR();
}
function rules(){
  openModal(tr("游戏规则"),`<div class="rules"><h3>${tr("女巫镇 · 第 5 次印刷")}</h3>
  <p><b>${st?.variants?.basic?tr("基础版 · 本局已选"):tr("基础版")}</b>　${tr("房主可在开局前选择。跳过公开角色和技能，直接进入黎明。女巫、警长和村民身份照常发放。")}</p>
  <p>${tr("从未持有女巫牌的玩家属于村民阵营。只要曾经拿到女巫牌就永久加入女巫阵营。标准局翻出所有女巫牌，村民立即赢。活人全是女巫时女巫立即赢。")}</p>
  <details ${st?.small?'open':''}><summary>${tr("2–3 席 · 幽灵模式")}</summary>
  <p>${tr("2 席加入两个幽灵，3 席加入一个。电脑算作普通席位。每个座位 5 张身份、3 张手牌，整局 1 张女巫和 1 张警长。角色技能全部停用。幽灵没有回合，但可以成为目标。")}</p>
  <p>${tr("可以用整个回合查验一张幽灵暗牌。只有你能看见结果，幽灵剩余暗牌立即洗混。牌堆顶弃两张，遇黑牌照常执行。传染时若某人要交牌给幽灵，由他左边下一名非幽灵玩家代选。")}</p>
  <p>${tr("仅幽灵是女巫时，黎明与夜袭目标随机。警长可自保或放弃。自首和避难仍有效。未挡住的夜袭改由目标左边下一名非幽灵玩家选两张身份翻开，仅剩一张就翻一张。")}</p>
  <p><b>${tr("胜负")}</b>　${tr("翻出女巫牌，村民胜。翻出警长牌、任意玩家或幽灵死亡，或所有非幽灵玩家都成为女巫，女巫胜。最后一种情形下，最后转变的玩家单独落败。夜袭同时翻出女巫与警长时，本桌优先判村民胜。")}</p></details>
  <details ${st?.small?'':'open'}><summary>${tr("4–12 席 · 准备与白天")}</summary>
  <p>${tr("每人 3 张手牌。4–7 人每人 5 张身份牌，8–9 人每人 4 张，10–12 人每人 3 张。4–5 人共 1 张女巫，其余人数共 2 张，每局 1 张警长。身份可以重叠。")}</p>
  ${st?.variants?.basic?'':`<p>${tr("角色版每人另有 1 个公开角色，4–7 人时从两个角色中选一。")}</p>`}
  <p>${tr("女巫秘密指定黑猫，可选自己。黑猫持有者先手，按座号递增轮转。每回合二选一，抽两张并结束，或对其他人打出一张以上的牌再结束。不能直接影响自己。")}</p>
  <p>${tr("红牌留在桌上，满 7 点时，最后出牌者选择目标的一张暗牌翻开，随后清空全部红牌，多余指控不累加。")}${st?.variants?.basic?'':tr("角色版中部分技能会改变门槛。")}${tr("绿牌用完即弃，拘留留到跳过回合。蓝牌持续生效。")}</p></details>
  <details><summary>${tr("传染、黑猫与夜晚")}</summary>
  <p>${tr("黑牌占抽牌次数，立即结算。抽到传染的人先选黑猫持有者一张身份牌翻开。每人再秘密选择左邻（下一位存活玩家）的一张暗牌，同时交换。警长权力随未公开的警长牌转移。")}</p>
  <p>${tr("入夜后女巫选择任一人，包括自己。警长保护一名他人。公布保护对象后，大家有 30 秒选择是否翻一张自己的牌自首。受保护、自首或持有避难者免疫夜袭。夜后从中断处继续，牌堆耗尽才洗弃牌，夜晚置底。")}</p>
  <p>${tr("黎明放置黑猫和夜晚选择目标时，参与投票的女巫可以互看选票、私聊和改票。全票一致立即生效。收齐选票后若有分歧，可再商量 30 秒。到时票数最多者当选，仅在最高票并列时随机选择。私聊不进入小镇纪事。")}</p></details>
  <details><summary>${tr("出局、终局与操作")}</summary>
  <p>${tr("标准局中女巫牌翻出、全部身份公开或夜袭成功均会出局。出局者公开身份与阵营，限一次三个字的遗言。情侣连死若同时使双方落败，由触发致命行动者决定谁先死。夜晚由抽到夜晚牌的人决定。仅剩两人移除所有蓝牌、嫁祸和抢劫。")}</p>
  <p>${tr("白天可秘密交换自己两张暗牌的位置。回合过慢可翻沙漏，30 秒后未出牌则抽二，否则结束。掉线 2 分钟后由电脑暂代，恢复连接即可接回。")}</p></details>
  <details><summary>${tr("进阶规则 · 仅限标准局")}</summary><p>${tr("开局前由房主点选，默认关闭。")}</p>${Object.entries(variants).map(([key,[label,tip]])=>`<p><b>${label}${st?.variants?.[key]?` ${tr("· 已选")}`:''}</b>　${tip}</p>`).join('')}</details>
  <details><summary>${tr("卡牌图鉴 · 59 张")}</summary>${[0,1,2,3,4,5,6,7,11,8,9,10,15,-1,-2].map(n=>`<div class="gloss">${art(CARDS[n][3])}<p><b>${CARDS[n][0]} × ${CARDS[n][2]}</b><br>${CARDS[n][1]}</p></div>`).join('')}</details>
  ${st?.variants?.basic?'':`<details><summary>${tr("角色图鉴 · 15 位")}</summary>${JOBS.map(j=>`<p><b>${j[0]} · ${j[2]}</b><br>${j[1]}</p>`).join('')}</details>`}</div>`,true);
}
const phases={opening:'确认角色',dawn:'黎明',day:'白天',night:'夜晚',guard:'警长守护',confess:'自首',cat:'黑猫',exchange:'传染',trial:'审判',bonus:'角色能力',salvage:'牧师取牌',inherit:'分配遗物',order:'整理牌堆',over:'终局',inspect:'查验幽灵',wound:'夜袭翻牌',deathOrder:'情侣连死',pickOne:'二选一翻牌'};
function actionText(a) {
  if(a.type==='job'&&st.small) return `${tr("确认入座 ·")} `+JOBS[a.job][0]+tr("（技能停用）");
  if(a.type==='peek') return icon('eye')+` ${tr("查验")} `+nickname(a.target);
  if(a.type==='first') return nickname(a.target)+` ${tr("先出局 ·")} `+tr(a.result)+tr("胜");
  if(a.type==='pair') return a.slots.map(i=>(i+1)+` ${tr("号")}`).join(' ＋ ');
  if(a.type==='pass'&&st.phase==='guard') return tr("不保护");
  if(a.type==='flip'&&st.phase==='pickOne') return (a.slot+1)+` ${tr("号 ·")} `+CARDS[me().ids[a.slot]][0];
  if(a.extra!==undefined) return (a.extra+1)+` ${tr("号")}`;
  if(a.type==='job') return `<b>${JOBS[a.job][0]} · ${JOBS[a.job][2]}</b><small>${JOBS[a.job][1]}</small>`;
  if(a.type==='flip') return `${a.slot+1} ${tr("号")}${st.phase==='confess'?' · '+CARDS[me().ids[a.slot]][0]:''}`;
  if(a.type==='target') return nickname(a.target)+(a.target===st.me?tr("（自己）"):'');
  if(a.type==='take')return CARDS[a.n][0];
  if(a.type==='play') return nickname(a.target)+(a.to?' → '+nickname(a.to):'')+(a.equip!==undefined?' · '+CARDS[a.equip][0]:'')+(a.remove?` ${tr("· 移除")}`+(a.remove===-1?tr("证据"):a.remove+tr("张指控")):'')+(a.witness?` ${tr("· 当作目击")}`:'');
  return {pass:st.phase==='confess'?tr("不自首"):tr("放弃"),draw:icon('cards')+` ${tr("抽两张")}`,end:tr("结束回合"),clear:tr("清除自身指控"),bonus:`${tr("抽")} `+a.num+` ${tr("张")}`,free:tr("免翻牌自首"),sort:tr("重排牌堆"),salvage:tr("从弃牌堆取牌"),order:tr("确认顺序并抽牌")}[a.type];
}
function councilPanel() {
  const title=st.phase==='dawn'?bi('女巫密议 · 黑猫归属','Witch vote · Black Cat'):bi('女巫密议 · 夜袭目标','Witch vote · Attack');
  const chat=bi('女巫私聊','Witch chat');
  return `<div class="council">
    <div class="split"><h3>${title}</h3><span id="clock"></span></div>
    <p class="small" id="witchHint"></p>
    <div class="witchVotes" aria-live="polite"></div>
    <div class="witchTargets" role="group" aria-label="${title}">${st.actions.map((a,i)=>
      `<button type="button" data-do="answer:${i}" class="outline"><span>${actionText(a)}</span><small></small></button>`).join('')}</div>
    <div class="split witchChatTitle"><b>${chat}</b><small>${bi('仅本轮女巫可见','Only voting Witches')}</small></div>
    <div class="witchLog" role="log" aria-label="${chat}"></div>
    <div class="talk"><input id="witchText" maxlength="100" autocomplete="off" enterkeyhint="send"
      aria-label="${chat}" value="${esc(witchDraft)}" placeholder="${bi('和同伴商量…','Discuss a target…')}">
      ${btn('witchChat',tr("发送"),'outline')}</div>
  </div>`;
}
function refreshCouncil() {
  const {votes,messages}=st.council;
  const mine=votes.find(v=>v.id===st.me).target;
  $('#witchHint').textContent=st.seconds===null?
    bi('点选目标，随时可改。全票一致立即生效，有分歧可再商量 30 秒。','Tap to vote or switch. Unanimous votes settle immediately. A split gives you 30 seconds to agree.'):
    bi('还可改票，一致立即生效。到时取最高票，只有并列第一才随机。','Switch to agree or wait for the leading target to win. Only a tie for first is broken at random.');
  const rows=votes.map(({id,target})=>`<div><b>${nickname(id)}${id===st.me?' '+tr("(我)"):''}</b>
    <span>${target?bi('投给','voted for'):''}</span><span>${target?nickname(target):bi('未投票','Pending')}</span></div>`).join('');
  const list=$('.witchVotes');
  if(list.innerHTML!==rows)list.innerHTML=rows;
  document.querySelectorAll('.witchTargets button').forEach((button,i)=>{
    const {target}=st.actions[i],n=votes.filter(v=>v.target===target).length;
    button.setAttribute('aria-pressed',String(mine===target));
    button.querySelector('small').textContent=n?bi(n+' 票',n+(n===1?' vote':' votes')):'';
  });
  const log=$('.witchLog');
  const lines=messages.map(m=>`<div><b>${nickname(m.id)}</b> ${esc(m.text)}</div>`).join('');
  if(log.innerHTML!==lines){log.innerHTML=lines;log.scrollTop=log.scrollHeight}
}
function decisions() {
  const p=me(),info=st.info,phase=st.phase;
  if(hide&&['dawn','night'].includes(phase)) {
    // Show the same reminder at every seat without disclosing membership.
    return `<h3>${phase==='dawn'?tr('女巫正在安放黑猫'):tr('女巫正在秘密行动')}</h3>
      <p class="small">${bi('个人操作已隐藏，点上方「显示」查看。','Private actions are hidden. Tap Show above to check yours.')}</p>`;
  }
  if(st.council)return councilPanel();
  const has=st.actions.length>0;
  const actor=nickname(info.actor),target=nickname(info.target);
  if(phase==='over') {
    const won=st.me!==st.loser&&p.witch===(st.winner==='女巫');
    return `<h2>${tr(st.winner)}${tr("阵营获胜 ·")} ${won?tr("你赢了"):tr("你落败了")}</h2><p>${esc(tr(st.reason||''))}${st.loser?tr("（")+nickname(st.loser)+tr("）"):''}</p>${host()?btn('reset',tr("返回房间再来一局"),'gold'):tr("等待房主返回房间")}`;
  }
  const live=st.players.filter(t=>t.alive);
  const left=live[(live.indexOf(p)+1)%live.length]||p;
  const messages={
    opening:st.small?tr("确认公开角色 · 幽灵模式不使用角色技能"):tr("选择公开角色，确认后不可更换"),dawn:tr("将黑猫交给谁？可选择自己"),day:has?tr("轮到你了"):actor+` ${tr("正在行动")}`,night:tr("秘密选择夜袭目标，可选择自己或同伴"),guard:st.small?tr("选择保护对象，可自保或放弃"):tr("选择要保护的其他玩家"),
    inspect:`${tr("秘密查看")} `+target+` ${tr("的一张暗牌。随后洗混暗牌，弃掉牌顶两张。")}`,wound:`${tr("请选择")} `+target+` ${tr("要翻开的身份牌组合")}`,deathOrder:tr("两种死亡顺序将产生不同胜方，请决定谁先出局。"),pickOne:tr("请从指定的两张身份牌中选择一张公开。"),
    confess:tr("翻一张身份牌自首可免疫夜袭，翻到女巫或最后一张仍会出局。"),
    cat:`${tr("请翻开")} `+target+` ${tr("的一张身份牌")}`,exchange:`${tr("从左邻")} `+nickname(left.id)+` ${tr("取一张暗牌")}`,trial:`${tr("审判")} `+target+tr("，请揭开一张身份牌"),
    bonus:tr("是否发动角色能力？"),salvage:tr("选择弃牌加入手牌"),inherit:tr("选择遗物加入手牌"),order:tr("依次点击两张牌交换位置，左上为牌顶")
  };
  let msg=messages[phase],html='';
  if(!p.alive) msg=tr("你已出局 · 旁观中");
  else if(!has&&phase!=='day') msg=({night:tr("女巫正在秘密行动"),guard:tr("警长正在秘密行动"),dawn:tr("女巫正在安放黑猫"),cat:actor+` ${tr("正在为")} `+target+` ${tr("翻牌")}`,trial:actor+` ${tr("正在审判")} `+target})[phase]||tr("等待其他玩家完成选择…");
  if(has) {
    const opts=st.actions;
    if(info.split) msg=`${tr("请指定")} `+target+` ${tr("的两张暗牌，由对方选一张公开。")}`;
    const button=a=>btn('answer:'+opts.indexOf(a),actionText(a),a.type==='job'?'job':(['draw','end','order','pass'].includes(a.type)?'gold':'outline'));
    if(phase==='order') {
      order??=[...opts[0].deck];
      html+=`<div class="order">${order.map((n,i)=>btn('order:'+i,(i+1)+' '+CARDS[n][0],swap===i?'gold':'outline')).join('')}</div>`;
    }
    if(phase==='exchange'&&opts[0].proxy) {
      if(exchangeSlot===null) {
        msg=`${tr("第 1 步 · 从左邻")} `+nickname(left.id)+` ${tr("取哪张暗牌？")}`;
        html=[...new Set(opts.map(a=>a.slot))].map(s=>btn('slot:'+s,(s+1)+` ${tr("号")}`)).join('');
      } else {
        msg=`${tr("第 2 步 · 代")} `+nickname(opts[0].ghost)+` ${tr("从")} `+nickname(opts[0].proxy)+` ${tr("选一张暗牌")}`;
        html=opts.filter(a=>a.slot===exchangeSlot).map(button).join('')+btn('slot:back',tr("上一步"),'plain');
      }
    } else if(phase==='day'&&selected!==null) {
      const playable=opts.filter(a=>a.type==='play'&&a.n===selected);
      msg=CARDS[selected][0]+' · '+CARDS[selected][1];
      if(!playable.length) html=`<small>${tr("当前没有合适的目标")}</small>`;
      else if(playable[0].to) {
        if(chosenTarget) html=`${tr("移给")} `+playable.filter(a=>a.target===chosenTarget).map(button).join('');
        else html=`${tr("从谁移出")} `+[...new Set(playable.map(a=>a.target))].map(id=>btn('from:'+id,nickname(id))).join('');
      } else html=playable.map(button).join('');
      html+=btn('cancel',tr("取消"),'plain');
    } else {
      html+=opts.filter(a=>a.type!=='play').map(button).join('');
      if(phase==='day') msg+=st.played?` ${tr("· 可继续出牌或结束")}`:st.small?` ${tr("· 抽牌、出牌或查验幽灵")}`:` ${tr("· 抽牌或点击手牌打出")}`;
    }
  }
  if(p.alive&&phase==='day'&&!st.seconds) html+=btn('timer',icon('sand')+` ${tr("沙漏")}`,'plain');
  return `<h3>${msg} <span id="clock"></span></h3><div class="buttons">${html}</div>`;
}
function abilityText(p) {
  if(p.job==null) return '';
  if(st.small) return tr("幽灵模式下所有角色技能均停用。");
  return JOBS[p.job][1]+(p.job===6&&p.alive?` ${tr("当前复制")} `+JOBS[p.skill][0]+tr("，")+JOBS[p.skill][1]:'');
}
function showIdentity() {
  const p=me();
  const allies=st.players.filter(t=>t.id!==p.id&&t.alive&&t.witch===true);
  openModal(tr("我的身份"),`<h3>${p.witch?tr("女巫"):tr("村民")}${tr("阵营")}${p.alive?'':` ${tr("· 已出局")}`}</h3>
  <p>${st.small?(p.witch?tr("让警长牌翻开、让任一座位出局，或让所有非幽灵玩家转变。"):tr("找出女巫牌。别翻到警长，也别让任何人或幽灵出局。")):p.witch?tr("让所有存活者都属于女巫阵营。"):tr("翻出全部女巫牌。")}${allies.length&&p.witch?`${tr("已知同伴为")} `+allies.map(t=>esc(seatName(t))).join(tr("、")):''}</p>
  <div class="myids">${p.ids.map((n,i)=>btn('swap:'+i,art(n)+`<b>${CARDS[n][0]}</b><small>${i+1} · ${p.open[i]?tr("公开"):tr("暗牌")}</small>`,swap===i?'gold':'',st.phase!=='day'||p.open[i])).join('')}</div>
  ${st.phase==='day'?`<p class="small">${tr("依次点击两张暗牌，可秘密交换位置。")}</p>`:''}
  ${p.job!=null?`<h3>${JOBS[p.job][0]} · ${JOBS[p.job][2]}</h3><p>${abilityText(p)}</p>`:''}
  ${(language==="en"&&st.notesEn||st.notes).map(t=>'<p class="small">'+esc(t)+'</p>').join('')}`);
}
function game() {
  const p=me(),phase=st.phase;
  const edition=st.variants.basic?tr("基础版"):tr("角色版");
  const modes=st.small?[tr("幽灵模式"),tr("翻女巫牌村民胜，翻警长牌女巫胜")]:variantNames();
  const secret=p.witch?tr("女巫"):tr("村民");
  const ids=()=>p.ids.map((n,i)=>`<span class="chip ${p.open[i]?'revealed':''}">${i+1} ${CARDS[n][0]}</span>`).join('');
  const seats=st.players.map((t,i)=>`<button data-do="player:${i}" class="player ${!t.alive?'dead':st.info.actor===t.id?'active':''}">
  <div class="split"><b>${i+1}. ${esc(seatName(t))}${t.id===st.me?` ${tr("(我)")}`:''}</b><small>${t.ghost?tr("无回合"):!t.online?tr("离线"):t.bot?tr("电脑"):''}</small></div>
  <small>${st.variants.basic?'':(t.job==null?tr("准备中"):JOBS[t.job][0])+' · '}${tr("手牌")} ${t.count} ${!t.alive?` ${tr("· 出局")}`:''}${(phase==='over'||!t.alive)?' · '+(t.witch===null?tr("阵营保密"):t.witch?tr("女巫"):tr("村民")):!hide&&t.witch?` ${tr("· 女巫")}`:''}</small>
  <div class="backs">${t.ids.map((n,j)=>`<span class="${t.open[j]||phase==='over'?'face':''}">${t.open[j]||phase==='over'?CARDS[n][0][0]:j+1}</span>`).join('')} <em>${t.acc}/${t.limit}</em></div>
  <div class="gear">${t.gear.map(n=>'<span>'+CARDS[n][0]+'</span>').join('')}${t.skip?` ${tr("拘留×")}`+t.skip:''}</div></button>`).join('');
  const hand=st.hand.map((n,i)=>`<button class="playing ${n<=2?'red':[8,9,10,15].includes(n)?'blue':'green'} ${selected===n?'picked':''}" data-do="card:${n}" title="${CARDS[n][1]}">${art(CARDS[n][3])}<b>${CARDS[n][0]}</b><small>${n<=2?tr("指控 +")+[1,3,7][n]:[8,9,10,15].includes(n)?tr("持续"):tr("行动")}</small></button>`).join('');
  const talk=phase!=='over'&&(p.alive?['day','trial'].includes(phase):!st.last);
  const voting=st.council&&!hide;
  const prompt=sheet(decisions(),'decisions');
  main.innerHTML=`<div class="board">
  <div class="table">
    <div class="split heading"><h2>${tr("第")} ${st.day} ${tr("天 ·")} ${phases[phase]}</h2><span>${icon('cards')} ${tr("余")} ${st.remaining} ${tr("张")}</span></div>
    <small>${[edition,...modes].join(' · ')}${phone==='host'?` ${tr("· 开房手机勿刷新或锁屏")}`:''}</small>
    <div class="private"><div>${btn('identity',icon('eye')+(hide?` ${tr("身份")}`:' '+secret+tr("阵营")),'plain')}${!hide?ids():''}</div>${btn('hide',hide?tr("显示"):tr("隐藏"),'plain')}</div>
    ${!hide&&st.notes?.length?`<small class="note">${esc((language==="en"&&st.notesEn||st.notes)[0])}</small>`:''}
    ${voting?prompt:''}
    <div class="players">${seats}</div>
    ${voting?'':prompt}
    <div class="split"><h3>${tr("我的手牌")} <small>${st.hand.length}</small></h3><small>${tr("点击卡牌查看或使用")}</small></div>
    <div class="hand">${hand||(phase==='opening'?`<small>${tr("所有人确认角色后发放。")}</small>`:`<small>${tr("暂无手牌")}</small>`)}</div>
  </div>
  <aside><h3>${tr("小镇纪事")}</h3><div class="history">${st.history.map(e=>`<p class="${e.author?'chat':''}"><small>${e.author?esc(bi(e.author,e.by||e.author)):`${tr("第")} `+e.d+` ${tr("天")}`}</small> ${esc(bi(e.text,e.en||e.text))}</p>`).join('')}</div>
  ${talk?`<div class="talk"><input id="say" maxlength="${p.alive?100:3}" value="${esc(draft)}" placeholder="${p.alive?tr("和大家讨论…"):tr("三字遗言")}">${btn('say',tr("发送"))}</div>`:''}</aside></div>`;
  $('.history').scrollTop=1e6;
  if(voting)refreshCouncil();
  tick();
}
function tick(){
  if($('#clock')&&deadAt) $('#clock').textContent=Math.max(0,Math.ceil((deadAt-Date.now())/1000))+` ${tr("秒")}`;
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
  if(op!=='sound'&&!st?.council) soundFx();
  switch(op) {
    case 'language':return setLanguage(bi('en','zh'));
    case 'autoLang':return setLanguage(null);
    case 'notice':return notice();
    case 'random':automaticName=true;$('#name').value=name=randomName();return;
    case 'rules':return rules();
    case 'sound':sound=!sound;localStorage.soundTown=sound?'1':'0';soundFx();bar();return;
    case 'full':
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
      catch{toast(tr("当前浏览器不支持全屏"))} return;
    case 'create':return request(op,{name});
    case 'solo':return request(op,{name});
    case 'downloads':return downloads();
    case 'lines':return connectionSettings();
    case 'route':
      if(busy)return;
      web.setRoute(i);modal.close();home();return;
    case 'joinOpen':return joinOpen();
    case 'join':return joinSeat();
    case 'resume':return resumeSeat(lastSeat());
    case 'retry':return wakeRoom(true);
    case 'pause':case 'forget':
      if(busy)return;
      web?.detach(op==='forget');
      return clearRoom(op==='forget');
    case 'requestCode':return requestCode();
    case 'recover':return request(op,{target:arg});
    case 'close':swap=null;return modal.close();
    case 'bot':case 'start':case 'timer':return request(op);
    case 'edition':return request('variant',{key:'basic',enabled:arg==='basic'});
    case 'hotspot':return useIP(hotspotIP);
    case 'autoIP':manualIP=false;modal.close();return network();
    case 'editIP':return editIP();
    case 'ipKey':{
      const input=$('#phoneIP');
      const prefix=input.dataset.edited?input.value:'';
      input.value=arg==='clear'?'':arg==='backspace'?input.value.slice(0,-1):(prefix+arg).slice(0,15);
      input.dataset.edited='1';
      modal.querySelector('[role=status]')?.remove();
      return;
    }
    case 'setIP':{
      const address=$('#phoneIP').value.trim().normalize('NFKC').replaceAll('。','.'),parts=address.split('.');
      if(parts.length!==4||parts.some(v=>!/^\d{1,3}$/.test(v)||Number(v)>255||String(Number(v))!==v)
         ||[0,127].includes(Number(parts[0]))||Number(parts[0])>=224) return toast(tr("请输入有效的局域网 IPv4 地址"));
      return useIP(address);
    }
    case 'variant':return request(op,{key:arg,enabled:!st.variants[arg]});
    case 'slot':exchangeSlot=arg==='back'?null:i;return render();
    case 'remove':
      if(person(arg).bot)return request(op,{target:arg});
      return openModal(tr("移除玩家"),`<p>${tr("确定移除")} ${nickname(arg)}${tr("？")}</p>${btn('kick:'+arg,tr("确认移除"),'gold block')}`);
    case 'kick':modal.close();return request('remove',{target:arg});
    case 'copy':
      try{await navigator.clipboard.writeText(inviteURL())}catch{
        const input=document.createElement('textarea');input.value=inviteURL();document.body.append(input);input.select();
        const ok=document.execCommand('copy');input.remove();if(!ok)return toast(tr("请长按下方地址复制"));
      }return toast(tr("邀请链接已复制"));
    case 'exit':
      if(web?.owner)return openModal(tr("关闭房间"),`<p>${tr("关闭后本局进度会清空。")}${web.solo?'':tr("所有玩家将断开连接。")}</p>${btn('leave',tr("确认关闭房间"),'gold block')}${!['lobby','over'].includes(st.phase)?btn('abort',tr("结束本局并返回房间"),'outline block'):''}`);
      return openModal(tr("离开房间"),`<p>${['lobby','over'].includes(st.phase)?tr("确认离开当前房间？"):tr("离开后将由电脑永久接替你的座位。")}</p>${btn('leave',tr("离开房间"),'gold block')}${host()&&!['lobby','over'].includes(st.phase)?btn('abort',tr("结束全桌对局并返回房间"),'outline block'):''}`);
    case 'abort':return openModal(tr("结束本局"),`<p>${tr("全体玩家将返回房间，本局进度会丢失。")}</p>${btn('reset',tr("确认结束本局"),'gold block')}`);
    case 'leave':case 'reset':return request(op);
    case 'say':return request('say',{text:draft});
    case 'witchChat':if(st?.council&&!hide&&witchDraft.trim())return request('witchChat',{text:witchDraft});return;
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
      const ability=abilityText(t)+(t.ghost?` ${tr("幽灵不行动，可以查验其身份或对其出牌。")}`:'');
      return openModal(esc(seatName(t)),`${st.variants.basic?'':`<h3>${t.job==null?tr("尚未确认角色"):JOBS[t.job][0]+' · '+JOBS[t.job][2]}</h3>`}
      ${ability?`<p>${ability}</p>`:''}
      <p>${tr("指控")} ${t.acc} / ${t.limit}　${tr("拘留")} ${t.skip} ${tr("次")}</p><p>${t.ids.map((n,j)=>(j+1)+' · '+(t.open[j]||st.phase==='over'?CARDS[n][0]:tr("暗牌"))).join('　')}</p>${t.gear.map(n=>'<p>'+CARDS[n][0]+' · '+CARDS[n][1]+'</p>').join('')}`);
    }
    case 'card':
      if(st.phase==='day'&&st.actions.length) {
        selected=i;chosenTarget=null;render();$('.decisions').scrollIntoView({block:'nearest'});return;
      }
      return openModal(CARDS[i][0],`<div class="detail">${art(CARDS[i][3])}<p>${CARDS[i][1]}</p></div>`);
    case 'cancel':selected=chosenTarget=null;return render();
    case 'from':chosenTarget=arg;return render();
    case 'answer':
      if(st.council?.votes.some(v=>v.id===st.me&&v.target===st.actions[i].target))return;
      return request('answer',{index:i,deck:order||undefined});
  }
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-do]')?.dataset.do;
  if(action)handle(action);
  if(e.target===modal&&e.target.getBoundingClientRect().top>e.clientY)modal.close();
});
document.addEventListener('input',e=>{
  if(e.target.id==='phoneIP')e.target.dataset.edited='1';
  if(['name','joinName'].includes(e.target.id)){name=e.target.value;automaticName=false}
  if(e.target.id==='say')draft=e.target.value;
  if(e.target.id==='witchText')witchDraft=e.target.value;
});
document.addEventListener('change',e=>{if(e.target.id==='address'){ip=e.target.value;lobby()}});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing) return;
  const id=e.target.id;
  if(id==='say')handle('say');
  if(id==='witchText'){e.preventDefault();handle('witchChat')}
  if(id==='phoneIP')handle('setIP');
  if(['code','joinName','recoveryCode'].includes(id))handle('join');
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
translateRecords(CARDS,JOBS,variants,phases);
listenForReconnect();
footer();render();network();
if(session)request('poll');
else if(code)joinOpen();
let pollTick=0;
setInterval(()=>{
  if(++pollTick%2&&!['dawn','night'].includes(st?.phase))return;
  if(session)request('poll');else if(!web&&!connected)network();
},450);
setInterval(tick,500);
