// Entrance motion is tracked per visit and restarts when the destination changes.
// Product, used-item, section, store, order and trip cards play it again each time they come back into view.
// In a row that is swiped sideways a card waits at the screen's edge, small and faint, and plays it once a fifth of it shows.
const bloom = {
  duration: 450, stagger: 45,
  fromScale: .72, peakScale: 1.045, rise: 18, peakRise: -3,
  fromOpacity: 0, blur: 3, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)'
};
// A gentler version for the cards that repeat, with no blur so that it stays light on a weak phone.
const soft = {duration: 480, stagger: 35, maxDelay: 140, fromScale: .88, peakScale: 1.015, rise: 11, peakRise: -1, fromOpacity: 0, blur: 0, easing: 'cubic-bezier(0.3, 0.6, 0.3, 1)'};
const repeating = '.category-card,.mp-product,.figma-product-card,.used-card,.sp-card,.sq-store,.mp-store-card,.mp-search-store,.rm-tile,.rm-kind,.sx-card,.sm-card,.sw-public-product,.boutique-store-product,.sw-ptile,.sw-product,.sw-order,.dw-order,.dw-trip,.admin-tap';

const cards = '.mp-product,.figma-product-card,.used-card,.sp-card,.sq-store,.mp-store-card,.mp-search-store,.rm-tile,.rm-kind,.sx-card,.category-card,.sm-card,.sw-ptile,.sw-product,.sw-public-product,.boutique-store-product,.cart-line,.ord,.sw-order,.dw-order,.dw-trip,.admin-tap';
const groups = [
  '.section-title,.used-hero,.used-kinds,.sq-head,.sp-head,.flow-heading,.buyer-cart-heading,.mc-head,.dh',
  '.header-brand,.header-logo,#buyerSearch,.figma-header-actions > button,.azure-search-back,.preview-promotion,[data-azure-header-action]',
  '.directory-category,.directory-store,.azure-category-children > button,.store-category-cards > button,.sm-cats > button',
  '.pd-media,.pd-head,.pd-owner-price,.pd-desc,.pd-specs,.pd-bar,.va-choice,.product-seller-card',
  '.sm-head,.sm-logo,.sm-info,.sm-facts,.sw-public-header,.boutique-store-hero,.boutique-store-section-title',
  '.azure-favorites-heading,.azure-favorites-info,.azure-favorites-art,.azure-favorites-empty h3,.azure-favorites-empty p,.azure-favorites-explore',
  '.empty > *, .rm-empty > *, .rm-title, .buyer-checkout-card.empty > *, .dw-empty > *, .sw-empty > *, .sm-empty > *, .mc-empty > *',
  '.mc-summary,.mc-total,.mc-empty > *, .sq-empty > *, .sx-empty > *,.buyer-total,.buyer-checkout-actions,.order-progress,.cart-store > .mc-store-name',
  '.az-account-hero,.az-account-out,.az-account .st-group h2,.az-account .st-row,.st-group:not(.az-account .st-group),.chat-thread,.used-mine-row,.profile-card,.profile-heading,.account-head,.account-shortcuts,.auth-top,.auth-field,.auth-submit,.auth-providers,.wa-login > label',
  '.sw-sitebar,.sw-header,.sw-card,.sw-toolbar,.sw-fold,.sw-dialog,.sw-drawer,.se-section,.dw-header,.dw-card,.dw-today,.dw-wallet',
  '.post-card,.post-actions,.pe-header,.filter-group,.filter-actions,.confirm-card,.confirm-actions',
  '.promo-editor-tabs,.promo-editor-stage,.promo-editor-actions,.promo-settings,.promo-picker-head,.promo-results > button',
  '.pa-bar,.pa-phone,.admin-hub-tabs,.admin-brand,.admin-tool-link,.admin-page-title,.admin-panel,.admin-record,.admin-stat-link,.admin-queue-row,table',
  '.pl-role-cards > button,.promo-product,#toast,dialog[open],details[open] > :not(summary)'
].join(',');
const candidates = cards + ',' + groups;

