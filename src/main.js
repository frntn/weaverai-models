const dataNode = document.getElementById('models-data');
const metaNode = document.getElementById('build-meta');
const rawModels = dataNode ? JSON.parse(dataNode.textContent) : [];
const buildMeta = metaNode ? JSON.parse(metaNode.textContent) : {};

dataNode?.remove();
metaNode?.remove();

const translations = {
  en: {
    page_title: 'Unofficial weaver.ai models costs comparison',
    title: 'Unofficial weaver.ai models costs comparison',
    subtitle: 'Explore and compare Weaver.ai model credits. Contribute by submitting pull requests on the shared data file.',
    entries_label: 'Entries',
    generated_label: 'Generated',
    table_caption: 'Interactive table of Weaver.ai models',
    language_switch: 'Language',
    columns: {
      id: '#',
      type: 'Type',
      name: 'Name',
      credits: 'Credits',
      comment: 'Comment',
    },
    filters: {
      placeholder: 'Filter by prefix',
      type: 'Filter type',
      name: 'Filter name',
      credits: 'Filter credits',
      comment: 'Filter comment',
    },
    empty_state: 'No results match your filters.',
    contribute_title: 'Contribute',
    contribute_body:
      'Edit <span class="code-pill">data/models.json</span> and open a Pull Request to propose updates. The build process injects the data into the generated page.',
    theme_toggle: {
      light: 'Switch to dark mode',
      dark: 'Switch to light mode',
    },
  },
  fr: {
    page_title: 'Comparatif non officiel des coûts des modèles weaver.ai',
    title: 'Comparatif non officiel des coûts des modèles weaver.ai',
    subtitle:
      'Explorez et comparez les crédits des modèles Weaver.ai. Contribuez via Pull Request sur le fichier de données partagé.',
    entries_label: 'Entrées',
    generated_label: 'Généré le',
    table_caption: 'Tableau interactif des modèles Weaver.ai',
    language_switch: 'Langue',
    columns: {
      id: '#',
      type: 'Type',
      name: 'Nom',
      credits: 'Crédits',
      comment: 'Commentaire',
    },
    filters: {
      placeholder: 'Filtrer par préfixe',
      type: 'Filtrer le type',
      name: 'Filtrer le nom',
      credits: 'Filtrer les crédits',
      comment: 'Filtrer le commentaire',
    },
    empty_state: 'Aucun résultat pour ces filtres.',
    contribute_title: 'Contribuer',
    contribute_body:
      'Modifiez <span class="code-pill">data/models.json</span> puis ouvrez une Pull Request pour proposer des mises à jour. Le build injecte automatiquement les données dans la page générée.',
    theme_toggle: {
      light: 'Basculer en mode sombre',
      dark: 'Basculer en mode clair',
    },
  },
};

function translate(locale, key) {
  const dict = translations[locale] || translations.en;
  const fallback = translations.en;
  const parts = key.split('.');
  let value = dict;
  for (const part of parts) {
    if (value && typeof value === 'object' && part in value) {
      value = value[part];
    } else {
      value = undefined;
      break;
    }
  }
  if (value === undefined && locale !== 'en') {
    value = parts.reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), fallback);
  }
  return value;
}

const localePreference = localStorage.getItem('weaverai.locale');
const browserPreferred = navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
let currentLocale = translations[localePreference]?.page_title ? localePreference : browserPreferred;
if (!translations[currentLocale]) {
  currentLocale = 'en';
}

const themePreference = localStorage.getItem('weaverai.theme');
const preferredTheme = themePreference === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = preferredTheme;

const entryCountEl = document.getElementById('entry-count');
const generatedAtEl = document.getElementById('generated-at');
const table = document.getElementById('models-table');
const tbody = table.querySelector('tbody');
const emptyState = document.querySelector('.empty-state');
const languageButtons = Array.from(document.querySelectorAll('.language-button'));
const languageSwitch = document.querySelector('.language-switch');
const themeToggle = document.getElementById('theme-toggle');
const filterTriggers = Array.from(document.querySelectorAll('[data-filter-toggle]'));
const filterInputs = Array.from(document.querySelectorAll('[data-filter-input]'));
const headers = Array.from(table.querySelectorAll('th[data-sort]'));

document.documentElement.lang = currentLocale;
entryCountEl.textContent = rawModels.length.toString();

function updateThemeToggleLabel() {
  const theme = document.documentElement.dataset.theme || 'light';
  const label = translate(currentLocale, `theme_toggle.${theme}`);
  if (typeof label === 'string') {
    themeToggle.setAttribute('aria-label', label);
  }
}

