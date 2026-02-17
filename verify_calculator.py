from playwright.sync_api import sync_playwright
import time

def verify_calculator():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the calculator
        page.goto("http://localhost:8000/")

        # Helper to take screenshot
        def shot(name):
            page.screenshot(path=f"screenshot_{name}.png", full_page=True)
            print(f"Screenshot saved: {name}")

        # Step 1: Dims
        print("Step 1: Dims")
        page.wait_for_selector("#step h2")
        shot("step1_dims")

        # Change width/length just to test
        page.select_option("#width", "4.0")
        page.select_option("#length", "6.0")
        page.click("#nextBtn")

        # Step 2: Roof
        print("Step 2: Roof")
        page.wait_for_selector("text=Kierunek spadu")
        shot("step2_roof")
        # Select 'Spad w tył'
        page.click("button[data-name='tyl']")
        page.click("#nextBtn")

        # Step 3: Walls (Color)
        print("Step 3: Walls")
        page.wait_for_selector("text=Kolor poszycia ścian")
        shot("step3_walls")
        # Select 'Złoty dąb'
        page.click("button[data-name='Złoty dąb']")
        page.click("#nextBtn")

        # Step 4: Gate
        print("Step 4: Gate")
        page.wait_for_selector("text=Wybierz bramę")
        shot("step4_gate")
        # Select 'Dwuskrzydłowa'
        page.click("button[data-name='dwuskrzydlowa']")
        # Check if gate params appear
        page.wait_for_selector("#dwuskrzydlowaWidth")
        shot("step4_gate_params")
        page.click("#nextBtn")

        # Step 5: Extras
        print("Step 5: Extras")
        page.wait_for_selector("text=Dodatki i akcesoria")
        shot("step5_extras")
        # Add a window and door
        page.fill("#okna", "1")
        page.fill("#drzwi", "1")
        page.click("#nextBtn")

        # Step 6: Side Wiata Ask
        print("Step 6: Side Wiata Ask")
        page.wait_for_selector("text=Wiata boczna?")
        shot("step6_side_ask")
        # Say Yes
        page.click("button[data-value='true']") # "Tak"

        # Step 6b: Side Wiata Params
        print("Step 6b: Side Wiata Params")
        page.wait_for_selector("text=Parametry wiaty bocznej")
        shot("step6b_side_params")
        page.click("#nextBtn")

        # Step 7: Rear Wiata Ask
        print("Step 7: Rear Wiata Ask")
        page.wait_for_selector("text=Wiata tylna?")
        shot("step7_rear_ask")
        # Say No
        page.click("button[data-value='false']") # "Nie"

        # Step 8: Summary
        print("Step 8: Summary")
        page.wait_for_selector("text=Wyślij prośbę o wycenę")
        shot("step8_summary")

        # Verify elements in summary
        content = page.content()
        if "Sprawdź cenę" in content:
            print("Found 'Sprawdź cenę' text/button")
        else:
            print("ERROR: 'Sprawdź cenę' not found")

        browser.close()

if __name__ == "__main__":
    verify_calculator()
