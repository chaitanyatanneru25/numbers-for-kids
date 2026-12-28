/**
 * Maths for Kid - Adventure Mode
 * World maps, topic lessons, hands-on questions, hearts, stars, XP and boss levels.
 * Progress is saved in this browser with localStorage.
 */

window.adventure = (() => {
    const SAVE_KEY = 'mathsForKid.adventure';
    const HINTS_PER_LEVEL = 3;
    const MAX_STARS = 3;
    const RANKS = [
        [0, 'Math Explorer'], [200, 'Number Scout'], [600, 'Rising Star'],
        [1200, 'Math Champion'], [2000, 'Math Grandmaster'], [3000, 'Maths Legend'], [5000, 'Maths Superhero']
    ];
    const CHEERS = ['Brilliant!', 'You got it!', 'Super!', 'Nice work!', 'Spot on!'];

    // Where the five levels and the critters sit, in percent of the stage
    const WIDE = {
        stops: [[11, 66], [30, 34], [50, 62], [70, 30], [89, 58]],
        critters: [[21, 80], [60, 14], [82, 88]]
    };
    const TALL = {
        stops: [[22, 86], [74, 70], [26, 51], [74, 33], [40, 13]],
        critters: [[62, 90], [16, 32], [80, 12]]
    };

    const $ = (id) => document.getElementById(id);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    let groups = [];
    let worlds = [];
    let levels = [];
    let save = loadSave();
    let worldId = 1; // The world showing on the map
    let selected = null; // The level the hero is standing on
    let walking = 0; // Changes whenever a walk starts or must stop
    let run = null; // The level being played, or null on the map

    // --- Saved progress ---
    function emptySave() {
        return { stars: {}, xp: 0, avatar: null };
    }

    function loadSave() {
        try {
            return { ...emptySave(), ...JSON.parse(localStorage.getItem(SAVE_KEY)) };
        } catch (err) {
            return emptySave();
        }
    }

    function storeSave() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(save));
        } catch (err) {
            console.error('Could not save progress:', err);
        }
    }

    function saveAvatar(emoji, name) {
        save.avatar = { emoji, name };
        storeSave();
        document.querySelectorAll('.hero-token').forEach(token => { token.textContent = emoji; });
    }

    const heroEmoji = () => $('currentAvatarEmoji').textContent;
    const starsFor = (levelId) => save.stars[levelId] || 0;
    const isUnlocked = (level) => level.open || starsFor(level.id - 1) > 0;
    const levelsIn = (id) => levels.filter(l => l.world === id);
    const rankFor = (xp) => RANKS.filter(([needed]) => xp >= needed).pop()[1];
    const starText = (stars) => '★'.repeat(stars) + '☆'.repeat(MAX_STARS - stars);

    function renderProfile() {
        const total = levels.reduce((sum, l) => sum + starsFor(l.id), 0);
        $('starTotal').textContent = `⭐ ${total}`;
        $('starTotal').title = `${total} of ${levels.length * MAX_STARS} stars`;
        $('currentLevelBadge').textContent = rankFor(save.xp);

        const from = RANKS.filter(([needed]) => save.xp >= needed).pop()[0];
        const to = RANKS.find(([needed]) => save.xp < needed);
        $('xpBar').style.width = `${to ? ((save.xp - from) / (to[0] - from)) * 100 : 100}%`;
        $('xpBar').parentElement.title = to ? `${save.xp} XP. ${to[1]} at ${to[0]} XP` : `${save.xp} XP`;
    }

    // --- Small helpers ---
    function make(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function button(className, text, onClick) {
        const node = make('button', className, text);
        node.type = 'button';
        node.addEventListener('click', onClick);
        return node;
    }

    function place(node, [x, y]) {
        node.style.left = `${x}%`;
        node.style.top = `${y}%`;
    }

    function replayAnimation(node, className) {
        node.classList.remove(className);
        void node.offsetWidth; // Restart the CSS animation
        node.classList.add(className);
    }

    function showView(id) {
        ['adventureMap', 'adventureLesson', 'adventurePlay', 'adventureResult'].forEach(view => { $(view).hidden = view !== id; });
        document.body.classList.toggle('on-map', id === 'adventureMap');
        window.scrollTo({ top: 0 });
    }

    // Sends an emoji flying from one thing to another
    function fly(emoji, from, to) {
        if (calm.matches) return;
        const a = from.getBoundingClientRect();
        const b = to.getBoundingClientRect();
        const star = make('span', 'flying', emoji);
        document.body.append(star);
        const x1 = a.left + a.width / 2;
        const y1 = a.top + a.height / 2;
        const x2 = b.left + b.width / 2;
        const y2 = b.top + b.height / 2;
        star.animate([
            { transform: `translate(${x1}px, ${y1}px) scale(0.6)` },
            { transform: `translate(${(x1 + x2) / 2}px, ${Math.min(y1, y2) - 70}px) scale(1.5) rotate(180deg)`, offset: 0.5 },
            { transform: `translate(${x2}px, ${y2}px) scale(0.8) rotate(360deg)` }
        ], { duration: 520, easing: 'ease-in-out' }).finished.finally(() => star.remove());
    }

    // --- Map: one world at a time ---
    const layout = () => (window.innerWidth < 760 ? TALL : WIDE);

    // The path from one level to the next, as an S-shaped curve
    function pathBetween([x1, y1], [x2, y2]) {
        const tall = layout() === TALL;
        const middle = tall ? (y1 + y2) / 2 : (x1 + x2) / 2;
        return tall
            ? `M${x1} ${y1} C${x1} ${middle} ${x2} ${middle} ${x2} ${y2}`
            : `M${x1} ${y1} C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`;
    }

    function nextLevelIn(id) {
        return levelsIn(id).find(l => isUnlocked(l) && !starsFor(l.id)) || null;
    }

    function showWorld(id, direction = 0) {
        if (id < 1 || id > worlds.length) return;
        worldId = id;
        walking++;
        const here = levelsIn(id);
        if (!here.includes(selected) || !isUnlocked(selected)) {
            selected = nextLevelIn(id) || (isUnlocked(here[0]) ? here[0] : null);
        }
        window.scenes.show(id, direction);
        renderMap();
        if (direction) {
            $('worldStage').style.setProperty('--from', `${direction * 80}px`);
            replayAnimation($('worldStage'), 'arriving');
        }
    }

    function renderMap() {
        renderProfile();
        const world = worlds.find(w => w.id === worldId);
        $('worldName').textContent = world.name;
        $('worldBlurb').textContent = world.blurb;
        $('worldPrevBtn').disabled = worldId === 1;
        $('worldNextBtn').disabled = worldId === worlds.length;

        const { stops, critters } = layout();
        const here = levelsIn(worldId);
        const ns = 'http://www.w3.org/2000/svg';
        const trail = document.createElementNS(ns, 'svg');
        trail.setAttribute('viewBox', '0 0 100 100');
        trail.setAttribute('preserveAspectRatio', 'none');
        trail.setAttribute('class', 'trail');
        trail.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < stops.length - 1; i++) {
            const piece = document.createElementNS(ns, 'path');
            piece.setAttribute('d', pathBetween(stops[i], stops[i + 1]));
            piece.classList.toggle('walked', isUnlocked(here[i + 1]));
            trail.append(piece);
        }

        const friends = window.scenes.critters(worldId).map((emoji, i) => {
            const friend = make('span', 'critter', emoji);
            place(friend, critters[i]);
            friend.addEventListener('click', () => {
                window.soundEngine.playCount(Math.floor(Math.random() * 10));
                replayAnimation(friend, 'jump');
            });
            return friend;
        });

        const stones = here.map((level, i) => {
            const stone = levelStone(level);
            place(stone, stops[i]);
            return stone;
        });

        const stage = [trail, ...friends, ...stones];
        if (selected) {
            const hero = make('span', 'hero-token', heroEmoji());
            hero.id = 'mapHero';
            place(hero, stops[here.indexOf(selected)]);
            stage.push(hero);
        }
        $('worldStage').replaceChildren(...stage);
        renderPanel();
        renderDock();
    }

    function levelStone(level) {
        const unlocked = isUnlocked(level);
        const stars = starsFor(level.id);
        const stone = button('level-node', '', () => chooseLevel(level, stone));
        stone.dataset.level = level.id;
        stone.classList.toggle('locked', !unlocked);
        stone.classList.toggle('done', stars > 0);
        stone.classList.toggle('boss', level.boss);
        stone.classList.toggle('selected', level === selected);
        stone.setAttribute('aria-disabled', String(!unlocked));
        stone.setAttribute('aria-label',
            `Level ${level.id}, ${level.name}, ${unlocked ? `${stars} of ${MAX_STARS} stars` : 'locked'}`);
        stone.append(make('span', 'level-disc', unlocked ? level.emoji : '🔒'));
        if (unlocked) stone.append(make('span', 'level-stars', starText(stars)));
        return stone;
    }

    // The panel says where the hero is, and starts the level
    function renderPanel() {
        const panel = $('levelPanel');
        if (selected) {
            const words = make('div', 'panel-words');
            words.append(
                make('strong', '', `${selected.id}. ${selected.name}`),
                make('span', 'level-stars', starText(starsFor(selected.id)))
            );
            const play = button('btn-submit', '▶ Play', () => startLevel(selected.id));
            play.id = 'adventurePlayBtn';
            panel.replaceChildren(words, play);
            return;
        }
        const gate = levels.find(l => l.id === levelsIn(worldId)[0].id - 1);
        const words = make('div', 'panel-words');
        words.append(make('strong', '', `🔒 Beat the ${gate.name} to get in here`));
        const where = levels.find(l => isUnlocked(l) && !starsFor(l.id));
        panel.replaceChildren(words, button('btn-submit', 'Take me there', () => showWorld(where.world, -1)));
    }

    function renderDock() {
        $('worldDock').replaceChildren(...groups.map(group => {
            const box = make('div', 'dock-group');
            const row = make('div', 'dock-row');
            worlds.filter(w => w.group === group.id).forEach(world => {
                const earned = levelsIn(world.id).reduce((sum, l) => sum + starsFor(l.id), 0);
                const most = levelsIn(world.id).length * MAX_STARS;
                const spot = button('dock-world', world.emoji, () => {
                    window.soundEngine.playTap();
                    showWorld(world.id, Math.sign(world.id - worldId));
                });
                spot.title = world.name;
                spot.style.setProperty('--earned', `${(earned / most) * 360}deg`);
                spot.setAttribute('aria-label', `${world.name}, ${earned} of ${most} stars`);
                if (world.id === worldId) spot.setAttribute('aria-current', 'true');
                row.append(spot);
            });
            box.append(make('span', 'dock-name', group.name), row);
            return box;
        }));
    }

    function chooseLevel(level, stone) {
        if (!isUnlocked(level)) {
            window.soundEngine.playWrong();
            replayAnimation(stone, 'nope');
            return;
        }
        if (level === selected) {
            startLevel(level.id);
            return;
        }
        window.soundEngine.playTap();
        const here = levelsIn(worldId);
        const from = here.indexOf(selected);
        selected = level;
        document.querySelectorAll('.level-node').forEach(node => node.classList.toggle('selected', node === stone));
        renderPanel();
        walk(from, here.indexOf(level));
    }

    // Walks the hero along the path, one piece at a time
    async function walk(from, to) {
        const thisWalk = ++walking;
        const hero = $('mapHero');
        const { stops } = layout();
        const pieces = document.querySelectorAll('.trail path');
        const step = Math.sign(to - from);
        for (let i = from; i !== to && !calm.matches; i += step) {
            const piece = pieces[step > 0 ? i : i - 1];
            const length = piece.getTotalLength();
            hero.classList.add('walking');
            await new Promise(done => {
                const began = performance.now();
                const frame = (now) => {
                    if (thisWalk !== walking) return done();
                    const t = Math.min(1, Math.max(0, now - began) / 420);
                    const point = piece.getPointAtLength(length * (step > 0 ? t : 1 - t));
                    place(hero, [point.x, point.y]);
                    if (t < 1) requestAnimationFrame(frame);
                    else done();
                };
                requestAnimationFrame(frame);
            });
            if (thisWalk !== walking) return;
        }
        hero.classList.remove('walking');
        place(hero, stops[to]);
    }

    // --- Starting and leaving a level ---
    async function startLevel(levelId) {
        window.soundEngine.playTap();
        try {
            const res = await fetch(`/api/levels/${levelId}/play`);
            const data = await res.json();
            if (data.status !== 'success') throw new Error(data.message);
            walking++;
            selected = levels.find(l => l.id === levelId);
            worldId = selected.world;
            window.scenes.show(worldId, 1);
            run = {
                level: data.level,
                index: 0,
                hearts: data.level.hearts,
                hints: HINTS_PER_LEVEL,
                rights: 0,
                combo: 0,
                bestCombo: 0,
                xp: 0,
                results: [],
                missed: [],
                entry: '',
                picked: [],
                locked: false
            };
            const { boss, name, emoji } = data.level;
            $('bossArena').hidden = !boss;
            $('bossFace').textContent = emoji;
            $('bossFace').className = 'boss-face';
            $('bossName').textContent = name;
            buildTrack();
            renderQuestion();
            if (data.level.lesson) showLesson(data.level);
            else showView('adventurePlay');
        } catch (err) {
            console.error('Error starting level:', err);
        }
    }

    function showLesson({ emoji, name, lesson }) {
        const example = make('div', 'lesson-example');
        example.append(make('strong', '', 'Example'), make('p', '', lesson.example));
        const actions = make('div', 'result-actions');
        const start = button('btn-submit', "Let's go ➔", () => showView('adventurePlay'));
        actions.append(button('btn-secondary', '🗺️ Map', backToMap), start);

        $('adventureLesson').replaceChildren(
            make('div', 'result-emoji', emoji), make('h2', '', name),
            make('p', 'lesson-rule', lesson.rule), example, actions
        );
        showView('adventureLesson');
        start.focus({ preventScroll: true });
    }

    function backToMap() {
        run = null;
        showView('adventureMap');
        showWorld(worldId);
    }

    // --- Progress: the hero hops along stepping stones to the goal ---
    function buildTrack() {
        const { questions, emoji } = run.level;
        const pads = questions.map(() => make('span', 'track-pad'));
        const hero = make('span', 'hero-token', heroEmoji());
        hero.id = 'trackHero';
        $('playTrack').style.setProperty('--pads', questions.length + 1);
        $('playTrack').replaceChildren(...pads, make('span', 'track-goal', emoji), hero);
    }

    function renderStatus() {
        const { level, hearts, rights, combo, hints, results } = run;
        const total = level.questions.length;
        $('playHearts').textContent = '❤️'.repeat(hearts) + '🤍'.repeat(level.hearts - hearts);
        $('playHearts').setAttribute('aria-label', `${hearts} hearts left`);
        $('playTrack').setAttribute('aria-label', `Question ${Math.min(run.index + 1, total)} of ${total}`);
        document.querySelectorAll('.track-pad').forEach((pad, i) => {
            pad.className = `track-pad ${results[i] === undefined ? '' : results[i] ? 'right' : 'wrong'}`;
        });
        $('trackHero').style.setProperty('--at', results.length);
        $('trackHero').classList.toggle('on-fire', combo >= 3);
        $('bossBar').style.width = `${100 - (rights / total) * 100}%`;
        $('playCombo').textContent = combo >= 2 ? `🔥 ${combo} in a row!` : '';
        $('playHintBtn').textContent = `💡 Hint (${hints})`;
    }

    // --- Showing a question ---
    const question = () => run.level.questions[run.index];
    const isTyped = (q) => q.kind === 'type' || q.kind === 'missing';

    function renderQuestion() {
        const q = question();
        Object.assign(run, { entry: '', picked: [], locked: false });

        renderStatus();
        $('playInstruction').textContent = {
            truefalse: 'Swipe the card right for true, left for false',
            choice: 'Drag or tap the right answer',
            compare: 'Drag or tap the sign that fits',
            pair: 'Drag or tap two tiles'
        }[q.kind] || q.instruction;
        $('playFeedback').className = 'play-feedback';
        $('playFeedback').textContent = '';
        $('playNextBtn').hidden = true;
        $('playHintBtn').disabled = run.hints === 0;

        // Keep each number on the same line as its unit
        $('playStory').textContent = (q.story || '').replace(/(\d) (?=(cm|m|km)\b)/g, '$1\u00a0');
        $('playStory').hidden = !q.story;
        $('playPrompt').className = `play-prompt prompt-${q.kind}${q.story ? ' with-story' : ''}`;
        renderPrompt();

        const toy = window.toys.forQuestion(q);
        $('playToy').hidden = !toy;
        $('adventurePlay').classList.toggle('side-by-side', Boolean(toy));
        $('playToy').replaceChildren(...(toy ? [toy.node, make('p', 'toy-tip', toy.tip)] : []));

        const answers = $('playAnswers');
        answers.className = `answers answers-${q.kind}`;
        if (isTyped(q)) answers.replaceChildren(...numberPad());
        else if (q.kind === 'slider') answers.replaceChildren(...slider(q));
        else if (q.kind === 'truefalse') answers.replaceChildren(...trueFalse());
        else answers.replaceChildren(...q.options.map(answerTile));

        replayAnimation($('playCard'), 'dealt');
    }

    // Draws the sum with a box in place of each "?" that fills in as the child answers
    function renderPrompt() {
        const q = question();
        const filled = q.kind === 'pair' ? run.picked.map(p => p.value) : [run.entry];
        let slot = 0;
        $('playPrompt').replaceChildren(...q.prompt.split(' ').map(part => {
            if (part !== '?') return make('span', '', part);
            const value = filled[slot++];
            const box = make('span', 'prompt-slot', value === undefined || value === '' ? '?' : value);
            box.classList.toggle('filled', box.textContent !== '?');
            return box;
        }));
    }

    // --- Ways to answer ---
    // Tiles can be tapped, or dragged into the box in the sum
    function answerTile(value) {
        const tile = button('answer-tile', value, () => {
            if (run.locked) return;
            const slot = document.querySelector('.prompt-slot:not(.filled)');
            const isPicked = run.picked.some(p => p.tile === tile);
            if (slot && !isPicked) slideInto(tile, slot);
            putTile(tile, value);
        });
        window.dragging.enable(tile, {
            canDrag: () => run && !run.locked,
            onMove: (dx, dy) => $('playPrompt').classList.toggle('waiting', dx !== 0 || dy !== 0),
            onDrop: (e) => { if (window.dragging.isOver(e, $('playPrompt'))) putTile(tile, value); }
        });
        return tile;
    }

    function slideInto(tile, slot) {
        if (calm.matches) return;
        const a = tile.getBoundingClientRect();
        const b = slot.getBoundingClientRect();
        const ghost = make('span', 'answer-tile ghost', tile.textContent);
        Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
        document.body.append(ghost);
        const dx = b.left + b.width / 2 - a.left - a.width / 2;
        const dy = b.top + b.height / 2 - a.top - a.height / 2;
        ghost.animate([
            { transform: 'none' },
            { transform: `translate(${dx}px, ${dy}px) scale(${b.height / a.height})`, opacity: 0.4 }
        ], { duration: 180, easing: 'ease-out' }).finished.finally(() => ghost.remove());
    }

    function putTile(tile, value) {
        const q = question();
        if (q.kind !== 'pair') {
            run.entry = value;
            renderPrompt();
            submit(value, tile);
            return;
        }

        const already = run.picked.findIndex(p => p.tile === tile);
        if (already >= 0) run.picked.splice(already, 1);
        else run.picked.push({ tile, value });
        tile.classList.toggle('picked', already < 0);
        window.soundEngine.playTap();
        renderPrompt();
        if (run.picked.length === 2) {
            const [a, b] = run.picked.map(p => p.value);
            submit(q.operation === 'addition' ? a + b : a * b);
        }
    }

    function trueFalse() {
        return [['False', '✗ False'], ['True', '✓ True']].map(([value, text]) => {
            const tile = button(`answer-tile say-${value.toLowerCase()}`, text, () => submit(value, tile));
            tile.dataset.value = value;
            return tile;
        });
    }

    function enableSwipe() {
        const card = $('playPrompt');
        const canSwipe = () => run && !run.locked && question().kind === 'truefalse';
        const sideFor = (dx) => (dx > 0 ? 'True' : 'False');
        const tileFor = (value) => document.querySelector(`.answer-tile[data-value="${value}"]`);
        window.dragging.enable(card, {
            axis: 'x',
            canDrag: canSwipe,
            onMove: (dx) => {
                card.style.rotate = `${dx / 25}deg`;
                document.querySelectorAll('.answer-tile[data-value]').forEach(tile => {
                    tile.classList.toggle('leaning', Math.abs(dx) > 70 && tile.dataset.value === sideFor(dx));
                });
            },
            onDrop: (e, dx) => { if (Math.abs(dx) > 70) submit(sideFor(dx), tileFor(sideFor(dx))); }
        });
    }

    function slider({ slider: { max, step }, figure, prompt }) {
        const input = make('input', 'answer-slider');
        Object.assign(input, { type: 'range', min: 0, max, step, value: 0 });
        input.setAttribute('aria-label', prompt.replace(' = ?', ''));
        const unit = figure.percent === '?' ? '%' : '';
        const show = () => {
            run.entry = input.value;
            input.style.setProperty('--filled', `${(input.value / max) * 100}%`);
            renderPrompt();
        };
        input.addEventListener('input', () => {
            if (run.locked) return;
            window.soundEngine.playCount(Math.round((input.value / max) * 10));
            show();
        });

        const ends = make('div', 'toy-ends');
        ends.append(make('span', '', `0${unit}`), make('span', '', `${max}${unit}`));
        const check = button('btn-submit slider-check', 'Check ➔', () => submit(Number(run.entry)));
        show();
        return [input, ends, check];
    }

    function numberPad() {
        const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'];
        return keys.map(key => {
            const node = button('pad-key', key, () => pressKey(key));
            if (key === '⌫') node.setAttribute('aria-label', 'Delete');
            if (key === '✓') {
                node.classList.add('pad-ok');
                node.setAttribute('aria-label', 'Check answer');
            }
            return node;
        });
    }

    function pressKey(key) {
        if (run.locked) return;
        if (key === '✓') {
            if (run.entry !== '') submit(Number(run.entry));
            return;
        }
        if (key === '⌫') run.entry = run.entry.slice(0, -1);
        else if (run.entry.length < 6) run.entry = run.entry === '0' ? key : run.entry + key;
        window.soundEngine.playTap();
        renderPrompt();
    }

    // --- Checking an answer ---
    function submit(given, tile) {
        if (run.locked) return;
        run.locked = true;
        const q = question();
        const isRight = given === q.answer;
        run.results.push(isRight);
        const touched = tile ? [tile] : run.picked.map(p => p.tile);
        touched.forEach(t => t.classList.add(isRight ? 'right' : 'wrong'));
        document.querySelectorAll('.prompt-slot').forEach(slot => slot.classList.add(isRight ? 'right' : 'wrong'));
        $('playHintBtn').disabled = true;

        if (isRight) onRight();
        else onWrong(q);
        renderStatus();
    }

    function onRight() {
        run.rights++;
        run.combo++;
        run.bestCombo = Math.max(run.bestCombo, run.combo);
        const points = run.combo >= 3 ? 15 : 10;
        run.xp += points;

        const cheer = CHEERS[Math.floor(Math.random() * CHEERS.length)];
        showFeedback('right', `${cheer} +${points} XP`);
        if (run.combo % 5 === 0) {
            triggerConfetti();
            window.soundEngine.playStreak();
        } else {
            window.soundEngine.playCorrect();
        }

        const boss = run.level.boss;
        fly('⭐', $('playPrompt'), boss ? $('bossFace') : $('trackHero'));
        replayAnimation($('trackHero'), 'hop');
        const beaten = run.rights + run.missed.length === run.level.questions.length;
        if (boss) setTimeout(() => replayAnimation($('bossFace'), beaten ? 'beaten' : 'hit'), calm.matches ? 0 : 450);

        const thisRun = run;
        setTimeout(() => { if (run === thisRun) nextQuestion(); }, 950);
    }

    function onWrong(q) {
        run.hearts--;
        run.combo = 0;
        run.missed.push(q);
        window.soundEngine.playWrong();
        showFeedback('wrong', `Not quite. ${q.explanation}`);
        replayAnimation($('playHearts'), 'nope');
        if (q.kind !== 'pair') {
            document.querySelectorAll('.answer-tile').forEach(tile => {
                if ((tile.dataset.value || tile.textContent) === String(q.answer)) tile.classList.add('right');
            });
        }
        $('playNextBtn').hidden = false;
        $('playNextBtn').focus({ preventScroll: true });
    }

    function showFeedback(kind, text) {
        $('playFeedback').className = `play-feedback show ${kind}`;
        $('playFeedback').textContent = text;
        $('playFeedback').scrollIntoView({ block: 'nearest' });
    }

    function useHint() {
        if (!run || run.locked || run.hints === 0) return;
        run.hints--;
        window.soundEngine.playTap();
        showFeedback('hint', `💡 ${question().hint}`);
        renderStatus();
        $('playHintBtn').disabled = true;
    }

    function nextQuestion() {
        run.index++;
        if (run.hearts === 0 || run.index >= run.level.questions.length) finishLevel();
        else renderQuestion();
    }

    // --- Results: open the treasure chest to see the stars ---
    function finishLevel() {
        const result = { ...run, stars: run.hearts, oldRank: rankFor(save.xp) }; // One star for each heart left
        save.xp += run.xp;
        save.stars[run.level.id] = Math.max(starsFor(run.level.id), result.stars);
        storeSave();
        run = null;
        renderProfile();
        showView('adventureResult');
        if (result.stars === 0) {
            showResult(result);
            return;
        }

        const chest = button('chest', '🎁', () => {
            showResult(result);
            triggerConfetti();
            window.soundEngine.playVictory();
        });
        chest.setAttribute('aria-label', 'Open your treasure');
        $('adventureResult').replaceChildren(
            make('h2', '', result.level.boss ? `You beat the ${result.level.name}!` : `Level ${result.level.id} complete!`),
            chest, make('p', 'chest-tip', 'Tap to open your treasure')
        );
        chest.focus({ preventScroll: true });
        window.soundEngine.playStreak();
    }

    function showResult({ level, stars, oldRank, rights, bestCombo, xp, missed }) {
        const passed = stars > 0;
        const hasNext = level.id < levels.length;
        const allDone = levels.every(l => starsFor(l.id) > 0);
        const newRank = rankFor(save.xp);

        const card = $('adventureResult');
        card.replaceChildren(make('div', 'result-emoji', passed ? (level.boss ? '🏆' : heroEmoji()) : '💪'));
        card.append(make('h2', '', !passed ? 'Good try! Have another go'
            : allDone ? 'You finished the whole adventure!'
            : level.boss ? `You beat the ${level.name}!`
            : `Level ${level.id} complete!`));

        const starRow = make('div', 'result-stars');
        starRow.setAttribute('role', 'img');
        starRow.setAttribute('aria-label', `${stars} of ${MAX_STARS} stars`);
        for (let i = 0; i < MAX_STARS; i++) starRow.append(make('span', i < stars ? 'on' : '', '★'));
        card.append(starRow);

        const facts = make('div', 'result-facts');
        facts.append(
            make('span', '', `✅ ${rights} right`),
            make('span', '', `🔥 Best run: ${bestCombo}`),
            make('span', '', `⚡ +${xp} XP`)
        );
        card.append(facts);
        if (newRank !== oldRank) card.append(make('p', 'result-rank', `New rank: ${newRank}!`));

        if (missed.length) {
            const review = make('div', 'result-review');
            review.append(make('h3', '', 'Worth another look'));
            missed.forEach(q => review.append(make('p', '', q.explanation)));
            card.append(review);
        }

        const actions = make('div', 'result-actions');
        const nextLevel = passed && hasNext
            ? button('btn-submit', 'Next level ➔', () => startLevel(level.id + 1)) : null;
        const replay = button(passed ? 'btn-secondary' : 'btn-submit',
            passed ? '🔄 Play again' : '🔄 Try again', () => startLevel(level.id));
        actions.append(button('btn-secondary', '🗺️ Map', () => {
            if (nextLevel && levels[level.id].world === level.world) selected = levels[level.id];
            backToMap();
        }), replay);
        if (nextLevel) actions.append(nextLevel);
        card.append(actions);
        (nextLevel || replay).focus({ preventScroll: true });
    }

    function resetProgress() {
        if (!confirm('Start again? All your stars and XP will be cleared.')) return;
        save = { ...emptySave(), avatar: save.avatar };
        storeSave();
        selected = null;
        closeAvatarModal();
        switchTab('adventure');
        run = null;
        showView('adventureMap');
        showWorld(1, -1);
    }

    // --- Keyboard and swiping between worlds ---
    function onKeyDown(e) {
        if (activeTab !== 'adventure' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal-overlay.open')) return;
        if (!$('adventureMap').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
            const direction = e.key === 'ArrowRight' ? 1 : -1;
            showWorld(worldId + direction, direction);
            return;
        }
        if ($('adventurePlay').hidden || !run || run.locked) return;
        const q = question();

        if (isTyped(q)) {
            const key = { Enter: '✓', Backspace: '⌫' }[e.key] || (/^\d$/.test(e.key) ? e.key : null);
            if (!key) return;
            e.preventDefault();
            pressKey(key);
        } else if (q.kind === 'compare' && ['<', '=', '>'].includes(e.key)) {
            putTile([...document.querySelectorAll('.answer-tile')].find(t => t.textContent === e.key), e.key);
        } else if (q.kind === 'truefalse' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
            const value = e.key === 'ArrowRight' ? 'True' : 'False';
            submit(value, document.querySelector(`.answer-tile[data-value="${value}"]`));
        }
    }

    function enableWorldSwipe() {
        const stage = $('worldStage');
        let from = null;
        stage.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; });
        window.addEventListener('pointerup', (e) => {
            if (!from) return;
            const dx = e.clientX - from.x;
            const dy = e.clientY - from.y;
            from = null;
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                const direction = dx < 0 ? 1 : -1;
                showWorld(worldId + direction, direction);
            }
        });
        window.addEventListener('pointercancel', () => { from = null; });
    }

    // --- Start up ---
    async function init() {
        if (save.avatar) {
            $('currentAvatarEmoji').textContent = save.avatar.emoji;
            $('currentAvatarName').textContent = save.avatar.name;
        }
        document.body.dataset.tab = activeTab;
        $('playQuitBtn').addEventListener('click', backToMap);
        $('playHintBtn').addEventListener('click', useHint);
        $('playNextBtn').addEventListener('click', nextQuestion);
        $('adventureResetBtn').addEventListener('click', resetProgress);
        $('worldPrevBtn').addEventListener('click', () => showWorld(worldId - 1, -1));
        $('worldNextBtn').addEventListener('click', () => showWorld(worldId + 1, 1));
        document.addEventListener('keydown', onKeyDown);
        enableSwipe();
        enableWorldSwipe();

        let shape = layout();
        window.addEventListener('resize', () => {
            if (layout() === shape || !levels.length) return;
            shape = layout();
            walking++;
            renderMap();
        });

        try {
            const res = await fetch('/api/levels');
            const data = await res.json();
            ({ groups, worlds, levels } = data);
            const next = levels.find(l => isUnlocked(l) && !starsFor(l.id));
            showView('adventureMap');
            showWorld(next ? next.world : 1);
        } catch (err) {
            console.error('Error loading levels:', err);
        }
    }

    document.addEventListener('DOMContentLoaded', init);

    return { saveAvatar };
})();
