/**
 * Maths for Kid - Adventure Mode
 * Level map, topic lessons, interactive questions, hearts, stars, XP and boss levels.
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
    const VISUALS = { addition: '🍎', subtraction: '🎈' };
    const CHEERS = ['Brilliant!', 'You got it!', 'Super!', 'Nice work!', 'Spot on!'];

    const $ = (id) => document.getElementById(id);

    let groups = [];
    let worlds = [];
    let levels = [];
    let save = loadSave();
    let group = null; // The tab showing on the map: number skills or maths topics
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
        if (levels.length) renderMap();
    }

    const starsFor = (levelId) => save.stars[levelId] || 0;
    const isUnlocked = (level) => level.open || starsFor(level.id - 1) > 0;
    const groupOf = (level) => worlds.find(w => w.id === level.world).group;
    const rankFor = (xp) => RANKS.filter(([needed]) => xp >= needed).pop()[1];

    function currentLevel() {
        return levels.find(l => groupOf(l) === group && isUnlocked(l) && !starsFor(l.id)) || null;
    }

    function renderProfile() {
        const total = levels.reduce((sum, l) => sum + starsFor(l.id), 0);
        $('starTotal').textContent = `⭐ ${total} / ${levels.length * MAX_STARS}`;
        $('currentLevelBadge').textContent = `${rankFor(save.xp)} • ${save.xp} XP`;
    }

    // --- Small DOM helper ---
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

    function showView(id) {
        ['adventureMap', 'adventureLesson', 'adventurePlay', 'adventureResult'].forEach(view => { $(view).hidden = view !== id; });
        window.scrollTo({ top: 0 });
    }

    // --- Map ---
    function renderMap() {
        renderProfile();
        const next = currentLevel();
        const avatar = $('currentAvatarEmoji').textContent;

        const continueBtn = $('adventureContinueBtn');
        continueBtn.hidden = !next;
        if (next) {
            continueBtn.textContent = `▶ Play level ${next.id}`;
            continueBtn.onclick = () => startLevel(next.id);
        }

        $('groupTabs').replaceChildren(...groups.map(g => {
            const tab = button('group-tab', `${g.emoji} ${g.name}`, () => {
                group = g.id;
                window.soundEngine.playTap();
                renderMap();
            });
            tab.setAttribute('aria-pressed', String(g.id === group));
            return tab;
        }));

        $('worldList').replaceChildren(...worlds.filter(w => w.group === group).map(world => {
            const card = make('div', `world-card world-${world.id}`);
            const worldLevels = levels.filter(l => l.world === world.id);
            const earned = worldLevels.reduce((sum, l) => sum + starsFor(l.id), 0);

            const head = make('div', 'world-head');
            head.append(make('span', 'world-emoji', world.emoji));
            const words = make('div', 'world-words');
            words.append(make('h3', '', world.name), make('p', '', world.blurb));
            head.append(words, make('span', 'world-stars', `⭐ ${earned}/${worldLevels.length * MAX_STARS}`));

            const path = make('div', 'level-path');
            worldLevels.forEach(level => path.append(levelNode(level, next, avatar)));
            card.append(head, path);
            return card;
        }));
    }

    function levelNode(level, next, avatar) {
        const unlocked = isUnlocked(level);
        const stars = starsFor(level.id);
        const isNext = next !== null && next.id === level.id;

        const node = button('level-node', '', () => startLevel(level.id));
        node.classList.toggle('locked', !unlocked);
        node.classList.toggle('done', stars > 0);
        node.classList.toggle('next', isNext);
        node.classList.toggle('boss', level.boss);
        node.disabled = !unlocked;
        node.setAttribute('aria-label',
            `Level ${level.id}, ${level.name}, ${unlocked ? `${stars} of ${MAX_STARS} stars` : 'locked'}`);

        if (isNext) node.append(make('span', 'level-avatar', avatar));
        node.append(
            make('span', 'level-disc', unlocked ? level.emoji : '🔒'),
            make('span', 'level-name', `${level.id}. ${level.name}`),
            make('span', 'level-stars', unlocked ? '★'.repeat(stars) + '☆'.repeat(MAX_STARS - stars) : '')
        );
        return node;
    }

    // --- Starting and leaving a level ---
    async function startLevel(levelId) {
        window.soundEngine.playTap();
        try {
            const res = await fetch(`/api/levels/${levelId}/play`);
            const data = await res.json();
            if (data.status !== 'success') throw new Error(data.message);
            group = groupOf(data.level);
            run = {
                level: data.level,
                index: 0,
                hearts: data.level.hearts,
                hints: HINTS_PER_LEVEL,
                rights: 0,
                combo: 0,
                bestCombo: 0,
                xp: 0,
                missed: [],
                entry: '',
                picked: [],
                locked: false
            };
            const { boss, id, name, emoji } = data.level;
            $('playTitle').textContent = `${emoji} Level ${id}: ${name}`;
            $('bossArena').hidden = !boss;
            $('bossFace').textContent = emoji;
            $('bossName').textContent = name;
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
        renderMap();
        showView('adventureMap');
    }

    // --- Showing a question ---
    const question = () => run.level.questions[run.index];

    function renderStatus() {
        const { level, hearts, rights, combo, hints, index } = run;
        const total = level.questions.length;
        $('playHearts').textContent = '❤️'.repeat(hearts) + '🤍'.repeat(level.hearts - hearts);
        $('playHearts').setAttribute('aria-label', `${hearts} hearts left`);
        $('playProgress').style.width = `${(index / total) * 100}%`;
        $('bossBar').style.width = `${100 - (rights / total) * 100}%`;
        $('playCombo').textContent = combo >= 2 ? `🔥 ${combo} in a row!` : '';
        $('playHintBtn').textContent = `💡 Hint (${hints})`;
    }

    function renderQuestion() {
        const q = question();
        run.entry = '';
        run.picked = [];
        run.locked = false;

        renderStatus();
        $('playInstruction').textContent = q.instruction;
        $('playFeedback').className = 'play-feedback';
        $('playFeedback').textContent = '';
        $('playNextBtn').hidden = true;
        $('playHintBtn').disabled = run.hints === 0;

        // Keep each number on the same line as its unit
        $('playStory').textContent = (q.story || '').replace(/(\d) (?=(cm|m|km)\b)/g, '$1\u00a0');
        $('playStory').hidden = !q.story;
        $('playPrompt').classList.toggle('with-story', Boolean(q.story));
        renderPrompt();
        if (q.figure) renderFigure(q);
        else renderVisual(q.visual);

        const answers = $('playAnswers');
        answers.className = `answers answers-${q.kind}`;
        if (q.kind === 'type' || q.kind === 'missing') {
            answers.replaceChildren(...numberPad());
        } else if (q.kind === 'slider') {
            answers.replaceChildren(...slider(q));
        } else {
            answers.replaceChildren(...q.options.map(option => {
                const tile = button('answer-tile', option, () => (
                    q.kind === 'pair' ? pickPairTile(tile, option) : submit(option, tile)
                ));
                return tile;
            }));
        }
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

    function renderVisual(visual) {
        const box = $('playVisual');
        box.hidden = !visual;
        if (!visual) return;

        const group = (count, crossed = 0) => {
            const node = make('div', 'visual-group');
            for (let i = 0; i < count; i++) {
                node.append(make('span', i >= count - crossed ? 'crossed' : '', VISUALS[visual.operation]));
            }
            return node;
        };
        box.replaceChildren(...(visual.operation === 'addition'
            ? [group(visual.a), make('span', 'visual-sign', '+'), group(visual.b)]
            : [group(visual.a, visual.b)]));
    }

    // --- Pictures for the maths topics ---
    function renderFigure({ kind, figure }) {
        const box = $('playVisual');
        box.hidden = kind === 'slider'; // The slider is its own picture
        const draw = { shape: drawShape, bar: drawBar, road: drawRoad, facts: drawFacts }[figure.type];
        box.replaceChildren(draw(figure));
    }

    function svg(tag, attributes, text) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
        if (text !== undefined) node.textContent = text;
        return node;
    }

    // Draws the shape to scale with its measurements written along the sides
    function drawShape(f) {
        const across = f.length || f.side || f.base;
        const known = f.width || f.side || f.height;
        const up = known === '?' ? across * 0.6 : known; // Do not give the answer away
        const scale = Math.min((f.shape === 'triangle' ? 150 : 210) / across, 120 / up);
        const w = across * scale;
        const h = up * scale;
        const x = (320 - w) / 2;
        const y = 26 + (120 - h) / 2;
        const say = (value) => `${value} ${f.side_unit}`;
        const label = (tx, ty, text, anchor = 'middle') => (
            svg('text', { x: tx, y: ty, 'text-anchor': anchor, class: 'shape-label' }, text));
        const picture = svg('svg', { viewBox: '0 0 320 176', class: 'shape-picture' });

        let points = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
        if (f.shape === 'triangle') {
            const top = x + w * 0.35;
            points = [[top, y], [x + w, y + h], [x, y + h]];
            picture.append(
                svg('polygon', { points: points.join(' '), class: 'shape-fill' }),
                svg('line', { x1: top, y1: y, x2: top, y2: y + h, class: 'shape-height' }),
                label(x + w + 8, y + h / 2 + 5, `${say(f.height)} high`, 'start')
            );
        } else if (f.shape === 'l') {
            const cw = f.cut_length * scale;
            const ch = f.cut_width * scale;
            points = [[x, y], [x + w - cw, y], [x + w - cw, y + ch], [x + w, y + ch], [x + w, y + h], [x, y + h]];
            picture.append(
                svg('rect', { x: x + w - cw, y, width: cw, height: ch, class: 'shape-cut' }),
                svg('polygon', { points: points.join(' '), class: 'shape-fill' }),
                label(x + w - cw / 2, y - 7, say(f.cut_length)),
                label(x + w + 8, y + ch / 2 + 5, say(f.cut_width), 'start'),
                label(x - 8, y + h / 2 + 5, say(f.width), 'end')
            );
        } else {
            picture.append(
                svg('polygon', { points: points.join(' '), class: 'shape-fill' }),
                label(x + w + 8, y + h / 2 + 5, say(f.width || f.side), 'start')
            );
            if (f.area) picture.append(label(x + w / 2, y + h / 2 + 5, `${f.area} ${f.side_unit}²`));
            if (f.perimeter) picture.append(label(160, 16, `${say(f.perimeter)} all the way around`));
        }
        picture.append(label(x + w / 2, y + h + 20, say(across)));
        return picture;
    }

    function drawBar({ percent, total, part }) {
        const shown = percent === '?' ? (part / total) * 100 : percent;
        const node = make('div', 'percent-picture');
        const bar = make('div', 'percent-bar');
        const fill = make('div', 'percent-fill', `${percent}%`);
        fill.style.width = `${shown}%`;
        bar.append(fill);
        const ends = make('div', 'percent-ends');
        ends.append(make('span', '', `Coloured: ${part}`), make('span', '', `Whole bar: ${total}`));
        node.append(bar, ends);
        return node;
    }

    function drawRoad({ emoji, speed, minutes, distance }) {
        const time = minutes === '?' ? '?' : minutes % 60 ? `${minutes} min` : `${minutes / 60} h`;
        const node = make('div', 'road-picture');
        const road = make('div', 'road');
        road.append(make('span', emoji === '✈️' ? 'road-traveller' : 'road-traveller flipped', emoji), make('span', 'road-flag', '🏁'));
        const chips = drawFacts({ facts: [['⚡', `${speed} km/h`], ['⏱️', time], ['📏', `${distance} km`]] });
        node.append(road, chips);
        return node;
    }

    function drawFacts({ facts }) {
        const node = make('div', 'fact-chips');
        node.append(...facts.map(([icon, text]) => make('span', 'fact-chip', `${icon} ${text}`)));
        return node;
    }

    // --- Ways to answer ---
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
        input.addEventListener('input', () => { if (!run.locked) show(); });

        const ends = make('div', 'percent-ends');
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

    function pickPairTile(tile, value) {
        if (run.locked) return;
        const already = run.picked.findIndex(p => p.tile === tile);
        if (already >= 0) run.picked.splice(already, 1);
        else run.picked.push({ tile, value });
        tile.classList.toggle('picked', already < 0);
        window.soundEngine.playTap();
        renderPrompt();

        if (run.picked.length === 2) {
            const [a, b] = run.picked.map(p => p.value);
            submit(question().operation === 'addition' ? a + b : a * b);
        }
    }

    // --- Checking an answer ---
    function submit(given, tile) {
        if (run.locked) return;
        run.locked = true;
        const q = question();
        const isRight = given === q.answer;
        const touched = tile ? [tile] : run.picked.map(p => p.tile);
        touched.forEach(t => t.classList.add(isRight ? 'right' : 'wrong'));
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
        if (run.level.boss) replayAnimation($('bossFace'), 'hit');

        const thisRun = run;
        setTimeout(() => { if (run === thisRun) nextQuestion(); }, 950);
    }

    function onWrong(q) {
        run.hearts--;
        run.combo = 0;
        run.missed.push(q);
        window.soundEngine.playWrong();
        showFeedback('wrong', `Not quite. ${q.explanation}`);
        if (q.kind !== 'pair') {
            document.querySelectorAll('.answer-tile').forEach(tile => {
                if (tile.textContent === String(q.answer)) tile.classList.add('right');
            });
        }
        $('playNextBtn').hidden = false;
        $('playNextBtn').focus({ preventScroll: true });
    }

    function showFeedback(kind, text) {
        $('playFeedback').className = `play-feedback show ${kind}`;
        $('playFeedback').textContent = text;
    }

    function replayAnimation(node, className) {
        node.classList.remove(className);
        void node.offsetWidth; // Restart the CSS animation
        node.classList.add(className);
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

    // --- Results ---
    function finishLevel() {
        const { level, hearts, rights, bestCombo, xp, missed } = run;
        const stars = hearts; // One star for each heart left
        const oldRank = rankFor(save.xp);
        save.xp += xp;
        save.stars[level.id] = Math.max(starsFor(level.id), stars);
        storeSave();
        renderProfile();
        run = null;

        const passed = stars > 0;
        const hasNext = level.id < levels.length;
        const allDone = levels.every(l => starsFor(l.id) > 0);
        const newRank = rankFor(save.xp);

        const card = $('adventureResult');
        card.replaceChildren(make('div', 'result-emoji', passed ? (level.boss ? '🏆' : '🎉') : '💪'));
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
        actions.append(button('btn-secondary', '🗺️ Map', backToMap), replay);
        if (nextLevel) actions.append(nextLevel);
        card.append(actions);

        showView('adventureResult');
        (nextLevel || replay).focus({ preventScroll: true });
        if (passed) {
            triggerConfetti();
            window.soundEngine.playVictory();
        }
    }

    function resetProgress() {
        if (!confirm('Start again? All your stars and XP will be cleared.')) return;
        save = { ...emptySave(), avatar: save.avatar };
        storeSave();
        renderMap();
    }

    // --- Keyboard ---
    function onKeyDown(e) {
        if (activeTab !== 'adventure' || $('adventurePlay').hidden || !run || run.locked) return;
        if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal-overlay.open')) return;
        const q = question();

        if (q.kind === 'type' || q.kind === 'missing') {
            const key = { Enter: '✓', Backspace: '⌫' }[e.key] || (/^\d$/.test(e.key) ? e.key : null);
            if (!key) return;
            e.preventDefault();
            pressKey(key);
        } else if (q.kind === 'compare' && ['<', '=', '>'].includes(e.key)) {
            submit(e.key, [...document.querySelectorAll('.answer-tile')].find(t => t.textContent === e.key));
        }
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
        document.addEventListener('keydown', onKeyDown);

        try {
            const res = await fetch('/api/levels');
            const data = await res.json();
            groups = data.groups;
            group = groups[0].id;
            worlds = data.worlds;
            levels = data.levels;
            renderMap();
        } catch (err) {
            console.error('Error loading levels:', err);
        }
    }

    document.addEventListener('DOMContentLoaded', init);

    return {
        saveAvatar,
        onShow() { if (levels.length && !run && $('adventureResult').hidden) renderMap(); }
    };
})();
