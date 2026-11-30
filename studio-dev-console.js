(() => {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:10000';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      details{font:13px/1.45 system-ui,sans-serif;color:#181818;background:#fff;border:1px solid #ddd;border-radius:14px;box-shadow:0 5px 22px #0002;overflow:auto;max-height:85vh}
      details[open]{width:min(246px,82vw)}
      summary{cursor:pointer;padding:9px 14px;font-weight:650;list-style:none}
      summary::after{content:'＋';float:right;margin-left:14px}
      details[open] summary::after{content:'−'}
      section,nav{border-top:1px solid #ddd;padding:7px}
      p,a{display:flex;justify-content:space-between;gap:8px;padding:4px 7px;margin:0}
      a{color:inherit;text-decoration:none;border-radius:6px}
      a:hover,a:focus-visible,a[aria-current]{background:#edf4dd}
      small,output{color:#555;overflow-wrap:anywhere}
    </style>
    <details><summary>调试台</summary><section>
      <p>当前路由 <output id="route"></output></p>
      <p>视口 <output id="size"></output></p>
    </section><nav aria-label="预览页面"></nav></details>`;
  const pages = [
    ['创作空间','/app'], ['无限画布','/app/infinite-canvas'], ['项目库','/app/projects'], ['素材库','/app/assets'],
    ['任务编排','/app/tasks'], ['创作工具','/app/tools'], ['导出交付','/app/exports'],
    ['项目管理','/app/projects?view=manage'], ['回收站','/app/trash'], ['积分账户','/app/wallet'], ['官网首页','/'], ['产品','/product'], ['展示','/showcase'], ['模板','/templates'],
    ['指南','/resources'], ['价格','/pricing'], ['工具','/tools'], ['帮助','/help']
  ];
  const nav = root.querySelector('nav');
  for (const [label,path] of pages) {
    const link = document.createElement('a');
    link.href = '#' + path;
    link.textContent = label;
    const route = document.createElement('small');
    route.textContent = path;
    link.append(route);
    nav.append(link);
  }
  const details = root.querySelector('details');
  try { details.open = localStorage.getItem('cimora.devconsole') !== '0'; } catch { details.open = true; }
  details.addEventListener('toggle', () => {
    try { localStorage.setItem('cimora.devconsole', details.open ? '1' : '0'); } catch {}
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.h17-debug')) return;
    details.open = true;
    root.querySelector('summary').focus();
  });
  function updateRoute() {
    const path = location.hash.slice(1) || '/';
    host.hidden = path.split('?')[0] === '/app/infinite-canvas';
    root.querySelector('#route').textContent = path;
    for (const link of nav.children) {
      if (link.href === location.href) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
  }
  function updateSize() {
    root.querySelector('#size').textContent = innerWidth + ' × ' + innerHeight;
  }
  window.addEventListener('hashchange', updateRoute);
  window.addEventListener('resize', updateSize);
  updateRoute();
  updateSize();
  document.body.append(host);

  // Opt-in trace for clicks that disappear between the preview shell and the canvas.
  if (new URLSearchParams(location.search).get('canvas-trace') !== '1') return;

  const trace = document.createElement('output');
  trace.id = 'canvas-input-trace';
  trace.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:10001;max-width:94vw;padding:8px 12px;border-radius:8px;background:#222;color:#fff;font:12px/1.5 monospace;white-space:pre-wrap;pointer-events:none';
  document.body.append(trace);
  const shell = { down: 0, click: 0, target: '—', errors: 0 };
  let canvas = { down: 0, click: 0, target: '—', errors: 0 };
  let activeDocument;
  let canvasListeners;
  let elapsed = 0;

  function describe(target) {
    if (typeof target?.closest !== 'function') return '—';
    const element = target.closest('button, a, iframe, [role="dialog"], .react-flow__node, .react-flow__pane, .canvas-modal-backdrop') || target;
    const classes = [...element.classList].filter(name => /^(canvas-|react-flow__|cm-)/.test(name));
    return classes.slice(0, 2).join('.') || element.tagName;
  }

  function watchInput(targetWindow, state, signal) {
    const options = { capture: true, signal };
    targetWindow.addEventListener('pointerdown', event => {
      state.down++;
      state.target = describe(event.target);
    }, options);
    targetWindow.addEventListener('click', () => state.click++, options);
    targetWindow.addEventListener('error', event => {
      if (event.target === targetWindow) state.errors++;
    }, options);
    targetWindow.addEventListener('unhandledrejection', () => state.errors++, options);
  }

  watchInput(window, shell);
  function drawTrace() {
    const frame = document.querySelector('.cm-canvas-preview-frame');
    const frameDocument = frame?.contentDocument;
    if (frameDocument !== activeDocument) {
      canvasListeners?.abort();
      activeDocument = frameDocument;
      canvas = { down: 0, click: 0, target: '—', errors: 0 };
      if (frameDocument) {
        canvasListeners = new AbortController();
        watchInput(frame.contentWindow, canvas, canvasListeners.signal);
      }
    }
    const pane = frameDocument?.querySelector('.react-flow__pane');
    const drag = !!frameDocument?.querySelector('.react-flow__pane.dragging, .react-flow__node.dragging, .react-flow__selection');
    const modal = !!frameDocument?.querySelector('[aria-modal="true"]');
    const rect = frame?.getBoundingClientRect();
    const hit = rect && document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    trace.textContent = [
      `Canvas trace ${elapsed++} | frame ${pane ? 'ready' : 'loading'} | overlay ${modal ? 'modal' : describe(hit)} | drag ${drag ? 'on' : 'off'}`,
      `Shell  down ${shell.down} click ${shell.click} err ${shell.errors} | ${shell.target}`,
      `Canvas down ${canvas.down} click ${canvas.click} err ${canvas.errors} | ${canvas.target}`,
    ].join('\n');
  }
  drawTrace();
  window.setInterval(drawTrace, 350);
})();
