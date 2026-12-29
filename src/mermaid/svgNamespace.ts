/**
 * Prefixes every `id`, `url(#...)`, `href="#..."`, and root-id CSS selector inside an
 * SVG string so a secondary preview (such as the minimap) can be mounted alongside the
 * primary Diagram SVG without DOM ID collisions.
 */
export function namespaceSvgIds(svg: string, prefix = 'mm-'): string {
  const rootIdMatch = /<svg\b[^>]*\bid="([^"]+)"/.exec(svg);
  const rootId = rootIdMatch?.[1];

  let out = svg
    .replace(/\bid="([^"]+)"/g, `id="${prefix}$1"`)
    .replace(/url\((['"]?)#([^)'"]+)\1\)/g, `url($1#${prefix}$2$1)`)
    .replace(/\b(xlink:)?href="#([^"]+)"/g, `$1href="#${prefix}$2"`);

  if (rootId) {
    const escaped = rootId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`#${escaped}\\b`, 'g'), `#${prefix}${rootId}`);
  }

  return out;
}
