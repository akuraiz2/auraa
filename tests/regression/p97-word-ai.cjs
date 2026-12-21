// v6.10 Track B: AI words. Fake Gemini (page.route). Validators, key missing -> static, generate fills a bucket, verify pass drops bad words,
// approve-first, kill switch, cap, prefetch injects, Ladder prefers fresh pool words, clue/fact come with the word, stats write, admin section renders.
const H = require('../harness/harness.cjs');
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 }, user: { me: 'wai.admin@digitaldividedata.com', name: 'Word Admin', firstName: 'Word' } });
  const p = h.page; let calls = 0, techGen = 0, mode = 'good';
  await p.route(/generativelanguage\.googleapis\.com/, async (r) => {
    calls++; const url = r.request().url();
    if (/Category: Tech/.test(r.request().postData() || '')) techGen++;
    if (r.request().method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [{ name: 'models/gemini-9-flash-image', supportedGenerationMethods: ['generateContent'] }, { name: 'models/text-embed-1', supportedGenerationMethods: ['embedContent'] }, { name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }] }) });
    if (mode === 'only9' && url.indexOf('gemini-9-flash:') < 0) return r.fulfill({ status: 404, body: 'nope' });
    const body = JSON.parse(r.request().postData() || '{}'), txt = body.contents[0].parts[0].text;
    if (mode === 'down') return r.fulfill({ status: 503, body: 'down' });
    let out;
    if (/^Check these words/.test(txt)) { const arr = JSON.parse(txt.slice(txt.indexOf('['))); out = arr.map(x => ({ w: x.w, ok: x.w !== 'BLORP' })); }
    else out = [{ w: 'Zephyr', clue: 'Glows on festival nights', fact: 'Paper lanterns are floated at many festivals.' }, { w: 'BLORP', clue: 'Not real at all', fact: 'This is a made up thing to test.' },
      { w: 'quokka', clue: 'Loves a windy beach', fact: 'Kites were flown in China over 2,000 years ago.' }, { w: 'HELLO', clue: 'Say hello', fact: 'Greeting words exist in every language.' },
      { w: 'ab', clue: 'Too short', fact: 'Two letters is too short for the game.' }, { w: 'ORIGAMI', clue: 'Never lost at sea', fact: 'A compass needle points to magnetic north.' }, { w: 'GONDOLA', clue: 'Weekend dirt and sun', fact: 'Gardening can lower stress for many people.' }];
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }) });
  });
  try {
    await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); try { ADMIN_EMAILS.push(state.user.email.toLowerCase()); } catch (e) { }
      window.__aiCfg = { on: true, auto: true, kill: false, batch: 20, dayCap: 150, min: 40, cats: ['General'], levels: ['e'] };
      const o = AuraApp.eco; AuraApp.eco = function () { const e = o.apply(this, arguments); return Object.assign({}, e, { word: Object.assign({}, e.word, { ai: window.__aiCfg }) }); }; });
    const A = (fn, arg) => p.evaluate(fn, arg);
    // validators
    const v = await A(() => { const c = AuraWordAI.check, have = { TABLE: 1 }; return [c({ w: 'table', clue: 'Where meals sit', fact: 'Tables are very old furniture.' }, have, 'General', 'e'), c({ w: 'PLANT', clue: 'A plant thing', fact: 'Plants make oxygen in the day.' }, {}, 'General', 'e'), c({ w: 'SHITS', clue: 'nope nope', fact: 'This should be filtered out.' }, {}, 'General', 'e'), c({ w: 'MANGO', clue: 'Sticky rice friend', fact: 'Mango is the national fruit of India.' }, {}, 'General', 'e')]; });
    ok(v[0] === 'duplicate' && v[1] === 'clue gives it away' && v[2] === 'filtered' && v[3].w === 'MANGO', 'validators wrong: ' + JSON.stringify(v));
    // no key -> error, game untouched
    const nk = await A(() => AuraWordAI.generate('General', 'e').then(() => 'ran', e => e.message)); ok(nk === 'no key', 'no-key path: ' + nk);
    const bad = await A(() => AuraWordAI.saveKey('short').then(() => 'saved', e => e.message)); ok(/does not look/.test(bad), 'bad key accepted');
    ok(await A(() => AuraWordAI.saveKey(' "AQ.Ab8RN6Ix-new.style_key0987654321" ').then(() => 'ok', e => e.message)) === 'ok', 'new-style key with dots/quotes refused');
    await A(() => AuraWordAI.saveKey('AIzaFAKEKEYFORTESTS_1234567890abcd'));
    ok(await A(() => AuraWordAI.keyInfo()) === 'abcd', 'key last4 wrong');
    // generate: LANTERN, KITE, COMPASS, GARDEN pass; BLORP fails verify; HELLO clue gives away; AB too short
    const g1 = await A(() => AuraWordAI.generate('General', 'e'));
    ok(g1.added === 4 && g1.rejected === 3, 'generate counts: ' + JSON.stringify(g1));
    const pool = await A(() => firebase.firestore().collection('wordPool').doc('General_e').get().then(s => s.data().items.map(x => x.w + ':' + x.status)));
    ok(pool.join() === 'ZEPHYR:live,QUOKKA:live,ORIGAMI:live,GONDOLA:live', 'pool: ' + pool);
    // 404 on every guessed name -> asks Google for the list and uses gemini-9-flash
    mode = 'only9'; await A(() => { localStorage.removeItem('aura.geminiModel'); window.__aiCfg.cats = ['Sports']; });
    const g9 = await A(() => AuraWordAI.generate('Sports', 'e').then(r => r.added, e => 'ERR ' + e.message)); ok(g9 > 0, 'model discovery failed: ' + g9);
    ok(await A(() => localStorage.getItem('aura.geminiModel')) === 'gemini-9-flash', 'picked wrong model');
    mode = 'good'; await A(() => { localStorage.removeItem('aura.geminiModel'); window.__aiCfg.cats = ['General']; });
    // one call pair per category, all levels
    await A(() => { window.__aiCfg.cats = ['Tech']; window.__aiCfg.levels = ['e', 'm', 'h']; }); const c0 = calls;
    const gc = await A(() => AuraWordAI.generateCat('Tech').then(r => r.added, e => 'ERR ' + e.message)); ok(gc > 0 && techGen === 1, 'generateCat: ' + gc + ' generate calls for Tech ' + techGen);
    await A(() => { window.__aiCfg.cats = ['General']; window.__aiCfg.levels = ['e']; });
    // second run: all duplicates now
    const g2 = await A(() => AuraWordAI.generate('General', 'e')); ok(g2.added === 0, 'duplicates added: ' + JSON.stringify(g2));
    // approve-first
    await A(() => { window.__aiCfg.auto = false; window.__aiCfg.cats = ['Food']; });
    const g3 = await A(() => AuraWordAI.generate('Food', 'e')); const pend = await A(() => firebase.firestore().collection('wordPool').doc('Food_e').get().then(s => s.data().items.filter(x => x.status === 'pending').length));
    ok(g3.added > 0 && pend === g3.added, 'approve-first did not hold words');
    await A(() => AuraWordAI.review('Food', 'e', 'ZEPHYR', true)); ok(await A(() => firebase.firestore().collection('wordPool').doc('Food_e').get().then(s => s.data().items.find(x => x.w === 'ZEPHYR').status)) === 'live', 'approve failed');
    // kill switch + cap + AI down
    await A(() => { window.__aiCfg.kill = true; }); ok(/kill/.test(await A(() => AuraWordAI.generate('General', 'm').then(() => '', e => e.message))), 'kill switch ignored');
    await A(() => { window.__aiCfg.kill = false; window.__aiCfg.dayCap = 1; }); ok(/cap/.test(await A(() => AuraWordAI.generate('General', 'm').then(() => '', e => e.message))), 'cap ignored');
    await A(() => { window.__aiCfg.dayCap = 150; }); mode = 'down';
    ok(/503/.test(await A(() => AuraWordAI.generate('General', 'h').then(() => '', e => e.message))), 'AI down not reported');
    mode = 'good';
    // players: prefetch injects, Ladder prefers fresh words, item carries clue
    await A(() => { window.__aiCfg.cats = ['General']; window.__aiCfg.auto = true; localStorage.removeItem('aura.wordPool.v1'); });
    const n = await A(() => AuraWordAI.prefetch(true)); ok(n >= 4, 'prefetch injected ' + n);
    const lp = await A(() => { const ai = {}; AuraWordBank.all.forEach(x => { if (x.ai) ai[x.w] = 1; }); return AuraGames.ladderPool(6, 'General', 'e').map(w => w + (ai[w] ? '*' : '')); });
    ok(lp.length && lp.every(x => x.endsWith('*')), 'Ladder did not prefer fresh words: ' + lp.join());
    // switch off -> static only
    await A(() => { window.__aiCfg.on = false; }); ok(await A(() => AuraWordAI.prefetch(true)) === 0, 'prefetch ran while off');
    // stats
    await A(() => AuraWordAI.stat({ w: 'QUOKKA', cat: 'General', lvl: 'e' }, true, 3)); 
    await A(() => { window.__aiCfg.on = true; }); await A(() => AuraWordAI.stat({ w: 'QUOKKA', cat: 'General', lvl: 'e' }, true, 3)); await p.waitForTimeout(400);
    const st = await A(() => firebase.firestore().collection('wordStats').doc('General_e').get().then(s => s.exists ? s.data() : null));
    ok(st && st.plays === 1 && st.solves === 1 && st.words && st.words.QUOKKA && st.words.QUOKKA.p === 1, 'stats wrong: ' + JSON.stringify(st));
    await A(() => AuraWordAI.stat({ w: 'QUOKKA', cat: 'General', lvl: 'e' }, false, 6)); await p.waitForTimeout(200);
    ok(await A(() => firebase.firestore().collection('wordStats').doc('General_e').get().then(s => s.data().plays)) === 1, 'stats not throttled');
    // retire rule
    await A(() => firebase.firestore().collection('wordStats').doc('General_e').set({ words: { GONDOLA: { p: 40, s: 2 }, ORIGAMI: { p: 40, s: 39 }, ZEPHYR: { p: 40, s: 25 } } }, { merge: true }));
    ok(await A(() => AuraWordAI.retire()) === 2, 'retire count wrong');
    const live = await A(() => firebase.firestore().collection('wordPool').doc('General_e').get().then(s => s.data().items.filter(x => x.status === 'live').map(x => x.w).join()));
    ok(live === 'ZEPHYR,QUOKKA', 'after retire: ' + live);
    // admin section
    await A(() => { const t = document.getElementById('tab-admin'); t.hidden = false; t.click(); }); await p.waitForTimeout(500);
    await A(() => { const b = document.querySelector('[data-admin-tab="control"]'); if (b) b.click(); if (window.AuraCC) AuraCC.render(); }); await p.waitForTimeout(600);
    await A(() => { const t = document.querySelector('[data-cct="eco"]'); if (t) t.click(); }); await p.waitForTimeout(300);
    await A(() => { const t = document.querySelector('[data-ecosec="word"]'); if (t) t.click(); }); await p.waitForTimeout(1200);
    ok(await p.locator('#cc-wai').count() === 1, 'admin AI section missing');
    const keyTxt = await p.locator('[data-wai-key]').innerText(); ok(/abcd/.test(keyTxt), 'key status: ' + keyTxt);
    await p.locator('#cc-wai').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.locator('#cc-wai').screenshot({ path: require('os').homedir() + '/shots/p97-admin.png' }).catch(() => {});
    const errs = h.errors.filter(e => !/qr\.png|404|503|Gemini/.test(e)); ok(!errs.length, 'errors: ' + errs.join(' | '));
    console.log('PASS p97 (gemini calls ' + calls + ')');
  } finally { await h.close(); }
})().catch(e => { console.error('FAIL p97', e.message); process.exit(1); });
