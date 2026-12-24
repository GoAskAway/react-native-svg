import { parse } from '../src/xml';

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
    '<svg style="font-family: &apos;A &amp; B&apos;, &#34;C&#x22;; fill: red"/>'
  );

  expect(ast?.props.style).toEqual({
    fontFamily: `'A & B', "C"`,
    fill: 'red',
  });
});

test.each(['&#xD800;', '&#1114112;'])(
  'reports invalid style character reference %s',
  (reference) => {
    expect(() => parse(`<svg style="font-family: ${reference}"/>`)).toThrow(
      `Invalid XML character reference: ${reference}`
    );
  }
);