export function mountAzureBloom() {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const theme = getComputedStyle(document.documentElement);
  const duration = parseFloat(theme.getPropertyValue('--az-bloom-duration')) || bloom.duration;
  const stagger = parseFloat(theme.getPropertyValue('--az-bloom-stagger')) || bloom.stagger;
  const easing = theme.getPropertyValue('--az-bloom-easing').trim() || bloom.easing;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Map();
  const shown = new Map();
  const seen = new WeakMap();
  const pending = new Set();
  const repeats = new Map(); // card -> true once it has fully left the screen
  const waiting = new Map(); // card in a sideways row -> the timer that starts it even if it only peeks in
  let scheduled = false;
  let screen = '';
  let screenVisit = 0;
  let panel = '';
  let panelVisit = 0;

  // The waiting look is the motion's own first frame (market-frames.css), so nothing jumps when it starts.
  function wait(elements) {
    if (!elements.length || reduced.matches) return;
    // Every row is measured before any card changes, so the phone lays the page out once.
    const rows = new Map();
    for (const {parentElement:row} of elements) if (row && !rows.has(row))
      rows.set(row, row.scrollWidth > row.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(row).overflowX));
    for (const element of elements) {
      if (!rows.get(element.parentElement)) continue;
      waiting.set(element, 0);
      element.setAttribute('data-bloom-wait', '');
    }
  }
  function endWait(element) {
    if (!waiting.has(element)) return false;
    clearTimeout(waiting.get(element));
    waiting.delete(element);
    element.removeAttribute('data-bloom-wait');
    return true;
  }

  function animate(element, index, first) {
    const inRow = endWait(element);
    const again = element.matches(repeating) && !(first && !inRow && element.matches('.category-card')), motion = again ? soft : bloom;
    const keyframes = [
      {offset:0, translate:`0 ${inRow ? 6 : motion.rise}px`, scale:motion.fromScale, opacity:inRow ? .45 : motion.fromOpacity},
      {offset:.7, translate:`0 ${motion.peakRise}px`, scale:motion.peakScale, opacity:1},
      {offset:1, translate:'0 0', scale:1, opacity:1}
    ];
    if (motion.blur) keyframes.forEach((frame, step) => { frame.filter = `blur(${step ? 0 : motion.blur}px)`; });
    const animation = element.animate(keyframes, again
      ? {duration:soft.duration, delay:Math.min(index * soft.stagger, soft.maxDelay), easing:soft.easing, fill:'backwards'}
      : {duration, delay:index * stagger, easing, fill:'backwards'});
    running.set(element, animation);
    animation.finished.catch(() => {}).finally(() => {
      if (running.get(element) !== animation) return;
      running.delete(element);
      // The motion itself moves the card, so where it really stands is read again once it rests.
      if (repeats.has(element)) { observer.unobserve(element); observer.observe(element); }
    });
  }

  function scopeOf(element) {
    if (element.closest('#sheet')) return 'panel:' + panelVisit;
    if (element.closest('#view')) return 'view:' + screenVisit;
    return 'chrome';
  }

  const observer = new IntersectionObserver(entries => {
    const left = [];
    for (const entry of entries) {
      const element = entry.target;
      if (entry.isIntersecting) continue;
      if (repeats.has(element) && !running.has(element)) repeats.set(element, true);
      if (waiting.has(element)) { clearTimeout(waiting.get(element)); waiting.set(element, 0); }
      else if (element.isConnected && (repeats.get(element) || pending.has(element) && element.matches(repeating))) left.push(element);
    }
    wait(left);
    play(entries.filter(entry => {
      const element = entry.target;
      if (!entry.isIntersecting) return false;
      if (!waiting.has(element)) return entry.intersectionRatio >= .05;
      if (entry.intersectionRatio >= .2) return true;
      if (!waiting.get(element)) waiting.set(element, setTimeout(() => play([element]), 220));
      return false;
    }).map(entry => entry.target));
  }, {threshold:[0, .05, .2]});

  function play(elements) {
    const visible = elements.filter(element => element.isConnected && (pending.has(element) || repeats.get(element)));
    if (!visible.length) return;
    const rectangles = new Map(visible.map(element => [element, element.getBoundingClientRect()]));
    visible.sort((a,b) => {
      const first = rectangles.get(a), second = rectangles.get(b);
      return Math.round(first.top / 12) - Math.round(second.top / 12) || second.right - first.right;
    });
    let index = 0;
    visible.forEach(element => {
      if (repeats.get(element)) {
        repeats.set(element, false);
        if (!reduced.matches && !document.hidden && !element.contains(document.activeElement)) animate(element, index++);
        else endWait(element);
        return;
      }
      pending.delete(element);
      if (element.matches(repeating)) repeats.set(element, false); else observer.unobserve(element);
      const scope = scopeOf(element);
      const key = element.dataset.bloomIdentity;
      if (!shown.has(scope)) shown.set(scope, new Set());
      const keys = shown.get(scope);
      if (key && keys.has(key) && !waiting.has(element)) return;
      if (key) keys.add(key);
      seen.set(element, scope);
      if (reduced.matches || document.hidden || element.contains(document.activeElement)) { endWait(element); return; }
      animate(element, index++, true);
    });
  }

  function resetScope(scope) {
    shown.delete(scope);
    for (const element of pending) {
      if (scopeOf(element) !== scope) continue;
      observer.unobserve(element);
      pending.delete(element);
      endWait(element);
    }
    for (const [element, animation] of running) {
      if (scopeOf(element) === scope) animation.cancel();
    }
  }

  function scan() {
    scheduled = false;
    for (const element of pending) {
      if (!element.isConnected) {
        observer.unobserve(element);
        pending.delete(element);
        endWait(element);
      }
    }
    for (const element of repeats.keys()) {
      if (!element.isConnected) {
        observer.unobserve(element);
        repeats.delete(element);
        endWait(element);
      }
    }
    const view = document.querySelector('#view');
    const active = document.querySelector('#view [aria-current="page"],.tabs [aria-current="page"],.tabs .active,.tabs .on');
    const nextScreen = view?.dataset.bloomRoute || [
      location.pathname, location.search, active?.dataset.a, active?.dataset.v,
      view?.firstElementChild?.className, view?.querySelector('h1')?.textContent.trim()
    ].join('|');
    if (nextScreen !== screen) {
      resetScope('view:' + screenVisit);
      screen = nextScreen;
      screenVisit++;
    }
    const sheet = document.querySelector('#sheet');
    const shade = document.querySelector('#shade');
    const panelTitle = sheet?.querySelector('h1,h2')?.textContent.trim() || '';
    const nextPanel = sheet && !shade?.hidden && sheet.childElementCount ? sheet.dataset.bloomPanel || panelTitle || sheet.firstElementChild.className : '';
    if (nextPanel !== panel) {
      resetScope('panel:' + panelVisit);
      panel = nextPanel;
      panelVisit++;
    }
    const repetitions = new Map();
    document.querySelectorAll(candidates).forEach(element => {
      if (element.closest('.tabs,.nav-glider,.co-page,.loading-overlay,[hidden],[aria-hidden="true"]')) return;
      if (element.parentElement.closest(cards)) return;
      if (!element.matches('#toast,.promo-product,.confirm-card,dialog')) {
        const action = (element.matches('[data-v]') ? element : element.querySelector('[data-v]'))?.dataset.v;
        const label = element.matches('.section-title') ? '' : element.getAttribute('aria-label') || element.querySelector('h1,h2,h3,strong')?.textContent || (element.matches('button') ? element.textContent : '');
        const type = Array.from(element.classList).find(name => !['active','on','selected','added'].includes(name)) || element.tagName;
        const base = [scopeOf(element),type,action || label?.trim() || ''].join(':');
        const occurrence = repetitions.get(base) || 0;
        repetitions.set(base, occurrence + 1);
        if (!pending.has(element)) element.dataset.bloomIdentity = base + ':' + occurrence;
      }
      if (seen.get(element) === scopeOf(element) || pending.has(element)) return;
      pending.add(element);
      observer.observe(element);
    });
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(scan);
  }

  const changes = new MutationObserver(records => {
    for (const record of records) {
      if (record.target.id === 'toast' && !record.target.hidden) seen.delete(record.target);
    }
    schedule();
  });
  changes.observe(document.body, {subtree:true, childList:true, attributes:true,
    attributeFilter:['hidden','open','aria-current','aria-expanded','data-bloom-route','data-bloom-panel']});
  window.addEventListener('popstate', schedule);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    screen = '';
    schedule();
  });
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    for (const animation of running.values()) animation.cancel();
    for (const element of [...waiting.keys()]) endWait(element);
  });
  scan();
}

