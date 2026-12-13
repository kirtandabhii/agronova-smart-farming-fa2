# Testing on devices and browsers

[← Back to README](../README.md)

## Automated (scripts/ui_check.py)

The script opens the running app in real browser engines at three sizes, uses it like a farmer (choose a farmer, ask, rate the answer, open every page) and checks the results. Gemini and Open-Meteo are called for real.

| Check | Desktop · Chromium<br>1440×900 | Tablet · Chromium<br>820×1180 | Phone · WebKit (Safari engine)<br>390×664 |
|---|---|---|---|
| The 3D field draws | ✅ | ✅ | ✅ |
| Page loads with live field data | ✅ | ✅ | ✅ |
| No sideways scrolling | ✅ | ✅ | ✅ |
| Choosing a farmer reloads their field | ✅ | ✅ | ✅ |
| Shows progress while working | ✅ | ✅ | ✅ |
| Answer arrives with steps, reasons and checklist | ✅ | ✅ | ✅ |
| No sideways scrolling after answer | ✅ | ✅ | ✅ |
| Feedback buttons respond | ✅ | ✅ | ✅ |
| Testing page opens | ✅ | ✅ | ✅ |
| Usage page opens | ✅ | ✅ | ✅ |
| Leaf page opens | ✅ | ✅ | ✅ |
| About page opens | ✅ | ✅ | ✅ |
| No JavaScript errors | ✅ | ✅ | ✅ |
| Page load (s) | 0.8 | 0.8 | 0.8 |
| Answer time (s) | 24.2 | 45.3 | 18.4 |
| Checklist stamp | Passed all 6 checks | Passed all 6 checks | Passed all 6 checks |

## Real devices (after deploying)

| Device | Browser | Asked a question | Photo from camera | Layout OK | Notes |
|---|---|---|---|---|---|
| _your phone_ | | | | | |
| _a classmate's phone_ | | | | | |
| _school laptop_ | | | | | |
