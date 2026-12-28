'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,reset,act,view,plan,needs,expire}=require('../game');
const table=(n,variants={})=>({variants,players:Array.from({length:n},(_,i)=>({name:'玩家'+i,id:'p'+i,online:true}))});
function answer(g,p,predicate=()=>true) {
  const actions=view(g,p).actions;
  const index=actions.findIndex(predicate);
  assert.notEqual(index,-1,JSON.stringify([g.phase,p.id,actions]));
  act(g,p,{type:'answer',serial:g.serial,index});
}
function setup(n=2,{witch=0,cop=2,jobs=[3,4,9,1],first=0,hand=[0,1,2],rules={}}={}) {
  const g=table(n,rules);
  start(g);
  g.players.forEach((p,i)=>{
    p.ids.fill(14);
    p.witch=i===witch;
    if(i===witch) p.ids[0]=12;
    if(i===cop) p.ids[1]=13;
    p.hand=hand.slice();
    p.choices=[jobs[i]];
    p.job=jobs[i];
  });
  for(const p of g.players.filter(t=>!t.ghost)) answer(g,p);
  if(g.phase==='dawn') {
    g.players.forEach((t,i)=>{t.job=jobs[i]});
    answer(g,g.players[witch],a=>a.target===g.players[first].id);
  }
  return g;
}
const draw=(g,p)=>answer(g,p,a=>a.type==='draw');
const pass=(g,p)=>answer(g,p,a=>a.type==='pass');
const pick=(g,p,t)=>answer(g,p,a=>a.target===t.id);
const play=(g,p,n,t)=>answer(g,p,a=>a.type==='play'&&a.n===n&&a.target===t.id);

