/* Pet game rules. The same text runs in two places: this file (practice mode on the device)
   and inside tools/sonny/worker.js (the real, shared game), so rolls and coins are decided by the server.
   After editing, run: python3 tools/sonny/embed-pet.py */
const PetEngine = (() => {
  const HOUR = 3600000, MAXLOG = 40;
  class PetError extends Error {}
  const want = (ok, msg) => { if (!ok) throw new PetError(msg); };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

  /* ---------- catalog ---------- */
  // rarity: 0 common, 1 rare, 2 epic, 3 legendary. fav = favorite food.
  const PETS = {
    bunny: { n: 'Bunny', r: 0, fav: 'strawberry', starter: 1 }, kitten: { n: 'Kitten', r: 0, fav: 'sushi', starter: 1 },
    puppy: { n: 'Puppy', r: 0, fav: 'cookie', starter: 1 }, hamster: { n: 'Hamster', r: 0, fav: 'onigiri', starter: 1 },
    chick: { n: 'Chick', r: 0, fav: 'cookie' }, lamb: { n: 'Lamb', r: 1, fav: 'strawberry' }, fox: { n: 'Fox', r: 1, fav: 'onigiri' },
    bear: { n: 'Bear', r: 1, fav: 'pudding' }, panda: { n: 'Panda', r: 1, fav: 'cake' },
    penguin: { n: 'Penguin', r: 2, fav: 'sushi' }, seal: { n: 'Baby seal', r: 2, fav: 'sushi' }, axolotl: { n: 'Axolotl', r: 2, fav: 'pudding' },
    unicorn: { n: 'Unicorn', r: 3, fav: 'cake' }, dragon: { n: 'Baby dragon', r: 3, fav: 'strawberry' },
  };
  const FOODS = {
    kibble: { n: 'Kibble', price: 0, fill: 30, fun: 0 }, cookie: { n: 'Cookie', price: 8, fill: 22, fun: 6 },
    strawberry: { n: 'Strawberry', price: 10, fill: 26, fun: 8 }, onigiri: { n: 'Rice ball', price: 14, fill: 42, fun: 5 },
    pudding: { n: 'Pudding', price: 18, fill: 34, fun: 14 }, sushi: { n: 'Sushi', price: 24, fill: 48, fun: 12 }, cake: { n: 'Strawberry cake', price: 30, fill: 50, fun: 20 },
  };
  const CARE_ITEMS = { med: { n: 'Medicine', price: 50 }, charm: { n: 'Streak charm', price: 90 } };
  // [id, slot, name, rarity, shop price or 0]. A price means it is sold for coins instead of being in a machine.
  const W = [
    ['bow', 'head', 'Pink bow', 0, 80], ['santa', 'head', 'Santa hat', 0, 120], ['party', 'head', 'Party hat', 0, 0], ['clip', 'head', 'Star clip', 0, 0], ['beret', 'head', 'Beret', 0, 0], ['lavbow', 'head', 'Lavender bow', 0, 0],
    ['flower', 'head', 'Flower crown', 1, 0], ['berry', 'head', 'Strawberry hat', 1, 0], ['chef', 'head', 'Chef hat', 1, 0], ['witch', 'head', 'Witch hat', 2, 0], ['frog', 'head', 'Frog hat', 2, 0], ['halo', 'head', 'Halo', 2, 0], ['crown', 'head', 'Royal crown', 3, 0],
    ['round', 'face', 'Round glasses', 0, 100], ['hearts', 'face', 'Heart glasses', 1, 0], ['stars', 'face', 'Star shades', 2, 0],
    ['ribbon', 'neck', 'Ribbon collar', 0, 60], ['redscarf', 'neck', 'Red scarf', 0, 110], ['bell', 'neck', 'Little bell', 0, 0], ['scarf', 'neck', 'Pink scarf', 0, 0], ['bowtie', 'neck', 'Bow tie', 0, 0], ['pearls', 'neck', 'Pearl necklace', 1, 0], ['locket', 'neck', 'Heart locket', 2, 0],
    ['pack', 'back', 'Tiny backpack', 1, 0], ['cape', 'back', 'Hero cape', 1, 0], ['wings', 'back', 'Angel wings', 2, 0], ['fairy', 'back', 'Fairy wings', 3, 0],
  ];
  const R = [
    ['wpink', 'wall', 'Pink wall', 0, -1], ['wcream', 'wall', 'Cream wall', 0, 90], ['wlav', 'wall', 'Lavender wall', 0, 0], ['wsky', 'wall', 'Sky wall', 0, 0], ['wheart', 'wall', 'Heart wallpaper', 1, 0], ['wstripe', 'wall', 'Candy stripes', 1, 0], ['wnight', 'wall', 'Starry night', 2, 0], ['wsakura', 'wall', 'Cherry blossom', 3, 0],
    ['fwood', 'floor', 'Honey wood', 0, -1], ['fwhite', 'floor', 'White wood', 0, 90], ['fcheck', 'floor', 'Pink checkers', 1, 0], ['fcloud', 'floor', 'Cloud floor', 2, 0],
    ['rround', 'rug', 'Round rug', 0, 70], ['rstar', 'rug', 'Star rug', 0, 0], ['rheart', 'rug', 'Heart rug', 1, 0], ['rberry', 'rug', 'Strawberry rug', 2, 0],
    ['bcush', 'bed', 'Soft cushion', 0, -1], ['bbasket', 'bed', 'Wicker basket', 0, 0], ['bdonut', 'bed', 'Donut bed', 1, 0], ['bcloud', 'bed', 'Cloud bed', 2, 0], ['bcanopy', 'bed', 'Princess canopy', 3, 0],
    ['cplant', 'corner', 'Potted plant', 0, 80], ['cxmas', 'corner', 'Christmas tree', 0, 160], ['cbooks', 'corner', 'Bookshelf', 0, 0], ['cgum', 'corner', 'Gumball machine', 1, 0], ['cteddy', 'corner', 'Giant teddy', 2, 0], ['ctree', 'corner', 'Cherry tree', 2, 0], ['ccastle', 'corner', 'Tiny castle', 3, 0],
    ['aheart', 'art', 'Heart frame', 0, 60], ['abunt', 'art', 'Bunting', 0, 0], ['alights', 'art', 'String lights', 1, 0], ['aneon', 'art', 'Neon heart', 2, 0],
    ['lstar', 'lamp', 'Star lamp', 0, 0], ['lmush', 'lamp', 'Mushroom lamp', 1, 0], ['lmoon', 'lamp', 'Moon lamp', 2, 0],
    ['tball', 'toy', 'Bouncy ball', 0, 40], ['tblocks', 'toy', 'Toy blocks', 0, 0], ['tplush', 'toy', 'Bunny plush', 1, 0], ['ttrain', 'toy', 'Toy train', 1, 0], ['thorse', 'toy', 'Rocking horse', 2, 0],
  ];
  const ITEMS = {};
  for (const [id, slot, n, r, price] of W) ITEMS[id] = { id, k: 'fit', slot, n, r, price };
  for (const [id, slot, n, r, price] of R) ITEMS[id] = { id, k: 'room', slot, n, r, price };
  const WEAR = ['head', 'face', 'neck', 'back'], ROOM = ['wall', 'floor', 'rug', 'bed', 'corner', 'art', 'lamp', 'toy'];
  const MACHINES = {
    pet: { n: 'Pet capsules', cost: 30, pool: Object.keys(PETS) },
    fit: { n: 'Outfit capsules', cost: 10, pool: W.filter(x => x[4] === 0).map(x => x[0]) },
    room: { n: 'Room capsules', cost: 10, pool: R.filter(x => x[4] === 0).map(x => x[0]) },
  };
  const RARITY = ['Common', 'Rare', 'Epic', 'Legendary'], ODDS = [60, 28, 10, 2], EPIC_AT = 10, LEGEND_AT = 50;
  const DUP = [3, 8, 20, 60], SHARD_PRICE = { pet: [40, 90, 200, 450], fit: [20, 45, 110, 260], room: [20, 45, 110, 260] };
  const rarityOf = id => (PETS[id] || ITEMS[id]).r;

  const CARE = ['feed', 'water', 'bath', 'cuddle', 'play'], STATS = ['food', 'water', 'clean', 'love', 'fun'];
  const DECAY = { food: 3.4, water: 4, clean: 1.7, love: 2.3, fun: 3 }; // points lost per hour
  const COINS = { feed: 6, water: 4, bath: 8, cuddle: 5, play: 6 }, PAID_CARE = 4, PAID_GAMES = 6;
  const GAMES = { catch: { n: 'Treat catch', stat: 'food', add: 10 }, match: { n: 'Memory match', stat: 'fun', add: 15 }, bubble: { n: 'Bubble bath', stat: 'clean', add: 45 }, dance: { n: 'Dance party', stat: 'fun', add: 22 } };

  /* ---------- time ---------- */
  function dayOf(now, tz) {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now)); }
    catch { return new Date(now).toISOString().slice(0, 10); }
  }
  const daysApart = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
  const goodTz = tz => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return String(tz).slice(0, 60); } catch { return 'America/Chicago'; } };

  function tick(s, now) {
    let left = clamp(now - s.t, 0, 21 * 24 * HOUR); s.t = Math.max(s.t, now);
    while (left > 0) {
      const dt = Math.min(left, HOUR) / HOUR; left -= HOUR;
      let low = 0;
      for (const k of STATS) { s.st[k] = clamp(s.st[k] - DECAY[k] * dt, 0, 100); if (s.st[k] < 15) low++; }
      s.hp = clamp(s.hp + (low ? -0.5 * low : s.sick ? 0.5 : 3) * dt, 10, 100); // never below 10: always recoverable
      if (s.hp < 35) s.sick = 1;
    }
    const d = dayOf(now, s.tz);
    if (s.day.d !== d) s.day = { d, u: {}, team: 0, counted: 0 };
  }
  const today = (s, u) => s.day.u[u] ||= { care: {}, games: 0, bonus: 0, free: 0 };
  const log = (s, u, t, now) => { s.log.unshift({ u, t, at: now }); if (s.log.length > MAXLOG) s.log.length = MAXLOG; };
  const bump = (s, k, n = 1) => { s.cnt[k] = (s.cnt[k] || 0) + n; };
  const name = s => s.pets[s.active].name;

  /* ---------- achievements: shared, and both people get the reward ---------- */
  const c = k => s => s.cnt[k] || 0, own = k => s => Object.keys(s.own).filter(i => ITEMS[i] && ITEMS[i].k === k && ITEMS[i].price !== -1).length;
  const topLevel = s => Math.max(...Object.values(s.pets).map(p => level(p.xp).n));
  const ACH = [
    ['hello', 'Welcome home', 'Adopt your first pet', 1, s => Object.keys(s.pets).length, 20, 5],
    ['feed10', 'Snack time', 'Feed 10 times', 10, c('feed'), 40, 10], ['feed100', 'Head chef', 'Feed 100 times', 100, c('feed'), 200, 40],
    ['fav5', 'You remembered!', 'Serve 5 favorite foods', 5, c('fav'), 60, 15],
    ['bath10', 'Squeaky clean', 'Give 10 baths', 10, c('bath'), 60, 10], ['cuddle25', 'Cuddle bug', 'Cuddle 25 times', 25, c('cuddle'), 80, 15], ['cuddle200', 'Inseparable', 'Cuddle 200 times', 200, c('cuddle'), 250, 50],
    ['all1', 'Full house', 'Finish all 5 daily tasks', 1, c('alltasks'), 30, 10],
    ['team1', 'Better together', 'Both finish daily tasks on the same day', 1, c('team'), 100, 30], ['team10', 'Dream team', 'Do that on 10 days', 10, c('team'), 300, 80],
    ['st3', 'Warming up', 'Reach a 3-day streak', 3, s => s.streak.best, 50, 10], ['st7', 'One whole week', 'Reach a 7-day streak', 7, s => s.streak.best, 100, 30], ['st30', 'A month of love', 'Reach a 30-day streak', 30, s => s.streak.best, 400, 120],
    ['pull1', 'First capsule', 'Open a capsule', 1, c('pull'), 20, 5], ['pull50', 'Capsule collector', 'Open 50 capsules', 50, c('pull'), 150, 50],
    ['legend', 'Jackpot', 'Pull a legendary', 1, c('legend'), 150, 30],
    ['pets3', 'Little family', 'Have 3 pets', 3, s => Object.keys(s.pets).length, 100, 30], ['pets8', 'Full zoo', 'Have 8 pets', 8, s => Object.keys(s.pets).length, 300, 100],
    ['fits10', 'Fashionista', 'Own 10 outfits', 10, own('fit'), 120, 30], ['room12', 'Interior designer', 'Own 12 room items', 12, own('room'), 120, 30],
    ['games20', 'Player two', 'Play 20 mini-games', 20, c('games'), 100, 20], ['perfect', 'Perfect!', 'Get a perfect mini-game', 1, c('perfect'), 80, 20],
    ['lv5', 'Growing up', 'Raise a pet to level 5', 5, topLevel, 100, 20], ['lv15', 'Best friend', 'Raise a pet to level 15', 15, topLevel, 300, 80],
    ['nurse', 'Get well soon', 'Nurse a sick pet back to health', 1, c('healed'), 50, 15],
    ['rw1', 'IOU', 'Redeem a reward', 1, c('redeemed'), 40, 10], ['rw10', 'Spoiled', 'Make good on 10 rewards', 10, c('fulfilled'), 250, 60],
  ].map(([id, n, d, goal, cur, coins, gems]) => ({ id, n, d, goal, cur, coins, gems }));
  function award(s, now, ev) {
    for (const a of ACH) if (!s.ach[a.id] && a.cur(s) >= a.goal) {
      s.ach[a.id] = now; for (const m of Object.values(s.m)) { m.coins += a.coins; m.gems += a.gems; }
      ev.push({ e: 'ach', id: a.id }); log(s, '', 'Badge earned: ' + a.n, now);
    }
  }
  function level(xp) { let n = 1, need = 30, left = xp; while (left >= need && n < 99) { left -= need; n++; need = 30 + (n - 1) * 15; } return { n, cur: left, need }; }
  function addXp(s, n, ev, now) {
    const p = s.pets[s.active], a = level(p.xp).n; p.xp += n; const b = level(p.xp).n;
    if (b > a) { for (const m of Object.values(s.m)) { m.gems += 5 * (b - a); m.coins += 20 * (b - a); } ev.push({ e: 'level', n: b }); log(s, '', p.name + ' reached level ' + b, now); }
  }

  /* ---------- start and join ---------- */
  const member = n => ({ name: n, coins: 100, gems: 60, shards: 0 });
  function create(uid, uname, a, now) {
    want(PETS[a.pet]?.starter, 'Pick one of the starter pets.');
    const nm = text(a.name, 16); want(nm, 'Give your pet a name.');
    const s = { v: 1, born: now, t: now, tz: goodTz(a.tz), m: { [uid]: member(uname) }, pets: { [a.pet]: { name: nm, xp: 0, got: now, wear: {} } }, active: a.pet,
      st: { food: 60, water: 60, clean: 80, love: 50, fun: 55 }, hp: 100, sick: 0, inv: { cookie: 2, strawberry: 1, med: 1 }, own: { wpink: 1, fwood: 1, bcush: 1 }, room: { wall: 'wpink', floor: 'fwood', bed: 'bcush' },
      day: { d: dayOf(now, goodTz(a.tz)), u: {}, team: 0, counted: 0 }, streak: { n: 0, best: 0, last: '' }, pity: { pet: [0, 0], fit: [0, 0], room: [0, 0] }, menu: [], cards: [], ach: {}, cnt: {}, log: [], nurse: 0, seq: 1 };
    log(s, uid, 'adopted ' + nm, now); const ev = []; award(s, now, ev); return { s, ev };
  }
  function join(s, uid, uname, now) {
    if (s.m[uid]) { if (s.m[uid].name !== uname) s.m[uid].name = uname; return false; }
    want(Object.keys(s.m).length < 2, 'This pet already has two people.');
    s.m[uid] = member(uname); log(s, uid, 'joined the family', now); return true;
  }

  /* ---------- rolls ---------- */
  function roll(s, mac, rnd) {
    const M = MACHINES[mac], p = s.pity[mac]; p[0]++; p[1]++;
    let x = rnd() * 100, r = 0; for (let i = 0; i < 4; i++) { if (x < ODDS[i]) { r = i; break; } x -= ODDS[i]; r = i; }
    if (p[1] >= LEGEND_AT) r = 3; else if (p[0] >= EPIC_AT && r < 2) r = 2;
    if (r >= 2) p[0] = 0; if (r === 3) p[1] = 0;
    const pool = M.pool.filter(id => rarityOf(id) === r); return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
  }
  function gain(s, id, now) { // true if it was new
    if (PETS[id]) { if (s.pets[id]) return false; s.pets[id] = { name: PETS[id].n, xp: 0, got: now, wear: {} }; return true; }
    if (s.own[id]) return false; s.own[id] = now; return true;
  }

  /* ---------- everything a player can do ---------- */
  const DO = {
    care(s, u, a, now, rnd, ev) {
      const k = a.k, T = today(s, u); want(CARE.includes(k), 'Unknown task.');
      const stat = { feed: 'food', water: 'water', bath: 'clean', cuddle: 'love', play: 'fun' }[k], before = s.st[stat]; let xp = 4, fav = 0;
      want(!(s.sick && k === 'play'), name(s) + ' is sick and needs rest. Try medicine, soup, or a cuddle.');
      if (k === 'feed') {
        const f = a.food || 'kibble', F = FOODS[f]; want(F, 'Unknown food.'); want(before < 97, name(s) + ' is full!');
        if (F.price) { want((s.inv[f] || 0) > 0, 'You’re out of that. Get more in the shop.'); if (!--s.inv[f]) delete s.inv[f]; }
        fav = PETS[s.active].fav === f ? 1 : 0; s.st.food = clamp(s.st.food + F.fill, 0, 100); s.st.fun = clamp(s.st.fun + F.fun, 0, 100);
        if (fav) { s.st.love = clamp(s.st.love + 12, 0, 100); xp += 6; bump(s, 'fav'); }
      } else { want(before < 97, { water: name(s) + ' isn’t thirsty.', bath: name(s) + ' is already squeaky clean.', cuddle: name(s) + ' is all cuddled up for now.', play: name(s) + ' is all played out for now.' }[k]);
        s.st[stat] = clamp(before + { water: 40, bath: 50, cuddle: 22, play: 28 }[k], 0, 100); }
      bump(s, k); const n = T.care[k] = (T.care[k] || 0) + 1;
      let coins = n <= PAID_CARE ? COINS[k] + (n === 1 ? 4 : 0) : 0; if (s.sick) coins = Math.ceil(coins / 2);
      s.m[u].coins += coins; if (n === 1) log(s, u, { feed: 'fed ', water: 'gave water to ', bath: 'bathed ', cuddle: 'cuddled ', play: 'played with ' }[k] + name(s), now);
      addXp(s, xp, ev, now); ev.push({ e: 'care', k, coins, fav });
      // daily tasks, then the both-of-you bonus
      if (!T.bonus && CARE.every(x => T.care[x])) { T.bonus = 1; s.m[u].coins += 40; s.m[u].gems += 10; bump(s, 'alltasks'); ev.push({ e: 'tasks', coins: 40, gems: 10 }); log(s, u, 'finished every daily task', now); }
      const ids = Object.keys(s.m);
      if (!s.day.team && ids.length === 2 && ids.every(i => s.day.u[i]?.bonus)) { s.day.team = 1; for (const i of ids) { s.m[i].gems += 15; s.m[i].coins += 30; } bump(s, 'team'); ev.push({ e: 'team', coins: 30, gems: 15 }); }
      // a day counts for the streak once 3 different tasks are done by either of you
      if (!s.day.counted && CARE.filter(x => ids.some(i => s.day.u[i]?.care[x])).length >= 3) {
        s.day.counted = 1; const S = s.streak, gap = S.last ? daysApart(S.last, s.day.d) : 0;
        if (gap === 2 && S.n > 0 && s.inv.charm > 0) { if (!--s.inv.charm) delete s.inv.charm; S.n++; ev.push({ e: 'charm' }); }
        else S.n = gap === 1 ? S.n + 1 : 1;
        S.last = s.day.d; S.best = Math.max(S.best, S.n);
        const co = 5 * Math.min(S.n, 10), ge = S.n % 7 === 0 ? 40 : 2; for (const i of ids) { s.m[i].coins += co; s.m[i].gems += ge; } ev.push({ e: 'streak', n: S.n, coins: co, gems: ge });
      }
    },
    med(s, u, a, now, rnd, ev) { want(s.sick, name(s) + ' feels fine.'); want(s.inv.med > 0, 'You’re out of medicine. Get more in the shop, or make soup for free.'); if (!--s.inv.med) delete s.inv.med; heal(s, u, 60, now, ev); },
    soup(s, u, a, now, rnd, ev) { want(s.sick, name(s) + ' feels fine.'); const w = s.nurse + 2 * HOUR - now; want(w <= 0, 'The next pot of soup is ready in ' + Math.max(1, Math.ceil(w / 60000)) + ' min.'); s.nurse = now; s.st.food = clamp(s.st.food + 15, 0, 100); s.st.love = clamp(s.st.love + 10, 0, 100); heal(s, u, 20, now, ev); },
    game(s, u, a, now, rnd, ev) {
      const G = GAMES[a.g], T = today(s, u); want(G, 'Unknown game.'); want(!s.sick, name(s) + ' is sick and needs rest first.');
      const p = clamp(Math.round(+a.p || 0), 0, 100); want(now - (T.last || 0) > 8000, 'Take a breath, then play again.'); T.last = now; T.games++;
      const coins = T.games <= PAID_GAMES ? 5 + Math.round(p * 0.25) : 0; s.m[u].coins += coins; s.st[G.stat] = clamp(s.st[G.stat] + G.add * Math.max(0.3, p / 100), 0, 100); s.st.fun = clamp(s.st.fun + 6, 0, 100);
      s.hi ||= {}; const H = s.hi[a.g] ||= {}; const best = p > (H[u] || 0); if (best) H[u] = p;
      bump(s, 'games'); if (p === 100) bump(s, 'perfect'); addXp(s, 5, ev, now); ev.push({ e: 'game', coins, best, left: Math.max(0, PAID_GAMES - T.games) });
    },
    pull(s, u, a, now, rnd, ev) {
      const M = MACHINES[a.m]; want(M, 'Unknown machine.'); const T = today(s, u), me = s.m[u], free = !!a.free, n = !free && +a.n === 10 ? 10 : 1;
      if (free) { want(a.m !== 'pet', 'The free capsule works on outfits and room items.'); want(!T.free, 'You already opened today’s free capsule.'); T.free = 1; }
      else { const cost = M.cost * (n === 10 ? 9 : 1); want(me.gems >= cost, 'You need ' + (cost - me.gems) + ' more gems. Daily tasks, streaks, and badges earn them.'); me.gems -= cost; }
      const got = [];
      for (let i = 0; i < n; i++) { const id = roll(s, a.m, rnd), fresh = gain(s, id, now), r = rarityOf(id), sh = fresh ? 0 : DUP[r]; me.shards += sh; bump(s, 'pull'); if (r === 3) bump(s, 'legend'); got.push({ id, r, fresh, sh });
        if (fresh && r >= 2) log(s, u, 'pulled ' + (PETS[id] || ITEMS[id]).n + ' (' + RARITY[r].toLowerCase() + ')', now); }
      ev.push({ e: 'pull', m: a.m, got });
    },
    craft(s, u, a, now, rnd, ev) { // shards buy exactly the thing you want
      const mac = Object.keys(MACHINES).find(m => MACHINES[m].pool.includes(a.id)); want(mac, 'That isn’t in a machine.'); want(!s.pets[a.id] && !s.own[a.id], 'You already have that.');
      const cost = SHARD_PRICE[mac][rarityOf(a.id)]; want(s.m[u].shards >= cost, 'You need ' + (cost - s.m[u].shards) + ' more shards.'); s.m[u].shards -= cost; gain(s, a.id, now); ev.push({ e: 'got', id: a.id });
    },
    buy(s, u, a, now, rnd, ev) {
      const me = s.m[u], id = String(a.id), n = clamp(Math.floor(+a.n) || 1, 1, 10), F = FOODS[id] && FOODS[id].price ? FOODS[id] : CARE_ITEMS[id] && Object.hasOwn(CARE_ITEMS, id) ? CARE_ITEMS[id] : null, I = Object.hasOwn(ITEMS, id) ? ITEMS[id] : null;
      if (F) { const cost = F.price * n; want(me.coins >= cost, 'You need ' + (cost - me.coins) + ' more coins.'); want((s.inv[id] || 0) + n <= 99, 'The pantry is full.'); me.coins -= cost; s.inv[id] = (s.inv[id] || 0) + n; ev.push({ e: 'got', id, n }); return; }
      want(I && I.price > 0, 'That isn’t for sale.'); want(!s.own[id], 'You already have that.'); want(me.coins >= I.price, 'You need ' + (I.price - me.coins) + ' more coins.'); me.coins -= I.price; s.own[id] = now; ev.push({ e: 'got', id });
    },
    wear(s, u, a) { want(WEAR.includes(a.slot), 'Unknown spot.'); const w = s.pets[s.active].wear; if (!a.id) { delete w[a.slot]; return; } want(Object.hasOwn(ITEMS, a.id) && ITEMS[a.id].slot === a.slot && s.own[a.id], 'You don’t have that yet.'); w[a.slot] = a.id; },
    place(s, u, a) { want(ROOM.includes(a.slot), 'Unknown spot.'); if (!a.id) { want(!['wall', 'floor'].includes(a.slot), 'The room needs one of those.'); delete s.room[a.slot]; return; } want(Object.hasOwn(ITEMS, a.id) && ITEMS[a.id].slot === a.slot && s.own[a.id], 'You don’t have that yet.'); s.room[a.slot] = a.id; },
    swap(s, u, a, now) { want(Object.hasOwn(s.pets, a.pet), 'You don’t have that pet yet.'); want(!s.sick, name(s) + ' is sick. Stay with them until they feel better.'); s.active = a.pet; },
    rename(s, u, a) { want(Object.hasOwn(s.pets, a.pet), 'You don’t have that pet yet.'); const n = text(a.name, 16); want(n, 'Type a name first.'); s.pets[a.pet].name = n; },
    // rewards: each person writes their own menu, the other one spends coins on it
    offer(s, u, a, now) {
      const t = text(a.t, 90), price = Math.floor(+a.price); want(t, 'Write what the reward is.'); want(price >= 5 && price <= 99999, 'Set a price from 5 to 99,999 coins.');
      if (a.id) { const m = s.menu.find(x => x.id === a.id && x.u === u); want(m, 'That reward is gone.'); m.t = t; m.price = price; return; }
      want(s.menu.filter(x => x.u === u).length < 40, 'That’s 40 rewards. Remove one first.'); s.menu.push({ id: 'm' + s.seq++, u, t, price }); log(s, u, 'added a reward to their menu', now);
    },
    unoffer(s, u, a) { const i = s.menu.findIndex(x => x.id === a.id && x.u === u); want(i >= 0, 'That reward is gone.'); s.menu.splice(i, 1); },
    redeem(s, u, a, now, rnd, ev) {
      const m = s.menu.find(x => x.id === a.id); want(m, 'That reward is gone.'); want(m.u !== u, 'This one is yours to give.'); want(m.price === +a.price, 'The price changed. Take another look.'); want(s.m[u].coins >= m.price, 'You need ' + (m.price - s.m[u].coins) + ' more coins.');
      s.m[u].coins -= m.price; s.cards.unshift({ id: 'c' + s.seq++, t: m.t, price: m.price, from: m.u, to: u, at: now, done: 0 });
      const old = s.cards.filter(x => x.done); if (s.cards.length > 120 && old.length) s.cards.splice(s.cards.indexOf(old[old.length - 1]), 1);
      bump(s, 'redeemed'); log(s, u, 'redeemed “' + m.t + '”', now); ev.push({ e: 'card', t: m.t });
    },
    give(s, u, a, now, rnd, ev) { const k = s.cards.find(x => x.id === a.id); want(k && !k.done, 'That one is already done.'); k.done = now; bump(s, 'fulfilled'); log(s, u, 'marked “' + k.t + '” as done', now); },
    refund(s, u, a, now) { const i = s.cards.findIndex(x => x.id === a.id); want(i >= 0 && !s.cards[i].done, 'That one is already done.'); want(s.cards[i].to === u, 'Only the person who bought it can cancel it.'); s.m[u].coins += s.cards[i].price; log(s, u, 'canceled “' + s.cards[i].t + '”', now); s.cards.splice(i, 1); s.cnt.redeemed = Math.max(0, (s.cnt.redeemed || 0) - 1); },
    seen(s, u, a, now) { s.m[u].seen = now; },
  };
  function heal(s, u, n, now, ev) { s.hp = clamp(s.hp + n, 0, 100); let ok = false; if (s.hp >= 60) { s.sick = 0; ok = true; for (const k of STATS) s.st[k] = Math.max(s.st[k], 25); bump(s, 'healed'); log(s, u, 'nursed ' + name(s) + ' back to health', now); } ev.push({ e: 'heal', ok }); }
  function act(s, uid, a, now, rnd = Math.random) {
    want(Object.hasOwn(DO, a.a), 'Unknown action.'); want(s.m[uid], 'You’re not part of this family yet.');
    tick(s, now); const ev = []; DO[a.a](s, uid, a, now, rnd, ev); award(s, now, ev); return ev;
  }
  return { PetError, PETS, FOODS, CARE_ITEMS, ITEMS, WEAR, ROOM, MACHINES, RARITY, ODDS, EPIC_AT, LEGEND_AT, DUP, SHARD_PRICE, CARE, STATS, COINS, GAMES, PAID_GAMES, ACH, rarityOf, level, create, join, tick, act, dayOf };
})();
if (typeof window !== 'undefined') window.PetEngine = PetEngine;
