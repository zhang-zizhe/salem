'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,act,view,needs,expire,reset,plan}=require('../game');

function setup(witches=2) {
  const players=Array.from({length:8},(_,i)=>({id:'p'+i,name:'Player '+i}));
  const g={players};
  start(g);
  // Seat 7 is the Constable. Some voters may be converts without a Witch card.
  g.players.forEach((p,i)=>{
    p.witch=i<witches;
    p.ids.fill(14);
    if(i<Math.min(witches,2))p.ids[0]=12;
    if(i===7)p.ids[0]=13;
    act(g,p,{type:'answer',serial:g.serial,index:0});
  });
  assert.equal(g.phase,'dawn');
  return g;
}
function vote(g,i,target) {
  const p=g.players[i],id=g.players[target].id;
  const index=view(g,p).actions.findIndex(a=>a.target===id);
  act(g,p,{type:'answer',index,serial:g.serial});
}
function chat(g,i,text,serial=g.serial) {
  act(g,g.players[i],{type:'witchChat',text,serial});
}

test('Dawn: live private picks, chat and changes before and after the first split',()=>{
  const g=setup(),[a,b,c,d]=g.players;
  const serial=g.serial;
  vote(g,0,2);
  assert.ok(!needs(g,a)&&needs(g,b));
  assert.equal(g.deadline,null);
  assert.deepEqual(view(g,b).council.votes,[{id:a.id,target:c.id},{id:b.id,target:null}]);
  vote(g,0,3);
  assert.equal(view(g,b).council.votes[0].target,d.id);
  chat(g,1,'  请改投 3 号  ');
  assert.deepEqual(view(g,a).council.messages,[{id:b.id,text:'请改投 3 号'}]);
  assert.throws(()=>chat(g,2,'spoof'));
  assert.throws(()=>chat(g,1,' '));
  assert.throws(()=>chat(g,1,'a'.repeat(101)));
  assert.throws(()=>vote(g,2,1));
  assert.throws(()=>act(g,a,{type:'say',text:'public'}));
  assert.throws(()=>act(g,b,{type:'answer',serial,index:-1}));
  vote(g,1,2);
  assert.equal(g.phase,'dawn');
  assert.equal(g.serial,serial);
  assert.ok(view(g,b).seconds>=29&&view(g,b).seconds<=30);
  for(const player of g.players.slice(2)) {
    const state=view(g,player);
    assert.ok(!('council' in state));
    assert.equal(state.seconds,null);
    assert.deepEqual(state.actions,[]);
    assert.equal(state.players[0].witch,null);
    assert.ok(!JSON.stringify(state).includes('请改投'));
  }
  const deadline=g.deadline;
  vote(g,1,1);
  chat(g,0,'OK');
  assert.equal(g.deadline,deadline);
  vote(g,0,1);
  assert.equal(g.phase,'day');
  assert.equal(g.turn,b.id);
  assert.equal(g.deadline,null);
  assert.equal(view(g,a).council,undefined);
  assert.ok(!JSON.stringify(g.history).includes('请改投'));
  assert.throws(()=>chat(g,0,'late',serial));
  assert.throws(()=>chat(g,0,'late'));
});

test('A split resolves only at the fixed deadline using the latest votes and only the top targets',()=>{
  for(const picks of [[5,6],[5,5,6],[5,5,6,6,7]]) {
    const g=setup(picks.length);
    picks.forEach((target,i)=>vote(g,i,target));
    const deadline=g.deadline;
    assert.ok(deadline);
    expire(g,deadline-1);
    assert.equal(g.phase,'dawn');
    if(picks.length===3)vote(g,0,6);
    expire(g,deadline);
    assert.equal(g.phase,'day');
    assert.ok([g.players[5].id,g.players[6].id].includes(g.turn));
    if(picks.length===3)assert.equal(g.turn,g.players[6].id);
    assert.equal(g.players.filter(p=>p.gear.includes(15)).length,1);
    assert.ok(g.players.every(p=>!view(g,p).council));
  }
});

test('Night: rebuild the electorate, exclude the dead and keep guard and confession separate',()=>{
  const g=setup(),[a,b,c,d,e,,,cop]=g.players;
  chat(g,0,'first round');
  vote(g,0,3);vote(g,1,3);
  assert.equal(g.turn,d.id);
  b.alive=false;
  c.witch=true;
  g.deck=[0,-2];
  act(g,d,{type:'answer',serial:g.serial,index:view(g,d).actions.findIndex(a=>a.type==='draw')});
  assert.equal(g.phase,'night');
  assert.deepEqual(view(g,c).council.votes.map(v=>v.id),[a.id,c.id]);
  assert.deepEqual(view(g,c).council.messages,[]);
  assert.ok(!view(g,b).council);
  assert.throws(()=>chat(g,1,'after death'));
  assert.throws(()=>vote(g,1,0));
  vote(g,0,4);vote(g,2,3);
  chat(g,0,'protect our pick');
  assert.ok(!view(g,cop).council&&!view(g,cop).seconds);
  vote(g,2,4);
  assert.equal(g.phase,'guard');
  assert.equal(view(g,a).council,undefined);
  assert.ok(!JSON.stringify(view(g,cop)).includes('protect our pick'));
  vote(g,7,4);
  assert.equal(g.phase,'confess');
  expire(g,g.deadline);
  assert.ok(e.alive);
  assert.equal(g.day,2);
  assert.ok(!JSON.stringify(g.history).includes('protect our pick'));
});

test('A bot follows a human consensus. A reset discards a split, timer and whispers.',()=>{
  const g=setup(),[a,b]=g.players;
  b.bot=true;
  act(g,b,plan(g,b));
  vote(g,0,0);
  assert.equal(g.phase,'day');
  assert.equal(g.turn,a.id);
  const split=setup();
  vote(split,0,2);vote(split,1,3);
  for(let i=0;i<25;i++)chat(split,0,'private '+i);
  assert.equal(view(split,split.players[1]).council.messages.length,20);
  const old=split.serial;
  reset(split);
  assert.equal(split.deadline,null);
  assert.equal(split.prompt,null);
  assert.ok(!JSON.stringify(view(split,split.players[1])).includes('private'));
  start(split);
  assert.throws(()=>chat(split,0,'stale',old));
});
