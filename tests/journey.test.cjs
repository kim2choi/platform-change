'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Journey = require('../journey.js');

test('the passenger is on platform 1 at 18:24 after the missed 18:20 service', () => {
  assert.deepEqual(Journey.scenario, {
    now: '18:24', missed: '18:20', origin: 'East Croydon',
    platform: 1, destination: 'London Victoria'
  });
  assert.deepEqual(Journey.routes.map(r => [r.id, r.depart, r.arrive, r.platform, r.service]), [
    ['a', '18:31', '18:49', 4, 'Southern'],
    ['b', '18:37', '18:58', 3, 'Southern'],
    ['c', '18:45', '19:07', 1, 'Southern']
  ]);
});

test('transfer margin uses the current time and the chosen walking path', () => {
  const cases = [
    ['a', false, 4, 3, true], ['a', true, 9, -2, false],
    ['b', false, 3, 10, true], ['b', true, 5, 8, true],
    ['c', false, 0, 21, true], ['c', true, 0, 21, true]
  ];
  for (const [id, stepFree, walk, buffer, feasible] of cases) {
    const actual = Journey.evaluate(id, stepFree);
    assert.deepEqual([actual.walk, actual.buffer, actual.feasible], [walk, buffer, feasible]);
    assert(actual.steps.every(s => typeof s.label === 'string' && typeof s.detail === 'string'));
  }
  assert.equal(Journey.evaluate('missing'), null);
});

test('step-free routing changes only an unreachable or missing selection', () => {
  assert.equal(Journey.choose(undefined), 'a');
  assert.equal(Journey.choose('unknown', true), 'b');
  assert.equal(Journey.choose('a', false), 'a');
  assert.equal(Journey.choose('a', true), 'b');
  for (const id of ['b', 'c']) {
    assert.equal(Journey.choose(id, true), id);
    assert.equal(Journey.choose(id, false), id);
  }
});

test('walking and boarding instructions match the selected feasible route', () => {
  assert.match(Journey.evaluate('a').steps[0].detail, /stairs/i);
  assert.match(Journey.evaluate('b', true).steps[0].detail, /lifts/i);
  assert.equal(Journey.evaluate('b', true).steps[1].label, 'Board the 18:37 train');
  assert.match(Journey.evaluate('a', true).steps.at(-1).label, /later train/i);
  for (const stepFree of [false, true]) {
    const [first, board] = Journey.evaluate('c', stepFree).steps;
    assert.match(first.label, /wait on platform 1/i);
    assert.doesNotMatch(first.detail, /stairs|lifts|bridge/i);
    assert.match(board.detail, /London Victoria/);
  }
});

test('the same classic script exposes its API in a browser without CommonJS or a DOM', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../journey.js'), 'utf8'), context);
  assert.equal(context.window.Journey.choose('a', true), 'b');
});
