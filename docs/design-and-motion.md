# One look and one motion (proposal, 1 Jan 2027)

The look: `one-design.css`. The owner approves the look before it is applied, and the finished screens before they are published.

## Why the app feels slow today (read in the code, main 40e9823)
- After nearly every action the page waits for the server and then calls `refresh()`, which reads about 16 tables and functions again before anything changes on screen (25 places in the market, 30 in the admin). This is the "seconds" on delete and order.
- The page and window motion in `interaction-motion.js` is switched off under the current look (`data-tech-azure`), so screens jump from one to the next.
- About thirty different motion times; some move width and shadows, and some blur the background, which are costly on weak phones.

## Rules
1. **A press answers at once**: the button shrinks to 0.97 within 100 ms. A button that waits shows its own small spinner, keeps its width and can't be pressed twice.
2. **Three times only**: press 120 ms, small things 200 ms, pages and windows 300 ms in and 200 ms out. One curve in `cubic-bezier(.05,.7,.1,1)`, one out `cubic-bezier(.3,0,.8,.15)`. The welcome animation and the moving blue frames keep their own pace.
3. **Direction has meaning**: bottom bar tabs fade through; going into a page slides a little from the left, back slides the other way (RTL); windows rise from the bottom.
4. **Windows close with a pull down**, as well as with the back button and a tap outside. Native scroll snapping or one pointer listener on the handle and heading; never while the content itself is being scrolled, never on a form with unsaved text without asking.
5. **Only `transform` and `opacity` move.** No moving width, height, shadow or blur.
6. **Nothing jumps while loading**: the last saved products show first, pictures keep their place by a fixed ratio, grey shapes only when nothing is saved.
7. **Result first, server after**, only for what can be put back: favourite, cart quantity, hiding a notice, deleting one's own item or address. On failure the thing returns to its place with a clear sentence. Order, payment, approval and a driver's step never look done before the server answers: the button shows "جارٍ الإرسال" and only that order is re-read afterwards, not everything.
8. **Reduced motion** keeps the fades and drops the slides.

## Not for us
- Swiping from the screen edge to go back: the phone already owns that gesture, so two motions would run.
- Phone vibration: iPhone browsers don't offer it; not a thing to rely on.
- View transitions that wait for the network: the page is frozen while they run, so they only start once the next screen is ready. Without support the screen changes plainly.
- A picture that grows from the card into the product page: try last, only if weak phones keep up.

## Measure before and after
Time from tap to first change for: open a product, change tab, favourite, delete an item, place an order; number of server reads per action; layout shift on the home page; long frames while scrolling at 4x CPU slowdown.

Sources read: developer.chrome.com natural interactions and same-document view transitions; Material motion tokens (material-components-android); dev.to/viliket native-like bottom sheets.
