'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const {EventEmitter}=require('node:events');
const read=file=>readFileSync(resolve(__dirname,'..',file),'utf8');
const js=['public/reconnect.js','web/crypto.js','web/engine.js','web/online.js'].map(read);

const home='https://example.org/salem/';

function network(t) {
  const routes=new Map(), traffic=[],clients=new Set();
  const timers=new Set();
  t.after(()=>{for(const timer of timers)clearInterval(timer)});
  const profiles=new WeakMap();
  function browser(url=home,storage=new Map(),shared=profiles.get(storage)||new Map()) {
    profiles.set(storage,shared);
    const mqtt={connect(line){
      const c=new EventEmitter();
      clients.add(c);
      if(!routes.has(line))routes.set(line,new Set());
      const all=routes.get(line);
      all.add(c);
      Object.assign(c,{
        topics:new Set(),
        subscribe(names,opts,done){
          names.forEach(n=>c.topics.add(n));
          done(null,names.map(topic=>({topic,qos:1})));
        },
        publish(topic,raw,opts){
          assert.ok(!opts.retain);
          traffic.push([topic,raw]);
          for(const other of all) if(other.topics.has(topic))
            queueMicrotask(()=>other.emit('message',topic,Buffer.from(raw)));
        },
        end(){all.delete(c);c.connected=false;c.emit('close')},
        reconnect(){c.connected=true;c.emit('connect')}
      });
      queueMicrotask(()=>c.reconnect());
      return c;
    }};
    let elapsed=0;
    const box={Date:class extends Date{static now(){return Date.now()+elapsed}},navigator:{},location:new URL(url),document:{querySelector:()=>null,addEventListener(){}},
      localStorage:{get length(){return shared.size},key:i=>[...shared.keys()][i],
        getItem:k=>shared.get(k),setItem:(k,x)=>shared.set(k,x),removeItem:k=>shared.delete(k)},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,x)=>storage.set(k,x),removeItem:k=>storage.delete(k)},
      window:{mqtt,dispatchEvent(){}},crypto:webcrypto,btoa,atob,URL,URLSearchParams,TextEncoder,TextDecoder,
      setTimeout,clearInterval,setInterval:(fn,n)=>{const id=setInterval(fn,n);timers.add(id);return id},Event};
    const ctx=vm.createContext(box);
    for(const src of js)vm.runInContext(src,ctx);
    return {advance:ms=>elapsed+=ms,web:box.window.SalemWeb,create:box.window.createSalemTable,storage};
  }
  return {browser,traffic,clients};
}

