const { base, repo } = document.body.dataset;
document.documentElement.classList.add('js');

for (const button of document.querySelectorAll('button.copy')) {
  const label = button.textContent;
  button.addEventListener('click', async () => {
    let message = 'Copied';
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
    } catch {
      selectCommand(button);
      message = 'Press Ctrl+C / ⌘C';
    }
    button.textContent = message;
    announce(message);
    setTimeout(() => { button.textContent = label; }, 2000);
  });
}

if (document.querySelector('#q')) startSearch();

function selectCommand(button) {
  let command = button.parentElement.querySelector('pre');
  if (!command) {
    command = document.createElement('pre');
    command.textContent = button.dataset.copy;
    button.before(command);
  }
  getSelection().selectAllChildren(command);
}

function announce(message) {
  let region = document.querySelector('#copied');
  if (!region) {
    region = document.createElement('p');
    region.id = 'copied';
    region.className = 'visually-hidden';
    region.setAttribute('role', 'status');
    document.body.append(region);
  }
  region.textContent = '';
  setTimeout(() => { region.textContent = message; }, 50);
}

async function startSearch() {
  const input = document.querySelector('#q');
  const status = document.querySelector('#status');
  const list = document.querySelector('#results');
  const empty = document.querySelector('#empty');
  const buttons = [...document.querySelectorAll('#types button')];
  const cards = new Map([...list.children].map(card => [card.dataset.id, card]));

  let search;
  let parseState;
  let requestUrl;
  try {
    const [{ default: MiniSearch }, module, response] = await Promise.all([
      import(`${base}assets/minisearch.js`), import(`${base}assets/search.js`), fetch(`${base}search.json`),
    ]);
    if (!response.ok) throw new Error(`search.json: ${response.status}`);
    search = module.createSearch(MiniSearch, await response.json());
    ({ parseState, requestUrl } = module);
  } catch (error) {
    console.error(error);
    status.textContent = 'Search is unavailable. Reload the page to try again.';
    input.disabled = true;
    buttons.forEach(button => { button.disabled = true; });
    return;
  }

  const typed = input.value;
  let state = parseState(new URLSearchParams(location.search));
  if (typed) state.q = typed;
  input.value = state.q;
  show();

  input.addEventListener('input', () => {
    state.q = input.value;
    save('replaceState');
    show();
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') save('pushState');
  });
  for (const button of buttons) {
    button.addEventListener('click', () => {
      state.type = button.dataset.type;
      save('pushState');
      show();
    });
  }
  addEventListener('popstate', () => {
    state = parseState(new URLSearchParams(location.search));
    input.value = state.q;
    show();
  });

  function save(method) {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.type !== 'all') params.set('type', state.type);
    history[method](null, '', params.size ? `?${params}` : location.pathname);
  }

  function show() {
    const results = search(state.q);
    const matches = type => results.filter(({ id }) => type === 'all' || cards.get(id).dataset.type === type);
    const visible = matches(state.type);
    for (const card of cards.values()) card.hidden = true;
    for (const { id, snippet } of visible) {
      const card = cards.get(id);
      card.hidden = false;
      fillSnippet(card.querySelector('.snippet'), snippet);
      list.append(card);
    }
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.type === state.type));
      button.querySelector('.count').textContent = matches(button.dataset.type).length;
    }
    status.textContent = `${visible.length} ${visible.length === 1 ? 'result' : 'results'}`;
    empty.hidden = visible.length > 0;
    empty.querySelector('.request').href = requestUrl(repo, state.q);
  }
}

function fillSnippet(element, snippet) {
  element.hidden = !snippet;
  element.replaceChildren(...(snippet ?? []).map(({ text, hit }) => {
    if (!hit) return text;
    const mark = document.createElement('mark');
    mark.textContent = text;
    return mark;
  }));
}
