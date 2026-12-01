const wsUrl = process.argv[2];
const ws = new WebSocket(wsUrl);
let nextId = 0;
const pending = new Map();

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const entry = pending.get(message.id);
  if (!entry) return;
  pending.delete(message.id);
  if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
  else entry.resolve(message.result);
};

await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

await send('Page.enable');
await send('Accessibility.enable');
await send('Page.reload', { ignoreCache: true });
await send('Runtime.evaluate', {
  expression: 'new Promise((resolve) => setTimeout(resolve, 1000))',
  awaitPromise: true,
});
await send('Runtime.evaluate', {
  expression: `document.getElementById('popover-d')?.showPopover()`,
});
await send('Runtime.evaluate', {
  expression: 'new Promise((resolve) => setTimeout(resolve, 300))',
  awaitPromise: true,
});

const valueSummary = (property) => {
  const value = property.value ?? {};
  return {
    name: property.name,
    value: value.value,
    type: value.type,
    related: value.relatedNodes?.map((node) => ({
      text: node.text,
      role: node.role?.value,
      name: node.name?.value,
    })),
  };
};

const { nodes } = await send('Accessibility.getFullAXTree');
const buttons = nodes
  .filter((node) => node.role?.value === 'button' && !node.ignored)
  .map((node) => ({
    name: node.name?.value,
    properties: (node.properties ?? []).map(valueSummary),
  }));

const relationNodes = nodes
  .filter((node) => (node.properties ?? []).some((p) => ['controls', 'details'].includes(p.name)))
  .map((node) => ({
    name: node.name?.value,
    role: node.role?.value,
    ignored: node.ignored,
    relations: (node.properties ?? [])
      .filter((p) => ['controls', 'details'].includes(p.name))
      .map(valueSummary),
  }));

const dom = await send('Runtime.evaluate', {
  expression: `(() => {
    const describe = (el) => ({
      tag: el.tagName,
      id: el.id,
      ariaControls: el.getAttribute('aria-controls'),
      ariaControlsElements: el.ariaControlsElements?.map((x) => x.id) ?? null,
      ariaDetailsElements: el.ariaDetailsElements?.map((x) => x.id) ?? null,
      popoverTargetElement: el.popoverTargetElement?.id ?? null,
      ariaExpanded: el.getAttribute('aria-expanded'),
      popoverOpen: el.matches?.(':popover-open') ?? null,
    });
    return {
      innerButtons: [...document.querySelectorAll('x-shadow-button')].map((host) => ({
        host: host.id,
        inner: describe(host.shadowRoot.querySelector('button')),
      })),
      hostButtons: [...document.querySelectorAll('x-host-button')].map(describe),
      lightButtons: [...document.querySelectorAll('button')].map(describe),
      popoverOpen: document.getElementById('popover-d')?.matches(':popover-open') ?? null,
    };
  })()`,
  returnByValue: true,
});

console.log(JSON.stringify({ buttons, relationNodes, dom: dom.result.value }, null, 2));
ws.close();
process.exit(0);
