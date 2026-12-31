// Keep the results panel independent of the bundled engine and its best score.
(function () {
    'use strict';
    var key = 'clumsy-bird.recent-steps.v1';
    var limit = 10;
    var values = [];
    var panel = document.getElementById('recent-runs');

    function valid(value) {
        return typeof value === 'number' && isFinite(value) &&
            value >= 0 && Math.floor(value) === value;
    }

    try {
        var saved = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(saved)) values = saved.filter(valid).slice(-limit);
    } catch (error) {
        // Storage can be disabled. Keep tracking this session in memory.
    }

    function record() {
        var score = game.data.steps;
        if (!valid(score)) return;
        values.push(score);
        values = values.slice(-limit);
        try {
            localStorage.setItem(key, JSON.stringify(values));
        } catch (error) {
            // The score and the running average still work without storage.
        }
        var total = values.reduce(function (a, b) { return a + b; }, 0);
        var best = Math.max.apply(null, values);
        var average = (total / values.length).toFixed(1);
        panel.textContent = 'Last ' + values.length + ' · Best ' + best +
            ' · Avg ' + average + ' · Next goal ' + (best + 1);
        panel.hidden = false;
    }

    // Register before game.onload constructs the screens.
    function afterReset(screen, callback) {
        var reset = screen.prototype.onResetEvent;
        // melonJS makes screen methods read-only but configurable.
        Object.defineProperty(screen.prototype, 'onResetEvent', {
            configurable: true,
            value: function () {
                var result = reset.apply(this, arguments);
                callback();
                return result;
            }
        });
    }

    afterReset(game.GameOverScreen, record);
    function hide() { panel.hidden = true; }
    afterReset(game.TitleScreen, hide);
    afterReset(game.PlayScreen, hide);
}());
