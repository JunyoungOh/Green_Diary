from playwright.sync_api import sync_playwright, expect

def test_calendar_font_settings(page):
    # Navigate to the app
    page.goto("http://localhost:3000")

    # Wait for the app to load
    page.wait_for_timeout(2000)

    # Click on the Calendar tab (assuming bottom nav has a Calendar button)
    # The BottomNav uses material icons. Calendar is usually "calendar_month"

    # Try to find the Calendar tab button by icon text "calendar_month"
    calendar_tab = page.locator("span.material-symbols-rounded").filter(has_text="calendar_month")

    if calendar_tab.count() > 0:
         calendar_tab.first.click()
    else:
         print("Could not find calendar tab, trying text search")
         page.get_by_text("Calendar").click()

    # Wait for calendar screen
    page.wait_for_timeout(1000)

    # Click on a day (e.g., '15')
    page.get_by_text("15", exact=True).first.click()

    # Wait for the details to appear
    page.wait_for_timeout(500)

    # Click "edit_square" button to open editor (if no entry) or "edit" icon (if entry exists)
    # The code shows: material-symbols-rounded text-2xl" > edit_square
    edit_button = page.locator("span:text('edit_square')").first
    if not edit_button.is_visible():
        edit_button = page.locator("span:text('edit')").first

    edit_button.click()

    # Wait for modal
    page.wait_for_selector("text=Diary Entry")

    # Check if "Content" header exists
    expect(page.get_by_text("Content")).to_be_visible()

    # Check if FontPicker button (the '가' button) exists
    # It has text '가' and is a button
    font_picker_btn = page.get_by_role("button", name="가")
    expect(font_picker_btn).to_be_visible()

    # Click FontPicker to open dropdown
    font_picker_btn.click()

    # Select a font, e.g., "다현체" (Dahyun)
    dahyun_option = page.get_by_role("button", name="다현체")
    expect(dahyun_option).to_be_visible()
    dahyun_option.click()

    # Type some text into the textarea
    textarea = page.locator("textarea")
    textarea.fill("Testing font change in Calendar")

    # Verify the style attribute of the textarea contains 'Dahyun'
    # The code sets style={{ fontFamily: ... }}
    # We expect 'Dahyun' to be in the style
    expect(textarea).to_have_attribute("style", "font-family: Dahyun, Pretendard, sans-serif;")

    # Save the entry
    page.get_by_role("button", name="Save Diary").click()

    # Wait for modal to close
    page.wait_for_timeout(1000)

    # Verify the read-only view also has the font
    # The article > p should have the font style
    article_p = page.locator("article p")
    expect(article_p).to_have_attribute("style", "font-family: Dahyun, Pretendard, sans-serif;")

    # Take screenshot
    page.screenshot(path="verification/calendar_font_test.png")

    print("Verification successful!")

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        try:
            test_calendar_font_settings(page)
        except Exception as e:
            print(f"Test failed: {e}")
            page.screenshot(path="verification/error.png")
        finally:
            browser.close()
