/**
 * Maths for Kid - Dragging
 * Lets a child drag something with a mouse, finger or pen. Taps still count as clicks.
 */

window.dragging = (() => {
    const START = 8; // Pixels of movement before a tap becomes a drag

    // onMove(dx, dy) runs while dragging, and onDrop(event, dx, dy) when it is let go
    function enable(node, { canDrag = () => true, onMove = () => {}, onDrop, axis = 'both' }) {
        let from = null;
        let moved = false;

        const offset = (e) => [e.clientX - from.x, axis === 'x' ? 0 : e.clientY - from.y];
        const settle = () => {
            node.classList.remove('dragging');
            node.style.translate = '';
            onMove(0, 0);
        };

        node.addEventListener('pointerdown', (e) => {
            moved = false;
            if (!e.isPrimary || e.button !== 0 || !canDrag()) return;
            from = { x: e.clientX, y: e.clientY };
        });
        node.addEventListener('pointermove', (e) => {
            if (!from) return;
            const [dx, dy] = offset(e);
            if (!moved && Math.hypot(dx, dy) < START) return;
            if (!moved) {
                moved = true;
                node.setPointerCapture(e.pointerId);
                node.classList.add('dragging');
            }
            node.style.translate = `${dx}px ${dy}px`;
            onMove(dx, dy);
        });
        node.addEventListener('pointerup', (e) => {
            if (!from) return;
            const [dx, dy] = offset(e);
            from = null;
            if (!moved) return;
            if (canDrag()) onDrop(e, dx, dy);
            settle();
        });
        node.addEventListener('pointercancel', () => {
            from = null;
            settle();
        });
        // The click that follows a drag is not a tap
        node.addEventListener('click', (e) => {
            if (moved) {
                e.stopImmediatePropagation();
                e.preventDefault();
            }
            moved = false;
        }, true);
    }

    function isOver(event, target, margin = 30) {
        const box = target.getBoundingClientRect();
        return event.clientX > box.left - margin && event.clientX < box.right + margin
            && event.clientY > box.top - margin && event.clientY < box.bottom + margin;
    }

    return { enable, isOver };
})();
