from playwright.sync_api import sync_playwright

def verify_theme_and_lock_screen():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to app
        page.goto("http://localhost:3000")
        page.wait_for_load_state("networkidle")

        # Take screenshot of Initial Screen (Lock Screen might appear if user has password)
        # But default state has no password, so it should be Diary Screen
        page.screenshot(path="verification/1_initial_load.png")

        # Open Settings (Keyhole button)
        page.click("button:has-text('lock')")
        # Wait for animation
        page.wait_for_timeout(500)

        # Verify Theme Selector
        # Check if 'Yellow' exists and 'Pink' exists
        # Take screenshot of Settings
        page.screenshot(path="verification/2_settings_themes.png")

        # Check text of themes
        themes_text = page.locator("text=컬러 테마").locator("..").inner_text()
        print("Themes Section Text:", themes_text)

        browser.close()

if __name__ == "__main__":
    verify_theme_and_lock_screen()
