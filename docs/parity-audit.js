// Browser snippet: compares computed styles between the plain-HTML and Lit
// renderings inside every `.compare` block on a page.
// Run with chrome-devtools `evaluate_script({ sourcePath: 'docs/parity-audit.js' })`.
() => {
  const TEXT_PROPS = ['color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing'];
  const BOX_PROPS = [
    'display',
    'backgroundColor',
    'borderTopWidth',
    'borderTopStyle',
    'borderTopColor',
    'borderTopLeftRadius',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'marginTop',
    'marginBottom',
    'gap',
    'boxShadow',
    'backdropFilter',
  ];

  const pick = (element, properties) => {
    const computed = getComputedStyle(element);
    return Object.fromEntries(properties.map((property) => [property, computed[property]]));
  };

  // The menu is compound in Lit (button + panel in one shadow root) and
  // wrapper-based in HTML, so compare the wrapper/host boxes rather than the
  // first shadow child.
  const visualRoot = (element) =>
    element.matches('.menu-toggle') || element.localName === 'felt-menu-toggle'
      ? element
      : element.shadowRoot?.firstElementChild ?? element;

  // The wrapper and the compound host are equivalent menu roots even though
  // their tag/class signatures differ.
  const describe = (element) =>
    element.matches?.('.menu-toggle') || element.localName === 'felt-menu-toggle'
      ? 'menu-root'
      : `${element.tagName}.${[...element.classList].sort().join('.')}`;

  const firstComponent = (column) => column.querySelector(':scope > :not(.impl-label)');

  // Measure a text node by briefly wrapping it, so inheritance is evaluated
  // exactly as it renders (slotted text inherits from its light-DOM parent).
  const measureText = (textNode) => {
    const wrapper = document.createElement('span');
    textNode.parentNode.insertBefore(wrapper, textNode);
    wrapper.appendChild(textNode);
    const style = pick(wrapper, TEXT_PROPS);
    wrapper.parentNode.insertBefore(textNode, wrapper);
    wrapper.remove();
    return style;
  };

  const textSignatures = (root) => {
    const signatures = [];
    const visit = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent.trim();
        if (text) signatures.push(`${text} :: ${JSON.stringify(measureText(node))}`);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.tagName.toLowerCase() === 'svg') {
        const style = pick(node, ['fill', 'width', 'height', 'inlineSize', 'blockSize']);
        signatures.push(`<svg> :: ${JSON.stringify(style)}`);
      }
      if (node.shadowRoot) for (const child of node.shadowRoot.childNodes) visit(child);
      for (const child of node.childNodes) visit(child);
    };
    visit(root);
    return signatures.sort();
  };

  const diff = (a, b) => ({
    onlyHtml: a.filter((entry) => !b.includes(entry)),
    onlyLit: b.filter((entry) => !a.includes(entry)),
  });

  const results = [];
  const blocks = [...document.querySelectorAll('.compare')];

  blocks.forEach((block, index) => {
    const columns = [...block.children];
    if (columns.length < 2) return;

    const htmlRoot = firstComponent(columns[0]);
    const customElement = firstComponent(columns[1]);
    if (!htmlRoot || !customElement) {
      results.push({ block: index, error: 'missing root' });
      return;
    }

    const litRoot = visualRoot(customElement);
    const box = diff(
      [`${describe(htmlRoot)} :: ${JSON.stringify(pick(htmlRoot, BOX_PROPS))}`],
      [`${describe(litRoot)} :: ${JSON.stringify(pick(litRoot, BOX_PROPS))}`],
    );
    const text = diff(textSignatures(htmlRoot), textSignatures(customElement));

    if (box.onlyHtml.length || box.onlyLit.length || text.onlyHtml.length || text.onlyLit.length) {
      results.push({
        block: index,
        heading:
          block.parentElement?.querySelector('h2')?.textContent?.trim() ??
          block.previousElementSibling?.textContent?.trim(),
        box,
        text,
      });
    }
  });

  return { page: location.pathname, blocks: blocks.length, mismatches: results };
}
