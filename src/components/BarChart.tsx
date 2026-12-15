// src/components/BarChart.tsx
// Preprost stolpčni graf z react-native-svg (brez dodatnih knjižnic).

import React from "react";
import { Text, View } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";

import { colors, fontSize, spacing } from "@/constants/theme";
import type { ChartPoint } from "@/lib/stats";

type Series = { name: string; color: string; points: ChartPoint[] };

export default function BarChart({
  series,
  height = 160,
  width = 320,
  emptyText = "No data yet.",
}: {
  series: Series[];
  height?: number;
  width?: number;
  emptyText?: string;
}) {
  const labels = series[0]?.points.map((p) => p.label) ?? [];
  const max = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.value)));
  const hasData = series.some((s) => s.points.some((p) => p.value > 0));

  if (labels.length === 0 || !hasData) {
    return <Text style={{ color: colors.textMuted, fontSize: fontSize.sm }}>{emptyText}</Text>;
  }

  const chartH = height - 24; // prostor za oznake spodaj
  const groupW = width / labels.length;
  const barW = Math.min(22, (groupW - 8) / series.length);

  return (
    <View accessibilityLabel={`Chart: ${series.map((s) => s.name).join(", ")}`}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line x1={0} y1={chartH} x2={width} y2={chartH} stroke={colors.border} strokeWidth={1} />
        {labels.map((label, i) => {
          const groupX = i * groupW + (groupW - barW * series.length) / 2;
          return (
            <React.Fragment key={`${label}-${i}`}>
              {series.map((s, si) => {
                const v = s.points[i]?.value ?? 0;
                const h = (v / max) * (chartH - 16);
                const x = groupX + si * barW;
                return (
                  <React.Fragment key={s.name}>
                    <Rect
                      x={x + 1}
                      y={chartH - h}
                      width={barW - 2}
                      height={Math.max(h, 0)}
                      rx={4}
                      fill={s.color}
                    />
                    {v > 0 ? (
                      <SvgText
                        x={x + barW / 2}
                        y={chartH - h - 4}
                        fontSize={10}
                        fill={colors.text}
                        textAnchor="middle"
                      >
                        {v}
                      </SvgText>
                    ) : null}
                  </React.Fragment>
                );
              })}
              <SvgText
                x={i * groupW + groupW / 2}
                y={height - 6}
                fontSize={10}
                fill={colors.textMuted}
                textAnchor="middle"
              >
                {label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
      {series.length > 1 ? (
        <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.xs }}>
          {series.map((s) => (
            <View key={s.name} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.color }} />
              <Text style={{ color: colors.textMuted, fontSize: fontSize.xs }}>{s.name}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
