'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {once} = require('node:events');
const {spawn, execFileSync} = require('node:child_process');
const {mkdtempSync, rmSync} = require('node:fs');
const path = require('node:path');
const {tmpdir} = require('node:os');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

test('iPhone chooses the local hotspot before cellular, with Wi-Fi and offline fallbacks',()=>{
  execFileSync('python3',['-m','unittest','discover','-s','test','-p','hotspot_test.py'],{cwd:path.resolve(__dirname,'..')});
});

test('iPhone bundle: isolated host relay, LAN actions, reconnect, reset and 12 clients', {timeout:65000},async t=>{
  const tmp = mkdtempSync(path.join(tmpdir(),'salem-build-'));
  execFileSync('python3',[path.resolve(__dirname,'../iphone/build.py'), tmp]);
  const proc = spawn('python3',[path.join(tmp,'salem.py'),'--no-open']);
  let alive=true,timer,errors='';
  proc.stderr.on('data',data=>{errors+=data});
  t.after(async()=>{
    alive=false;
    clearInterval(timer);
    if(proc.exitCode===null){proc.kill();await once(proc,'exit')}
    rmSync(tmp,{force:true,recursive:true});
    assert.equal(errors,'');
  });
  const [data]=await once(proc.stdout,'data');
  let line=data.toString();
  if(!line.includes('http:')) line+=(await once(proc.stdout,'data'))[0];
  const local=line.match(/http:\/\/127.0.0.1:\d+/)[0];
  const guest=local.replace('127.0.0.1','127.0.0.2');
  const post=(base,body,route='/api',extra={})=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json','Origin':base,...extra},body:JSON.stringify(body)});
  const request=async(base,body)=>{
    const r=await post(base,body);
    assert.equal(r.status,200);
    return r.json();
  };
  const localHTML=await (await fetch(local)).text();
  const port=Number(new URL(local).port);
  assert.equal((await request(local,{type:'network'})).port,port);
  assert.deepEqual(await request(guest,{type:'network'}),{ips:[],port});
  const key=localHTML.match(/name="table-key" content="([\da-f]+)"/)[1];
  const guestHTML=await (await fetch(guest+'/?room=1234')).text();
  assert.ok(guestHTML.includes('content="guest"'));
  assert.ok(!guestHTML.includes('table-key')&&!guestHTML.includes('/host.js'));
  assert.equal((await fetch(guest+'/host.js')).status,404);
  assert.equal((await fetch(guest+'/salem.py')).status,404);
  assert.equal((await post(guest,[],'/table/step',{'X-Table-Key':key})).status,403);
  assert.equal((await post(local,[],'/table/step')).status,403);
  assert.equal((await post(local,{},'/api',{'Origin':'https://example.org'})).status,403);
  for(const file of ['app.js','style.css','data.js','art/deck.webp','art/title.woff','art/town.webp']) {
    const r=await fetch(guest+'/'+file);
    assert.ok(r.ok,file);
    await r.arrayBuffer();
  }
  // Run the shipped engine directly with the same Web Crypto and HTTP protocol.
  const script=await (await fetch(local+'/host.js')).text();
  vm.runInNewContext(script,{
    crypto:webcrypto,document:{querySelector:()=>({content:key}),addEventListener(){}},navigator:{},
    setInterval:(fn,d)=>(timer=setInterval(fn,d)),setTimeout,location:new URL(local),
    fetch:(url,init)=>alive?fetch(local+url,init):{status:403}
  });
  assert.ok((await request(guest,{type:'create',name:'来客'})).error);
  const first=await request(local,{type:'create',name:'开房手机'});
  const code=first.state.code;
  const qr=await request(local,{type:'qr',url:guest+'/?room='+code});
  assert.ok(qr.svg.includes('<path'));
  const hotspot=await request(local,{type:'qr',url:`http://172.20.10.1:${port}/?room=${code}`});
  assert.ok(hotspot.svg.includes('<path'));
  assert.notEqual(qr.svg,hotspot.svg);
  const clients=[first];
  const play=(i,type='poll',args={})=>request(i?guest:local,{code,type,token:clients[i].token,...args});
  const join=async i=>clients.push(await request(guest,{type:'join',name:'来客'+i,code}));
  for(let i=1;i<4;i++) await join(i);
  assert.ok((await play(2,'variant',{key:'basic',enabled:true})).error);
  await play(0,'variant',{key:'basic',enabled:true});
  const start=(await play(0,'start')).state;
  assert.equal(start.phase,'dawn');
  let winner;
  for(let n=0;n<900;n++){
    const states=await Promise.all(clients.map((_,i)=>play(i).then(r=>r.state)));
    assert.ok(states.every(s=>s.variants.basic&&s.rev===states[0].rev));
    if(n===0) {
      for(const s of states) for(const p of s.players) {
        assert.equal(p.job,null);
        if(p.id!==s.me) assert.ok(p.ids.every(x=>x===null));
      }
      const rejoined=await play(2);
      assert.deepEqual(rejoined.state.hand,states[2].hand);
    }
    if(states[0].winner){winner=states[0].winner;break}
    const i=states.findIndex(s=>s.actions.length&&!s.council?.votes.some(v=>v.id===s.me&&v.target));
    assert.ok(i>=0);
    const {actions,serial}=states[i];
    const index=Math.max(0,actions.findIndex(a=>a.type==='play'&&a.n<=2));
    const res=await play(i,'answer',{index,serial});
    assert.ok(!res.error,res.error);
  }
  assert.ok(winner);
  assert.equal((await play(0,'reset')).state.phase,'lobby');
  for(let i=4;i<12;i++) await join(i);
  await play(0,'variant',{key:'basic',enabled:false});
  await play(0,'start');
  const seats=await Promise.all(clients.map((_,i)=>play(i)));
  assert.ok(seats.every(r=>r.state.phase==='opening'&&r.state.players.length===12));
  // Exercise the shipped iPhone relay with a private split vote and a guest whisper.
  let voters,states;
  for(let round=0;round<12;round++) {
    if(round) {
      await play(0,'reset');
      await play(0,'start');
    }
    const opening=(await play(0)).state;
    await Promise.all(clients.map((_,i)=>play(i,'answer',{serial:opening.serial,index:0})));
    states=await Promise.all(clients.map((_,i)=>play(i).then(r=>r.state)));
    voters=states.map((s,i)=>s.council?i:-1).filter(i=>i>=0);
    if(voters.length===2)break;
  }
  assert.equal(voters.length,2);
  const [a,b]=voters,serial=states[a].serial;
  const pick=(i,index)=>play(i,'answer',{index,serial});
  await pick(a,3);
  await pick(b,4);
  await play(b,'witchChat',{text:'换到第五位',serial});
  const live=(await play(a)).state;
  assert.equal(live.council.messages[0].text,'换到第五位');
  assert.equal(live.council.votes[1].target,states[4].me);
  assert.ok(live.seconds>0);
  const other=(await play(states.findIndex(s=>!s.council))).state;
  assert.ok(!other.council&&!other.seconds);
  assert.equal((await pick(a,4)).state.turn,states[4].me);
});
