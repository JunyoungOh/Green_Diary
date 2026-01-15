import time
from playwright.sync_api import sync_playwright

def verify_schedule_duration(page):
    # Go to app
    page.goto("http://localhost:3000")

    # Wait for load
    page.wait_for_timeout(2000)

    # Click on 'Schedule' tab. Icon is 'checklist'.
    page.locator("span.material-symbols-rounded:has-text('checklist')").click()

    page.wait_for_timeout(1000)
    page.screenshot(path="verification/schedule_screen.png")

    # Click FAB to add event
    page.locator("button.rounded-full.bg-primary").click()
    page.wait_for_timeout(500)

    # Fill title
    page.get_by_placeholder("Event Title").fill("Test Alarm Duration")

    # Select a time to trigger the alarm settings
    page.locator('input[type="time"]').fill("12:00")

    # Check for "Alarm Duration" text
    page.wait_for_selector("text=Alarm Duration")

    # Check for buttons: 1 min, 3 min, 5 min, 10 min
    page.wait_for_selector("text=1 min")
    page.wait_for_selector("text=3 min")
    page.wait_for_selector("text=5 min")
    page.wait_for_selector("text=10 min")

    # Click 3 min
    page.get_by_text("3 min").click()
    page.wait_for_timeout(500)

    # Take screenshot of the modal with Duration selected
    page.screenshot(path="verification/duration_ui.png")

    print("Verification complete")

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Use mobile viewport
        context = browser.new_context(viewport={"width": 375, "height": 812})
        page = context.new_page()
        try:
            verify_schedule_duration(page)
        except Exception as e:
            print(f"Error: {e}")
            page.screenshot(path="verification/error.png")
        finally:
            browser.close()
