import { test, expect } from '@playwright/test';

test.describe('Token Cost Calculator E2E', () => {
  test.beforeEach(async ({ page }) => {
    // We assume the app is served on localhost:3000
    await page.goto('http://localhost:3000');
  });

  test('should load the initial seeded models', async ({ page }) => {
    const tableRows = page.locator('#table-body tr');
    // Based on our data/models.json, we expect specific models
    await expect(tableRows).toHaveCount(8); // The 8 active 2026 models
  });

  test('should toggle a model visibility', async ({ page }) => {
    // Find a pill that we know is active by default, e.g., GPT-5.4
    const pill = page.locator('.pill:has-text("GPT-5.4")');
    const modelName = "GPT-5.4";
    
    // Toggle off
    await pill.click();
    await expect(page.locator('#table-body')).not.toContainText(modelName);
    
    // Toggle back on
    await pill.click();
    await expect(page.locator('#table-body')).toContainText(modelName);
  });

  test('should calculate costs when tokens are entered', async ({ page }) => {
    await page.fill('#input-tokens', '1'); // 1M tokens (units are in Millions)
    
    // Check GPT-5.4 (input cost $2.50)
    const gpt5Row = page.locator('tr:has-text("GPT-5.4")');
    const inputCostCell = gpt5Row.locator('td').nth(2);
    await expect(inputCostCell).toContainText('$2.5000');
  });

  test('should handle many models after grab (Mocked)', async ({ page }) => {
    // Intercept the proxy call to return a large markdown string
    await page.route('**/api.allorigins.win/**', async route => {
      const mockMd = `
### Model pricing
| Model | Provider | Input | Cache write | Cache read | Output | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
${Array.from({ length: 30 }, (_, i) => `| [Model ${i}](url) | Provider ${i} | $1.00 | $1.00 | $0.10 | $5.00 | Note ${i} |`).join('\n')}
      `;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ contents: mockMd })
      });
    });

    await page.click('#refresh-data');
    
    // Check if pills are generated
    const pills = page.locator('.pill');
    await expect(pills).toHaveCount(30);
  });
});
