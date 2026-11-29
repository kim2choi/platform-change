// This fixed timetable and its walking times belong to the Platform Change training scenario.
(() => {
  'use strict';

  const scenario = Object.freeze({
    now: '18:24',
    missed: '18:20',
    origin: 'East Croydon',
    platform: 1,
    destination: 'London Victoria'
  });

  const routes = Object.freeze([
    { id: 'a', depart: '18:31', arrive: '18:49', platform: 4, service: 'Southern' },
    { id: 'b', depart: '18:37', arrive: '18:58', platform: 3, service: 'Southern' },
    { id: 'c', depart: '18:45', arrive: '19:07', platform: 1, service: 'Southern' }
  ].map(Object.freeze));

  const transfers = {
    1: { standard: 0, stepFree: 0 },
    3: { standard: 3, stepFree: 5 },
    4: { standard: 4, stepFree: 9 }
  };

  function minutes(time) {
    const [hour, minute] = time.split(':').map(Number);
    return hour * 60 + minute;
  }

  function evaluate(id, stepFree = false) {
    const route = routes.find(train => train.id === id);
    if (!route) return null;

    const walk = transfers[route.platform][stepFree ? 'stepFree' : 'standard'];
    const buffer = minutes(route.depart) - minutes(scenario.now) - walk;
    const feasible = buffer >= 0;
    if (!feasible) {
      return { walk, buffer, feasible, steps: [
        { label: 'Stay on platform ' + scenario.platform, detail: 'The transfer would finish ' + Math.abs(buffer) + ' minutes after departure.' },
        { label: 'Choose a later train', detail: 'Compare the departures you can reach.' }
      ] };
    }

    const transfer = walk === 0
      ? { label: 'Wait on platform ' + route.platform, detail: 'You are already on the departure platform.' }
      : { label: 'Cross to platform ' + route.platform, detail: stepFree ? 'Follow the signs for the lifts.' : 'Use the footbridge and stairs.' };
    const board = {
      label: 'Board the ' + route.depart + ' train',
      detail: 'Check the display for ' + scenario.destination + ' before boarding.'
    };
    return { walk, buffer, feasible, steps: [transfer, board] };
  }

  function choose(currentId, stepFree = false) {
    if (evaluate(currentId, stepFree)?.feasible) return currentId;
    return routes.find(route => evaluate(route.id, stepFree).feasible)?.id ?? null;
  }

  const api = Object.freeze({ scenario, routes, evaluate, choose });
  if (typeof window !== 'undefined') window.Journey = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
