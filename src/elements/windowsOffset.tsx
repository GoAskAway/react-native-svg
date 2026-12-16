import React from 'react';
import ClipPath from './ClipPath';
import Defs from './Defs';
import G from './G';
import Rect from './Rect';
import Circle from './Circle';
import Ellipse from './Ellipse';
import Image from './Image';
import Filter, { FilterProps } from './filters/Filter';
import FeOffset, { FeOffsetProps } from './filters/FeOffset';
import { FilterPrimitiveCommonProps } from './filters/FilterPrimitive';
import { ClipProps, NumberProp, TransformProps } from '../lib/extract/types';
import { propsAndStyles } from '../lib/extract/extractProps';
import { idPattern } from '../lib/util';

type Box = { x: number; y: number; width: number; height: number };
type Region = FilterPrimitiveCommonProps;
type Offset = FeOffsetProps & Region;
type Target = React.ReactElement<
  Region &
    ClipProps &
    TransformProps & {
      children?: React.ReactNode;
      filter?: string;
      style?: unknown;
      id?: string;
      cx?: NumberProp;
      cy?: NumberProp;
      r?: NumberProp;
      rx?: NumberProp;
      ry?: NumberProp;
    }
>;

function length(value: NumberProp, base: number, fraction = false) {
  const raw = String(value).trim();
  if (raw.endsWith('%')) return (Number(raw.slice(0, -1)) / 100) * base;
  const n = Number(raw.replace(/px$/, ''));
  return fraction ? n * base : n;
}

function region(p: Region, base: Box, fraction: boolean, defaults: Box): Box {
  const axis = (v: NumberProp, size: number, origin = 0) =>
    length(v, size, fraction) + (fraction ? origin : 0);
  return {
    x: p.x == null ? defaults.x : axis(p.x, base.width, base.x),
    y: p.y == null ? defaults.y : axis(p.y, base.height, base.y),
    width: p.width == null ? defaults.width : axis(p.width, base.width),
    height: p.height == null ? defaults.height : axis(p.height, base.height),
  };
}

function bounds(node: Target, view: Box): Box | undefined {
  const p = node.props;
  if (node.type === Rect || node.type === Image) {
    return region(p, view, false, { x: 0, y: 0, width: 0, height: 0 });
  }
  if (node.type === Circle || node.type === Ellipse) {
    const r = length(
      p.r ?? 0,
      Math.hypot(view.width, view.height) / Math.SQRT2
    );
    const rx = node.type === Circle ? r : length(p.rx ?? 0, view.width);
    const ry = node.type === Circle ? r : length(p.ry ?? 0, view.height);
    return {
      x: length(p.cx ?? 0, view.width) - rx,
      y: length(p.cy ?? 0, view.height) - ry,
      width: 2 * rx,
      height: 2 * ry,
    };
  }
}

function intersect(a: Box, b: Box): Box {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  return {
    x,
    y,
    width: Math.min(a.x + a.width, b.x + b.width) - x,
    height: Math.min(a.y + a.height, b.y + b.height) - y,
  };
}

// Both Windows renderers support groups and rectangular clip paths. Only lower
// a single SourceGraphic offset; dropping other primitives changes the result.
function singleOffset(filter: FilterProps) {
  const steps = React.Children.toArray(filter.children);
  const step = steps[0];
  if (
    steps.length !== 1 ||
    !React.isValidElement<Offset>(step) ||
    step.type !== FeOffset
  )
    return;
  if (step.props.in && step.props.in !== 'SourceGraphic') return;
  return { filter, offset: step.props };
}

type Definition = { filter: FilterProps; offset: Offset };

// Move transforms with the crop. Shape coordinates (x/y) stay on the shape.
const outerKeys = [
  'transform',
  'translate',
  'translateX',
  'translateY',
  'rotation',
  'scale',
  'scaleX',
  'scaleY',
  'skew',
  'skewX',
  'skewY',
  'origin',
  'originX',
  'originY',
  'clipPath',
  'clipRule',
] as const;

function splitProps(node: Target) {
  const props = propsAndStyles(node.props) as Target['props'];
  const keys =
    node.type === G ? ([...outerKeys, 'x', 'y'] as const) : outerKeys;
  const outer: TransformProps & ClipProps = {};
  const inner: Partial<Target['props']> = { filter: undefined };
  for (const key of keys) {
    if (props[key] == null) continue;
    Object.assign(outer, { [key]: props[key] });
    inner[key] = undefined;
  }
  return { outer, inner };
}

function applyOffset(
  node: Target,
  { filter, offset: p }: Definition,
  view: Box,
  id: string
) {
  const objectFilter = filter.filterUnits !== 'userSpaceOnUse';
  const objectPrimitive = filter.primitiveUnits === 'objectBoundingBox';
  const box = bounds(node, view);
  const base = objectFilter ? box : view;
  const units = objectPrimitive ? box : view;
  if (!base || !units) return node;

  const outer = region(filter, base, objectFilter, base);
  const clip = intersect(outer, region(p, units, objectPrimitive, outer));
  const dx = length(p.dx ?? 0, units.width, objectPrimitive);
  const dy = length(p.dy ?? 0, units.height, objectPrimitive);
  if (![dx, dy, clip.x, clip.y, clip.width, clip.height].every(Number.isFinite))
    return node;
  if (clip.width <= 0 || clip.height <= 0) return null;

  const { outer: groupProps, inner } = splitProps(node);
  return (
    <G key={node.key} {...groupProps}>
      <Defs>
        <ClipPath id={id}>
          <Rect {...clip} />
        </ClipPath>
      </Defs>
      <G clipPath={'url(#' + id + ')'}>
        <G transform={[1, 0, 0, 1, dx, dy]}>
          {React.cloneElement(node, inner)}
        </G>
      </G>
    </G>
  );
}

function container(node: Target) {
  return node.type === G || node.type === Defs || node.type === React.Fragment;
}

export default function windowsOffset(
  children: React.ReactNode,
  width: NumberProp,
  height: NumberProp
) {
  const filters = new Map<string, Definition>();
  const ids = new Set<string>();
  function collect(child: React.ReactNode) {
    if (!React.isValidElement<Target['props']>(child)) return;
    const { id } = child.props;
    if (id) ids.add(id);
    if (child.type === Filter && id) {
      const def = singleOffset(child.props);
      if (def) filters.set(id, def);
    }
    if (container(child)) React.Children.forEach(child.props.children, collect);
  }
  React.Children.forEach(children, collect);
  if (!filters.size) return children;
  const view = { x: 0, y: 0, width: Number(width), height: Number(height) };
  let index = 0;
  function render(child: React.ReactNode): React.ReactNode {
    if (!React.isValidElement<Target['props']>(child)) return child;
    const { filter, id: name } = propsAndStyles(child.props) as Target['props'];
    if (child.type === Filter && name && filters.has(name)) return null;
    const node = container(child)
      ? React.cloneElement(
          child,
          {},
          React.Children.map(child.props.children, render)
        )
      : child;
    const ref = typeof filter === 'string' && filter.match(idPattern);
    const definition = ref && filters.get(ref[1]);
    if (!definition) return node;
    let id: string;
    do {
      id = 'rnsvg-offset-' + index++;
    } while (ids.has(id));
    return applyOffset(node, definition, view, id);
  }
  return React.Children.map(children, render);
}
