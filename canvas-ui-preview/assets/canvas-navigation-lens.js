const triggerSelector = [
  ".canvas-resource-trigger",
  ".canvas-project-management-trigger",
  ".canvas-project-switcher-trigger",
].join(",");

export function mountCanvasNavigationLens(surface) {
  const lens = surface?.querySelector(".canvas-navigation-lens");
  if (!lens) return;

  const events = new AbortController();
  let hoveredTrigger = null;

  function sync() {
    const triggers = [...surface.querySelectorAll(triggerSelector)];
    const openTrigger = triggers.find(trigger => trigger.getAttribute("aria-expanded") === "true");
    const focusTrigger = triggers.find(trigger => trigger.matches(":focus-visible"));
    const trigger = hoveredTrigger || focusTrigger || openTrigger;

    if (!trigger || !surface.contains(trigger)) {
      lens.dataset.state = "idle";
      return;
    }

    const bounds = surface.getBoundingClientRect();
    const target = trigger.getBoundingClientRect();
    lens.style.width = `${target.width}px`;
    lens.style.height = `${target.height}px`;
    lens.style.transform = `translate(${target.left - bounds.left - surface.clientLeft}px, ${target.top - bounds.top - surface.clientTop}px)`;
    lens.dataset.state = trigger === openTrigger ? "open" : "hover";
  }

  const options = { signal: events.signal };
  surface.addEventListener("pointerover", event => {
    if (event.pointerType === "touch") return;
    hoveredTrigger = event.target.closest(triggerSelector);
    sync();
  }, options);
  surface.addEventListener("pointerleave", () => {
    hoveredTrigger = null;
    sync();
  }, options);
  surface.addEventListener("focusin", sync, options);
  surface.addEventListener("focusout", () => queueMicrotask(sync), options);

  const expansion = new MutationObserver(sync);
  expansion.observe(surface, { subtree: true, attributes: true, attributeFilter: ["aria-expanded"] });
  const resize = new ResizeObserver(sync);
  resize.observe(surface);
  surface.querySelectorAll(triggerSelector).forEach(trigger => resize.observe(trigger));
  sync();

  return () => {
    events.abort();
    expansion.disconnect();
    resize.disconnect();
  };
}

export function mountCanvasProjectMenu(menu, trigger) {
  if (!menu) return;

  const events = new AbortController();
  const options = { signal: events.signal };
  const selector = '[role="option"]:not(:disabled)';
  let hoveredOption = null;

  function sync() {
    const pill = menu.querySelector(".canvas-project-menu-pill");
    if (!pill) return;
    const rows = Array.from(menu.querySelectorAll(selector));
    const option = (rows.includes(hoveredOption) && hoveredOption)
      || rows.find(item => item === document.activeElement);
    pill.toggleAttribute("data-active", !!option);
    if (!option) return;
    pill.style.transform = `translateY(${option.offsetTop}px)`;
    pill.style.height = `${option.offsetHeight}px`;
  }

  menu.addEventListener("pointerover", event => {
    if (event.pointerType === "touch") return;
    hoveredOption = event.target.closest(selector);
    sync();
  }, options);
  menu.addEventListener("pointerleave", () => {
    hoveredOption = null;
    sync();
  }, options);
  menu.addEventListener("focusin", () => {
    hoveredOption = null;
    sync();
  }, options);
  menu.addEventListener("focusout", () => queueMicrotask(sync), options);
  menu.addEventListener("keydown", event => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = [...menu.querySelectorAll(selector)];
    if (!items.length) return;
    event.preventDefault();
    event.stopPropagation();
    const direction = event.key === "ArrowUp" ? -1 : 1;
    const current = items.indexOf(document.activeElement);
    let next = current < 0 ? 0 : (current + direction + items.length) % items.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End" || (current < 0 && event.key === "ArrowUp")) next = items.length - 1;
    items[next].focus();
  }, options);

  const changes = new MutationObserver(sync);
  changes.observe(menu, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-selected", "disabled"] });
  const resize = new ResizeObserver(sync);
  resize.observe(menu);
  if (trigger?.matches(":focus-visible")) menu.focus({ preventScroll: true });
  sync();

  return () => {
    events.abort();
    changes.disconnect();
    resize.disconnect();
  };
}
