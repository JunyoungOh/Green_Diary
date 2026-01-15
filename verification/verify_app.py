
from playwright.sync_api import sync_playwright

def verify_changes():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Use mobile viewport dimensions as requested in memory
        context = browser.new_context(viewport={'width': 375, 'height': 812})
        page = context.new_page()

        print("Navigating to app...")
        # Updated port to 3000 based on server log
        page.goto("http://localhost:3000")

        # Wait for app to load
        page.wait_for_selector('h2:has-text("Image of the Day")', timeout=10000)

        # Verify Diary Screen Elements
        print("Verifying Diary Screen elements...")

        # Check for Image of the Day section
        assert page.is_visible('h2:has-text("Image of the Day")')

        # Check for Mood selector
        assert page.is_visible('h2:has-text("How are you feeling?")')

        # Check for Save Entry button
        save_button = page.get_by_role("button", name="Save Entry")
        assert save_button.is_visible()

        # Take a screenshot of the initial state
        page.screenshot(path="verification/diary_screen.png")
        print("Screenshot saved to verification/diary_screen.png")

        # Verify Calendar Screen
        print("Navigating to Calendar...")
        # Use the specific selector for the calendar tab button in the bottom nav
        # Based on BottomNav.tsx, it's the second button (index 1) or has 'calendar_month' icon
        page.click('span:text("calendar_month")')

        page.wait_for_timeout(1000) # Wait for transition
        page.screenshot(path="verification/calendar_screen.png")
        print("Screenshot saved to verification/calendar_screen.png")

        # Verify Notes Screen
        print("Navigating to Notes...")
        page.click('span:text("sticky_note_2")')
        page.wait_for_timeout(1000)
        page.screenshot(path="verification/notes_screen.png")
        print("Screenshot saved to verification/notes_screen.png")

        browser.close()

if __name__ == "__main__":
    verify_changes()
