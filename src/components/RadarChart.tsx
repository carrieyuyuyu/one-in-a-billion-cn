import React, { useEffect, useState } from 'react';
import { formatRank } from '../engine/generator';
import { exceededPercent } from '../engine/universe';
import { AttributeKey, Attributes, HappinessState, Rarity } from '../types/game';

interface RadarChartProps {
  attributes: Attributes;
  ranks: Attributes;
  tiers: Record<AttributeKey, Rarity>;
  rarity: Rarity;
  happiness?: HappinessState;
}

const AXES: Array<{ key: AttributeKey; label: string; angle: number }> = [
  { key: 'body', label: '体质', angle: -Math.PI / 2 },
  { key: 'mind', label: '智力', angle: -Math.PI / 6 },
  { key: 'joy', label: '幸福', angle: Math.PI / 6 },
  { key: 'fame', label: '名气', angle: Math.PI / 2 },
  { key: 'charm', label: '相貌', angle: (5 * Math.PI) / 6 },
  { key: 'luck', label: '运气', angle: (-5 * Math.PI) / 6 }
];

const CX = 120;
const CY = 76;
const MAX_R = 48;

function polar(angle: number, ratio: number): [number, number] {
  return [
    Number((CX + Math.cos(angle) * MAX_R * ratio).toFixed(2)),
    Number((CY + Math.sin(angle) * MAX_R * ratio).toFixed(2))
  ];
}

const RADAR_STYLE: Record<Rarity, { fill: string; stroke: string; dot: string }> = {
  N: { fill: 'rgba(110, 120, 138, 0.22)', stroke: '#5d6678', dot: '#1d1917' },
  R: { fill: 'rgba(26, 76, 138, 0.25)', stroke: '#1a4c8a', dot: '#d93d2b' },
  SR: { fill: 'rgba(245, 154, 178, 0.34)', stroke: '#1d1917', dot: '#d93d2b' },
  SSR: { fill: 'rgba(217, 61, 43, 0.26)', stroke: '#d93d2b', dot: '#1a4c8a' },
  UR: { fill: 'rgba(42, 128, 114, 0.28)', stroke: '#1d1917', dot: '#f26a2e' }
};

const FULL = 0.74;

export const RadarChart: React.FC<RadarChartProps> = ({ attributes, ranks, tiers, rarity, happiness }) => {
  const [selectedKey, setSelectedKey] = useState<AttributeKey | null>(null);
  useEffect(() => {
    setSelectedKey(null);
  }, [attributes]);
  const style = RADAR_STYLE[rarity] ?? RADAR_STYLE.R;
  // 统一标尺：100 分外框固定在 FULL 半径处，超出 100 分向外刺破外框至 178
  const reach = (score: number) =>
    score <= 100
      ? (FULL * Math.max(3, score)) / 100
      : FULL + (1 - FULL) * Math.min(1, (score - 100) / 78);

  const ringPoints = (ratio: number) =>
    AXES.map((a) => polar(a.angle, ratio).join(',')).join(' ');

  const polyPoints = AXES.map((a) => polar(a.angle, reach(attributes[a.key])).join(',')).join(' ');

  const selectedAxis = AXES.find((a) => a.key === selectedKey);

  return (
    <div className="radar-wrap">
      <svg viewBox="0 0 240 152" className="radar-svg" role="img" aria-label="六维能力分布图">
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <polygon
            key={r}
            points={ringPoints(r)}
            className={`radar-grid ${r === 1 ? 'outer' : ''}`}
            transform={`translate(${CX * (1 - FULL)} ${CY * (1 - FULL)}) scale(${FULL})`}
          />
        ))}

        {AXES.map((a) => {
          const [x, y] = polar(a.angle, FULL);
          return <line key={a.key} x1={CX} y1={CY} x2={x} y2={y} className="radar-axis" />;
        })}

        <polygon
          points={polyPoints}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {AXES.map((a) => {
          const val = attributes[a.key];
          const tier = tiers[a.key];
          const [dx, dy] = polar(a.angle, reach(val));
          const [lx, ly] = polar(a.angle, 1.3);
          const isPeak = tier !== 'N';
          const isOver100 = val > 100;
          const isSelected = selectedKey === a.key;

          return (
            <g
              key={a.key}
              className="radar-vertex-group"
              onClick={() => setSelectedKey((prev) => (prev === a.key ? null : a.key))}
              style={{ cursor: 'pointer' }}
            >
              {isOver100 && (
                <>
                  <circle
                    cx={dx}
                    cy={dy}
                    r={6.4}
                    className="radar-over-halo"
                    fill="rgba(242, 165, 48, 0.34)"
                  />
                  <polygon
                    points={`${dx},${dy - 4.4} ${dx + 3.8},${dy} ${dx},${dy + 4.4} ${dx - 3.8},${dy}`}
                    fill="#f5b93b"
                    stroke="#1d1917"
                    strokeWidth="1"
                  />
                </>
              )}
              {!isOver100 && (
                <circle
                  cx={dx}
                  cy={dy}
                  r={isPeak || isSelected ? 3.8 : 2.6}
                  fill={isPeak || isSelected ? style.dot : style.stroke}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              )}
              <text
                x={lx}
                y={ly + 3.5}
                textAnchor="middle"
                className={`radar-label ${isPeak ? 'peak' : ''} ${isOver100 ? 'over100' : ''} ${isSelected ? 'selected' : ''}`}
              >
                {a.label} {val}
              </text>
            </g>
          );
        })}
      </svg>

      {selectedAxis && (
        <div className="radar-tip-line" onClick={() => setSelectedKey(null)}>
          <strong>
            {selectedAxis.label} {attributes[selectedAxis.key]} 分
          </strong>
          {selectedKey === 'joy' && happiness ? (
            <> / 100 · {happiness.label}。{happiness.summary} 按全史人生切片估算，满足感超过约 {exceededPercent(ranks.joy)}% 的样本；指数不等于百分位。</>
          ) : (
            <>：第 {formatRank(ranks[selectedAxis.key])} 名 / 100 亿人，超越了 {exceededPercent(ranks[selectedAxis.key])}% 的人类</>
          )}
        </div>
      )}
    </div>
  );
};
