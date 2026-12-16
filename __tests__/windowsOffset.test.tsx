import NativeGroup from '../src/fabric/GroupNativeComponent';
import React from 'react';
import { Platform } from 'react-native';
import renderer, { ReactTestInstance } from 'react-test-renderer';
import Svg, {
  ClipPath,
  Defs,
  FeOffset,
  Filter,
  G,
  Rect,
  Path,
  FeFlood,
  SvgXml,
  Text,
} from '../src';

function translation(root: ReactTestInstance, dx: number, dy: number) {
  return root.find(
    (node) =>
      node.type === NativeGroup &&
      node.props.matrix?.join(',') === [1, 0, 0, 1, dx, dy].join(',')
  );
}

function draw(children: React.ReactNode) {
  return renderer.create(
    <Svg width={400} height={200} viewBox="0 0 200 100">
      {children}
    </Svg>
  ).root;
}
const definition = (
  <Filter
    id="move"
    filterUnits="userSpaceOnUse"
    x={10}
    y={60}
    width={40}
    height={30}>
    <FeOffset dx="10%" dy="-10%" />
  </Filter>
);
const target = (
  <Rect x={12} y={62} width={30} height={14} filter="url(#move)" />
);

describe('Windows offset filter', () => {
  const original = Platform.OS;
  beforeEach(() =>
    Object.defineProperty(Platform, 'OS', {
      value: 'windows',
      configurable: true,
    })
  );
  afterEach(() =>
    Object.defineProperty(Platform, 'OS', {
      value: original,
      configurable: true,
    })
  );

  it('resolves a later definition and clips outside the translation', () => {
    const root = draw(
      <>
        <G>{target}</G>
        <Defs>{definition}</Defs>
      </>
    );
    const clip = root.findByType(ClipPath);
    expect(clip.findByType(Rect).props).toMatchObject({
      x: 10,
      y: 60,
      width: 40,
      height: 30,
    });
    const group = root.findByProps({ clipPath: clip.props.id });
    const offset = translation(group, 20, -10);
    expect(offset.findByType(Rect).props.filter).toBeUndefined();
  });

  it('uses the original object bounds for the default crop', () => {
    const root = draw(
      <>
        <Filter id="move">
          <FeOffset dx={3} dy={5} />
        </Filter>
        <Rect x={10} y={20} width={50} height={20} filter="url(#move)" />
      </>
    );
    expect(root.findByType(ClipPath).findByType(Rect).props).toMatchObject({
      x: 5,
      y: 18,
      width: 60,
      height: 24,
    });
  });

  it('intersects the primitive subregion and filter region', () => {
    const root = draw(
      <>
        <Filter
          id="move"
          filterUnits="userSpaceOnUse"
          x={0}
          y={0}
          width={50}
          height={50}>
          <FeOffset x={20} y={10} width={60} height={15} dx={4} />
        </Filter>
        <Path d="M0 0L40 40" filter="url(#move)" />
      </>
    );
    expect(root.findByType(ClipPath).findByType(Rect).props).toMatchObject({
      x: 20,
      y: 10,
      width: 30,
      height: 15,
    });
  });

  it('does not partially apply other filter chains', () => {
    const root = draw(
      <>
        <Filter id="move">
          <FeFlood />
          <FeOffset dx={2} />
        </Filter>
        {target}
      </>
    );
    expect(root.findAllByType(ClipPath)).toHaveLength(0);
    expect(root.findByType(Rect).props.filter).toBe('url(#move)');
  });

  it('supports XML and removes the lowered native filter', () => {
    const root = renderer.create(
      <SvgXml
        xml={
          '<svg viewBox="0 0 200 100"><defs><filter id="shift" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><feOffset dx="10%" dy="25%"/></filter></defs><rect width="20" height="10" filter="url(#shift)"/></svg>'
        }
      />
    ).root;
    expect(translation(root, 20, 25)).toBeDefined();
    expect(root.findAllByType(Filter)).toHaveLength(0);
  });

  it('keeps object-relative offsets and clip ids local to each use', () => {
    const root = draw(
      <>
        <Filter id="move" primitiveUnits="objectBoundingBox">
          <FeOffset dx={0.5} dy="-50%" />
        </Filter>
        <Rect id="rnsvg-offset-0" width={50} height={20} filter="url(#move)" />
        <Rect width={20} height={40} filter="url(#move)" />
      </>
    );
    const ids = root.findAllByType(ClipPath).map((c) => c.props.id);
    expect(new Set(ids).size).toBe(2);
    expect(ids).not.toContain('rnsvg-offset-0');
    expect(translation(root, 25, -10)).toBeDefined();
    expect(translation(root, 10, -20)).toBeDefined();
  });

  it.each(['ios', 'macos', 'android'])('leaves %s filters native', (os) => {
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    const root = draw(
      <>
        {definition}
        {target}
      </>
    );
    expect(root.findAllByType(ClipPath)).toHaveLength(0);
    expect(root.findByType(Rect).props.filter).toBe('url(#move)');
    expect(root.findByType(Filter)).toBeDefined();
  });

  it('clips the PR #2 example in the original coordinate system', () => {
    const root = draw(
      <>
        <Filter
          id="move"
          filterUnits="userSpaceOnUse"
          x={10}
          y={60}
          width={40}
          height={30}>
          <FeOffset dx={16} dy={7} />
        </Filter>
        {target}
      </>
    );
    const clip = root.findByType(ClipPath);
    expect(clip.findByType(Rect).props).toMatchObject({
      x: 10,
      y: 60,
      width: 40,
      height: 30,
    });
    const shifted = translation(
      root.findByProps({ clipPath: clip.props.id }),
      16,
      7
    );
    expect(shifted.findByType(Rect).props).toMatchObject({
      x: 12,
      y: 62,
      width: 30,
      height: 14,
    });
  });
  it('renders nothing when crop regions do not intersect', () => {
    const root = draw(
      <>
        <Filter
          id="move"
          filterUnits="userSpaceOnUse"
          x={0}
          y={0}
          width={20}
          height={20}>
          <FeOffset x={30} width={20} />
        </Filter>
        {target}
      </>
    );
    expect(root.findAllByType(Rect)).toHaveLength(0);
  });

  it.each([
    { translateX: 60 },
    { style: { transform: 'translate(60 0)' } },
    { style: [{ fill: 'red' }, { transform: 'translate(60 0)' }] },
  ])('keeps the crop in the transformed coordinate system for %j', (props) => {
    const root = draw(
      <>
        <Filter id="f">
          <FeOffset dx={1} />
        </Filter>
        <Rect width={20} height={20} filter="url(#f)" {...props} />
      </>
    );
    const outer = translation(root, 60, 0);
    expect(outer.findByType(ClipPath).findByType(Rect).props.x).toBe(-2);
    expect(
      translation(outer, 1, 0).findByType(Rect).props.translateX
    ).toBeUndefined();
  });

  it('resolves style filters in XML without discarding paint', () => {
    const root = renderer.create(
      <SvgXml
        xml={
          '<svg viewBox="0 0 200 100"><filter id="f"><feOffset dx="1"/></filter><rect style="fill:red;filter:url(#f)" width="20" height="20"/></svg>'
        }
      />
    ).root;
    expect(root.findAllByType(ClipPath)).toHaveLength(1);
    expect(translation(root, 1, 0).findByType(Rect).props.style.fill).toBe(
      'red'
    );
  });

  it('shares the stationary crop between text and marker-bearing paths', () => {
    const root = draw(
      <>
        {definition}
        <G filter="url(#move)" transform="translate(30 0)">
          <Text x={10} y={70}>
            Label
          </Text>
          <Path d="M10 70H80" markerEnd="url(#tip)" />
        </G>
      </>
    );
    const outer = translation(root, 30, 0);
    const clip = outer.findByType(ClipPath);
    const shifted = translation(
      outer.findByProps({ clipPath: clip.props.id }),
      20,
      -10
    );
    expect(shifted.findByType(Path).props.markerEnd).toBe('url(#tip)');
    expect(shifted.findByType(Text).props.x).toBe(10);
  });
});