function applyTranslations(locale) {
  document.documentElement.lang = locale;
  const dict = translations[locale] || translations.en;
  document.title = dict.page_title;

  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    const value = translate(locale, key);
    if (typeof value === 'string') {
      node.textContent = value;
    }
  });

  document.querySelectorAll('[data-i18n-html]').forEach((node) => {
    const key = node.dataset.i18nHtml;
    const value = translate(locale, key);
    if (typeof value === 'string') {
      node.innerHTML = value;
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    const key = node.dataset.i18nPlaceholder;
    const value = translate(locale, key);
    if (typeof value === 'string') {
      node.setAttribute('placeholder', value);
    }
  });

  document.querySelectorAll('[data-i18n-aria-label]').forEach((node) => {
    const key = node.dataset.i18nAriaLabel;
    const value = translate(locale, key);
    if (typeof value === 'string') {
      node.setAttribute('aria-label', value);
    }
  });

  if (languageSwitch) {
    const label = translate(locale, 'language_switch');
    if (typeof label === 'string') {
      languageSwitch.setAttribute('aria-label', label);
    }
  }

  updateThemeToggleLabel();
}

applyTranslations(currentLocale);

languageButtons.forEach((button) => {
  button.classList.toggle('is-active', button.dataset.lang === currentLocale);
  button.addEventListener('click', () => {
    const targetLocale = button.dataset.lang;
    if (!translations[targetLocale]) {
      return;
    }
    currentLocale = targetLocale;
    localStorage.setItem('weaverai.locale', currentLocale);
    languageButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.lang === currentLocale));
    applyTranslations(currentLocale);
    collator = new Intl.Collator(currentLocale === 'fr' ? 'fr' : 'en', {
      sensitivity: 'base',
      numeric: true,
    });
    render();
    if (buildMeta.generatedAt) {
      updateGeneratedAt();
    }
  });
});

function toggleTheme() {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = nextTheme;
  localStorage.setItem('weaverai.theme', nextTheme);
  updateThemeToggleLabel();
}

themeToggle.addEventListener('click', toggleTheme);

function updateGeneratedAt() {
  if (!buildMeta.generatedAt) {
    return;
  }
  try {
    const localeTag = currentLocale === 'fr' ? 'fr-FR' : 'en-US';
    const formatted = new Intl.DateTimeFormat(localeTag, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(buildMeta.generatedAt));
    generatedAtEl.textContent = formatted;
  } catch (error) {
    console.warn('Unable to format generated date', error);
    generatedAtEl.textContent = buildMeta.generatedAt;
  }
}

if (buildMeta.generatedAt) {
  updateGeneratedAt();
}

async function loadWasmHelpers() {
  const wasmResponse = await fetch('assets/table_utils.wasm');
  const wasmBytes = await wasmResponse.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(wasmBytes, {});
  const { exports } = instance;
  const encoder = new TextEncoder();

  function writeString(value) {
    if (!value) {
      return { ptr: 0, len: 0, capacity: 0 };
    }
    const encoded = encoder.encode(value);
    const capacity = encoded.length || 1;
    const ptr = exports.alloc(capacity);
    const memory = new Uint8Array(exports.memory.buffer);
    memory.set(encoded, ptr);
    return { ptr, len: encoded.length, capacity };
  }

  function freeString(handle) {
    if (handle.ptr && handle.capacity) {
      exports.dealloc(handle.ptr, handle.capacity);
    }
  }

  function prefixMatch(candidate, prefix) {
    if (!prefix) {
      return true;
    }
    const candidateHandle = writeString(candidate ?? '');
    const prefixHandle = writeString(prefix);
    try {
      const result = exports.prefix_match_case_insensitive(
        candidateHandle.ptr,
        candidateHandle.len,
        prefixHandle.ptr,
        prefixHandle.len,
      );
      return result === 1;
    } finally {
      freeString(candidateHandle);
      freeString(prefixHandle);
    }
  }

  function parseDecimal(value) {
    if (!value) {
      return Number.NaN;
    }
    const handle = writeString(value);
    try {
      return exports.parse_decimal(handle.ptr, handle.len);
    } finally {
      freeString(handle);
    }
  }

  return {
    prefixMatch,
    parseDecimal,
  };
}

const wasm = await loadWasmHelpers();

const models = rawModels.map((entry) => {
  const creditsValue = wasm.parseDecimal(entry.credits);
  return {
    ...entry,
    creditsValue,
  };
});

const filters = {
  type: '',
  name: '',
  credits: '',
  comment: '',
};

let sortState = {
  key: 'id',
  direction: 'asc',
};

let collator = new Intl.Collator(currentLocale === 'fr' ? 'fr' : 'en', {
  sensitivity: 'base',
  numeric: true,
});

function matchesFilters(model) {
  return (
    wasm.prefixMatch(model.type, filters.type) &&
    wasm.prefixMatch(model.name, filters.name) &&
    wasm.prefixMatch(model.credits, filters.credits) &&
    wasm.prefixMatch(model.comment, filters.comment)
  );
}

