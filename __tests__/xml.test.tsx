import { getStyle, parse } from '../src/xml';

test('parses XML-escaped font names in Mermaid inline styles', () => {
  const ast = parse(
    '<svg><text style="font-family: &quot;trebuchet ms&quot;, verdana, arial; font-size: 16px; font-weight: 400;">用户</text></svg>'
  );

  expect(ast?.children[0]).toMatchObject({
    props: {
      style: {
        fontFamily: '"trebuchet ms", verdana, arial',
        fontSize: '16px',
        fontWeight: '400',
      },
    },
  });
});

test('decodes named and numeric XML references once in inline styles', () => {
  const ast = parse(
    '<svg style="font-family: &apos;A &amp;quot; B&apos;, &#34;C&#x22;; fill: red"/>'
  );

  expect(ast?.styles).toBe(`font-family: 'A &quot; B', "C"; fill: red`);
  expect(ast?.props.style).toEqual({
    fontFamily: `'A &quot; B', "C"`,
    fill: 'red',
  });
});

test.each([
  '&#0;',
  '&#x0;',
  '&#X00;',
  '&#31;',
  '&#xFFFE;',
  '&#xFFFF;',
  '&#xD800;',
  '&#1114112;',
])('reports invalid style character reference %s', (reference) => {
  expect(() => parse(`<svg style="font-family: ${reference}"/>`)).toThrow(
    `Invalid XML character reference: ${reference}`
  );
});

test('keeps decoded separators inside quoted font names', () => {
  const ast = parse(
    '<svg style="font-family: &#X22;A&#59; B:C&#X22;; fill: blue"/>'
  );
  expect(ast?.props.style).toEqual({ fontFamily: '"A; B:C"', fill: 'blue' });
});

test.each([
  'url("data:image/svg+xml;base64,AAAA")',
  'url(data:image/png;base64,AAAA)',
  'url(https://example.org:8080/a;b)',
  'var(--paint, url(data:image/png;base64,AAAA))',
])(
  'preserves delimiters in %s and continues after malformed fragments',
  (fill) => {
    expect(getStyle(`broken; fill: ${fill}; :bad; stroke-width: 2`)).toEqual({
      fill,
      strokeWidth: '2',
    });
  }
);

test('respects escaped quotes in CSS strings', () => {
  const font = String.raw`"A\";B"`;
  expect(getStyle(`font-family: ${font}; fill: red`)).toEqual({
    fontFamily: font,
    fill: 'red',
  });
});

test('splits only at the first top-level colon', () => {
  expect(getStyle('label: a:b:c; fill: red')).toEqual({
    label: 'a:b:c',
    fill: 'red',
  });
});
