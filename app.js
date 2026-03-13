import { parseMarkdown, sortModels, computeCosts, toggleModel } from './lib/core.js'

// --- State ---
let state = {
  models: [],
  disabledIds: [],
  inputs: {
    input: 0,
    cacheWrite: 0,
    cacheRead: 0,
    output: 0
  },
  sort: {
    key: 'model',
    direction: 'asc'
  }
}

// --- Persistence ---
function saveState() {
  localStorage.setItem('token_calc_state', JSON.stringify({
    disabledIds: state.disabledIds,
    inputs: state.inputs,
    sort: state.sort
  }))
}

function loadState() {
  const saved = localStorage.getItem('token_calc_state')
  if (saved) {
    const parsed = JSON.parse(saved)
    state.disabledIds = parsed.disabledIds || []
    state.inputs = parsed.inputs || state.inputs
    state.sort = parsed.sort || state.sort
    
    // Update input values in DOM
    document.getElementById('input-tokens').value = state.inputs.input || ''
    document.getElementById('cache-write-tokens').value = state.inputs.cacheWrite || ''
    document.getElementById('cache-read-tokens').value = state.inputs.cacheRead || ''
    document.getElementById('output-tokens').value = state.inputs.output || ''
  }
}

// --- Rendering ---
function render() {
  renderPills()
  renderTable()
}

function renderPills() {
  const container = document.getElementById('model-pills')
  container.innerHTML = ''
  
  // Sort models for consistent pill list
  const sortedPills = sortModels(state.models, 'model', 'asc')

  sortedPills.forEach(m => {
    const isActive = !state.disabledIds.includes(m.id)
    const pill = document.createElement('button')
    pill.className = `pill ${isActive ? 'active' : 'inactive'}`
    pill.textContent = m.model
    pill.onclick = () => {
      state.disabledIds = toggleModel(state.disabledIds, m.id)
      saveState()
      render()
    }
    container.appendChild(pill)
  })
}

function renderTable() {
  const tbody = document.getElementById('table-body')
  tbody.innerHTML = ''

  const visibleModels = state.models.filter(m => !state.disabledIds.includes(m.id))
  
  // Attach calculated totals for sorting
  const modelsWithTotals = visibleModels.map(m => ({
    ...m,
    computed: computeCosts(m, state.inputs)
  })).map(m => ({
    ...m,
    total: m.computed.total
  }))

  const sortedModels = sortModels(modelsWithTotals, state.sort.key, state.sort.direction)

  sortedModels.forEach(m => {
    const tr = document.createElement('tr')
    
    tr.innerHTML = `
      <td>
        <div class="model-cell">
          <button class="remove-btn" aria-label="Disable model" onclick="window.toggleModelUI('${m.id}')">×</button>
          ${m.model}
        </div>
      </td>
      <td>${m.provider}</td>
      ${renderCostCell(m.inputPerM, m.computed.inputCost)}
      ${renderCostCell(m.cacheWritePerM, m.computed.cacheWriteCost)}
      ${renderCostCell(m.cacheReadPerM, m.computed.cacheReadCost)}
      ${renderCostCell(m.outputPerM, m.computed.outputCost)}
      <td class="total-cell">$${m.computed.total.toFixed(4)}</td>
    `
    tbody.appendChild(tr)
  })

  // Update headers sort indicators
  document.querySelectorAll('th.sortable').forEach(th => {
    th.classList.remove('sort-asc', 'sort-desc')
    if (th.dataset.key === state.sort.key) {
      th.classList.add(state.sort.direction === 'asc' ? 'sort-asc' : 'sort-desc')
    }
  })
}

function renderCostCell(rate, computed) {
  return `
    <td>
      <div class="cost-display">
        <span class="calculated-cost">$${computed.toFixed(4)}</span>
        <span class="base-rate">$${rate.toFixed(2)} / 1M</span>
      </div>
    </td>
  `
}

// --- Global UI Helpers ---
window.toggleModelUI = (id) => {
  state.disabledIds = toggleModel(state.disabledIds, id)
  saveState()
  render()
}

// --- Events ---
function initEvents() {
  const inputIds = {
    'input-tokens': 'input',
    'cache-write-tokens': 'cacheWrite',
    'cache-read-tokens': 'cacheRead',
    'output-tokens': 'output'
  }

  Object.entries(inputIds).forEach(([domId, stateKey]) => {
    document.getElementById(domId).oninput = (e) => {
      state.inputs[stateKey] = parseFloat(e.target.value) || 0
      saveState()
      renderTable()
    }
  })

  document.getElementById('table-headers').onclick = (e) => {
    const th = e.target.closest('th.sortable')
    if (!th) return
    const key = th.dataset.key
    state.sort.direction = state.sort.key === key && state.sort.direction === 'asc' ? 'desc' : 'asc'
    state.sort.key = key
    saveState()
    renderTable()
  }

  const refreshBtn = document.getElementById('refresh-data')
  const fileInput = document.getElementById('file-upload')
  const status = document.getElementById('status-msg')

  refreshBtn.onclick = async () => {
    try {
      status.textContent = 'Fetching Cursor docs via bridge...'
      const targetUrl = 'https://cursor.com/docs/models-and-pricing.md'
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`
      
      const res = await fetch(proxyUrl)
      if (!res.ok) throw new Error('Proxy error')
      const json = await res.json()
      updateData(json.contents)
      status.textContent = `Found ${state.models.length} models from Cursor.com!`
    } catch (err) {
      status.innerHTML = `Direct fetch failed. Please <button id="upload-trigger">Upload models.md</button> instead.`
      document.getElementById('upload-trigger').onclick = () => fileInput.click()
    }
  }

  fileInput.onchange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (f) => {
      updateData(f.target.result)
      status.textContent = `Updated from local file (${state.models.length} models)!`
    }
    reader.readAsText(file)
  }
}

function updateData(md) {
  const newModels = parseMarkdown(md)
  if (newModels.length > 0) {
    state.models = newModels
    
    // Default visibility logic
    const requestedDefaults = ['gpt-5-4', 'gpt-5-3-codex', 'claude-4-6-opus', 'claude-4-6-sonnet', 'gemini-3-1-pro', 'gemini-3-flash', 'composer-1-5', 'grok-code']
    state.disabledIds = newModels
      .filter(m => !requestedDefaults.some(d => m.id === d))
      .map(m => m.id)

    localStorage.setItem('cached_models', JSON.stringify(newModels))
    saveState()
    render()
  }
}

// --- Init ---
async function init() {
  loadState()
  initEvents()
  const cached = localStorage.getItem('cached_models')
  if (cached) {
    state.models = JSON.parse(cached)
    render()
  } else {
    try {
      const res = await fetch('data/models.json')
      state.models = await res.json()
      if (state.disabledIds.length === 0) {
        const requestedDefaults = ['gpt-5-4', 'gpt-5-3-codex', 'claude-4-6-opus', 'claude-4-6-sonnet', 'gemini-3-1-pro', 'gemini-3-flash', 'composer-1-5', 'grok-code']
        state.disabledIds = state.models
          .filter(m => !requestedDefaults.some(d => m.id === d))
          .map(m => m.id)
      }
      render()
    } catch (err) {
      document.getElementById('status-msg').textContent = 'No data found. Click "Grab Latest Pricing" to fetch from Cursor.'
    }
  }
}

init()
