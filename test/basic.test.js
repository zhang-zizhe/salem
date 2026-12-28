'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,reset,act,view,plan,needs}=require('../game');

function basic(n,variants={}) {
  const players=Array.from({length:n},(_,i)=>({id:'p'+i,name:'玩家'+i}));
  const g={players,variants:{basic:true,...variants}};
  start(g);
  return g;
}

test('基础版 2–12 席直接进入黎明，保留身份、手牌和隐私',()=>{
  for(let n=2;n<=12;n++) {
    const g=basic(n);
    const ids=g.players.flatMap(p=>p.ids);
    assert.equal(ids.filter(x=>x===12).length,n<6?1:2);
    assert.equal(ids.filter(x=>x===13).length,1);
    assert.equal(g.players.length,Math.max(n,4));
    const voters=g.players.filter(p=>p.witch&&!p.ghost);
    assert.equal(g.phase,voters.length?'dawn':'day');
    for(const p of g.players) {
      assert.deepEqual(p.choices,[]);
      assert.equal(p.job,null);
      if(p.ghost) continue;
      const s=view(g,p);
      assert.ok(s.variants.basic);
      assert.equal(s.hand.length,3);
      for(const t of s.players) {
        assert.equal(t.job,null);
        assert.equal(t.skill,null);
        assert.equal(t.limit,7);
        assert.equal(t.count,3);
        assert.equal(t.ids.length,n<8?5:n<10?4:3);
        if(t.id===p.id) assert.deepEqual(t.ids,p.ids);
        else assert.ok(t.ids.every(x=>x===null));
      }
      if(g.phase==='dawn') assert.equal(s.actions.length,p.witch?g.players.length:0);
    }
  }
});

test('基础版夜袭、警长保护、自首仍可用',()=>{
  const g=basic(4);
  const witch=g.players.find(p=>p.witch);
  const cop=g.players.find(p=>p.ids.includes(13));
  const victim=g.players.find(p=>p!==cop&&p!==witch);
  const answer=(p,match)=>{
    const index=view(g,p).actions.findIndex(match);
    assert.notEqual(index,-1,g.phase);
    act(g,p,{type:'answer',index,serial:g.serial});
  };
  answer(witch,a=>a.target===witch.id);
  assert.equal(g.phase,'day');
  g.deck=[0,-2];
  answer(witch,a=>a.type==='draw');
  assert.equal(g.phase,'night');
  answer(witch,a=>a.target===victim.id);
  assert.equal(g.phase,'guard');
  answer(cop,a=>a.target===victim.id);
  assert.equal(g.phase,'confess');
  for(const p of g.players) {
    assert.ok(view(g,p).actions.some(a=>a.type==='flip'));
    assert.ok(!view(g,p).actions.some(a=>a.type==='free'));
    answer(p,a=>a.type==='pass');
  }
  assert.ok(victim.alive);
  assert.equal(g.day,2);
  assert.equal(g.phase,'day');
});

test('同一房间可在两版间切换，重开清除上局角色',()=>{
  const g=basic(4,{extra:true});
  assert.equal(g.players.flatMap(p=>p.ids).filter(n=>n===12).length,2);
  reset(g);
  g.variants.basic=false;
  start(g);
  assert.equal(g.phase,'opening');
  assert.ok(g.players.every(p=>p.choices.length===2&&p.job!=null));
  reset(g);
  g.variants.basic=true;
  start(g);
  assert.equal(g.phase,'dawn');
  assert.ok(g.players.every(p=>p.choices.length===0&&p.job===null));
  assert.ok(g.rules.extra);
});

test('基础版整局无角色操作，兼容幽灵和标准局的进阶规则',()=>{
  for(let n=2;n<=12;n++) for(const enabled of [false,true]) {
    const g=basic(n,{mix:enabled,silent:enabled,two:enabled,extra:enabled});
    if(n<4) assert.deepEqual(g.rules,{basic:true});
    for(let step=0;step<2000&&!g.winner;step++) {
      const p=g.players.find(t=>needs(g,t));
      assert.ok(p?.alive&&!p.ghost,g.phase);
      assert.ok(!['opening','bonus','order','salvage','inherit'].includes(g.phase));
      assert.ok(g.prompt.actions[p.id].every(a=>!a.witness&&!['sort','salvage','free','job'].includes(a.type)));
      act(g,p,plan(g,p));
    }
    assert.ok(g.winner);
  }
});
