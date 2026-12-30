import React from 'react';
import {Button, Text, View} from 'react-native';
import {SvgXml} from 'react-native-svg';

export default function Test9() {
  const [root, setRoot] = React.useState(true);
  const [local, setLocal] = React.useState(true);
  const [mounted, setMounted] = React.useState(true);
  const xml = `<svg viewBox="0 0 100 40">
    <g fill="currentColor">
      <path d="M0 0h40v40H0Z"/>
      <g ${local ? 'color="blue"' : ''}>
        <path d="M60 0h40v40H60Z"/>
      </g>
    </g>
  </svg>`;

  const expected = root ? 'red' : 'black';
  return (
    <View style={{backgroundColor: 'white', alignItems: 'center'}}>
      <Text style={{color: 'black'}}>
        Expected: {expected} / {local ? 'blue' : expected}
      </Text>
      {mounted && (
        <SvgXml
          xml={xml}
          width={200}
          height={80}
          color={root ? 'red' : undefined}
        />
      )}
      <Button title="Toggle group color" onPress={() => setLocal(!local)} />
      <Button title="Toggle root color" onPress={() => setRoot(!root)} />
      <Button
        title={mounted ? 'Unmount' : 'Mount'}
        onPress={() => setMounted(!mounted)}
      />
    </View>
  );
}