test('p.16 — 2/3 seats insert passive ghosts, no skills, correct hand/identity counts and restart',()=>{
  for(const n of [2,3]) {
    const g=table(n,{extra:true});
    start(g);
    const ghosts=g.players.filter(p=>p.ghost);
    assert.equal(ghosts.length,4-n);
    assert.ok(ghosts.every(p=>!needs(g,p)));
    assert.ok(g.players.every(p=>p.hand.length===3&&p.choices.length===1&&p.ids.length===5));
    const ids=g.players.flatMap(t=>t.ids);
    assert.equal(ids.filter(i=>i===12).length,1);
    assert.equal(ids.filter(i=>i===13).length,1);
    reset(g);
    assert.equal(g.players.length,n);
    assert.ok(!g.players.some(t=>t.ghost));
    start(g);assert.equal(g.players.length,4);
  }
  const g=setup(2,{first:1});
  const [w,h,v]=g.players;
  assert.equal(g.turn,v.id);
  assert.ok(h.gear.includes(15));
  assert.ok(view(g,v).players.every(t=>t.skill===null&&t.limit===7));
  g.deck=[0,0,0,0,-2];
  draw(g,v);draw(g,w);
  assert.equal(w.hand.length,5); // Giles does not draw an extra card
  assert.equal(g.turn,v.id);
});
test('p.16 — ghost-only witch, no night or dawn vote deadlock',()=>{
  const g=setup(3,{witch:1,cop:1});
  assert.equal(g.phase,'day');
  g.deck=[0,-2];
  draw(g,g.players.find(t=>needs(g,t)));
  assert.equal(g.phase,'confess');
  for(const t of g.players.filter(t=>!t.ghost)) pass(g,t);
  assert.equal(g.phase,'wound');
  assert.ok(g.players.some(t=>!t.ghost&&needs(g,t)));
});
test('p.16 — inspection is private, shuffles only hidden cards, discards two and triggers black cards',()=>{
  const g=setup(2,{cop:1});
  const [a,x,b,y]=g.players;
  x.open[3]=true;
  g.deck=[0,1,-1,2,-2];
  answer(g,a,k=>k.type==='peek'&&k.target===x.id);
  assert.equal(g.phase,'inspect');
  assert.ok(view(g,a).actions.every(k=>k.slot!==3));
  answer(g,a,k=>k.slot===1);
  assert.match(view(g,a).notes[0],/警长/);
  assert.equal(view(g,b).notes.length,0);
  assert.ok(!g.history.some(e=>e.text.includes('警长')));
  assert.deepEqual(view(g,b).players[1].ids,[null,null,null,14,null]);
  assert.deepEqual(x.ids.slice().sort(),[13,14,14,14,14]);
  assert.deepEqual(g.trash,[0,1]);
  assert.equal(g.turn,b.id);
  assert.equal(a.hand.length,3);
  answer(g,b,k=>k.type==='peek'&&k.target===y.id);
  answer(g,b);
  assert.equal(g.phase,'cat');
  answer(g,b,k=>k.slot===4);
  assert.equal(g.phase,'exchange');
  answer(g,a,k=>k.slot===4&&k.extra===2);
  assert.deepEqual(view(g,b).players[0].ids,[null,null,null,null,14]);
  answer(g,b,k=>k.slot===2&&k.extra===2);
  assert.deepEqual(g.trash,[0,1,-1,2]);
  assert.equal(b.hand.length,3);
  assert.equal(g.turn,a.id);
  assert.equal(g.winner,null);
});
test('p.16 — 3-seat proxy chooses from giver to ghost, all changes simultaneous',()=>{
  const g=setup(3,{witch:0,cop:2});
  const [a,x,b,c]=g.players;
  g.deck=[-1,0,-2];
  draw(g,a);answer(g,a,k=>k.slot===3);
  assert.equal(g.phase,'exchange');
  assert.ok(view(g,c).actions.every(k=>k.proxy===b.id&&k.ghost===x.id));
  assert.ok(view(g,b).actions.every(k=>k.proxy===undefined));
  answer(g,c,k=>k.slot===0&&k.extra===1);
  answer(g,b,k=>k.slot===0);
  assert.equal(b.ids[1],13);
  answer(g,a,k=>k.slot===0);
  assert.equal(x.ids[0],13);
  assert.equal(c.ids[0],12);
  assert.ok(a.witch&&c.witch&&!b.witch);
  assert.equal(g.winner,null);
});
test('p.17 — skip or self-guard, left active neighbor chooses night losses, no instant death',()=>{
  for(const self of [false,true]) {
    const g=setup();
    const [w,,c]=g.players;
    g.deck=[0,-2];g.trash=[1,0];
    draw(g,w);pick(g,w,c);
    assert.equal(g.phase,'guard');
    if(self) pick(g,c,c); else pass(g,c);
    pass(g,c);pass(g,w);
    if(!self) {
      assert.equal(g.phase,'wound');
      assert.equal(needs(g,w),true);
      answer(g,w,a=>a.slots.join()==='0,2');
    }
    assert.equal(g.phase,'day');
    assert.equal(c.open.filter(Boolean).length,self?0:2);
    assert.ok(c.alive);
  }
});
test('p.17 — witch, constable and ghost elimination end the game immediately',()=>{
  for(const which of ['witch','cop','ghost','former']) {
    const g=setup(2,{cop:1});
    const [w,x,v]=g.players;
    const victim=which==='witch'?w:which==='cop'?x:which==='ghost'?g.players[3]:v;
    if(which==='ghost'||which==='former') victim.open.fill(true,1);
    if(which==='former') victim.witch=true;
    if(which==='witch'){
      g.deck=[0,0,-2];draw(g,w);play(g,v,2,w);
    } else play(g,w,2,victim);
    const judge=which==='witch'?v:w;
    answer(g,judge,k=>k.slot===(which==='cop'?1:0));
    assert.equal(g.phase,'over');
    assert.equal(g.winner,which==='witch'?'村民':'女巫');
    if(which==='cop') assert.ok(x.alive);
  }
});
test('p.17 — last converted player loses individually, ghosts excluded',()=>{
  const g=setup();
  const [a,x,b,y]=g.players;
  // The initial witch card has moved from A to the ghost on B’s left.
  a.ids[0]=14;y.ids[0]=12;y.witch=true;
  g.deck=[-1,0,-2];
  draw(g,a);answer(g,a,k=>k.slot===4);
  answer(g,a,k=>k.slot===0&&k.extra===3);
  answer(g,b,k=>k.slot===0&&k.extra===3);
  assert.equal(g.winner,'女巫');
  assert.ok(!x.witch&&a.witch&&b.witch);
  assert.equal(view(g,a).loser,b.id);
});
test('p.9 — hourglass persists after a play and across a trial, then resets on next turn',()=>{
  const g=setup(4),[w,c,u]=g.players;
  act(g,c,{type:'timer',serial:g.serial});
  const until=g.deadline;
  play(g,w,0,u);
  assert.equal(g.deadline,until);
  play(g,w,2,u);
  assert.equal(g.phase,'trial');
  assert.equal(g.deadline,null);
  answer(g,w,k=>k.slot===3);
  assert.equal(g.deadline,until);
  expire(g,until+1);
  assert.equal(g.turn,c.id);
  assert.equal(g.deadline,null);
  assert.equal(w.hand.length,1);
});
test('p.13 — Martha immediately faces trial if Cotton dies at night',()=>{
  const g=setup(4,{witch:3,cop:2,jobs:[2,6,3,14],first:2});
  const [cotton,martha,cop,witch]=g.players;
  martha.red=[1,1,1];martha.lastRed=witch.id;
  assert.equal(view(g,cop).players[1].acc,3);
  g.deck=[0,-2];g.trash=[1,0];
  draw(g,cop);pick(g,witch,cotton);pick(g,cop,martha);
  for(const t of g.players) pass(g,t);
  assert.equal(g.phase,'trial');
  assert.equal(view(g,cop).players[1].acc,9);
  assert.ok(needs(g,witch));
  answer(g,witch,k=>k.slot===2);
  assert.ok(martha.open[2]);
  assert.equal(martha.red.length,0);
  assert.equal(g.phase,'day');
});
test('p.13 — Night drawer, not the attacking witch, chooses decisive death order',()=>{
  const g=setup(4,{first:2,cop:3});
  const [w,c,u,v]=g.players;
  u.witch=v.witch=true;
  w.gear=[10];c.gear=[10];
  g.deck=[0,-2];
  draw(g,u);
  for(const p of [w,u,v]) pick(g,p,c);
  pick(g,v,w);
  for(const p of g.players) pass(g,p);
  assert.equal(g.phase,'deathOrder');
  assert.ok(needs(g,u)&&!needs(g,w));
  pick(g,u,w);
  assert.equal(g.winner,'村民');
});
test('p.15 — extra witches, two-card choice, silent death and shuffled exchange',()=>{
  for(const n of [4,5,6,12]) {
    const q=table(n,{extra:true});start(q);
    assert.equal(q.players.flatMap(t=>t.ids).filter(id=>id===12).length,n<6?2:3);
  }
  const g=setup(4,{rules:{two:true,silent:true,mix:true},jobs:[3,4,9,14]});
  const [w,c,u,v]=g.players;
  play(g,w,2,u);
  answer(g,w,a=>a.slots.join()==='0,1');
  assert.equal(g.phase,'pickOne');
  assert.deepEqual(view(g,u).actions.map(a=>a.slot),[0,1]);
  answer(g,u,a=>a.slot===1);
  assert.ok(u.open[1]&&!u.open[0]);
  u.open.fill(true,1);
  answer(g,w,a=>a.type==='end');
  play(g,c,2,u);answer(g,c);
  assert.equal(view(g,v).players[2].witch,null);
  assert.ok(!g.history.some(e=>e.text.includes('属于')));
  answer(g,c,a=>a.type==='end');
  g.deck=[0,-1,-2];
  draw(g,v);answer(g,v,a=>a.slots.join()==='2,3');answer(g,w,a=>a.slot===3);
  for(const p of [w,c,v]) answer(g,p,a=>a.slot===0);
  assert.ok(v.notes[0].includes('混洗牌堆'));
});
test('2/3-seat games and all four variants combined finish without ghost or dead-seat prompts',()=>{
  for(const n of [2,3,4,7,12]) for(let k=0;k<20;k++) {
    const g=table(n,{mix:true,silent:true,two:true,extra:true});
    start(g);
    for(let step=0;step<2000&&!g.winner;step++) {
      const p=g.players.find(t=>needs(g,t));
      assert.ok(p?.alive&&!p.ghost,g.phase);
      assert.ok(g.players.filter(t=>t.ghost).every(t=>!needs(g,t)));
      act(g,p,plan(g,p));
    }
    assert.ok(g.winner);
  }
});

test('p.17 — night can flip both special cards, town priority applies before elimination',()=>{
  const g=setup(3,{witch:0,cop:0});
  const [w,,b]=g.players;
  g.deck=[0,-2];
  draw(g,w);pick(g,w,w);pass(g,w);
  for(const p of g.players.filter(t=>!t.ghost)) pass(g,p);
  assert.equal(g.phase,'wound');
  answer(g,b,a=>a.slots.join()==='0,1');
  assert.equal(g.winner,'村民');
  assert.ok(!w.alive);
});
test('p.16–17 — Night discarded during inspection, protected ghost, resume second discard',()=>{
  const g=setup(2);
  const [w,x,c]=g.players;
  g.deck=[-2,1,2];
  answer(g,w,a=>a.type==='peek'&&a.target===x.id);
  answer(g,w);
  assert.equal(g.phase,'night');
  pick(g,w,x);pick(g,c,x);
  pass(g,w);pass(g,c);
  assert.ok(x.open.every(flag=>!flag));
  assert.deepEqual(g.trash,[-2,1]);
  assert.deepEqual(g.deck,[2]);
  assert.equal(g.turn,c.id);
  assert.equal(w.hand.length,3);
});
