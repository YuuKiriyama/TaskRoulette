import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { mod, weightedRandomIndex } from '../utils/weightedPick';

export type WheelTask = { id: string; title: string; weight: number };

export type RouletteWheelHandle = {
  spin: () => void;
};

type Props = {
  tasks: WheelTask[];
  size?: number;
  onSpinEnd?: (index: number) => void;
  onSpinningChange?: (spinning: boolean) => void;
};

const COLORS = [
  '#6366f1',
  '#a855f7',
  '#ec4899',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
];

function sectorPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const p = (deg: number) => ({
    x: cx + r * Math.cos(rad(deg)),
    y: cy + r * Math.sin(rad(deg)),
  });
  const p1 = p(startDeg);
  const p2 = p(endDeg);
  const sweep = endDeg - startDeg;
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${r} ${r} 0 ${largeArc} 1 ${p2.x} ${p2.y} Z`;
}

function truncate(s: string, max: number): string {
  const t = s.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export const RouletteWheel = forwardRef<RouletteWheelHandle, Props>(
  ({ tasks, size = 280, onSpinEnd, onSpinningChange }, ref) => {
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 8;
    const spinAnim = useRef(new Animated.Value(0)).current;
    const lastRotation = useRef(0);
    const [highlightIndex, setHighlightIndex] = useState<number | null>(null);

    useImperativeHandle(ref, () => ({
      spin: () => {
        if (tasks.length === 0) return;
        const weights = tasks.map((t) => Math.max(0.0001, t.weight));
        const total = weights.reduce((a, b) => a + b, 0);
        const winner = weightedRandomIndex(weights);

        let cum = 0;
        let startDeg = -90;
        let endDeg = -90;
        for (let i = 0; i < tasks.length; i++) {
          const frac = weights[i] / total;
          const s = -90 + 360 * cum;
          cum += frac;
          const e = -90 + 360 * cum;
          if (i === winner) {
            startDeg = s;
            endDeg = e;
            break;
          }
        }
        const centerDeg = (startDeg + endDeg) / 2;

        const from = lastRotation.current;
        const deltaAlign = mod(-90 - centerDeg - mod(from, 360), 360);
        const to = from + 360 * 5 + deltaAlign;
        lastRotation.current = to;

        onSpinningChange?.(true);
        setHighlightIndex(null);
        spinAnim.setValue(from);

        Animated.timing(spinAnim, {
          toValue: to,
          duration: 4200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(() => {
          onSpinningChange?.(false);
          setHighlightIndex(winner);
          onSpinEnd?.(winner);
        });
      },
    }));

    const totalWeight = tasks.reduce((a, t) => a + Math.max(0.0001, t.weight), 0);

    const segments = useMemo(() => {
      let cum = 0;
      return tasks.map((task, i) => {
        const w = Math.max(0.0001, task.weight);
        const start = -90 + 360 * cum;
        cum += w / totalWeight;
        const end = -90 + 360 * cum;
        const mid = (start + end) / 2;
        return { task, i, start, end, mid, w };
      });
    }, [tasks, totalWeight]);

    const rotateStr = spinAnim.interpolate({
      inputRange: [0, 360],
      outputRange: ['0deg', '360deg'],
      extrapolate: 'extend',
    });

    if (tasks.length === 0) {
      return (
        <View style={[styles.placeholder, { width: size, height: size }]}>
          <View style={styles.placeholderInner} />
        </View>
      );
    }

    return (
      <View style={{ width: size, height: size }}>
        <View style={styles.pointerWrap} pointerEvents="none">
          <View style={styles.pointer} />
        </View>
        <Animated.View
          style={{
            width: size,
            height: size,
            transform: [{ rotate: rotateStr }],
          }}
        >
          <Svg width={size} height={size}>
            {segments.map(({ task, i, start, end, mid }) => {
              const color = COLORS[i % COLORS.length];
              const dim = highlightIndex !== null && highlightIndex !== i;
              const fill = dim ? `${color}55` : color;
              const labelR = r * 0.62;
              const lx = cx + labelR * Math.cos((mid * Math.PI) / 180);
              const ly = cy + labelR * Math.sin((mid * Math.PI) / 180);
              const short = truncate(task.title, tasks.length > 6 ? 4 : 6);

              return (
                <G key={task.id}>
                  <Path d={sectorPath(cx, cy, r, start, end)} fill={fill} stroke="#0f172a" strokeWidth={1} />
                  <SvgText
                    x={lx}
                    y={ly}
                    fill="#f8fafc"
                    fontSize={tasks.length > 8 ? 10 : 12}
                    fontWeight="700"
                    textAnchor="middle"
                    alignmentBaseline="middle"
                    transform={`rotate(${mid + 90}, ${lx}, ${ly})`}
                  >
                    {short}
                  </SvgText>
                </G>
              );
            })}
            <Circle cx={cx} cy={cy} r={r * 0.14} fill="#0f172a" stroke="#334155" strokeWidth={1} />
          </Svg>
        </Animated.View>
      </View>
    );
  }
);

RouletteWheel.displayName = 'RouletteWheel';

const styles = StyleSheet.create({
  pointerWrap: {
    position: 'absolute',
    top: -6,
    left: 0,
    right: 0,
    zIndex: 2,
    alignItems: 'center',
  },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderTopWidth: 20,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#f8fafc',
  },
  placeholder: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#334155',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderInner: {
    width: '70%',
    height: '70%',
    borderRadius: 999,
    backgroundColor: '#1e293b',
  },
});
