export function BarChart({
  data,
  label,
}: {
  data: { label: string; value: number }[]
  label: string
}) {
  const max = Math.max(0, ...data.map((d) => d.value))
  const width = 560
  const rowHeight = 26
  const height = Math.max(40, data.length * rowHeight + 20)
  return (
    <figure>
      <figcaption>{label}</figcaption>
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
      >
        {data.map((d, i) => {
          const barWidth = max === 0 ? 0 : (d.value / max) * 360
          const y = 10 + i * rowHeight
          return (
            <g key={d.label}>
              <text x={0} y={y + 15} fontSize={12}>
                {d.label}
              </text>
              <rect x={130} y={y} width={barWidth} height={16} fill="#2563eb" />
              <text x={140 + barWidth} y={y + 13} fontSize={12}>
                ${d.value.toFixed(0)}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

export function LineChart({
  data,
  label,
}: {
  data: { label: string; value: number }[]
  label: string
}) {
  const width = 560
  const height = 180
  const max = Math.max(0, ...data.map((d) => d.value))
  const points = data.map((d, i) => {
    const x = data.length <= 1 ? 20 : 20 + (i / (data.length - 1)) * (width - 40)
    const y = max === 0 ? height - 20 : height - 20 - (d.value / max) * (height - 50)
    return `${x},${y}`
  })
  return (
    <figure>
      <figcaption>{label}</figcaption>
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
      >
        <line x1={20} y1={height - 20} x2={width - 20} y2={height - 20} stroke="#999" />
        {points.length > 1 ? (
          <polyline points={points.join(' ')} fill="none" stroke="#2563eb" strokeWidth={2} />
        ) : null}
        {data.map((d, i) => {
          const [x, y] = points[i].split(',').map(Number)
          return (
            <g key={d.label}>
              <circle cx={x} cy={y} r={3} fill="#2563eb" />
              {i % 5 === 0 ? (
                <text x={x} y={height - 4} fontSize={10} textAnchor="middle">
                  {d.label.slice(5)}
                </text>
              ) : null}
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
