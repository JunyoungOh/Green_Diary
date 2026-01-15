from playwright.sync_api import sync_playwright

def verify_changes():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Mobile viewport similar to iPhone X/11/12
        context = browser.new_context(viewport={'width': 375, 'height': 812})
        page = context.new_page()

        print("Navigating to app...")
        page.goto("http://localhost:3000")
        page.wait_for_timeout(2000)

        # 1. Verify Export Path Text (using keyhole button to open settings)
        print("Opening settings...")
        page.click('button:has-text("lock")')
        page.wait_for_timeout(1000)

        # Check export button text (this is indirect, we can't easily check the setBackupPath logic without actually exporting)
        # But we can verify the UI looks correct for settings.
        # The user request was about the text shown AFTER export.
        # "setBackupPath('Documents/' + filename)"
        # I can try to trigger an export simulation if possible, but filesystem write might fail or behave differently in browser.
        # In browser, handleExport does: setBackupPath('다운로드 폴더');
        # Wait, the code says:
        # if (Capacitor.isNativePlatform()) { ... setBackupPath(...) } else { ... setBackupPath('다운로드 폴더'); }
        # So in browser verification, I CANNOT verify the "Documents/" text change because it's inside the Native Platform check.
        # However, I can verify the theme changes.

        # 2. Verify Theme Polish
        print("Verifying GreenDay Theme (Default)...")
        page.screenshot(path="verification/theme_green.png")

        print("Switching to Mono Theme...")
        # Find theme buttons. They are in Settings.
        # The buttons have text '모노톤'.
        page.click('button:has-text("모노톤")')
        page.wait_for_timeout(500)

        # Go back to main screen to see the effect
        page.click('button:has-text("arrow_back")')
        page.wait_for_timeout(500)
        page.screenshot(path="verification/theme_mono.png")

        # Check if background is black (visual check via screenshot)

        print("Switching to Pink Theme...")
        page.click('button:has-text("lock")') # Open settings
        page.wait_for_timeout(500)
        page.click('button:has-text("핑크")')
        page.wait_for_timeout(500)

        page.click('button:has-text("arrow_back")')
        page.wait_for_timeout(500)
        page.screenshot(path="verification/theme_pink.png")

        browser.close()

if __name__ == "__main__":
    verify_changes()
