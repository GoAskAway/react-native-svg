import React from 'react';
import {FeOffset, Filter, Rect, Svg} from 'react-native-svg';

function ReferenceExample() {
  return (
    <Svg width="250" height="200" viewBox="0 0 250 200">
      <Filter id="offset" width="180" height="180">
        {/* Both offsets resolve to 50 on this non-square viewBox. */}
        <FeOffset dx="20%" dy="25%" />
      </Filter>

      <Rect x="0" y="0" width="100" height="100" stroke="black" fill="red" />
      <Rect x="0" y="0" width="50" height="50" stroke="black" fill="none" />
      <Rect
        x="0"
        y="0"
        width="100"
        height="100"
        stroke="black"
        fill="blue"
        filter="url(#offset)"
      />
    </Svg>
  );
}
ReferenceExample.title = 'Percentage offset (50, 50)';

const icon = (
  <Svg height="30" width="30" viewBox="0 0 20 20">
    <Filter id="iconOffset" width="1.5" height="1.5">
      <FeOffset dx="5" dy="5" />
    </Filter>
    <Rect x="0" y="0" width="15" height="15" fill="red" />
    <Rect
      x="0"
      y="0"
      width="15"
      height="15"
      fill="blue"
      filter="url(#iconOffset)"
    />
  </Svg>
);
function CroppedOffset() {
  return (
    <Svg width={100} height={100}>
      <Filter
        id="croppedOffset"
        filterUnits="userSpaceOnUse"
        x={10}
        y={60}
        width={40}
        height={30}>
        <FeOffset dx={16} dy={7} />
      </Filter>
      <Rect
        x={12}
        y={62}
        width={30}
        height={14}
        fill="blue"
        filter="url(#croppedOffset)"
      />
      <Rect x={28} y={69} width={22} height={14} fill="none" stroke="black" />
    </Svg>
  );
}
CroppedOffset.title = 'Offset blue rectangle should fill the black outline';

const samples = [ReferenceExample, CroppedOffset];

export {icon, samples};
