'use strict';
const {server,rooms,tick}=require('../server');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
test('LAN room, separate clients, full game, host migration and reconnect',async t=>{
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const root='http://127.0.0.1:'+server.address().port;
  async function api(obj) {
    const r=await fetch(root+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)});
    assert.equal(r.status,200);
    return r.json();
  }
  for(const url of ['/','/style.css','/app.js','/data.js','/art/title.woff','/art/town.webp','/art/deck.webp']) {
    const r=await fetch(root+url);
    assert.ok(r.ok, url);
    await r.arrayBuffer();
  }
  assert.equal((await fetch(root+'/game.js')).status,404);
  const first=await api({type:'create',name:'房主'});
  const code=first.state.code;
  const players=[first];
  for(let i=1;i<=3;i++) players.push(await api({type:'join',name:'玩家'+i,code}));
  const seats=players.map(s=>({code,token:s.token}));
  const req=(i,type='poll',props={})=>api({...seats[i],type,...props});
  assert.ok((await api({code,type:'poll',token:'invalid'})).expired);
  assert.ok((await req(1,'start')).error);
  assert.ok((await api({type:'qr',url:root+'/?room='+code})).svg.includes('<path'));
  const started=(await req(0,'start')).state;
  assert.equal(started.players.length,4);
  assert.equal((await req(1)).state.players[0].ids[0],null);
  const g=rooms.get(code);
  g.players[0].seen-=46000;
  tick();
  assert.equal((await req(1)).state.host,players[1].state.me);
  const resumed=(await req(0)).state;
  assert.deepEqual(resumed.hand,started.hand);
  assert.equal(resumed.me,started.me);
  let winner;
  for(let step=0;step<800;step++) {
    const snapshots=await Promise.all(seats.map((_,i)=>req(i).then(r=>r.state)));
    assert.equal(new Set(snapshots.map(s=>s.rev)).size,1);
    if(snapshots[0].winner) {
      winner=snapshots[0].winner;
      assert.ok(snapshots.every(s=>s.winner===winner));
      break;
    }
    const i=snapshots.findIndex(s=>s.actions.length&&!s.council?.votes.some(v=>v.id===s.me&&v.target));
    assert.ok(i>=0);
    const s=snapshots[i],actions=s.actions;
    let index=actions.findIndex(a=>a.type==='play'&&a.n<=2);
    if(index<0) index=0;
    const res=await req(i,'answer',{index,serial:s.serial});
    assert.ok(!res.error,res.error);
    assert.ok((await req(i,'answer',{index,serial:s.serial})).error);
  }
  assert.ok(winner);
  assert.equal((await req(1,'reset')).state.phase,'lobby');
  const selectBasic=(player,enabled)=>req(player,'variant',{key:'basic',enabled});
  assert.ok((await selectBasic(2,true)).error);
  assert.ok((await selectBasic(1,true)).state.variants.basic);
  assert.ok((await req(3)).state.variants.basic);
  assert.equal((await req(1,'start')).state.phase,'dawn');
  assert.ok((await selectBasic(1,false)).error);
  for(let i=0;i<seats.length;i++) {
    const {state}=await req(i);
    assert.ok(state.variants.basic);
    assert.equal(state.phase,'dawn');
    assert.ok(state.players.every(p=>p.job===null&&p.skill===null));
  }
  assert.ok((await req(1,'reset')).state.variants.basic);
  assert.equal((await selectBasic(1,false)).state.variants.basic,false);
  assert.equal((await req(1,'start')).state.phase,'opening');
});

test('2 and 3 clients: ghost seating, private inspection, reset, bot seats and variants',async t=>{
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port+'/api';
  const send=async body=>(await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
  const host=await send({type:'create',name:'看灯人'});
  const code=host.state.code;
  const clients=[host];
  const api=(i,type='poll',args={})=>send({code,token:clients[i].token,type,...args});
  const enter=async n=>clients.push(await send({type:'join',code,name:'旅人'+n}));
  const g=rooms.get(code);
  const answer=async(i,match=()=>true)=>{
    const {state}=await api(i);
    const index=state.actions.findIndex(match);
    assert.notEqual(index,-1);
    const result=await api(i,'answer',{index,serial:state.serial});
    assert.ok(!result.error,result.error);
    return result.state;
  };
  assert.ok((await api(0,'start')).error);
  for(let n=2;n<=3;n++) {
    await enter(n);
    const {state}=await api(0,'start');
    assert.ok(state.small);
    assert.equal(state.players.filter(p=>p.ghost).length,4-n);
    assert.ok((await api(0,'variant',{key:'two',enabled:true})).error);
    // Fix the deal before the last confirmation to exercise the same steps for both counts.
    g.players.forEach((p,i)=>{p.ids.fill(14);p.witch=i===0});
    g.players[0].ids[0]=12;
    g.players[1].ids[1]=13;
    g.deck=[0,0,-2];
    for(let i=0;i<n;i++) await answer(i);
    await answer(0,a=>a.target===state.me);
    const peek=await answer(0,a=>a.type==='peek');
    assert.equal(peek.phase,'inspect');
    await answer(0,a=>a.slot===1);
    const resumed=(await api(0)).state;
    assert.match(resumed.notes[0],/警长/);
    assert.deepEqual((await api(1)).state.notes,[]);
    assert.equal(resumed.turn,clients[1].state.me);
    assert.ok(!(await api(1)).state.players[1].ids.some(Boolean));
    assert.equal((await api(0,'reset')).state.players.length,n);
    assert.ok(!g.players.some(p=>p.ghost));
  }
  await api(0,'bot');
  assert.ok((await api(1,'variant',{key:'extra',enabled:true})).error);
  await api(0,'variant',{key:'extra',enabled:true});
  assert.ok((await api(1)).state.variants.extra);
  assert.equal((await api(0,'start')).state.small,false);
  assert.equal(g.players.flatMap(p=>p.ids).filter(n=>n===12).length,2);
  assert.ok(g.players.every(p=>!p.ghost));
});
