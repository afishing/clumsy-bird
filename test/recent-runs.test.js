// Run with node test/recent-runs.test.js. No browser, assets or dependencies needed.
'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var script = fs.readFileSync(path.join(__dirname, '../js/recent-runs.js'), 'utf8');

function screen() {
    function Screen() {}
    // The bundled melonJS extend() marks methods configurable but omits writable.
    Object.defineProperty(Screen.prototype, 'onResetEvent', {
        configurable: true,
        value: function (first, second) {
            this.calls = (this.calls || 0) + 1;
            return first + second;
        }
    });
    return Screen;
}

function mount(storage) {
    var panel = { hidden: true };
    var game = {
        data: { steps: 0 },
        GameOverScreen: screen(),
        TitleScreen: screen(),
        PlayScreen: screen()
    };
    vm.runInNewContext(script, {
        game: game,
        localStorage: storage,
        document: { getElementById: function (id) {
            assert.strictEqual(id, 'recent-runs');
            return panel;
        } }
    }, { filename: 'recent-runs.js' });

    [game.GameOverScreen, game.TitleScreen, game.PlayScreen].forEach(function (type) {
        var desc = Object.getOwnPropertyDescriptor(type.prototype, 'onResetEvent');
        assert.strictEqual(desc.configurable, true);
        assert.strictEqual(desc.writable, false);
        assert.strictEqual(desc.enumerable, false);
    });
    return { game: game, panel: panel };
}

var saved = null;
var storage = {
    getItem: function () { return saved; },
    setItem: function (key, value) {
        assert.strictEqual(key, 'clumsy-bird.recent-steps.v1');
        saved = value;
    }
};
var app = mount(storage);
var results = new app.game.GameOverScreen();
for (var i = 0; i < 12; i++) {
    app.game.data.steps = i;
    assert.strictEqual(results.onResetEvent(4, 5), 9);
    assert.strictEqual(results.calls, i + 1);
}
assert.strictEqual(app.panel.hidden, false);
assert.strictEqual(app.panel.textContent, 'Last 10 · Best 11 · Avg 6.5 · Next goal 12');
assert.deepEqual(JSON.parse(saved), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
new app.game.PlayScreen().onResetEvent();
assert.strictEqual(app.panel.hidden, true);

app = mount(storage);
app.game.data.steps = 12;
new app.game.GameOverScreen().onResetEvent();
assert.strictEqual(app.panel.textContent, 'Last 10 · Best 12 · Avg 7.5 · Next goal 13');
new app.game.TitleScreen().onResetEvent();
assert.strictEqual(app.panel.hidden, true);

function blocked() { throw new Error('Storage disabled'); }
app = mount({ getItem: blocked, setItem: blocked });
new app.game.GameOverScreen().onResetEvent();
assert.strictEqual(app.panel.textContent, 'Last 1 · Best 0 · Avg 0.0 · Next goal 1');
console.log('PASS: melonJS reset hooks, ten-run history and storage fallback');
