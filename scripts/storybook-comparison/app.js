const get = (id) => document.getElementById(id);
const response = await fetch('./catalog.json');
if (!response.ok) throw new Error('Comparison catalog could not be loaded');
const catalog = await response.json();
const { counts } = catalog;
get('coverage').textContent =
  `${counts.matched} of ${counts.current} current stories matched · ${counts.shared} with shared fixtures · ${counts.newOnly} new-only`;
get('old-home').href = catalog.old.url;
get('new-home').href = catalog.current.url;
get('old-revision').textContent =
  `${catalog.old.ref} · ${catalog.old.commit.slice(0, 8)} · ${catalog.old.native ? 'native stories' : 'compatible current fixtures'}`;
get('new-revision').textContent =
  `${catalog.current.commit.slice(0, 8)} · current working tree${catalog.current.dirty ? ' (uncommitted changes)' : ''}`;
const params = new URLSearchParams(location.search);
const requested = params.get('story');
let selected =
  catalog.entries.find((entry) => entry.id === requested) ||
  catalog.entries.find((entry) => entry.id === 'apps-workspace-workspace--default') ||
  catalog.entries[0];
if (!selected.oldId) get('scope').value = 'all';

const option = (id, label) => {
  const result = document.createElement('option');
  result.value = id;
  result.textContent = label;
  return result;
};
get('old-story').append(option('', 'No matching example'));
for (const story of catalog.oldStories)
  get('old-story').append(option(story.id, `${story.title} / ${story.name}`));

function filterStories() {
  const search = get('search').value.toLowerCase();
  const scope = get('scope').value;
  const stories = catalog.entries.filter(
    (entry) =>
      `${entry.title} ${entry.name}`.toLowerCase().includes(search) &&
      (scope === 'all' || (scope === 'matched' ? Boolean(entry.oldId) : !entry.oldId))
  );
  get('story').replaceChildren(
    ...stories.map((entry) => option(entry.id, `${entry.title} / ${entry.name}`))
  );
  get('story').disabled = stories.length === 0;
  if (!stories.length) {
    get('pairing').textContent =
      'No stories match this search. The current comparison stays visible.';
    return;
  }
  selected = stories.find((entry) => entry.id === selected.id) || stories[0];
  get('story').value = selected.id;
  showPair();
}
function resize() {
  const width = Number(get('viewport').value);
  for (const side of ['old', 'new']) {
    const pane = get(`${side}-viewport`);
    const frame = get(`${side}-frame`);
    const scale = get('fit').checked ? Math.min(1, pane.clientWidth / width) : 1;
    frame.style.width = `${width}px`;
    frame.style.height = '900px';
    frame.style.transform = `scale(${scale})`;
    frame.parentElement.style.width = `${width * scale}px`;
    frame.parentElement.style.height = `${900 * scale}px`;
  }
}
function load(side, id) {
  const base = side === 'old' ? catalog.old.url : catalog.current.url;
  const frame = get(`${side}-frame`);
  const open = get(`open-${side}`);
  if (!id) {
    frame.removeAttribute('src');
    open.removeAttribute('href');
    return;
  }
  const target = `${base}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story`;
  if (frame.getAttribute('src') !== target) frame.src = target;
  open.href = `${base}/?path=/story/${encodeURIComponent(id)}`;
}
function updateOld() {
  const oldId = get('old-story').value;
  get('old-empty').hidden = Boolean(oldId);
  get('old-viewport').hidden = !oldId;
  load('old', oldId);
  get('pairing').textContent =
    oldId !== selected.oldId && oldId
      ? 'Manual pairing: these are different examples. Compare structure and behavior; their data may differ.'
      : selected.fixture === 'shared'
        ? 'Same story harness and fixtures on both sides. The old side uses original production components and styles.'
        : selected.oldId
          ? 'Matching story ID with the original old fixture. Data and initial state may differ.'
          : 'New-only example. The old implementation has no matching story; select a related old example to compare manually.';
  resize();
}
function showPair() {
  get('old-story').value = selected.oldId || '';
  load('new', selected.id);
  updateOld();
  history.replaceState(null, '', `?story=${encodeURIComponent(selected.id)}`);
}
get('search').addEventListener('input', filterStories);
get('scope').addEventListener('change', filterStories);
get('story').addEventListener('change', () => {
  selected = catalog.entries.find((entry) => entry.id === get('story').value);
  showPair();
});
get('old-story').addEventListener('change', updateOld);
get('viewport').addEventListener('change', resize);
get('fit').addEventListener('change', resize);
get('layout').addEventListener('change', () => {
  get('panes').classList.toggle('stacked', get('layout').value === 'stack');
  resize();
});
new ResizeObserver(resize).observe(get('panes'));
filterStories();
