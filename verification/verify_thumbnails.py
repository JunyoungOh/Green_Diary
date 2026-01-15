import time
from playwright.sync_api import sync_playwright
import os

def verify_thumbnails(page):
    page.goto("http://localhost:3000")
    page.wait_for_timeout(2000)

    # Locate image input
    file_input = page.locator('input[type="file"][accept="image/*"]').first

    file_path = os.path.abspath("red_square.png")
    file_input.set_input_files([file_path, file_path])

    page.wait_for_timeout(2000)

    # Scroll to "More Memories"
    more_memories = page.locator("text=More Memories")
    more_memories.scroll_into_view_if_needed()

    page.wait_for_timeout(500)

    # Take screenshot of the bottom area
    # Just generic full page scroll
    page.screenshot(path="verification/thumbnails_before.png", full_page=False) # Viewport screenshot after scroll

    print("Verification setup complete")

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 375, "height": 812})
        page = context.new_page()
        try:
            verify_thumbnails(page)
        except Exception as e:
            print(f"Error: {e}")
            page.screenshot(path="verification/error_thumbnails.png")
        finally:
            browser.close()
