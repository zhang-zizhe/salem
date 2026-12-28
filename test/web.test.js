'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const {EventEmitter}=require('node:events');
const read=file=>readFileSync(resolve(__dirname,'..',file),'utf8');
const js=['web/crypto.js','web/engine.js','web/online.js'].map(read);

const home='https://example.org/salem/';

function network(t) {
  const routes=new Map(), traffic=[],clients=new Set();
  const timers=new Set();
  t.after(()=>{for(const timer of timers)clearInterval(timer)});
  function browser(url=home,storage=new Map()) {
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
      localStorage:{},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,x)=>storage.set(k,x),removeItem:k=>storage.delete(k)},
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

test('Offline HTML is self-contained, bots and reset work without an MQTT connection',async t=>{
  const html=read('downloads/salem.html');
  assert.ok(read('public/app.js').includes('download href="downloads/salem-offline.zip"'));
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