// The frame lines and the passing shine (market-frames.css) move only while their element is on the screen.
const framed = '#buyerSearch,.used-search-wrap,.sm-search,.section-title h1,.section-title h2,.sq-title,.sq-more,.section-title button,.sm-head h1,.directory-tabs button,.azure-category-children button,'
  + '.used-river,.used-kinds button,.used-zones button,.used-sort button,.sm-cats button,.sm-store,.used-feature,.category-card>span[aria-hidden="true"],.directory-art,.sq-sell,'
  // Seller and driver pages
  + '.oc,.se-section h2,.se-section button,.sw-cat-head h2,.sw-header h1,.sw-search,.sw-chips button,.sw-product-tabs button,.sw-segment button,.dw-title,.dw-trips-head h2,.dw-chips button,.pe-header h1';
const shining = '.figma-product-media,.used-card .used-thumb,.sq-store,.sm-store,.directory-store,.sw-ptile-img,.sw-product-image';

export function mountFrameMotion() {
  if (!('IntersectionObserver' in window) || !('MutationObserver' in window)) return;
  const known = new WeakSet();
  let turn = 0, scheduled = false;
  const observer = new IntersectionObserver(entries => entries.forEach(({target, isIntersecting}) => {
    if (!target.isConnected) return observer.unobserve(target);
    // Each card waits its own time, so that neighbours never shine together.
    if (isIntersecting && target.matches(shining)) target.style.setProperty('--mf-wait', (.6 + turn++ % 7 * 1.7).toFixed(2) + 's');
    target.toggleAttribute('data-lit', isIntersecting);
  }));
  const scan = () => {
    scheduled = false;
    document.querySelectorAll(framed + ',' + shining).forEach(element => {
      if (known.has(element)) return;
      known.add(element);
      observer.observe(element);
    });
  };
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(scan);
  }).observe(document.body, {subtree:true, childList:true});
  scan();
}
