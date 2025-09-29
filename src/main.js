const dataNode = document.getElementById('models-data');
const metaNode = document.getElementById('build-meta');
const rawModels = dataNode ? JSON.parse(dataNode.textContent) : [];
const buildMeta = metaNode ? JSON.parse(metaNode.textContent) : {};

dataNode?.remove();
metaNode?.remove();

const entryCountEl = document.getElementById('entry-count');
const generatedAtEl = document.getElementById('generated-at');
const table = document.getElementById('models-table');
const tbody = table.querySelector('tbody');
const emptyState = document.querySelector('.empty-state');
const filterInputs = Array.from(document.querySelectorAll('[data-filter]'));
const resetButton = document.getElementById('reset-filters');
const headers = Array.from(table.querySelectorAll('th[data-sort]'));

entryCountEl.textContent = rawModels.length.toString();
if (buildMeta.generatedAt) {
  try {
    const formatted = new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(buildMeta.generatedAt));
    generatedAtEl.textContent = formatted;
  } catch (error) {
    console.warn('Unable to format generated date', error);
    generatedAtEl.textContent = buildMeta.generatedAt;
  }
}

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

function matchesFilters(model) {
  return (
    wasm.prefixMatch(model.type, filters.type) &&
    wasm.prefixMatch(model.name, filters.name) &&
    wasm.prefixMatch(model.credits, filters.credits) &&
    wasm.prefixMatch(model.comment, filters.comment)
  );
}

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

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
      header.classList.toggle('sorted-asc', sortState.direction === 'asc');
      header.classList.toggle('sorted-desc', sortState.direction === 'desc');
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
  const field = event.target.dataset.filter;
  filters[field] = event.target.value.trim();
  clearTimeout(filterDebounce);
  filterDebounce = setTimeout(() => {
    render();
  }, 80);
}

filterInputs.forEach((input) => {
  input.addEventListener('input', handleFilterInput);
});

resetButton.addEventListener('click', () => {
  filterInputs.forEach((input) => {
    input.value = '';
  });
  Object.keys(filters).forEach((key) => {
    filters[key] = '';
  });
  render();
});

headers.forEach((header) => {
  header.addEventListener('click', () => {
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
        direction: key === 'id' || key === 'credits' ? 'asc' : 'asc',
      };
    }
    updateSortIndicators();
    render();
  });
});

updateSortIndicators();
render();
