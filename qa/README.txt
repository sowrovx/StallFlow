StallFlow | Phase D frontend QA | 22 December 2026

Chromium desktop automation with external HTTPS requests blocked, including web fonts.
The attached CSV records 42 routes and role combinations at 10 viewport widths, height 870 px. No document overflow, flagged control clipping, controls below 24 px height, unloaded image elements or unlabelled visible form controls in these checks. This is not a full accessibility certification.

Passed scenarios
- Booking in source and standalone preview. Create a market, check locked fields and layout, filter dates, apply, allocate and record payment.
- Admin approval, cancellation of rejection after missing reason, activity log, guest and vendor restrictions and separate organiser ownership.
- New vendor sign-up, separate contact and login numbers, closed markets, preserved receipt and application/allocation cutoffs.
- Mobile menu, Escape, invalid entry, password visibility and incorrect login feedback.

Phase D keeps inactive elements hidden across layout overrides and clears stale field error references after dynamic form replacement.
Before production, test physical devices, Safari, Firefox, loaded web fonts, real service integration, server permissions, concurrent allocation and real payments. Demo data lives in one tab. Tests use fixed dates for sample markets.

Repeat using Python 3 and Playwright. From the extracted root run
python3 -m pip install playwright
python3 -m playwright install chromium
python3 -m http.server 8871 --bind 127.0.0.1

In another terminal in that directory run
python3 qa/layout.py
python3 qa/mobile.py
python3 qa/roles.py
python3 qa/deadlines.py
python3 qa/booking.py

Optional standalone test on macOS or Linux
PREVIEW="file:///absolute/path/to/StallFlow_PhaseD_Preview.html" python3 qa/booking.py
