
from playwright.sync_api import sync_playwright

def verify_calendar_rendering():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Use mobile viewport to match user context
        context = browser.new_context(viewport={"width": 375, "height": 812})
        page = context.new_page()

        # Navigate to the app (assuming it's running on port 3000)
        page.goto("http://localhost:3000")

        # Wait for the app to load
        page.wait_for_timeout(3000)

        # Navigate to Calendar tab (index 1 assuming order: Diary, Calendar, Schedule, Notes, Fortune)
        # The BottomNav uses text or icons. Let's look for "Calendar" or icon "calendar_month".
        # Based on typical navigation, let's try finding the tab.
        # BottomNav usually has buttons.
        page.get_by_text("Calendar").click()

        # Wait for calendar to render
        page.wait_for_timeout(1000)

        # Take a screenshot
        page.screenshot(path="verification/calendar_screen.png")

        browser.close()

if __name__ == "__main__":
    verify_calendar_rendering()
