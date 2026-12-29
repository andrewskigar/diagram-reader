import { describe, expect, it } from 'vitest';
import { namespaceSvgIds } from '../../src/mermaid/svgNamespace';

describe('namespaceSvgIds', () => {
  it('prefixes element ids, url() references, href links, and root-id CSS selectors without altering hex colors', () => {
    const svg = [
      '<svg id="diagram-1" xmlns="http://www.w3.org/2000/svg">',
      '<style>#diagram-1 .node { fill: #ffffff; stroke: #111827; }</style>',
      '<defs><marker id="arrow"><path id="arrow-tip"/></marker></defs>',
      '<path marker-end="url(#arrow)" clip-path="url(\'#clip-a\')"/>',
      '<use href="#arrow-tip" xlink:href="#arrow"/>',
      '</svg>',
    ].join('');

    const result = namespaceSvgIds(svg, 'mm-');

    expect(result).toContain('<svg id="mm-diagram-1"');
    expect(result).toContain('#mm-diagram-1 .node { fill: #ffffff; stroke: #111827; }');
    expect(result).toContain('<marker id="mm-arrow">');
    expect(result).toContain('<path id="mm-arrow-tip"/>');
    expect(result).toContain('marker-end="url(#mm-arrow)"');
    expect(result).toContain("clip-path=\"url('#mm-clip-a')\"");
    expect(result).toContain('<use href="#mm-arrow-tip" xlink:href="#mm-arrow"/>');
  });

  it('prefixes double-quoted url("#id") references cleanly', () => {
    const svg =
      '<svg id="root"><defs><linearGradient id="bg"/></defs><rect style=\'fill:url("#bg")\'/></svg>';

    const result = namespaceSvgIds(svg, 'preview-');

    expect(result).toContain('<linearGradient id="preview-bg"/>');
    expect(result).toContain('fill:url("#preview-bg")');
  });

  it('leaves SVGs without a root id intact while still prefixing child ids', () => {
    const svg = '<svg><defs><clipPath id="c1"/></defs><g clip-path="url(#c1)"/></svg>';

    const result = namespaceSvgIds(svg, 'mm-');

    expect(result).toBe(
      '<svg><defs><clipPath id="mm-c1"/></defs><g clip-path="url(#mm-c1)"/></svg>',
    );
  });
});
