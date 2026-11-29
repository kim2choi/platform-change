(() => {
  'use strict';

  const { routes, evaluate, choose, scenario } = window.Journey;
  const byId = id => document.getElementById(id);
  const key = 'platform-change.plan.v1';
  const route = id => routes.find(train => train.id === id);
  const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const start = minutes(scenario.now);
  const clock = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  const valid = plan => plan && typeof plan.stepFree === 'boolean' && evaluate(plan.id, plan.stepFree)?.feasible;
  let saved = null, previous = null, stored = true;
  try {
    const item = JSON.parse(sessionStorage.getItem(key));
    if (valid(item?.saved)) {
      saved = item.saved;
      if (valid(item.previous)) previous = item.previous;
    }
  } catch { stored = false; }

  let selected = saved?.id || 'a';
  let preferred = selected;
  let stepFree = saved?.stepFree || false;
  let showingSaved = Boolean(saved);
  const rows = new Map();

  for (const train of routes) {
    const label = document.createElement('label');
    label.className = 'train';
    const trip = minutes(train.arrive) - minutes(train.depart);
    label.innerHTML = `
      <input type="radio" name="route" value="${train.id}" aria-label="${train.depart} to London Victoria, arrives ${train.arrive}, platform ${train.platform}" aria-describedby="walk-${train.id} spare-${train.id}">
      <span class="times"><span class="time-line"><b>${train.depart}</b><i aria-hidden="true">→</i><b>${train.arrive}</b></span><small>Direct <i>·</i> ${trip} min</small></span>
      <span class="platform"><b>${train.platform}</b><small id="walk-${train.id}"></small></span>
      <span id="spare-${train.id}" class="spare"></span><span class="radio" aria-hidden="true"></span>`;
    const input = label.querySelector('input');
    // Clicking the automatically selected train confirms it, even when "change" does not fire.
    input.addEventListener('click', () => { preferred = train.id; });
    input.addEventListener('change', () => {
      selected = train.id;
      preferred = selected;
      byId('message').textContent = '';
      render();
    });
    rows.set(train.id, { label, input });
    byId('routes').append(label);
  }

  function remember() {
    try {
      if (saved) sessionStorage.setItem(key, JSON.stringify({ saved, previous }));
      else sessionStorage.removeItem(key);
      stored = true;
    } catch { stored = false; }
  }

  function render() {
    const skip = document.querySelector('.skip');
    skip.href = showingSaved ? '#saved-heading' : '#choices';
    skip.textContent = showingSaved ? 'Skip to next steps' : 'Skip to train choices';
    byId('choices').hidden = showingSaved;
    byId('saved-view').hidden = !showingSaved;
    byId('step-free').checked = stepFree;
    const current = route(selected);
    const walkInfo = evaluate(selected, stepFree);
    const hero = document.querySelector('.hero');
    hero.classList.toggle('planned', showingSaved);
    byId('hero-icon').textContent = showingSaved ? '→' : '!';
    byId('hero-label').textContent = showingSaved ? 'Boarding plan' : 'Missed connection';
    byId('destination').textContent = showingSaved ? 'Platform ' + current.platform : scenario.destination;
    byId('hero-detail').innerHTML = showingSaved
      ? 'Take the <strong>' + current.depart + '</strong> to <strong>' + scenario.destination + '</strong>.<br>Arrive at ' + current.arrive + '.'
      : 'Your 18:20 train has left.<br>You’re at <strong>East Croydon</strong>, platform <strong>1</strong>.';
    for (const candidate of routes) {
      const info = evaluate(candidate.id, stepFree);
      const { label, input } = rows.get(candidate.id);
      label.classList.toggle('selected', candidate.id === selected);
      label.classList.toggle('unreachable', !info.feasible);
      input.disabled = !info.feasible;
      input.checked = candidate.id === selected;
      byId('walk-' + candidate.id).textContent = info.walk
        ? info.walk + (stepFree ? ' min via lifts' : ' min walk') : 'Same platform';
      byId('spare-' + candidate.id).innerHTML = info.feasible
        ? '<b>' + info.buffer + ' min</b><small>' + (info.walk ? 'after transfer' : 'before departure') + '</small>'
        : '<b>' + Math.abs(info.buffer) + ' min short</b><small>Too soon by lift</small>';
    }
    byId('ticket-state').textContent = showingSaved ? 'Saved' : 'Preview';
    byId('ticket-depart').textContent = current.depart;
    byId('ticket-arrive').textContent = current.arrive;
    byId('platform-number').textContent = current.platform;
    byId('ticket-platform').textContent = (walkInfo.walk ? 'Go to platform ' : 'Stay on platform ') + current.platform;
    byId('ticket-walk').textContent = walkInfo.walk
      ? walkInfo.walk + (stepFree ? ' min via lifts' : ' min via stairs') + ' · ' + walkInfo.buffer + ' min to spare'
      : 'No walking · ' + walkInfo.buffer + ' min to spare';
    byId('save').hidden = showingSaved;
    byId('save-label').textContent = stored ? 'Save plan in this tab' : 'Use this plan';
    byId('change').hidden = !showingSaved;
    byId('cancel').hidden = showingSaved || !saved;
    if (showingSaved) renderSteps(current, walkInfo);
  }

  function renderSteps(train, info) {
    const entries = [
      { time: scenario.now, ...info.steps[0] },
      { time: train.depart, ...info.steps[1] },
      { time: train.arrive, label: 'Arrive at London Victoria', detail: 'End of this journey.' }
    ];
    if (info.walk) {
      entries[0].detail += ' Reach the platform at ' + clock(start + info.walk) + ', with ' + info.buffer + ' min to spare.';
    }
    const fragment = document.createDocumentFragment();
    for (const entry of entries) {
      const li = document.createElement('li');
      li.innerHTML = '<time></time><i aria-hidden="true"></i><div><strong></strong><p></p></div>';
      li.querySelector('time').textContent = entry.time;
      li.querySelector('strong').textContent = entry.label;
      li.querySelector('p').textContent = entry.detail;
      fragment.append(li);
    }
    byId('steps').replaceChildren(fragment);
    byId('storage-note').textContent = stored ? 'Saved for this browser tab.' : 'Available here until you reload.';
    byId('undo').textContent = previous ? 'Restore previous plan' : 'Undo save';
  }

  byId('step-free').addEventListener('change', event => {
    stepFree = event.target.checked;
    const old = selected;
    selected = choose(preferred, stepFree);
    render();
    if (old === selected) byId('message').textContent = '';
    else if (stepFree) byId('message').textContent = route(old).depart + ' needs ' + evaluate(old, true).walk + ' min by lift. ' + route(selected).depart + ' selected.';
    else byId('message').textContent = 'Your ' + route(selected).depart + ' choice is within reach again.';
  });

  function showSaved() {
    showingSaved = true;
    selected = saved.id;
    preferred = selected;
    stepFree = saved.stepFree;
    byId('message').textContent = '';
    render();
    byId('saved-heading').focus();
  }
  byId('save').addEventListener('click', () => {
    if (!evaluate(selected, stepFree).feasible) return;
    if (!saved || saved.id !== selected || saved.stepFree !== stepFree) {
      previous = saved;
      saved = { id: selected, stepFree };
      remember();
    }
    showSaved();
  });
  byId('change').addEventListener('click', () => {
    showingSaved = false;
    render();
    rows.get(selected).input.focus();
  });
  byId('cancel').addEventListener('click', showSaved);
  byId('undo').addEventListener('click', () => {
    saved = previous;
    previous = null;
    remember();
    if (saved) { showSaved(); return; }
    showingSaved = false;
    render();
    byId('message').textContent = 'Plan removed.';
    byId('departures-title').focus();
  });
  render();
})();
