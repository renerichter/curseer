/**
 * Core pure functions for the Token Cost Calculator
 */

export function parseMarkdown(md) {
  if (!md) return []
  
  const lines = md.split('\n')
  const models = []

  for (const line of lines) {
    // A pricing row must have at least 5 pipes to be valid
    const pipes = line.split('|')
    if (pipes.length < 6) continue
    
    // Clean up columns, handling optional leading/trailing pipes
    const cols = pipes
      .map(c => c.trim())
      .filter((c, i, arr) => {
        // If the line started/ended with |, the first/last elements are empty
        if (i === 0 && c === '') return false
        if (i === arr.length - 1 && c === '') return false
        return true
      })

    if (cols.length < 6) continue

    // Skip the header row and separator row
    const isHeader = cols.some(c => c.toLowerCase() === 'model' || c.toLowerCase() === 'provider')
    const isSeparator = cols.some(c => c.includes('---'))
    if (isHeader || isSeparator) continue

    const modelRaw = cols[0]
    const provider = cols[1]
    const inputStr = cols[2]
    const cacheWriteStr = cols[3]
    const cacheReadStr = cols[4]
    const outputStr = cols[5]
    const notes = cols[6] || ''

    // Robust Name Extraction: [Name](link) or **Name** or Name
    let modelName = modelRaw.replace(/\*\*/g, '') // remove bold
    const linkMatch = modelName.match(/\[([^\]]+)\]/)
    if (linkMatch) modelName = linkMatch[1]

    const parsePrice = (str) => {
      if (!str || str === '-' || str.toLowerCase() === 'n/a') return 0
      const match = str.replace(/\s+/g, '').match(/[0-9.]+/)
      return match ? parseFloat(match[0]) : 0
    }

    models.push({
      id: modelName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      model: modelName,
      provider: provider,
      inputPerM: parsePrice(inputStr),
      cacheWritePerM: parsePrice(cacheWriteStr),
      cacheReadPerM: parsePrice(cacheReadStr),
      outputPerM: parsePrice(outputStr),
      notes: notes,
      hiddenByDefault: notes.toLowerCase().includes('hidden by default')
    })
  }

  return models
}

export function sortModels(models, key, direction = 'asc') {
  return [...models].sort((a, b) => {
    let valA = a[key]
    let valB = b[key]

    if (typeof valA === 'string') {
      valA = valA.toLowerCase()
      valB = valB.toLowerCase()
    }

    if (valA < valB) return direction === 'asc' ? -1 : 1
    if (valA > valB) return direction === 'asc' ? 1 : -1
    return 0
  })
}

export function computeCosts(model, inputs) {
  const { input = 0, cacheWrite = 0, cacheRead = 0, output = 0 } = inputs
  // The input values represent Millions of tokens (e.g., input=1.3 means 1,300,000)
  // Since model rates are per 1M tokens, we can just multiply directly.
  const inputCost = model.inputPerM * input
  const cacheWriteCost = model.cacheWritePerM * cacheWrite
  const cacheReadCost = model.cacheReadPerM * cacheRead
  const outputCost = model.outputPerM * output

  return {
    inputCost,
    cacheWriteCost,
    cacheReadCost,
    outputCost,
    total: inputCost + cacheWriteCost + cacheReadCost + outputCost
  }
}

export function toggleModel(disabledList, modelId) {
  if (disabledList.includes(modelId)) {
    return disabledList.filter(id => id !== modelId)
  }
  return [...disabledList, modelId]
}
