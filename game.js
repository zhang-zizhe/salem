'use strict';
// Preserve player-supplied names and chat. Translate only system events and bot labels.
const dictionary=require('./public/en');
const term=key=>Object.hasOwn(dictionary,key)?dictionary[key]:key;
const displayEn=p=>(p.bot||p.ghost)?term(p.name):p.name;
const {randomInt}=require('node:crypto');
const {CARDS,JOBS}=require('./public/data');
const choose=a=>a[randomInt(a.length)];
function shuffle(a) {
  for(let i=a.length-1;i>0;i--) {
    const j=randomInt(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function check(ok,msg='当前无法执行这项操作') {if(!ok) throw new Error(msg)}
const living=g=>g.players.filter(p=>p.alive);
const actors=g=>living(g).filter(p=>!p.ghost);
const find=(g,id)=>g.players.find(p=>p.id===id);
const slots=p=>p.ids.map((_,i)=>i).filter(i=>!p.open[i]);
const sheriff=p=>slots(p).some(i=>p.ids[i]===13);
const blue=n=>[8,9,10,15].includes(n);
const banned=n=>blue(n)||n===3||n===11;
const unique=a=>[...new Set(a)];
const count=(a,n)=>a.filter(c=>c===n).length;
const take=(a,n)=>a.splice(a.indexOf(n),1)[0];
const picks=p=>slots(p).map(slot=>({type:'flip',slot}));
function pairs(p) {
  const ids=slots(p);
  if(ids.length===1) return [{type:'pair',slots:ids}];
  return ids.flatMap((slot,i)=>ids.slice(i+1).map(j=>({type:'pair',slots:[slot,j]})));
}
function neighbor(g,p,step=1) {
  let i=g.players.indexOf(p),n=g.players.length;
  do {i=(i+n+step)%n} while(!g.players[i].alive);
  return g.players[i];
}
function nextActor(g,p) {
  let t=neighbor(g,p);
  while(t.ghost) t=neighbor(g,t);
  return t;
}
const skill=(g,p)=>g.small||g.rules.basic?null:p.job===6?neighbor(g,p,-1).job:p.job;
const limit=(g,p)=>skill(g,p)===4?8:7;
function points(g,p) {
  const value=skill(g,p)===2?1:3;
  return p.red.reduce((s,n)=>s+(n===0?1:n===1?value:7),0);
}
function log(g,text,author='',en,by=author) {
  g.history.push({text,author,en,by,d:g.day});
  if(g.history.length>160) g.history.shift();
}
function discard(g,...cards) {
  g.trash.push(...cards.filter(n=>!g.duel||!banned(n)));
}
function restock(g) {
  if(g.deck.length) return;
  const pool=g.trash.splice(0);
  const night=pool.includes(-2);
  if(night) take(pool,-2);
  g.deck=shuffle(pool);
  if(night) g.deck.push(-2);
}
function reset(g) {
  g.players=g.players.filter(p=>!p.ghost);
  g.phase='lobby';
  g.flow=g.prompt=g.deadline=g.turnDeadline=null;
  g.small=false;
}
function start(g) {
  const seated=g.players.filter(p=>!p.ghost);
  check(seated.length>=2&&seated.length<=12,'需要 2～12 人，可添加电脑补位');
  g.small=seated.length<4;
  g.rules=g.small?{basic:!!g.variants?.basic}:{...g.variants};
  g.players=[];
  seated.forEach((p,i)=>{
    g.players.push(p);
    if(i<4-seated.length) {
      const name='幽灵'+(i+1);
      g.players.push({id:'ghost-'+i,name,ghost:true,online:true,bot:false});
    }
  });
  const n=g.players.length, size=n<8?5:n<10?4:3;
  const witches=(n<6?1:2)+Number(!!g.rules.extra);
  const ids=shuffle([13,...Array(witches).fill(12),...Array(n*size-witches-1).fill(14)]);
  const deck=shuffle(CARDS.slice(0,12).flatMap((c,i)=>Array(c[2]).fill(i)));
  const jobs=g.rules.basic?[]:shuffle(JOBS.map((_,i)=>i));
  Object.assign(g,{day:1,history:[],deck,trash:[],turn:null,winner:null,played:false,duel:false,
    turnDeadline:null,lastTurned:null,loser:null,reason:'',onTrial:new Set()});
  for(const p of g.players) {
    const choices=jobs.splice(0,!g.small&&n<=7?2:1);
    Object.assign(p,{ids:ids.splice(0,size),open:Array(size).fill(false),choices,job:choices[0]??null,
      hand:deck.splice(0,3),gear:[],red:[],skip:0,alive:true,notes:[],notesEn:[],allies:[],uses:{},last:false,lastRed:null});
    p.witch=p.ids.includes(12);
  }
  deck.push(-1);
  shuffle(deck).push(-2);
  g.flow=gameplay(g);
  advance(g);
}

// A yielded prompt is a server-owned list of legal actions per seat.
// Interrupts such as a Night from a bonus draw resume at the exact call site.
function advance(g,answer) {
  const {done,value}=g.flow.next(answer);
  g.serial=(g.serial||0)+1;
  g.answers={};
  g.prompt=value;
  g.phase=done?'over':value.phase;
  // The hourglass belongs to this turn. Sub-prompts (e.g. a trial)
  // cannot erase it, nor can they force an answer to an unrelated question.
  g.deadline=g.phase==='day'?g.turnDeadline:value?.seconds?Date.now()+value.seconds*1000:null;
  if(done) log(g,g.winner+'阵营获胜，身份全部公开。', '', term(g.winner)+" team wins. All trials revealed.");
}
function* ask(phase,players,choices,info={},seconds=0) {
  const actions={};
  for(const p of players) actions[p.id]=choices(p);
  return yield {phase,actions,info,seconds};
}
function* one(phase,p,options,extra={},seconds=0) {
  const answers=yield* ask(phase,[p],()=>options,{actor:p.id,...extra},seconds);
  return answers[p.id];
}
function teams(g) {
  const witches=living(g).filter(t=>t.witch);
  for(const p of witches) p.allies=witches.map(t=>t.id);
  return witches;
}
function* selectWitches(g,phase) {
  const witches=teams(g).filter(p=>!p.ghost);
  if(!witches.length) return choose(living(g));
  // Keep the electorate and chat on this prompt, never on the public info or history.
  const voters=witches.map(p=>p.id);
  const targets=living(g).map(t=>({type:'target',target:t.id}));
  const actions=Object.fromEntries(voters.map(id=>[id,targets]));
  const council=voters.length>1?{voters,messages:[]}:null;
  const votes=yield {phase,actions,council};
  const ids=Object.values(votes).map(x=>x.target);
  const best=Math.max(...ids.map(id=>count(ids,id)));
  const leaders=unique(ids.filter(id=>count(ids,id)===best));
  return find(g,leaders.length===1&&!g.legacyVotes?leaders[0]:choose(leaders));
}
function councilFor(g,p) {
  const council=g.prompt?.council;
  return p.alive&&p.witch&&!p.ghost&&council?.voters.includes(p.id)?council:null;
}
function resolveVotes(g,council) {
  const {voters}=council;
  // Computer seats should not force a split once all human voters agree.
  const humans=voters.filter(id=>!find(g,id).bot);
  if(humans.length&&humans.every(id=>g.answers[id].target===g.answers[humans[0]].target)) {
    for(const id of voters) if(find(g,id).bot) g.answers[id]=g.answers[humans[0]];
  }
  if(voters.every(id=>g.answers[id].target===g.answers[voters[0]].target)) advance(g,g.answers);
  else g.deadline??=Date.now()+30000;
}
function checkWin(g) {
  if(g.winner) return;
  if(g.small) {
    const shown=n=>g.players.some(p=>p.ids.some((id,i)=>id===n&&p.open[i]));
    if(shown(12)) {g.winner='村民';g.reason='女巫牌已揭开'}
    else if(shown(13)) {g.winner='女巫';g.reason='警长牌已揭开'}
    else if(g.players.some(t=>!t.alive)) {g.winner='女巫';g.reason='有玩家或幽灵出局'}
    else if(actors(g).every(t=>t.witch)) {
      g.winner='女巫';
      g.loser=g.lastTurned;
      g.reason='所有非幽灵玩家都已成为女巫，最后转变者落败';
    }
    return;
  }
  const left=living(g);
  if(!left.some(t=>t.ids.includes(12))) g.winner='村民';
  else if(left.every(t=>t.witch)) g.winner='女巫';
}
function duel(g) {
  if(g.winner||g.duel||living(g).length!==2) return;
  g.duel=true;
  for(const p of living(g)) {
    p.hand=p.hand.filter(n=>!banned(n));
    p.gear=[];
  }
  g.deck=g.deck.filter(n=>!banned(n));
  g.trash=g.trash.filter(n=>!banned(n));
  log(g,'最终对决，移除全部蓝牌、抢劫和嫁祸。', '', "Final duel. Blue cards, Robbery and Scapegoat removed.");
}
// Resolve one death, including inheritance. If this determines the winner
// the second death of a linked pair must not overwrite that result.
function* removePlayer(g,p) {
  const heirs=living(g).filter(t=>t!==p&&skill(g,t)===5).sort((a,b)=>a.job===5?-1:1);
  p.alive=false;
  p.open.fill(true);
  const loot=[...p.hand.splice(0),...p.gear.splice(0)];
  discard(g,...p.red.splice(0),...Array(p.skip).fill(6));
  p.skip=0;
  log(g,p.name+' 出局'+(g.rules.silent?'':'，属于'+(p.witch?'女巫':'村民')+'阵营')+'。', '', displayEn(p)+" was eliminated"+(g.rules.silent?'':" on the "+(p.witch?"Witch":"Villager")+" team")+". ");
  checkWin(g);
  if(g.winner||!heirs.length) discard(g,...loot);
  else if(heirs.length===1) heirs[0].hand.push(...loot);
  else {
    let i=0;
    while(loot.length) {
      const heir=heirs[i++%2];
      const a=yield* one('inherit',heir,unique(loot).map(n=>({type:'take',n})));
      heir.hand.push(take(loot,a.n));
    }
  }
}
function* die(g,p,cause) {
  const partner=p.gear.includes(10)&&living(g).find(t=>t!==p&&t.gear.includes(10)&&skill(g,t)!==7);
  const victims=partner?[p,partner]:[p];
  const martha=!g.small&&!g.rules.basic&&living(g).find(t=>t.job===6&&!victims.includes(t));
  const below=martha&&points(g,martha)<limit(g,martha);
  if(partner&&!g.small) {
    // p. 13: only prompt when the two orders produce different winners.
    const rest=living(g).filter(t=>!victims.includes(t));
    if(victims.some(t=>!t.witch)&&victims.some(t=>t.ids.includes(12))
      &&rest.every(t=>t.witch&&!t.ids.includes(12))) {
      const chooser=cause?.alive?cause:nextActor(g,p);
      log(g,'情侣连死将决定胜负，由 '+chooser.name+' 决定谁先出局。', '', "Linked deaths decide the game. "+displayEn(chooser)+" chooses who dies first.");
      const first=yield* one('deathOrder',chooser,victims.map(t=>({
        type:'first',target:t.id,result:t.ids.includes(12)?'村民':'女巫'
      })));
      if(first.target===partner.id) victims.reverse();
    }
  }
  for(const t of victims) yield* removePlayer(g,t);
  duel(g);
  // Re-evaluate after every death, even in the middle of a draw or Night.
  if(!g.winner&&below&&martha.alive&&!g.onTrial.has(martha.id)&&points(g,martha)>=limit(g,martha)) {
    const source=find(g,martha.lastRed);
    const judge=source?.alive&&source!==martha?source:nextActor(g,martha);
    log(g,'裁缝的复制能力变化，现有指控已达到审判门槛。', '', "The Seamstress changed abilities. Existing charges now trigger a trial.");
    yield* trial(g,judge,martha,false);
  }
}
function* reveal(g,p,selection,cause,confess=false) {
  for(const i of [selection].flat()) {
    p.open[i]=true;
    log(g,p.name+' 的 '+(i+1)+' 号身份是「'+CARDS[p.ids[i]][0]+'」。', '', displayEn(p)+"’s card "+(i+1)+" is "+term(CARDS[p.ids[i]][0])+".");
  }
  if(p.ids.some((id,i)=>id===12&&p.open[i])||!slots(p).length) yield* die(g,p,cause);
  if(g.small) checkWin(g);
  if(!confess&&!g.winner) {
    for(const t of living(g)) {
      if(!g.winner&&t!==p&&t.alive&&skill(g,t)===8) {
        const a=yield* one('bonus',t,[{type:'bonus',num:1},{type:'pass'}]);
        if(a.type==='bonus') yield* draw(g,t,1);
      }
    }
  }
}
function* chooseReveal(g,phase,actor,target) {
  if(!actor.alive) return choose(slots(target));
  const split=g.rules.two&&actor!==target&&slots(target).length>=4;
  const a=yield* one(phase,actor,split?pairs(target):picks(target),{target:target.id,split});
  if(!split) return a.slot;
  const chosen=yield* one('pickOne',target,a.slots.map(slot=>({type:'flip',slot})));
  return chosen.slot;
}
function* conspiracy(g,drawer) {
  log(g,drawer.name+' 抽到传染。', '', displayEn(drawer)+" drew Conspiracy.");
  const cat=living(g).find(t=>t.gear.includes(15));
  if(cat&&skill(g,cat)!==7) {
    const slot=yield* chooseReveal(g,'cat',drawer,cat);
    yield* reveal(g,cat,slot,drawer);
  }
  if(g.winner) return;
  const left=living(g);
  // Receiving seats choose from their left. When a ghost receives,
  // the giver's next non-ghost on the left chooses the outgoing slot.
  // The proxy decision is sealed with the delegate's own pick.
  const delegates=new Map();
  for(const ghost of left.filter(t=>t.ghost)) {
    const giver=neighbor(g,ghost);
    delegates.set(nextActor(g,giver),{ghost,giver});
  }
  const choices=yield* ask('exchange',actors(g),p=>{
    const options=picks(neighbor(g,p));
    if(!delegates.has(p)) return options;
    const {ghost,giver}=delegates.get(p);
    return options.flatMap(a=>slots(giver).map(extra=>({...a,extra,proxy:giver.id,ghost:ghost.id})));
  });
  for(const [delegate,{ghost}] of delegates) choices[ghost.id]={slot:choices[delegate.id].extra};
  const moves=left.map(p=>{
    const from=neighbor(g,p),slot=choices[p.id].slot;
    const out=choices[neighbor(g,p,-1).id].slot;
    return {p,from,out,n:from.ids[slot],old:p.ids[out]};
  });
  const mixed=g.rules.mix?shuffle(moves.map(m=>m.n)):null;
  for(const {p,from,out,n:original,old} of moves) {
    const n=mixed?mixed.pop():original;
    p.ids[out]=n;
    if(n===12&&!p.witch&&!p.ghost) g.lastTurned=p.id;
    if(n===12) p.witch=true;
    note(g,p,'传出'+CARDS[old][0]+'，从 '+(mixed?'混洗牌堆':from.name)+' 收到'+CARDS[n][0]+'（'+(out+1)+' 号位）', "Passed "+term(CARDS[old][0])+". From "+(mixed?"the shuffled pile":displayEn(from))+" received "+term(CARDS[n][0])+" ("+(out+1)+")");
  }
  log(g,(mixed?'混洗':'')+'传染完成，请重新查看自己的身份。', '', (mixed?"Shuffled ":'')+"Conspiracy finished. Check your trials again.");
  checkWin(g);
}
function note(g,p,text,en) {
  p.notes.unshift('第 '+g.day+' 天 · '+text);
  p.notes=p.notes.slice(0,12);
  p.notesEn.unshift('Day '+g.day+' · '+en);
  p.notesEn.length=p.notes.length;
}
function* night(g,drawer) {
  log(g,'夜幕降临，女巫秘密选择目标。', '', "Night falls. Witches choose secretly.");
  const target=yield* selectWitches(g,'night');
  const cop=actors(g).find(sheriff);
  let guard;
  if(cop) {
    const options=living(g).filter(t=>g.small||t!==cop).map(t=>({type:'target',target:t.id}));
    if(g.small) options.push({type:'pass'});
    const a=yield* ask('guard',[cop],()=>options);
    guard=find(g,a[cop.id].target);
    if(guard) log(g,'警长保护了 '+guard.name+'。', '', "The Constable protected "+displayEn(guard)+". ");
  }
  const conf=yield* ask('confess',actors(g),p=>{
    const list=[{type:'pass'},...picks(p)];
    if(skill(g,p)===14&&!p.uses[14]) list.push({type:'free'});
    return list;
  },{},30);
  for(const p of actors(g)) {
    if(!p.alive) continue;
    if(conf[p.id].type==='flip') yield* reveal(g,p,conf[p.id].slot,p,true);
    if(conf[p.id].type==='free') {p.uses[14]=1;log(g,p.name+' 使用总督特权自首。', '', displayEn(p)+" confessed as Governor.")}
    if(g.winner) return;
  }
  log(g,'女巫选择了 '+target.name+'。', '', "Witches chose "+displayEn(target)+". ");
  if(target.alive) {
    if(target===guard||(conf[target.id]&&conf[target.id].type!=='pass')||target.gear.includes(8)) log(g,target.name+' 避过夜袭。', '', displayEn(target)+" survived the night.");
    else if(g.small) {
      const chooser=nextActor(g,target);
      const a=yield* one('wound',chooser,pairs(target),{target:target.id});
      yield* reveal(g,target,a.slots,chooser);
    } else yield* die(g,target,drawer);
  }
  if(!g.winner) g.day++;
}
function* draw(g,p,num,regular=false,burn=false) {
  let simple=0;
  for(let i=0;i<num&&p.alive&&!g.winner;i++) {
    restock(g);
    if(!g.deck.length) break;
    const n=g.deck.shift();
    if(n===-1) yield* conspiracy(g,p);
    else if(n===-2) yield* night(g,p);
    else if(burn) {
      discard(g,n);
      log(g,'查验弃牌 · '+CARDS[n][0], '', "Discarded after inspection · "+term(CARDS[n][0]));
    }
    else {
      p.hand.push(n);
      if(n===0) simple++;
    }
    if(n<0) discard(g,n);
    if(!g.deck.length) restock(g);
    if(regular&&i===1&&simple===2&&p.alive&&skill(g,p)===3) {
      log(g,p.name+' 展示两张指控，再抽一张。', '', displayEn(p)+" showed two Accusations and drew one more.");
      num++;
    }
  }
}
function* inspect(g,p,ghost) {
  const {slot}=yield* one('inspect',p,picks(ghost),{target:ghost.id});
  const n=ghost.ids[slot];
  note(g,p,'查验 '+ghost.name+' 看到了「'+CARDS[n][0]+'」，其暗牌已洗混。', "Inspected "+displayEn(ghost)+" and saw "+term(CARDS[n][0])+". Their hidden cards were shuffled.");
  const indexes=slots(ghost);
  const hidden=shuffle(indexes.map(i=>ghost.ids[i]));
  indexes.forEach((i,j)=>{ghost.ids[i]=hidden[j]});
  log(g,p.name+' 查验了 '+ghost.name+'，暗牌已洗混，弃掉牌顶两张。', '', displayEn(p)+" inspected "+displayEn(ghost)+". Hidden cards shuffled and two discarded.");
  yield* draw(g,p,2,false,true);
}
function legal(g,p) {
  const others=living(g).filter(t=>t!==p),job=skill(g,p);
  const a=[{type:g.played?'end':'draw'}];
  if(!g.played) {
    if(g.small) for(const t of others.filter(t=>t.ghost)) a.push({type:'peek',target:t.id});
    if(job===12&&!p.uses[12]) a.push({type:'sort'});
    if(job===9&&(p.uses[9]||0)<2 && g.trash.some(n=>n>=0)) a.push({type:'salvage'});
  }
  for(const n of unique(p.hand)) for(const t of others) {
    const base={type:'play',n,target:t.id};
    if(n<=2&&t.gear.includes(9)) continue;
    if(n===3||n===11) {
      if(n===3 && !(t.red.length||t.gear.length||t.skip)) continue;
      if(n===11 && !t.hand.length) continue;
      for(const dest of others) if(dest!==t) a.push({...base,to:dest.id});
    } else if(n===4) {
      for(let i=1;i<=Math.min(3,count(t.red,0));i++) a.push({...base,remove:i});
      if(t.red.includes(1)) a.push({...base,remove:-1});
      if(job===13) a.push({...base,witness:true});
    } else if(n===7) {
      for(const equip of t.gear) a.push({...base,equip});
    } else a.push(base);
  }
  return a;
}
function* trial(g,p,t,allowAbility=true) {
  if(g.onTrial.has(t.id)) return;
  g.onTrial.add(t.id);
  try {
    yield* resolveTrial(g,p,t,allowAbility);
  } finally {
    g.onTrial.delete(t.id);
  }
}
function* resolveTrial(g,p,t,allowAbility) {
  log(g,t.name+' 受到审判。', '', displayEn(t)+" went to trial.");
  const job=skill(g,p);
  if(allowAbility&&(job===1||(job===0&&p.red.length))) {
    const a=yield* one('bonus',p,[job===1?{type:'bonus',num:2}:{type:'clear'},{type:'pass'}]);
    if(a.type==='bonus') yield* draw(g,p,2);
    if(a.type==='clear') discard(g,...p.red.splice(0));
  }
  if(g.winner||!t.alive) return;
  const slot=yield* chooseReveal(g,'trial',p,t);
  discard(g,...t.red.splice(0));
  t.lastRed=null;
  yield* reveal(g,t,slot,p);
}
function* play(g,p,a) {
  const n=take(p.hand,a.n),t=find(g,a.target),dest=find(g,a.to);
  g.played=true;
  log(g,p.name+' 对 '+t.name+' 使用「'+CARDS[n][0]+'」'+(dest?'，移给 '+dest.name:'')+'。', '', displayEn(p)+" targeted "+displayEn(t)+" with "+term(CARDS[n][0])+""+(dest?" and moved it to "+displayEn(dest):'')+". ");
  let accused;
  if(n<=2||a.witness) {
    t.red.push(n);
    accused=t;
  } else if(blue(n)) t.gear.push(n);
  else if(n===6) t.skip++;
  else {
    discard(g,n);
    if(n===3) {
      dest.skip+=t.skip;
      t.skip=0;
      dest.gear.push(...t.gear.splice(0));
      if(t.red.length) {dest.red.push(...t.red.splice(0));accused=dest}
    }
    if(n===4) {
      if(a.remove===-1) discard(g,take(t.red,1));
      else for(let i=0;i<a.remove;i++) discard(g,take(t.red,0));
    }
    if(n===5||n===11) {
      if(skill(g,t)===10) log(g,'乞丐免受纵火和抢劫。', '', "The Beggar is immune to Arson and Robbery.");
      else if(n===5) discard(g,...t.hand.splice(0));
      else dest.hand.push(...t.hand.splice(0));
    }
    if(n===7) discard(g,take(t.gear,a.equip));
  }
  const holder=dest||t;
  if(count(holder.gear,10)===2) {
    discard(g,take(holder.gear,10),take(holder.gear,10));
    log(g,'两张情侣牌在同一人面前，一起弃掉。', '', "Both Matchmakers reached one player and were discarded.");
  }
  if(accused) {
    accused.lastRed=p.id;
    if(points(g,accused)>=limit(g,accused)-Number(skill(g,p)===11)) yield* trial(g,p,accused);
  }
}
function* gameplay(g) {
  log(g,'身份牌已秘密发放。按座位号递增顺序行动。', '', "Trials dealt. Play follows seat order.");
  if(g.small) log(g,'幽灵模式 · 幽灵没有回合，全部角色技能停用。', '', "Ghost mode · Ghosts take no turns and all role abilities are off.");
  if(g.rules.basic) {
    log(g,'基础版 · 本局不发公开角色牌，所有人都没有角色技能。', '', "Basic · No public roles or role abilities.");
  } else {
    const selections=yield* ask('opening',actors(g),p=>p.choices.map(job=>({type:'job',job})));
    for(const t of actors(g)) t.job=selections[t.id].job;
  }
  let p=yield* selectWitches(g,'dawn');
  p.gear.push(15);
  log(g,'黑猫来到 '+p.name+' 身旁。', '', "Black Cat went to "+displayEn(p)+".");
  if(p.ghost) p=nextActor(g,p);
  log(g,p.name+' 先手。', '', displayEn(p)+" starts.");
  while(!g.winner) {
    g.turn=p.id;
    g.played=false;
    g.turnDeadline=null;
    if(p.skip) {p.skip--;discard(g,6);log(g,p.name+' 被拘留，跳过回合。', '', displayEn(p)+" was put in Stocks and skips a turn.")}
    else while(p.alive&&!g.winner) {
      const a=yield* one('day',p,legal(g,p));
      if(a.type==='play') {
        yield* play(g,p,a);
        continue;
      }
      if(a.type==='peek') yield* inspect(g,p,find(g,a.target));
      if(a.type==='sort') {
        p.uses[12]=1;
        const order=yield* one('order',p,[{type:'order',deck:[...g.deck]}],{},60);
        g.deck=order.deck;
        log(g,p.name+' 使用说书人的能力。', '', displayEn(p)+" used the Storyteller ability.");
      }
      if(a.type==='draw'||a.type==='sort') {
        log(g,p.name+' 选择抽牌。', '', displayEn(p)+" chose to draw.");
        yield* draw(g,p,2,true);
      }
      if(a.type==='salvage') {
        p.uses[9]=(p.uses[9]||0)+1;
        for(let i=0;i<2;i++) {
          const options=unique(g.trash.filter(n=>n>=0)).map(n=>({type:'take',n}));
          if(!options.length) break;
          if(i) options.push({type:'pass'});
          const pick=yield* one('salvage',p,options);
          if(pick.type==='pass') break;
          p.hand.push(take(g.trash,pick.n));
        }
        log(g,p.name+' 从弃牌堆取牌。', '', displayEn(p)+" took from the discard pile.");
      }
      break;
    }
    if(!g.winner) p=nextActor(g,p);
  }
}
function needs(g,p) {
  return !!(g.phase!=='lobby'&&g.prompt?.actions[p.id]&&!g.answers[p.id]);
}
function act(g,p,a) {
  check(!p.ghost,'幽灵没有行动回合');
  if(a.type==='say') {
    check(typeof a.text==='string'&&a.text.trim()&&a.text.length<=100,'请输入 1～100 字');
    if(!p.alive) {
      check(!p.last&&[...a.text.trim()].length<=3,'遗言仅限一次，最多三个字');
      p.last=true;
    } else check(['day','trial'].includes(g.phase),'仅限白天发言');
    log(g,a.text.trim(),p.name+(p.alive?'':' · 遗言'), a.text.trim(), displayEn(p)+(p.alive?'':" · Last words"));
    return;
  }
  check(a.serial===g.serial,'牌桌已更新，请重新操作');
  const council=councilFor(g,p);
  if(a.type==='witchChat') {
    check(council,'当前无法执行这项操作');
    check(typeof a.text==='string'&&a.text.trim()&&a.text.length<=100&&!/\p{Cc}/u.test(a.text),'请输入 1～100 字');
    council.messages.push({id:p.id,text:a.text.trim()});
    if(council.messages.length>20)council.messages.shift();
    return;
  }
  if(a.type==='timer') {
    check(g.phase==='day'&&!g.deadline&&p.alive);
    g.turnDeadline=g.deadline=Date.now()+30000;
    log(g,p.name+' 翻转了沙漏。', '', displayEn(p)+" started the hourglass.");
    return;
  }
  if(a.type==='swap') {
    check(g.phase==='day'&&p.alive&&slots(p).includes(a.i)&&slots(p).includes(a.j));
    [p.ids[a.i],p.ids[a.j]]=[p.ids[a.j],p.ids[a.i]];
    return;
  }
  check(a.type==='answer'&&(council||needs(g,p)),'请等待其他玩家');
  const actions=g.prompt.actions[p.id];
  check(Number.isInteger(a.index)&&actions[a.index],'无效操作');
  const choice=actions[a.index];
  check(g.answers[p.id]!==choice,'请等待其他玩家');
  if(choice.type==='order' && a.deck!==undefined) {
    const signature=arr=>JSON.stringify([...arr].sort((a,b)=>a-b));
    check(Array.isArray(a.deck)&&a.deck.every(Number.isInteger)&&signature(a.deck)===signature(choice.deck),'牌序无效');
    choice.deck=a.deck;
  }
  g.answers[p.id]=choice;
  if(g.players.some(t=>needs(g,t))) return;
  if(council&&!g.legacyVotes) resolveVotes(g,council);
  else advance(g,g.answers);
}
function expire(g,now) {
  if(g.phase==='lobby'||!g.deadline||g.deadline>now) return;
  // The discussion clock starts only once every seat has voted.
  if(g.prompt.council) return advance(g,g.answers);
  const serial=g.serial;
  for(const t of g.players) if(g.serial===serial&&needs(g,t)) act(g,t,{type:'answer',index:0,serial});
}
function view(g,p) {
  const base={code:g.code,host:g.host,phase:g.phase,me:p.id,rev:g.rev,
    small:!!g.small,variants:g.phase==='lobby'?g.variants||{}:g.rules,
    players:g.players.map(t=>({id:t.id,name:t.name,bot:t.bot,ghost:!!t.ghost,online:t.online}))};
  if(g.phase==='lobby') return base;
  const over=g.phase==='over';
  base.players.forEach((u,i)=>{
    const t=g.players[i],expose=over||!t.alive;
    Object.assign(u,{alive:t.alive,acc:t.alive?points(g,t):0,limit:t.alive&&g.phase!=='opening'?limit(g,t):7,skip:t.skip,gear:t.gear,
      job:g.phase==='opening'?null:t.job,skill:g.phase==='opening'||!t.alive?null:skill(g,t),
      count:g.phase==='opening'?0:t.hand.length,open:t.open,ids:t.ids.map((n,j)=>expose||t===p||t.open[j]?n:null),
      witch:over||(!t.alive&&!g.rules.silent)||t===p||(p.alive&&p.allies.includes(t.id))?t.witch:null});
  });
  const council=councilFor(g,p);
  if(council) base.council={
    votes:council.voters.map(id=>({id,target:g.answers[id]?.target??null})),
    messages:council.messages.slice()
  };
  const showClock=g.deadline&&(!g.prompt?.council||council);
  return {...base,history:g.history,day:g.day,turn:g.turn,serial:g.serial,info:g.prompt?.info||{},
    remaining:g.deck.length,played:g.played,winner:g.winner,reason:g.reason,loser:g.loser,
    hand:g.phase==='opening'?[]:p.hand,notes:p.notes,notesEn:p.notesEn,last:p.last,
    seconds:showClock?Math.max(0,Math.ceil((g.deadline-Date.now())/1000)):null,
    actions:council||needs(g,p)?g.prompt.actions[p.id]:[]};
}
function plan(g,p) {
  const list=g.prompt.actions[p.id];
  const opponents=living(g).filter(t=>t!==p&&!p.allies.includes(t.id));
  let option=choose(list);
  if(['night','dawn'].includes(g.phase)) option=list.find(a=>a.target===opponents[0]?.id)||option;
  if(g.phase==='cat'&&g.prompt.info.target===p.id) option=list.find(a=>p.ids[a.slot]===14)||option;
  if(g.phase==='confess') {
    const safe=list.filter(a=>p.ids[a.slot]===14);
    option=(!p.witch&&safe.length>1&&randomInt(5)===0)?safe[0]:list[0];
  }
  if(g.phase==='day') {
    const attacks=list.filter(a=>a.type==='play'&&(a.n<=2||[5,6,7,15].includes(a.n)||a.witness)
      &&opponents.some(t=>t.id===a.target));
    const support=list.filter(a=>a.type==='play'&&[4,8,9,10].includes(a.n)&&(!p.witch||p.allies.includes(a.target)));
    const score=a=>points(g,find(g,a.target))+(a.n<=2||a.witness?10:0);
    option=attacks.sort((a,b)=>score(b)-score(a))[0]||support[0]||list[0];
    if(!g.played&&p.hand.length<3&&randomInt(3)!==0) option=list[0];
    if(g.small&&!g.played&&randomInt(8)===0) option=choose(list.filter(a=>a.type==='peek'));
  }
  if(g.phase==='deathOrder') option=list.find(a=>a.result===(p.witch?'女巫':'村民'))||option;
  return {type:'answer',index:list.indexOf(option),serial:g.serial};
}
module.exports={start,reset,act,view,plan,check,needs,choose,expire};
