import { expect, test } from '@playwright/test'

test('示範使用者可以進入旅程並查看分幣別結算', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '直接進入示範旅程' }).click()
  await expect(page.getByRole('heading', { name: '下一次，一起去哪裡？' })).toBeVisible()
  await page.getByRole('link', { name: /京都慢旅/ }).click()
  await expect(page.getByRole('heading', { name: '每日行程' })).toBeVisible()
  await page.getByRole('link', { name: '結算' }).click()
  await expect(page.getByText('JPY 分帳')).toBeVisible()
  await expect(page.getByText('TWD 分帳')).toBeVisible()
})

test('行動版可以建立旅程', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '直接進入示範旅程' }).click()
  await page.getByRole('button', { name: '建立新旅程' }).click()
  await page.getByLabel('旅程名稱').fill('台南散步')
  await page.getByLabel('目的地').fill('台灣・台南')
  await page.getByLabel('開始日期').fill('2027-03-01')
  await page.getByLabel('結束日期').fill('2027-03-03')
  await page.getByRole('button', { name: '建立旅程' }).last().click()
  await expect(page.getByRole('heading', { name: '台南散步' })).toBeVisible()
})
