import time
from playwright.sync_api import sync_playwright

def verify_theme(page):
    page.goto("http://localhost:3000")
    page.wait_for_timeout(2000)

    # 1. Open Settings (Lock icon)
    # The lock button is the 3rd child in the header usually, or I can search for "lock" icon.
    page.locator("span.material-symbols-rounded:has-text('lock')").click()
    page.wait_for_timeout(1000)

    # 2. Select Mono Theme
    # The theme buttons are { id: 'green', name: '그린데이', color: '#2bee2b' } etc.
    # I can look for text "모노톤"
    page.get_by_text("모노톤").click()
    page.wait_for_timeout(1000)

    # 3. Close Settings (Back arrow)
    page.locator("span.material-symbols-rounded:has-text('arrow_back')").click()
    page.wait_for_timeout(1000)

    # 4. Navigate to Schedule and screenshot
    page.locator("span.material-symbols-rounded:has-text('checklist')").click()
    page.wait_for_timeout(1000)
    page.screenshot(path="verification/schedule_mono.png")

    # 5. Navigate to Notes and screenshot
    page.locator("span.material-symbols-rounded:has-text('sticky_note_2')").click()
    page.wait_for_timeout(1000)
    page.screenshot(path="verification/notes_mono.png")

    # 6. Navigate to Fortune and screenshot
    page.locator("span.material-symbols-rounded:has-text('auto_awesome')").click()
    page.wait_for_timeout(1000)
    page.screenshot(path="verification/fortune_mono.png")

    print("Verification complete")

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 375, "height": 812})
        page = context.new_page()
        try:
            verify_theme(page)
        except Exception as e:
            print(f"Error: {e}")
            page.screenshot(path="verification/error_theme.png")
        finally:
            browser.close()
