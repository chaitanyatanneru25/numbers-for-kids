/**
 * Maths app - Where questions and scores come from
 * Asks the Python program first. When it is not running, or on a phone that never had it,
 * the same jobs are done here with the ready-made questions in app-data.json.
 */

window.api = (() => {
    const HISTORY_KEY = 'mathsForKid.history';
    const SERVER_HISTORY_KEY = 'mathsForKid.serverHistory';
    const MOST_HISTORY = 50;
    const hasServer = !('standalone' in document.documentElement.dataset);

    async function server(path, body) {
        if (!hasServer) throw new Error('This copy has no server');
        const res = await fetch(`api/${path}`, {
            signal: AbortSignal.timeout(5000),
            ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        });
        const data = await res.json();
        if (data.status !== 'success') throw new Error(data.message);
        return data;
    }

    // --- Ready-made questions ---
    let store = null;
    function offlineData() {
        store = store || fetch('app-data.json').then(res => res.json()).catch((err) => {
            store = null;
            throw err;
        });
        return store;
    }

    const pick = (list) => list[Math.floor(Math.random() * list.length)];

    function shuffle(list) {
        for (let i = list.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [list[i], list[j]] = [list[j], list[i]];
        }
        return list;
    }

    // Splits a number as evenly as possible, with any extra going to the first shares
    const share = (total, parts) => Array.from({ length: parts },
        (_, i) => Math.floor(total / parts) + (i < total % parts ? 1 : 0));

    async function levelMap() {
        try {
            return await server('levels');
        } catch (err) {
            return (await offlineData()).map;
        }
    }

    async function playLevel(levelId) {
        try {
            return (await server(`levels/${levelId}/play`)).level;
        } catch (err) {
            return pick((await offlineData()).plays[levelId]);
        }
    }

    async function newPaper({ count, levels, operations, mode }) {
        try {
            const params = new URLSearchParams({ count, levels, operations, mode });
            return (await server(`paper/new?${params}`)).paper;
        } catch (err) {
            const { problems } = await offlineData();
            const perLevel = share(count, levels.length);
            let questions = levels.flatMap((level, i) => {
                const perOperation = share(perLevel[i], operations.length);
                return shuffle(operations.flatMap((operation, j) => {
                    const deck = [];
                    while (deck.length < perOperation[j]) deck.push(...shuffle([...problems[level][operation]]));
                    return deck.slice(0, perOperation[j]);
                }));
            });
            if (mode === 'shuffled') questions = shuffle(questions);
            const paperId = `P-${String(Date.now() % 1000000).padStart(6, '0')}`;
            return {
                paper_id: paperId,
                title: `Practice Challenge #${paperId}`,
                total_questions: questions.length,
                questions: questions.map((q, i) => ({ ...q, id: i + 1 }))
            };
        }
    }

    // --- Marking a paper, the same way as api_evaluate_paper in app.py ---
    const percent = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

    const BADGES = [
        [95, '🏆 Math Grandmaster', 'Phenomenal score! Your math reflexes are lightning fast!'],
        [80, '🌟 Math Champion', 'Awesome work! Super strong calculation skills!'],
        [60, '🚀 Rising Star', "Great effort! A little targeted practice on the tricky ones and you'll hit 90%+!"],
        [0, '🌱 Math Explorer', 'Good practice! Review the step-by-step hints below to level up your score!']
    ];

    function now() {
        const d = new Date();
        const two = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} `
            + `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
    }

    function mark({ level_labels: labels, symbols }, { paper_data: paper, user_answers: answers, time_spent_seconds: time }) {
        const blank = () => ({ total: 0, rights: 0, wrongs: 0, unanswered: 0 });
        const operations = Object.fromEntries(Object.keys(symbols).map(op => [op, { ...blank(), symbol: symbols[op] }]));
        const levels = Object.fromEntries(Object.keys(labels).map(l => [l, { ...blank(), label: labels[l] }]));
        const all = blank();
        const wrongs = [];

        paper.questions.forEach(q => {
            const given = String(answers[q.id] ?? '').trim();
            const result = given === '' ? 'unanswered'
                : /^[+-]?\d+$/.test(given) && Number(given) === q.answer ? 'rights' : 'wrongs';
            [all, operations[q.operation], levels[q.level]].forEach(tally => {
                tally.total++;
                tally[result]++;
            });
            if (result === 'wrongs') {
                wrongs.push({
                    id: q.id, level: q.level, level_label: labels[q.level], operation: q.operation, symbol: q.symbol,
                    question_text: q.question_text, kid_answer: /^[+-]?\d+$/.test(given) ? Number(given) : given,
                    correct_answer: q.answer, hint: q.hint || ''
                });
            }
        });

        [...Object.values(operations), ...Object.values(levels)].forEach(tally => {
            tally.accuracy = percent(tally.rights, tally.total);
        });
        const accuracy = percent(all.rights, all.total);
        const [, badge, feedback] = BADGES.find(([least]) => accuracy >= least);
        return {
            paper_id: paper.paper_id, timestamp: now(), total_questions: all.total,
            rights: all.rights, wrongs: all.wrongs, unanswered: all.unanswered, accuracy,
            time_spent_seconds: time, badge, feedback,
            operation_breakdown: operations, level_breakdown: levels, wrong_details: wrongs
        };
    }

    async function evaluate(payload) {
        try {
            return (await server('paper/evaluate', payload)).evaluation;
        } catch (err) {
            const evaluation = mark(await offlineData(), payload);
            const { paper_id, timestamp, total_questions, rights, wrongs, accuracy, time_spent_seconds, badge } = evaluation;
            keep(HISTORY_KEY, [
                { paper_id, timestamp, total_questions, rights, wrongs, accuracy, time_spent_seconds, badge },
                ...kept(HISTORY_KEY)
            ].slice(0, MOST_HISTORY));
            return evaluation;
        }
    }

    // --- Past sessions: scores marked by the server and scores marked here, together ---
    function kept(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch (err) {
            return [];
        }
    }

    function keep(key, list) {
        try {
            localStorage.setItem(key, JSON.stringify(list));
        } catch (err) {
            console.error('Could not save history:', err);
        }
    }

    async function history() {
        try {
            keep(SERVER_HISTORY_KEY, (await server('history')).history);
        } catch (err) {
            // Show the last list the server gave us
        }
        return [...kept(SERVER_HISTORY_KEY), ...kept(HISTORY_KEY)]
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
            .slice(0, MOST_HISTORY);
    }

    async function clearHistory() {
        keep(HISTORY_KEY, []);
        keep(SERVER_HISTORY_KEY, []);
        await server('history/clear', {}).catch(() => {});
    }

    // Worksheets are drawn by the Python program
    async function canPrint() {
        return server('levels').then(() => true, () => false);
    }

    return { levelMap, playLevel, newPaper, evaluate, history, clearHistory, canPrint };
})();