function compareModels(a, b) {
  const dir = sortState.direction === 'asc' ? 1 : -1;
  switch (sortState.key) {
    case 'id':
      return (a.id - b.id) * dir;
    case 'type':
      return collator.compare(a.type, b.type) * dir || (a.id - b.id) * dir;
    case 'name':
      return collator.compare(a.name, b.name) * dir || collator.compare(a.type, b.type) * dir;
    case 'credits':
      {
        const aValue = Number.isFinite(a.creditsValue) ? a.creditsValue : Number.POSITIVE_INFINITY;
        const bValue = Number.isFinite(b.creditsValue) ? b.creditsValue : Number.POSITIVE_INFINITY;
        if (aValue !== bValue) {
          return (aValue - bValue) * dir;
        }
        return collator.compare(a.name, b.name) * dir;
      }
    case 'comment':
      return collator.compare(a.comment || '', b.comment || '') * dir || (a.id - b.id) * dir;
    default:
      return 0;
  }
}

function renderRows(rows) {
  const fragment = document.createDocumentFragment();
  rows.forEach((model) => {
    const tr = document.createElement('tr');
    const cells = [
      model.id,
      model.type,
      model.name,
      model.credits || '—',
      model.comment || '—',
    ];
    cells.forEach((value) => {
      const td = document.createElement('td');
      td.textContent = String(value);
      tr.appendChild(td);
    });
    fragment.appendChild(tr);
  });
  tbody.replaceChildren(fragment);
  emptyState.hidden = rows.length !== 0;
}

function updateSortIndicators() {
  headers.forEach((header) => {
    const sortKey = header.getAttribute('data-sort');
    if (sortKey === sortState.key) {
      header.classList.add(sortState.direction === 'asc' ? 'sorted-asc' : 'sorted-desc');
      header.classList.remove(sortState.direction === 'asc' ? 'sorted-desc' : 'sorted-asc');
      header.setAttribute('aria-sort', sortState.direction === 'asc' ? 'ascending' : 'descending');
    } else {
      header.classList.remove('sorted-asc', 'sorted-desc');
      header.setAttribute('aria-sort', 'none');
    }
  });
}

function getVisibleRows() {
  return models.filter(matchesFilters).sort(compareModels);
}

function render() {
  const rows = getVisibleRows();
  renderRows(rows);
}

let filterDebounce;
function handleFilterInput(event) {
  const field = event.target.dataset.filterInput;
  filters[field] = event.target.value.trim();
  clearTimeout(filterDebounce);
  filterDebounce = setTimeout(() => {
    render();
  }, 80);
}

filterInputs.forEach((input) => {
  input.value = filters[input.dataset.filterInput] || '';
  input.addEventListener('input', handleFilterInput);
});

let activeFilterKey = null;

function closeActiveFilter() {
  if (!activeFilterKey) {
    return;
  }
  const header = table.querySelector(`th[data-filter-key="${activeFilterKey}"]`);
  if (!header) {
    activeFilterKey = null;
    return;
  }
  header.classList.remove('filter-open');
  const trigger = header.querySelector('[data-filter-toggle]');
  trigger?.classList.remove('is-active');
  trigger?.setAttribute('aria-expanded', 'false');
  activeFilterKey = null;
}

function openFilter(key) {
  if (activeFilterKey === key) {
    closeActiveFilter();
    return;
  }
  closeActiveFilter();
  const header = table.querySelector(`th[data-filter-key="${key}"]`);
  if (!header) {
    return;
  }
  const trigger = header.querySelector('[data-filter-toggle]');
  trigger?.classList.add('is-active');
  trigger?.setAttribute('aria-expanded', 'true');
  header.classList.add('filter-open');
  const input = header.querySelector('[data-filter-input]');
  if (input) {
    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
  }
  activeFilterKey = key;
}

filterTriggers.forEach((trigger) => {
  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    const key = trigger.dataset.filterToggle;
    openFilter(key);
  });
});

document.addEventListener('click', (event) => {
  if (activeFilterKey && !event.target.closest('th[data-filter-key]')) {
    closeActiveFilter();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeActiveFilter();
  }
});

headers.forEach((header) => {
  header.addEventListener('click', (event) => {
    if (event.target.closest('.filter-trigger') || event.target.closest('.filter-popover')) {
      return;
    }
    const key = header.getAttribute('data-sort');
    if (!key) {
      return;
    }
    if (sortState.key === key) {
      sortState = {
        key,
        direction: sortState.direction === 'asc' ? 'desc' : 'asc',
      };
    } else {
      sortState = {
        key,
        direction: 'asc',
      };
    }
    updateSortIndicators();
    render();
    closeActiveFilter();
  });
});

updateSortIndicators();
render();
