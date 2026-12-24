import { join } from 'path';
import extractLengthList from '../src/lib/extract/extractLengthList';

const { TypeScriptParser } = jest.requireActual(
  '@react-native/codegen/lib/parsers/typescript/parser'
);

test.each(['Text', 'TSpan'])(
  '%s keeps mixed coordinate lists in Fabric',
  (tag) => {
    const component = `RNSVG${tag}`;
    const file = join(__dirname, '../src/fabric', `${tag}NativeComponent.ts`);
    const schema = new TypeScriptParser().parseFile(file);
    const { props } = schema.modules[component].components[component];

    for (const name of ['x', 'y', 'dx', 'dy', 'rotate']) {
      const prop = props.find((item: { name: string }) => item.name === name);
      expect(prop).toMatchObject({
        name,
        typeAnnotation: { type: 'MixedTypeAnnotation' },
      });
    }
  }
);

test('passes unit-bearing lengths through to native text layout', () => {
  expect(extractLengthList('1em, 25% 4px')).toEqual(['1em', '25%', '4px']);
  expect(extractLengthList([3, '1em'])).toEqual([3, '1em']);
  expect(extractLengthList(10)).toEqual([10]);
});