test('Pages: four encrypted browser sessions, both join methods, refresh, close and private views',async t=>{
  const {browser,traffic,clients}=network(t);
  const host=browser();
  host.web.setRoute(1);
  const start=await host.web.api({type:'create',name:'开房用户'});
  const {code}=start.state;
  const link=host.web.invite();
  assert.match(link,/salem\/\?room=\d{4}&line=1#key=/);
  assert.ok((await host.web.api({type:'qr',url:link})).svg.includes('<path'));
  const guests=[browser(link),browser(link),browser()];
  guests[2].web.setRoute(1);
  const result=await Promise.all(guests.map(({web},i)=>web.api({type:'join',code,name:'秘密访客'+i})));
  const call=(type,params={})=>host.web.api({type,code,token:start.token,...params});
  assert.equal((await call('poll')).state.players.length,4);
  assert.ok((await guests[1].web.api({type:'qr',url:link})).svg.includes('<path'));
  await call('variant',{key:'basic',enabled:true});
  const s=(await call('start')).state;
  assert.equal(s.phase,'dawn');
  const all=[s,...await Promise.all(guests.map(g=>g.web.api({type:'poll'}).then(r=>r.state)))];
  for(const seat of all){
    assert.ok(seat.variants.basic);
    assert.ok(seat.players.every(p=>p.id===seat.me||p.ids.every(x=>x===null)));
    assert.equal(seat.hand.length,3);
  }
  const wi=all.findIndex(a=>a.actions.length);
  const act={type:'answer',serial:s.serial,index:2};
  if(wi===0)await call('answer',act);else await guests[wi-1].web.api(act);
  const snapshot=(await call('poll')).state;
  assert.equal(snapshot.phase,'day');
  assert.ok(!JSON.stringify(traffic).includes('秘密访客'));
  assert.ok(!JSON.stringify(traffic).includes('开房用户'));
  assert.ok(!JSON.stringify(traffic).includes(start.token));
  assert.ok(!JSON.stringify(traffic).includes('"hand"'));
  // Reload both sides from their own browser tab data.
  [...clients][0].end();
  const back=browser(home,host.storage).web;
  const after=await back.api({...back.resume,type:'poll'});
  assert.equal(after.state.turn,snapshot.turn);
  assert.deepEqual(Array.from(after.state.hand),Array.from(snapshot.hand));
  const restored=browser(home,guests[0].storage).web;
  await restored.api({...restored.resume,type:'poll'}).catch(()=>{});
  const response=await restored.api({...restored.resume,type:'poll'});
  assert.equal(response.state.me,result[0].state.me);
  assert.equal(response.state.phase,'day');
  await back.api({...back.resume,type:'reset'});
  assert.equal((await restored.api({type:'poll'})).state.phase,'lobby');
  await back.api({type:'leave'});
  assert.ok((await restored.api({type:'poll'})).expired);
});

test('Pages: private live Witch voting, guest messages, suspended host, timeout and old journals',async t=>{
  const {browser,traffic}=network(t);
  const host=browser();
  const first=await host.web.api({type:'create',name:'Host'});
  const code=first.state.code;
  const clients=[host,...Array.from({length:3},()=>browser(host.web.invite()))];
  const call=(i,type,params={})=>clients[i].web.api({type,code,...(i===0?{token:first.token}:{}),...params});
  await Promise.all([1,2,3].map(i=>call(i,'join',{name:'Guest '+i})));
  for(const key of ['basic','extra'])await call(0,'variant',{key,enabled:true});
  let states,voters;
  // Both Witch cards can be dealt to a single seat. Redeal that case.
  for(let i=0;i<32;i++) {
    if(i)await call(0,'reset');
    await call(0,'start');
    states=await Promise.all(clients.map((_,i)=>call(i,'poll').then(r=>r.state)));
    voters=states.map((s,i)=>s.council?i:-1).filter(i=>i>=0);
    if(voters.length===2)break;
  }
  assert.equal(voters.length,2);
  const [a,b]=voters,serial=states[a].serial;
  const vote=(i,index)=>call(i,'answer',{index,serial});
  const secret='look at seat four';
  const poll=async i=>(await call(i,'poll')).state;
  const snapshot=()=>JSON.parse([...host.storage.values()][0]).journal;
  await vote(a,2);
  assert.equal((await poll(b)).council.votes[0].target,states[2].me);
  await vote(b,3);
  const split=snapshot();
  assert.equal((await poll(a)).phase,'dawn');
  assert.ok((await call(b,'witchChat',{serial,text:secret})).state);
  assert.equal((await poll(a)).council.messages[0].text,secret);
  const outsider=states.findIndex(s=>!s.council);
  assert.ok((await call(outsider,'witchChat',{serial,text:'spoof'})).error);
  const other=await poll(outsider);
  assert.ok(!other.council&&!other.seconds);
  assert.ok(!JSON.stringify(other).includes(secret));
  assert.ok(!JSON.stringify(traffic).includes(secret));
  assert.ok(!JSON.stringify(snapshot()).includes(secret));

  const restored=host.create(snapshot());
  const table=restored.table();
  assert.equal(table.rev,other.rev);
  assert.deepEqual(Object.values(table.answers).map(x=>x.target),[states[2].me,states[3].me]);
  assert.ok(table.deadline);
  assert.equal(table.prompt.council.messages.length,0);
  await vote(a,3);
  const settled=await poll(b);
  assert.equal(settled.phase,'day');
  assert.equal(settled.turn,states[3].me);
  assert.ok(!settled.council);
  assert.ok((await call(b,'witchChat',{serial,text:'late'})).error);
  assert.ok(!JSON.stringify(settled.history).includes(secret));
  await call(0,'leave');

  host.advance(31000);
  restored.run();
  assert.equal(table.phase,'day');
  assert.ok([states[2].me,states[3].me].includes(table.turn));
  const again=host.create(JSON.parse(JSON.stringify(restored.journal)));
  assert.equal(again.table().turn,table.turn);
  // v2.1 recorded the tiebreak in the final answer instead of a timer tick.
  for(const entry of split)delete entry.liveVotes;
  split.at(-1).r=[0];
  const previous=host.create(split).table();
  assert.equal(previous.phase,'day');
  assert.equal(previous.turn,states[2].me);
});

test('Offline HTML is self-contained, bots and reset work without an MQTT connection',async t=>{
  const html=read('downloads/salem.html');
  assert.ok(read('public/table.js').includes("link('-offline.zip'"));
  assert.ok(read('downloads/salem-offline.zip').startsWith('PK'));
  assert.ok(!/<script [^>]*src=|url\(art\//.test(html));
  const {browser,clients}=network(t);
  const {web}=browser('file:///tmp/salem.html');
  const first=await web.api({type:'solo',name:'访客'});
  const token=first.token,code=first.state.code;
  assert.equal(first.state.players.length,4);
  assert.ok(web.solo);
  await web.api({type:'variant',key:'basic',enabled:true,token,code});
  const s=await web.api({type:'start',token,code});
  assert.equal(s.state.phase,'dawn');
  assert.equal((await web.api({type:'reset',token,code})).state.phase,'lobby');
  await web.api({type:'leave'});
  assert.equal(clients.size,0);
});

test('Host journal restores exact game continuation and secret cards after random draws',t=>{
  const {create,advance}=network(t).browser();
  let e=create();
  const first=e.run({type:'create',name:'A'});
  const code=first.state.code,token=first.token;
  for(let i=0;i<5;i++)e.run({type:'bot',code,token});
  e.run({type:'start',code,token});
  for(let step=0;step<60;step++) {
    const g=e.table();
    if(g.winner)break;
    const actor=g.players.find(p=>g.prompt.actions[p.id]&&!g.answers[p.id]);
    if(actor.bot){advance(1200);e.run({type:"poll",code,token});e.run()}
    else e.run({type:'answer',code,token,serial:g.serial,index:0});
  }
  const original=e.run({type:'poll',code,token});
  const loaded=create(JSON.parse(JSON.stringify(e.journal)));
  const back=loaded.run({type:'poll',code,token});
  assert.equal(back.state.serial,original.state.serial);
  assert.equal(back.state.phase,original.state.phase);
  assert.deepEqual(loaded.table().players.map(p=>p.ids),e.table().players.map(p=>p.ids));
});

test('Saved seat survives a QR rescan, manual entry and a stale socket, then expires on leave',async t=>{
  const {browser,clients}=network(t);
  const host=browser().web;
  const first=await host.api({type:'create',name:'Host'});
  const code=first.state.code,link=host.invite();
  const shared=new Map();
  const guest=browser(link,new Map(),shared).web;
  const joined=await guest.api({type:'join',code,name:'Kai'});
  const old=[...clients].at(-1);
  old.topics.clear(); // still "connected" even though no deliveries will arrive
  const pending=guest.api({type:'poll'});
  await new Promise(r=>setTimeout(r,100));
  guest.reconnect(true);
  assert.equal((await pending).state.me,joined.state.me);
  old.emit('close');
  assert.equal(guest.status(),'EMQX');
  assert.equal(browser(link.replace('#key=','#key=other'),new Map(),shared).web.resume,null);
  const manual=browser(home,new Map(),shared).web;
  assert.equal(manual.matchingSeat(code,'Kai').token,joined.token);
  assert.equal(manual.matchingSeat(code,'Else'),null);
  const again=browser(link,new Map(),shared).web;
  assert.equal(again.resume.token,joined.token);
  const back=await again.api({type:'poll',...again.resume});
  assert.equal(back.state.me,joined.state.me);
  assert.equal(back.state.players.length,2);
  assert.ok(back.state.players.every(p=>p.online));
  await again.api({type:'leave'});
  assert.equal(browser(link,new Map(),shared).web.resume,null);
  assert.equal((await host.api({type:'poll',code,token:first.token})).state.players.length,1);
});

test('Recovery requires the host and an offline seat, and revokes the old device mid-game',async t=>{
  const {create,advance}=network(t).browser();
  const engine=create();
  const first=engine.run({type:'create',name:'Host'});
  const code=first.state.code;
  const join=(name,recoveryCode)=>engine.run({type:'join',name,code,recoveryCode});
  const player=join('Kai');
  const token=player.token,target=player.state.me;
  for(let i=0;i<3;i++)join('Test'+i);
  const host=(type,props={})=>engine.run({type,code,token:first.token,...props});
  const issue=()=>host('recover',{target});
  const poll=()=>engine.run({type:'poll',code,token});
  host('variant',{key:'basic',enabled:true});
  const start=host('start');
  assert.ok(!start.error,start.error);
  const before=poll().state;
  assert.ok(issue().error);
  advance(20000);
  host('poll');engine.run();
  assert.ok(host('poll').state.players.find(p=>p.id===target).online);
  advance(26000);
  host('poll');engine.run();
  assert.ok(!host('poll').state.players.find(p=>p.id===target).online);
  assert.ok(join('Kai').needsCode);
  assert.ok(engine.run({type:'recover',code,target,token:engine.table().players.at(-1).token}).error);
  const pin=issue().recoveryCode;
  assert.match(pin,/^\d{8}$/);
  assert.ok(!JSON.stringify(host('poll').state).includes('recoveryCode'));
  assert.ok(!join('Kai','wrong').state);
  assert.ok(!join('Test1',pin).state);
  const recovered=join('Kai',pin);
  assert.notEqual(recovered.token,token);
  assert.equal(recovered.state.me,target);
  assert.equal(before.hand.length,3);
  assert.deepEqual(recovered.state.hand,before.hand);
  assert.equal(recovered.state.players.length,5);
  assert.ok(recovered.state.players.find(p=>p.id===target).online);
  assert.ok(poll().expired);
  assert.ok(!join('Kai',pin).state);
  const restored=create(JSON.parse(JSON.stringify(engine.journal)));
  const next=restored.run({type:'poll',code,token:recovered.token});
  assert.equal(next.state.me,target);
  assert.ok(restored.run({type:'poll',code,token}).expired);
});

test('Reconnecting cancels unused codes and limits their lifetime and guesses',()=>{
  const {dispatch,rooms,tick}=require('../rooms');
  const first=dispatch({type:'create',name:'Host'});
  const code=first.state.code;
  const peer=dispatch({type:'join',code,name:'Kai'});
  const g=rooms.get(code),p=g.players[1];
  function offline(){
    p.seen-=47000;
    if(g.room)g.room.members[p.id].lastSeen=p.seen;
    tick();
  }
  const issue=()=>dispatch({type:'recover',code,target:peer.state.me,token:first.token}).recoveryCode;
  const tryCode=recoveryCode=>dispatch({type:'join',code,name:'Kai',recoveryCode});
  offline();
  const old=issue();
  dispatch({type:'poll',code,token:peer.token});
  offline();
  assert.ok(tryCode(old).needsCode);
  const bad=issue();
  for(let i=0;i<5;i++)assert.ok(tryCode('00000000').needsCode);
  assert.ok(tryCode(bad).needsCode);
  const expired=issue();
  p.recovery.until=Date.now()-1;
  assert.ok(tryCode(expired).needsCode);
  assert.equal(tryCode(issue()).state.me,peer.state.me);
  assert.ok(dispatch({type:'poll',code,token:peer.token}).expired);
  rooms.delete(code);
});
