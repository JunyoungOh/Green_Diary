import { test, expect } from '@playwright/test';

test('verify schedule screen alarm changes', async ({ page }) => {
  // 1. Arrange: Go to the app
  await page.goto('http://localhost:3000');

  // Wait for app to load
  await expect(page.locator('#root')).toBeVisible();

  // Find the button with the 'checklist' icon (Schedule tab)
  // The icon text is 'checklist'
  await page.getByText('checklist').click();

  // 2. Act: Click the FAB to add a new event
  // The FAB has an 'add' icon.
  await page.locator('button:has-text("add")').click();

  // 3. Assert: Verify the UI changes
  // Check that the label is "Reminder" instead of "Time (End Date)"
  await expect(page.getByText('Reminder', { exact: true })).toBeVisible();

  // Check that "Alarm Duration" section is NOT visible even when time is set.
  // First, set a time.
  const timeInput = page.locator('input[type="time"]');
  // Fill time. format HH:MM
  await timeInput.fill('10:00');

  // Wait a bit for any animations
  await page.waitForTimeout(500);

  // Assert "Alarm Duration" text is NOT visible
  await expect(page.getByText('Alarm Duration')).not.toBeVisible();

  // Assert the 1 min / 3 min buttons are NOT visible
  await expect(page.getByText('1 min')).not.toBeVisible();

  // 4. Screenshot
  await page.screenshot({ path: 'verification/schedule_verification.png' });
});
