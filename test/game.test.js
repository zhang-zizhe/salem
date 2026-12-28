const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,act,view,plan,needs}=require('../game');
const table=n=>({players:Array.from({length:n},(_,i)=>({name:'玩家'+i,id:'id'+i}))});
const move=(g,p,a)=>act(g,p,{phase:g.phase,serial:g.serial,...a});
const auto=g=>{
  const p=g.players.find(t=>needs(g,t));
  assert.ok(p,'no active seat: '+g.phase);
  move(g,p,plan(g,p));
};
test('4–12 seats: full games, conservation, hidden information and progress',()=>{
  const events=new Set();
  for(let n=4;n<=12;n++) for(let round=0;round<12;round++) {
    const g=table(n);
    start(g);
    for(let i=0;i<1800 && !g.winner;i++) {
      events.add(g.phase);
      const viewer=g.players[i%n], state=view(g,viewer);
      assert.ok(!('deck' in state || 'votes' in state || 'attack' in state));
      assert.equal(g.players.flatMap(p=>p.ids).filter(k=>k===13).length,1);
      assert.equal(g.players.flatMap(p=>p.ids).filter(k=>k===12).length,[4,5].includes(n)?1:2);
      for(const t of state.players) {
        assert.ok(!('hand' in t || 'token' in t));
        if(t.id!==viewer.id && t.alive) t.ids.forEach((c,j)=>assert.equal(c===null,!t.open[j]));
      }
      auto(g);
    }
    assert.ok(g.winner,'did not finish');
    assert.ok(view(g,g.players[0]).players.every(t=>t.ids.every(Number.isInteger)));
  }
  for(const phase of ["day","night","dawn","cat","exchange","trial","confess","guard"]) assert.ok(events.has(phase));
});
const {expire}=require('../game');
const answer=(g,p,fn=()=>true)=>{
  const index=view(g,p).actions.findIndex(fn);
  assert.notEqual(index,-1,g.phase);
  move(g,p,{type:'answer',index});
};
function arrange() {
  const g=table(4);
  start(g);
  const [w,c,u,v]=g.players;
  for(const p of g.players) {
    p.ids.fill(14);p.witch=p===w;p.hand=[0,1,2];
    answer(g,p);
  }
  w.ids[0]=12;c.ids[0]=13;
  [w,c,u,v].forEach((p,i)=>{p.job=[3,9,13,14][i]});
  answer(g,w,a=>a.target===u.id);
  return {g,w,c,u,v};
}
test('rulebook p.3 — full setup table, deck, 7-player choice',()=>{
  for(let n=4;n<=12;n++) {
    const g=table(n); start(g);
    assert.ok(g.players.every(p=>p.choices.length===(n<=7?2:1)&&p.ids.length===[5,5,5,5,4,4,3,3,3][n-4]&&p.hand.length===3));
    const ids=g.players.flatMap(p=>p.ids);
    assert.equal(ids.filter(i=>i===14).length,[18,23,27,32,29,33,27,30,33][n-4]);
    assert.equal(g.deck.length+3*n,58);
    assert.equal(g.deck.at(-1),-2);
    assert.ok(g.deck.includes(-1));
  }
});
test('p.7 — Conspiracy drawer picks cat slot, simultaneous selection, permanent allegiance and moved constable',()=>{
  const {g,w,c,u,v}=arrange();
  answer(g,u,a=>a.type==='draw'&&(g.deck=[0,0,-1,0,1,-2]));
  answer(g,v,a=>a.type==='draw');
  assert.equal(g.phase,'cat');
  assert.equal(needs(g,u),false);
  answer(g,v,a=>a.slot===1);
  assert.ok(u.open[1]);
  assert.equal(g.phase,'exchange');
  for(const p of g.players) answer(g,p,a=>a.slot===0);
  assert.equal(w.ids[0],13);assert.equal(c.ids[0],14);
  assert.ok(w.witch&&v.witch);
  assert.equal(v.ids[0],12);
  assert.equal(g.turn,w.id);
});
test('p.8–10 — self target, protection, confession, and resume second draw',()=>{
  const {g,w,c,u}=arrange();
  g.deck=[-2];g.trash=[0,1,-1,1,0];
  const before=u.hand.length;
  answer(g,u,a=>a.type==='draw');
  assert.equal(g.phase,'night');
  answer(g,w,a=>a.target===w.id);
  assert.equal(g.phase,'guard');
  assert.ok(!view(g,c).actions.some(a=>a.target===c.id));
  answer(g,c,a=>a.target===w.id);
  assert.equal(g.phase,'confess');
  expire(g,Date.now()+31000);
  if(g.phase==='cat') {
    answer(g,u,a=>a.slot===2);
    for(const p of g.players) answer(g,p,a=>a.slot===3);
  } else assert.equal(u.hand.length,before+1);
  assert.ok(w.alive);
  assert.equal(g.day,2);
});
test('p.11 — two Matchmakers stacked are discarded',()=>{
  const {g,u,v}=arrange();
  v.hand=[10,10];
  answer(g,u,a=>a.type==='draw'&&(g.deck=[0,0,-2]));
  for(let i=0;i<2;i++) answer(g,v,a=>a.n===10&&a.target===u.id);
  assert.deepEqual(u.gear,[15]);
  assert.deepEqual(g.trash,[10,10]);
});
test('5th printing p.13 — lethal player chooses either death order regardless of direct victim',()=>{
  for(const hitWitch of [false,true]) for(const firstWitch of [false,true]) {
    const {g,w,c,u,v}=arrange();
    w.gear=[10];c.gear=[10];c.ids.fill(14);
    u.witch=v.witch=true;
    const target=hitWitch?w:c;
    target.open.fill(true,1);
    answer(g,u,a=>a.n===2&&a.target===target.id);
    answer(g,u);
    assert.equal(g.phase,'deathOrder');
    assert.equal(view(g,v).actions.length,0);
    answer(g,u,a=>a.target===(firstWitch?w:c).id);
    assert.equal(g.winner,firstWitch?'村民':'女巫');
    assert.ok(!w.alive&&!c.alive);
  }
});
test('p.5–6 — action validation, hourglass, excess accusation discarded',()=>{
  const {g,w,u,v}=arrange();
  assert.throws(()=>move(g,w,{type:'answer',index:0}));
  v.red=[0,0,0,0,0];
  answer(g,u,a=>a.n===1&&a.target===v.id);
  assert.equal(g.phase,'trial');
  answer(g,u);
  assert.deepEqual(v.red,[]);
  assert.ok(!view(g,u).actions.some(a=>a.type==='draw'));
  move(g,u,{type:'timer'});
  expire(g,Date.now()+31000);
  assert.equal(g.turn,v.id);
});
