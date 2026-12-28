/**
 * Maths for Kid - Scenes
 * Draws the paper cut-out landscape behind the game, one for each world.
 */

window.scenes = (() => {
    const W = 1600;
    const H = 900;

    // Each layer is [shape, colour, height of its top edge, bumpiness], from far to near
    const SCENES = {
        1: { sky: ['#7cc8f2', '#d9f3ff'], sun: '#ffd84d', cloud: '#ffffff', critters: ['🦋', '🐝', '🌼'],
            layers: [['hills', '#a5dc8c', 400, 60], ['hills', '#7cc569', 520, 70], ['hills', '#55a84c', 690, 50]] },
        2: { sky: ['#5cc3b0', '#d5f5e3'], sun: '#fff0a3', cloud: '#eafff5', critters: ['🦜', '🐸', '🍌'],
            layers: [['trees', '#48a98d', 330, 70], ['trees', '#2b8a6b', 500, 80], ['trees', '#176b50', 720, 60]] },
        3: { sky: ['#ffb765', '#ffe9b8'], sun: '#fff3c4', cloud: '#fff6e0', critters: ['🦎', '🌵', '🐪'],
            layers: [['dunes', '#f2b25c', 420, 70], ['dunes', '#e3963f', 550, 80], ['dunes', '#c97a2b', 720, 50]] },
        4: { sky: ['#141b4d', '#4a3f9e'], sun: '#f4f1ff', stars: true, critters: ['🛸', '🌟', '🛰️'],
            layers: [['craters', '#6d62c4', 520, 50], ['craters', '#5348a6', 630, 60], ['craters', '#3b3184', 770, 30]] },
        5: { sky: ['#f79fbe', '#ffe3d6'], sun: '#fff1b8', cloud: '#fff4f8', critters: ['🚁', '🎈', '🐦'],
            layers: [['city', '#e58bb0', 330, 170], ['city', '#b85e93', 470, 150], ['hills', '#7d3f75', 720, 30]] },
        6: { sky: ['#4db8ea', '#d6f6ff'], sun: '#ffe066', cloud: '#ffffff', critters: ['🐬', '🦀', '⛵'],
            layers: [['waves', '#43b3d6', 420, 14], ['waves', '#2394bf', 520, 18], ['hills', '#f3d58c', 700, 40]] },
        7: { sky: ['#8d9df0', '#e9e4ff'], sun: '#fff7d6', cloud: '#ffffff', critters: ['🦅', '🪙', '🐐'],
            layers: [['peaks', '#a99be3', 290, 200], ['peaks', '#7f6fc9', 430, 190], ['hills', '#574a9e', 720, 50]] },
        8: { sky: ['#ff8a70', '#ffe0b5'], sun: '#fff3b0', cloud: '#fff3ea', critters: ['🚩', '🛞', '🏆'],
            layers: [['hills', '#d9694f', 420, 60], ['stands', '#a8453c', 540, 30], ['hills', '#4b5563', 700, 20]] }
    };

    function numbers(seed) { // Same landscape every time
        let s = seed;
        return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    }

    const close = (d) => `${d} L${W + 100} ${H + 60} L-100 ${H + 60} Z`;

    // Wavy top edge through evenly spaced points
    function wave(top, bump, step, next, lean = 0.5) {
        let d = `M-100 ${top}`;
        for (let x = -100, y = top; x < W + 100; x += step) {
            const y2 = top + (next() - 0.5) * 2 * bump;
            d += ` C${x + step * lean} ${y} ${x + step * (1 - lean * 0.6)} ${y2} ${x + step} ${y2}`;
            y = y2;
        }
        return close(d);
    }

    const SHAPES = {
        hills: (top, bump, next) => wave(top, bump, 340, next),
        dunes: (top, bump, next) => wave(top, bump, 420, next, 0.75),
        craters: (top, bump, next) => wave(top, bump, 280, next),
        waves(top, bump) {
            let d = `M-100 ${top}`;
            for (let x = -100; x < W + 100; x += 80) d += ` q40 ${-bump * 2} 80 0`;
            return close(d);
        },
        trees(top, bump, next) {
            let d = `M-100 ${top}`;
            for (let x = -100; x < W + 100;) {
                const w = 90 + next() * 90;
                d += ` a${w / 2} ${bump * (0.8 + next() * 0.5)} 0 0 1 ${w} 0`;
                x += w;
            }
            return close(d);
        },
        peaks(top, bump, next) {
            let d = `M-100 ${top + bump}`;
            for (let x = -100; x < W + 100; x += 360) {
                d += ` L${x + 180} ${top + next() * bump * 0.5} L${x + 360} ${top + bump * (0.7 + next() * 0.3)}`;
            }
            return close(d);
        },
        city(top, bump, next) {
            let d = `M-100 ${top}`;
            for (let x = -100; x < W + 100;) {
                const w = 70 + next() * 80;
                d += ` V${top + next() * bump} h${w}`;
                x += w;
            }
            return close(d);
        },
        stands(top) {
            let d = `M-100 ${top}`;
            for (let x = -100; x < W + 100; x += 200) d += ` h100 v-36 h100 v36`;
            return close(d);
        }
    };

    function draw(worldId) {
        const { sky, sun, cloud, stars, layers } = SCENES[worldId];
        const next = numbers(worldId * 977 + 5);
        const puff = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 50a34 34 0 0 1 20-62a50 50 0 0 1 92-6a40 40 0 0 1 58 68z" fill="${cloud}"/></g>`;
        const speck = () => `<circle cx="${next() * W}" cy="${next() * 520}" r="${1.5 + next() * 3}" fill="#fff" opacity="${0.4 + next() * 0.6}"/>`;

        return `
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <defs>
                <linearGradient id="sky${worldId}" x2="0" y2="1">
                    <stop stop-color="${sky[0]}"/><stop offset="0.75" stop-color="${sky[1]}"/>
                </linearGradient>
            </defs>
            <rect x="-100" width="${W + 200}" height="${H}" fill="url(#sky${worldId})"/>
            <g class="scene-layer" style="--depth: 4">
                <circle cx="1210" cy="190" r="74" fill="${sun}"/>
                ${stars ? Array.from({ length: 70 }, speck).join('') : puff(250, 190, 1.2) + puff(1390, 300, 1)}
            </g>
            ${layers.map(([shape, colour, top, bump], i) => `
                <path class="scene-layer scene-paper" style="--depth: ${(i + 1) * 9}"
                      d="${SHAPES[shape](top, bump, next)}" fill="${colour}"/>`).join('')}
        </svg>`;
    }

    let shown = null;

    // direction: 1 when moving on to a later world, -1 when going back
    function show(worldId, direction = 0) {
        if (shown === worldId) return;
        shown = worldId;
        const holder = document.getElementById('scene');
        const scene = document.createElement('div');
        scene.className = 'scene-picture';
        scene.style.setProperty('--from', `${direction * 60}px`);
        scene.innerHTML = draw(worldId);
        holder.append(scene);
        while (holder.children.length > 2) holder.firstElementChild.remove();
        const old = holder.children.length > 1 ? holder.firstElementChild : null;
        if (old) setTimeout(() => old.remove(), 500);
        document.body.dataset.world = worldId;
    }

    // The layers slide a little as the pointer moves, so the scene feels deep
    window.addEventListener('pointermove', (e) => {
        const shift = e.pointerType === 'mouse' ? 0.5 - e.clientX / window.innerWidth : 0;
        document.getElementById('scene').style.setProperty('--shift', shift.toFixed(3));
    }, { passive: true });

    return { show, critters: (worldId) => SCENES[worldId].critters };
})();
