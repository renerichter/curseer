import fs from 'fs'
import path from 'path'
import { parseMarkdown } from '../lib/core.js'

async function refresh() {
  console.log('Fetching latest pricing from Cursor...')
  try {
    const res = await fetch('https://cursor.com/docs/models-and-pricing.md')
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`)
    const text = await res.text()
    
    const models = parseMarkdown(text)
    if (models.length === 0) throw new Error('No models parsed from markdown.')

    const dataPath = path.join(process.cwd(), 'data', 'models.json')
    fs.writeFileSync(dataPath, JSON.stringify(models, null, 2))
    
    console.log(`Successfully updated ${models.length} models in data/models.json`)
  } catch (err) {
    console.error('Failed to refresh data:', err.message)
    process.exit(1)
  }
}

refresh()
