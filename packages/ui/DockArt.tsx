// Original miniature emblems use the same palette as the buildings.
export function DockArt({ id }: { id: number }) {
  return (
    <svg viewBox="0 0 48 44" aria-hidden="true" className="emblem">
      {id === 14 && (
        <>
          <path d="M7 11 24 3l17 8v21l-17 9L7 31Z" fill="#164d55" stroke="#438a88" />
          <path
            d="m11 14 13 7 13-7M24 21v15M11 28l13-7 13 7M24 21V7"
            fill="none"
            stroke="#b5ffe9"
            strokeWidth="2.3"
          />
          {[
            [11, 14],
            [37, 14],
            [24, 36],
            [11, 28],
            [37, 28],
            [24, 7],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3.25" fill="#43e9b3" stroke="#b6fbdf" strokeWidth="1.3" />
          ))}
          <path d="m24 13 7 4v8l-7 4-7-4v-8Z" fill="#8affe0" />
          <path d="m24 21 7-4v8l-7 4" fill="#28b697" />
        </>
      )}
      {id === 0 && (
        <>
          <path
            d="M18 5v13L6 34q-3 6 4 6h28q7 0 4-6L30 18V5"
            stroke="#a6e6ff"
            fill="#42709c"
            strokeLinejoin="round"
          />
          <path d="M14 4h20v5H14z" fill="#b5eaff" />
          <path d="M16 5h16v2H16z" fill="#55aaeb" />
          <path d="M16 24q6-4 13 0l4 1 7 11q1 2-3 2H11q-3 0-2-2Z" fill="#55bdf8" />
          <path d="M16 24q7 2 9 4t12 3l3 5q1 2-3 2H11q-3 0-2-2Z" fill="#3288e2" />
          <circle cx="19" cy="30" r="2.6" fill="#c1fdff" />
          <circle cx="29" cy="33" r="1.8" fill="#99e7ff" />
          <path d="M21 12v7l-4 6" stroke="#e1f6ff" fill="none" strokeLinecap="round" />
          <path d="m38 9 2 4 4 2-4 2-2 4-2-4-4-2 4-2Z" fill="#fbe693" />
        </>
      )}
      {id === 1 && (
        <>
          {[18, 8, -2].map((y) => (
            <g key={y} transform={'translate(0 ' + y + ')'}>
              <path d="m5 12 17-7 21 6-16 8Z" fill="#d9ceff" />
              <path d="M5 12v7l22 6v-6Z" fill="#8983d4" />
              <path d="m27 19 16-8v7l-16 7Z" fill="#54569d" />
              <path d="m8 16 15 4" fill="none" stroke="#35406d" strokeLinecap="round" />
              <circle cx="36" cy="17.8" r="1.15" fill="#66ffd2" />
              <circle cx="40" cy="16" r="1.15" fill="#66ffd2" />
            </g>
          ))}
          <path d="m12 12 11-4 13 3-9 5Z" fill="#aaa2fd" />
        </>
      )}
      {id === 2 && (
        <>
          <path d="M3 35v-7q1-7 11-7t11 7v7Z" fill="#df8145" />
          <circle cx="14" cy="14" r="7" fill="#ffa665" />
          <path d="M23 35v-7q1-7 11-7t11 7v7Z" fill="#e58f4c" />
          <circle cx="34" cy="14" r="7" fill="#ffb479" />
          <path d="M11 41v-7q1-8 13-8t13 8v7Z" fill="#ffcc8b" stroke="#372c29" />
          <circle cx="24" cy="17" r="8.5" fill="#ffdfab" stroke="#543c33" />
          <path d="m19 26 5 10 5-10" fill="#ffeace" />
          <path d="m24 27 2 3-2 5-2-5Z" fill="#b26347" />
        </>
      )}
      {id === 3 && (
        <>
          <path d="m5 13 19-9 19 9-19 9Z" fill="#85cbff" />
          <path d="m5 13 19 9v19L5 31Z" fill="#5195e0" />
          <path d="m24 22 19-9v18l-19 10Z" fill="#3366ab" />
          <path d="m12 10 19 9v6l5-2v-7L17 8" fill="#e0f5ff" />
          <path d="m10 26 7 4" stroke="#c2ebff" strokeLinecap="round" />
        </>
      )}
      {id === 4 && (
        <>
          {[
            [2, 16],
            [16, 7],
            [23, 18],
          ].map(([x = 0, y = 0], i) => (
            <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
              {Array.from({ length: i === 1 ? 5 : 3 }, (_, j) => (
                <g key={j} transform={'translate(0 ' + j * -4 + ')'}>
                  <path d="M0 16v4c0 7 22 7 22 0v-4" stroke="#cc782d" fill="#ef9534" />
                  <ellipse cx="11" cy="16" rx="11" ry="4.7" fill="#ffdc79" stroke="#ffbf50" />
                  <ellipse cx="11" cy="16" rx="7.4" ry="2.4" fill="#f5ac39" />
                </g>
              ))}
            </g>
          ))}
        </>
      )}
    </svg>
  )
}
