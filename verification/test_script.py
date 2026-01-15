import sys
from playwright.sync_api import sync_playwright

def verify(page):
    # Set viewport to mobile size
    page.set_viewport_size({'width': 375, 'height': 812})

    # 1. Navigate
    print('Navigating to app...')
    page.goto('http://localhost:3001')
    page.wait_for_selector('text=Daily Entry', timeout=10000)

    # 2. Check Daily Entry text
    print('Checking Daily Entry text...')
    daily_header = page.locator('h2:has-text("Daily Entry")')
    if daily_header.is_visible():
        print('Daily Entry text found.')
    else:
        print('Daily Entry text NOT found.')

    # 3. Check More Memories Star
    print('Checking More Memories...')
    # We might need to upload images to see More Memories, or check if empty state exists.
    # The default state in AppContext has no entries today, but maybe mocked data?
    # Actually, let's open Settings first as that's easier to verify without data entry.

    # 4. Open Settings
    print('Opening Settings...')
    page.click('button:has-text("lock")') # The lock/keyhole button opens settings
    page.wait_for_selector('text=설정')

    # 5. Check Backup Button Text
    print('Checking Backup Button...')
    if page.locator('button:has-text("백업 파일 내보내기")').is_visible():
        print('Backup text correct.')
    else:
        print('Backup text incorrect.')

    # 6. Check Theme Selector
    print('Checking Theme Selector...')
    if page.locator('text=컬러 테마').is_visible():
        print('Theme selector section found.')
        # Click Pink theme
        page.click('button:has-text("핑크")')
        page.wait_for_timeout(500) # Wait for style application
    else:
        print('Theme selector NOT found.')

    # 7. Check Image Compression Toggle
    print('Checking Image Compression...')
    if page.locator('text=이미지 자동 압축').is_visible():
        print('Compression toggle found.')
    else:
        print('Compression toggle NOT found.')

    # 8. Take Screenshot of Settings
    page.screenshot(path='verification/settings.png')
    print('Screenshot saved: verification/settings.png')

    # 9. Test Back Button (UI)
    print('Testing Back Button UI...')
    page.click('button span:text("arrow_back")') # Arrow back button
    page.wait_for_selector('text=Daily Entry')

    # 10. Take Screenshot of Main Screen
    page.screenshot(path='verification/main.png')
    print('Screenshot saved: verification/main.png')

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    try:
        verify(page)
    except Exception as e:
        print(f'Error: {e}')
        page.screenshot(path='verification/error.png')
    finally:
        browser.close()
