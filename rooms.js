'use strict';
const {randomInt,randomUUID}=require('node:crypto');
const {issueCode,recoverSeat}=require('./recovery');
const QRCode=require('./vendor/QRCode');
const {start,reset,act,view,check,plan,needs,choose,expire}=require('./game');
const rooms=new Map();
const botNames='小满 纸鸢 森森 星河 果酱 圆月 麦芽 木棉 松子 阿栗 灰羽 胡桃'.split(' ');
function add(g,name,bot=false) {
  check(g.phase==='lobby','对局已开始，请等待下一局');
  check(g.players.length<12,'房间已满');
  check(typeof name==='string' && name.trim() && [...name.trim()].length<=10 && !/[\p{Cc}\p{Cf}]/u.test(name),'昵称需为 1～10 个可见字符');
  check(!g.players.some(p=>p.name===name.trim()),'昵称已被使用，换一个试试');
  check(!['幽灵1','幽灵2'].includes(name.trim()),'该昵称为幽灵座位保留');
  const p={name:name.trim(),id:randomUUID(),token:bot?null:randomUUID(),bot,online:true,seen:Date.now()};
  g.players.push(p);
  g.host ||=p.id;
  return p;
}
function transfer(g) {
  const next=g.players.find(t=>!t.bot&&!t.ghost&&t.online)||g.players.find(t=>!t.bot&&!t.ghost);
  if(!next) rooms.delete(g.code); else g.host=next.id;
}
function qr(url) {
  const q=new QRCode(-1,0);
  q.addData(url);q.make();
  const size=q.getModuleCount()+8;
  let d='';
  q.modules.forEach((row,y)=>row.forEach((on,x)=>{if(on)d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'}));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="#0a1221" d="'+d+'"/></svg>';
}
function dispatch(a,port,ips) {
  check(a && typeof a==='object','请求无效');
  if(a.type==='network') return {ips:ips(),port};
  if(a.type==='qr') {
    check(typeof a.url==='string' && /^http:\/\/[\d.]+:\d{1,5}\/\?room=\d{4}$/.test(a.url) && a.url.length<=60,'地址无效');
    return {svg:qr(a.url)};
  }
  let g=rooms.get(a.code),p;
  if(a.type==='create') {
    check(rooms.size<300,'房间过多，请稍后再试');
    let code;
    do {code=String(randomInt(1000,10000))} while(rooms.has(code));
    g={code,phase:'lobby',players:[],rev:0,variants:{}};
    p=add(g,a.name);
    rooms.set(code,g);
  } else {
    if(!g) return {expired:true,error:'找不到房间，请核对房间号'};
    if(a.type==='join') {
      const recovered=recoverSeat(g,a);
      if(recovered?.player) {
        p=recovered.player;
        return {state:view(g,p),token:p.token};
      }
      if(recovered)return recovered;
      p=add(g,a.name);
    }
    else {
      p=g.players.find(t=>t.token && t.token===a.token);
      if(!p) return {expired:true,error:'座位已失效，请重新加入'};
      p.seen=Date.now();
      if(!p.online) {p.online=true;g.rev++}
      if(g.deadline&&p.seen>=g.deadline) {expire(g,p.seen);g.rev++}
      delete p.recovery;
      if(a.type==='recover')return issueCode(g,p,a.target);
      if(a.type==='poll') return a.rev===g.rev?{}:{state:view(g,p)};
      if(a.type==='leave') {
        if(['lobby','over'].includes(g.phase)) g.players.splice(g.players.indexOf(p),1);
        else {p.token=null;p.bot=true}
        if(p.id===g.host) transfer(g);
        g.rev++;
        return {left:true};
      }
      if(['start','bot','remove','reset','variant'].includes(a.type)) {
        check(g.host===p.id,'仅房主可操作');
        if(a.type==='reset') {
          check(g.phase!=='lobby');
          reset(g);
        } else {
          check(g.phase==='lobby');
          if(a.type==='variant') {
            check(['basic','mix','silent','two','extra'].includes(a.key)&&typeof a.enabled==='boolean');
            g.variants[a.key]=a.enabled;
          }
          if(a.type==='bot') {
            const names=botNames.filter(n=>!g.players.some(t=>t.name===n));
            check(names.length,'房间已满');
            add(g,choose(names),true);
          }
          if(a.type==='remove') {
            const i=g.players.findIndex(t=>t.id===a.target && t!==p);
            check(i>=0);
            g.players.splice(i,1);
          }
          if(a.type==='start') {
            check(g.players.every(t=>t.online),'请先移除离线玩家');
            start(g);
          }
        }
      } else {
        check(g.phase!=='lobby' && g.phase!=='over');
        act(g,p,a);
      }
    }
  }
  g.rev++;
  if(a.type!=='witchChat')g.nextBot=Date.now()+800;
  return {state:view(g,p),token:p.token};
}
function tick(now=Date.now(),legacy=false) {
  for(const g of rooms.values()) {
    if(g.phase!=="lobby" && g.deadline && now>=g.deadline) {expire(g,now);g.rev++}
    const humans=g.players.filter(p=>!p.bot&&!p.ghost);
    if(!humans.length || humans.every(p=>now-p.seen>2*3600000)) {rooms.delete(g.code);continue}
    for(const t of humans) if(t.online && now-t.seen>(legacy?15000:45000)) {t.online=false;g.rev++}
    const host=humans.find(t=>t.id===g.host);
    if(!g.fixedHost && host && now-host.seen>45000 && humans.some(t=>t.online)) {transfer(g);g.rev++}
    if(g.phase==='lobby'||g.phase==='over'||now<g.nextBot||!humans.some(t=>t.online)) continue;
    const candidates=g.players.filter(t=>(t.bot||now-t.seen>(legacy?45000:120000))&&needs(g,t));
    if(!candidates.length) continue;
    const p=candidates[0];
    act(g,p,{...plan(g,p),serial:g.serial,phase:g.phase});
    g.rev++;
    g.nextBot=now+(['day','trial'].includes(g.phase)?1000:260);
  }
}
module.exports={rooms,dispatch,tick,qr};
