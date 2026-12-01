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
await send('Runtime.enable');
await send('Accessibility.enable');
await send('Runtime.evaluate', {
  expression: 'new Promise((resolve) => setTimeout(resolve, 800))',
  awaitPromise: true,
});

const summarize = (node) => ({
  role: node.role?.value,
  name: node.name?.value,
  ignored: node.ignored,
  properties: (node.properties ?? []).map((property) => {
    const value = property.value ?? {};
    return {
      name: property.name,
      value: value.value,
      type: value.type,
      related: value.relatedNodes?.map((related) => ({
        text: related.text,
        role: related.role?.value,
        name: related.name?.value,
      })),
    };
  }),
});

const { nodes } = await send('Accessibility.getFullAXTree');
const names = [
  'A1 input invalid true attr visible',
  'A2 input invalid true attr hidden',
  'A3 input invalid false attr visible',
  'A4 input invalid true property visible',
  'B1 shadow input property visible',
  'B2 shadow input property hidden',
  'C1 shadow button property visible',
  'D1 host button attr visible',
  'E1 shadow input attr same shadow',
  'F1 shadow button attr cross root',
];

const cases = nodes
  .filter((node) => names.includes(node.name?.value))
  .map(summarize);

const relationNodes = nodes
  .filter((node) =>
    (node.properties ?? []).some((property) =>
      ['errormessage', 'invalid', 'describedby', 'description', 'details'].includes(property.name),
    ),
  )
  .map(summarize);

console.log(JSON.stringify({ cases, relationNodes }, null, 2));
ws.close();
process.exit(0);
