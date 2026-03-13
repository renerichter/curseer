import { parseMarkdown, sortModels, computeCosts, toggleModel } from './lib/core.js'

describe('Core Logic - Token Calculator', () => {
  const sampleMarkdown = `
| Model | Provider | Input | Cache write | Cache read | Output | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| claude-3-5-sonnet | anthropic | $3.00 | $3.75 | $0.30 | $15.00 | Recommended |
| gpt-4o | openai | $2.50 | - | - | $10.00 | |
| cursor-small | cursor | $0.00 | $0.00 | $0.00 | $0.00 | Hidden by default |
`

  describe('parseMarkdown', () => {
    it('should correctly parse markdown table into a model array', () => {
      const models = parseMarkdown(sampleMarkdown)
      expect(models).to.have.lengthOf(3)
      expect(models[0].id).to.equal('claude-3-5-sonnet')
      expect(models[0].inputPerM).to.equal(3)
      expect(models[1].cacheWritePerM).to.equal(0) // "-" should be 0
      expect(models[2].hiddenByDefault).to.be.true
    })
  })

  describe('sortModels', () => {
    const models = [
      { model: 'B', provider: 'openai', inputPerM: 10 },
      { model: 'A', provider: 'anthropic', inputPerM: 5 },
      { model: 'C', provider: 'google', inputPerM: 0 }
    ]

    it('should sort ascending by string', () => {
      const sorted = sortModels(models, 'model', 'asc')
      expect(sorted[0].model).to.equal('A')
    })

    it('should sort descending by numeric value', () => {
      const sorted = sortModels(models, 'inputPerM', 'desc')
      expect(sorted[0].inputPerM).to.equal(10)
    })
  })

  describe('computeCosts', () => {
    const model = {
      inputPerM: 3,
      cacheWritePerM: 4,
      cacheReadPerM: 0.5,
      outputPerM: 15
    }
    const inputs = {
      input: 1000000, // 1M
      cacheWrite: 500000, // 0.5M
      cacheRead: 0,
      output: 1000000 // 1M
    }

    it('should calculate costs correctly based on 1M token rates', () => {
      const costs = computeCosts(model, inputs)
      expect(costs.inputCost).to.equal(3)
      expect(costs.cacheWriteCost).to.equal(2)
      expect(costs.total).to.equal(3 + 2 + 0 + 15)
    })
  })

  describe('toggleModel', () => {
    it('should add/remove model IDs from the disabled list', () => {
      let disabled = ['gpt-4']
      disabled = toggleModel(disabled, 'claude-3')
      expect(disabled).to.include('claude-3')
      disabled = toggleModel(disabled, 'gpt-4')
      expect(disabled).to.not.include('gpt-4')
    })
  })
})
