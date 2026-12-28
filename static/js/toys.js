/**
 * Maths for Kid - Toys
 * Hands-on pictures that go with a question: things to count and pop, tiles to paint,
 * a percentage bar to fill, coins to tap and a road to drive along.
 * They help a child work it out. The answer itself is always given separately.
 */

window.toys = (() => {
    function make(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function svg(tag, attributes, text) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
        if (text !== undefined) node.textContent = text;
        return node;
    }

    const tick = (step) => window.soundEngine.playCount(step);

    // Follows a finger or mouse held down across a picture
    function onPaint(node, paint) {
        let down = false;
        node.addEventListener('pointerdown', (e) => {
            down = true;
            node.setPointerCapture(e.pointerId);
            paint(e);
        });
        node.addEventListener('pointermove', (e) => { if (down) paint(e); });
        node.addEventListener('pointerup', () => { down = false; });
        node.addEventListener('pointercancel', () => { down = false; });
    }

    // --- Count the apples, pop the balloons ---
    function counting({ operation, a, b }) {
        const adding = operation === 'addition';
        const node = make('div', 'toy-count');
        let counted = 0;
        let popped = 0;

        const thing = () => {
            const item = make('span', 'toy-thing', adding ? '🍎' : '🎈');
            item.addEventListener('click', () => {
                if (item.dataset.count || item.classList.contains('popped')) return;
                if (!adding && popped < b) {
                    popped++;
                    item.classList.add('popped');
                    item.textContent = '💥';
                    window.soundEngine.playTap();
                    return;
                }
                tick(counted);
                counted++;
                item.dataset.count = counted;
            });
            return item;
        };
        const group = (count) => {
            const box = make('div', 'toy-group');
            box.append(...Array.from({ length: count }, thing));
            return box;
        };

        if (adding) node.append(group(a), make('span', 'toy-plus', '+'), group(b));
        else node.append(group(a));
        return { node, tip: adding ? 'Tap the apples to count them' : `Pop ${b}, then count what is left` };
    }

    // --- Shapes: paint the tiles for area, tap the sides for perimeter ---
    function shape(f, story) {
        const across = f.length || f.side || f.base;
        const known = f.width || f.side || f.height;
        const up = known === '?' ? across * 0.6 : known; // Do not give the answer away
        const scale = Math.min((f.shape === 'triangle' ? 170 : 220) / across, 150 / up);
        const w = across * scale;
        const h = up * scale;
        const x = (340 - w) / 2;
        const y = 26;
        const say = (value) => `${value} ${f.side_unit}`;
        const picture = svg('svg', { viewBox: `0 0 340 ${h + 56}`, class: 'toy-shape' });
        const label = (tx, ty, text, anchor = 'middle') => picture.append(
            svg('text', { x: tx, y: ty, 'text-anchor': anchor, class: 'shape-label' }, text));
        const readout = make('div', 'toy-readout');
        const node = make('div', 'toy-shape-box');
        node.append(picture, readout);

        if (f.shape === 'triangle') {
            const top = x + w * 0.35;
            const spare = svg('g', { class: 'shape-spare' });
            spare.append(
                svg('polygon', { points: `${x},${y} ${top},${y} ${x},${y + h}` }),
                svg('polygon', { points: `${top},${y} ${x + w},${y} ${x + w},${y + h}` }));
            const body = svg('polygon', { points: `${top},${y} ${x + w},${y + h} ${x},${y + h}`, class: 'shape-fill' });
            picture.append(spare, body, svg('line', { x1: top, y1: y, x2: top, y2: y + h, class: 'shape-height' }));
            picture.addEventListener('click', () => {
                tick(picture.classList.toggle('doubled') ? 4 : 0);
                readout.textContent = picture.classList.contains('doubled') ? 'The two spare pieces are as big as the triangle' : '';
            });
            label(x + w + 8, y + h / 2 + 5, `${say(f.height)} high`, 'start');
            label(x + w / 2, y + h + 20, say(across));
            return { node, tip: 'Tap the triangle to see the whole rectangle' };
        }

        const cutAcross = (f.cut_length || 0) * scale;
        const cutUp = (f.cut_width || 0) * scale;
        const right = x + w;
        const bottom = y + h;
        const corners = f.shape === 'l'
            ? [[x, y], [right - cutAcross, y], [right - cutAcross, y + cutUp], [right, y + cutUp], [right, bottom], [x, bottom]]
            : [[x, y], [right, y], [right, bottom], [x, bottom]];

        if (f.shape === 'l') {
            picture.append(svg('rect', { x: right - cutAcross, y, width: cutAcross, height: cutUp, class: 'shape-cut' }));
            label(right - cutAcross / 2, y - 7, say(f.cut_length));
            label(right + 8, y + cutUp / 2 + 5, say(f.cut_width), 'start');
            label(x - 8, y + h / 2 + 5, say(f.width), 'end');
        } else {
            label(right + 8, y + h / 2 + 5, say(f.width || f.side), 'start');
        }
        label(x + w / 2, bottom + 20, say(across));
        const body = svg('polygon', { points: corners.join(' '), class: 'shape-fill' });
        picture.append(body);

        if (known === '?') {
            if (f.area) label(x + w / 2, y + h / 2 + 5, `${f.area} ${f.side_unit}²`);
            else label(170, 14, `${say(f.perimeter)} all the way around`);
            return { node, tip: '' };
        }

        if (story.includes('around')) {
            const tapped = [];
            corners.forEach(([x1, y1], i) => {
                const [x2, y2] = corners[(i + 1) % corners.length];
                const length = Math.round(Math.hypot(x2 - x1, y2 - y1) / scale);
                const side = svg('g', { class: 'shape-side' });
                side.append(svg('line', { x1, y1, x2, y2, class: 'side-line' }), svg('line', { x1, y1, x2, y2, class: 'side-touch' }));
                side.addEventListener('click', () => {
                    if (side.classList.contains('on')) return;
                    side.classList.add('on');
                    tick(tapped.length);
                    tapped.push(length);
                    readout.textContent = tapped.join(' + ');
                });
                picture.append(side);
            });
            return { node, tip: 'Tap every side to walk all the way around' };
        }

        let painted = 0;
        for (let row = 0; row < up; row++) {
            for (let column = 0; column < across; column++) {
                if (f.shape === 'l' && column >= across - f.cut_length && row < f.cut_width) continue;
                picture.append(svg('rect', {
                    x: x + column * scale, y: y + row * scale, width: scale, height: scale, class: 'shape-cell'
                }));
            }
        }
        onPaint(picture, (e) => {
            const cell = document.elementFromPoint(e.clientX, e.clientY);
            if (!cell || !cell.classList.contains('shape-cell') || cell.classList.contains('on')) return;
            cell.classList.add('on');
            tick(painted);
            painted++;
            readout.textContent = `${painted} tile${painted > 1 ? 's' : ''} painted`;
        });
        return { node, tip: `Drag across to paint tiles. Each one is 1 ${f.side_unit}²` };
    }

    // --- Percentage bar: fill it in steps of 5% ---
    function bar({ percent, total, part }) {
        const node = make('div', 'toy-bar-box');
        const strip = make('div', 'toy-bar');
        const fill = make('div', 'toy-bar-fill');
        const readout = make('div', 'toy-readout', '0%');
        strip.append(fill);
        for (let i = 1; i < 10; i++) strip.append(make('span', 'toy-bar-notch'));
        const ends = make('div', 'toy-ends');
        ends.append(make('span', '', '0'), make('span', '', total));
        node.append(strip, ends, readout);

        if (percent === '?') {
            const flag = make('div', 'toy-bar-flag', part);
            flag.style.left = `${(part / total) * 100}%`;
            strip.append(flag);
        }

        let filled = 0;
        onPaint(strip, (e) => {
            const box = strip.getBoundingClientRect();
            const now = Math.max(0, Math.min(100, Math.round(((e.clientX - box.left) / box.width) * 20) * 5));
            if (now === filled) return;
            filled = now;
            tick(Math.round(now / 10));
            fill.style.width = `${now}%`;
            readout.textContent = `${now}%`;
        });
        return { node, tip: percent === '?' ? `Each block is 10%. Fill the bar up to ${part}` : `Each block is 10%. Fill the bar to ${percent}%` };
    }

    // --- Coins: what every 100 coins earns ---
    function coins({ start, rate, facts }) {
        const node = make('div', 'toy-coins-box');
        const pile = make('div', 'toy-coins');
        for (let i = 0; i < start / 100; i++) {
            const coin = make('span', 'toy-coin', '100');
            coin.addEventListener('click', () => {
                if (coin.classList.contains('on')) return;
                coin.classList.add('on');
                coin.dataset.extra = `+${rate}`;
                tick(i);
            });
            pile.append(coin);
        }
        node.append(pile, chips(facts));
        return { node, tip: 'Tap the coins to see what each 100 earns in the first year' };
    }

    // --- Road: drive one hour at a time ---
    function road({ emoji, speed, minutes, distance }) {
        const hours = minutes !== '?' && minutes % 60 === 0 ? minutes / 60 : null;
        const steps = hours || 20;
        const node = make('div', 'toy-road-box');
        const track = make('div', 'toy-road');
        const rider = make('span', `toy-rider${emoji === '✈️' ? '' : ' flipped'}`, emoji);
        for (let i = 1; hours && i < hours; i++) {
            const post = make('span', 'toy-post');
            post.style.left = `${(i / hours) * 86}%`;
            track.append(post);
        }
        track.append(rider, make('span', 'toy-finish', '🏁'));

        const readout = make('div', 'toy-readout');
        let at = 0;
        onPaint(track, (e) => {
            const box = track.getBoundingClientRect();
            const now = Math.max(0, Math.min(steps, Math.round(((e.clientX - box.left) / (box.width * 0.86)) * steps)));
            if (now === at) return;
            at = now;
            rider.style.left = `${(now / steps) * 86}%`;
            if (!hours) return;
            tick(now);
            readout.textContent = now === 0 ? '' : now === 1 && speed !== '?' ? `1 hour: ${speed} km` : `${now} hour${now > 1 ? 's' : ''}`;
        });

        const time = minutes === '?' ? '?' : hours ? `${hours} h` : `${minutes} min`;
        node.append(track, readout, chips([['⚡', `${speed} km/h`], ['⏱️', time], ['📏', `${distance} km`]]));
        return { node, tip: hours ? 'Drag along the road, one hour at a time' : 'Drag along the road to the flag' };
    }

    function chips(facts) {
        const node = make('div', 'toy-chips');
        node.append(...facts.map(([icon, text]) => make('span', 'toy-chip', `${icon} ${text}`)));
        return node;
    }

    // Returns { node, tip } for a question, or null when it has no toy
    function forQuestion({ kind, visual, figure, story }) {
        if (visual) return counting(visual);
        if (!figure || kind === 'slider') return null; // The slider is its own toy
        if (figure.type === 'shape') return shape(figure, story);
        if (figure.type === 'bar') return bar(figure);
        if (figure.type === 'road') return road(figure);
        if (figure.price) return bar({ percent: Math.abs(figure.percent), total: figure.price });
        return coins(figure);
    }

    return { forQuestion };
})();
