import { SymbolView } from 'expo-symbols';

export function IconSymbol({ name, size = 24, color, style, weight = 'regular' }) {
  return (
    <SymbolView
      name={name}
      resizeMode="scaleAspectFit"
      style={[
        {
          height: size,
          width: size,
        },
        style,
      ]}
      tintColor={color}
      weight={weight}
    />
  );
}
