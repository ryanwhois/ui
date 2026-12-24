import * as React from "react"

const colours: Record<string, string> = {
  sun: "#ff930e",
  mercury: "#b3a296",
  venus: "#efad55",
  earth: "#1277e4",
  mars: "#e25733",
  jupiter: "#f6d5aa",
  saturn: "#f0ca85",
  uranus: "#64d6db",
  neptune: "#336bfa",
}

function Surface({ id }: { id: string }) {
  switch (id) {
    case "sun":
      return (
        <g fill="none" stroke="#fff478" strokeWidth="2">
          <path d="M7 41Q28 4 41 22T70 10M57 80Q49 70 65 64T91 48M17 57Q42 55 29 75" />
          <path
            strokeWidth="5"
            opacity=".55"
            d="M46 30Q30 28 40 40T67 41T84 28M43 69Q35 55 48 53"
          />
        </g>
      )
    case "mercury":
      return (
        <g fill="#705d52" stroke="#e0caba" opacity=".7">
          {[
            [24, 32, 8],
            [39, 25, 3],
            [59, 39, 11],
            [17, 56, 4],
            [32, 61, 6],
            [51, 70, 3],
            [67, 65, 6],
            [42, 44, 2],
          ].map(([cx, cy, r]) => (
            <circle key={cx} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      )
    case "earth":
      return (
        <>
          <path
            fill="#65c899"
            d="M9 33 32 12 55 12 43 23 48 28 36 35 33 42 27 41 29 49 37 53 43 50 58 57 53 68 42 77 40 87 36 73 38 66 31 58 33 54 22 48 17 37ZM67 9 59 20 52 21 51 9ZM86 35 70 36 64 43 66 53 73 54 78 71 94 52Z"
          />
          <path
            fill="white"
            opacity=".85"
            d="M25 14Q46 25 57 9L40 4ZM10 37Q39 23 56 33Q34 30 18 39ZM40 48Q71 45 77 23Q78 45 40 48M9 54Q40 52 47 64Q34 57 10 60M26 80Q48 90 83 68L64 94H34Z"
          />
        </>
      )
    case "mars":
      return (
        <>
          <path
            fill="#8e392c"
            d="M7 34 21 31 24 36 39 36 56 47 45 45 31 40 17 43ZM15 63 29 58 43 64 67 60 82 44 92 44 92 69 47 80 38 72Z"
          />
          <path
            fill="#ffb05f"
            d="M9 44 24 44 39 48 32 50 45 56 19 51ZM51 24 71 14 74 31 56 38Z"
          />
          <path
            fill="#fff1df"
            d="M24 13Q52 21 67 7L42 2ZM32 89Q56 80 76 90L48 99Z"
          />
        </>
      )
    case "venus":
      return (
        <g
          fill="none"
          stroke="#fff6c1"
          strokeWidth="5"
          transform="rotate(-30 50 50)"
        >
          <path d="M-5 21Q72 55 97 14M-5 30Q74 76 100 19M-4 42Q28 70 100 59M21 71Q61 91 103 58" />
          <path
            stroke="#b86022"
            strokeWidth="2"
            d="M20 17Q62 40 74 21M-3 54Q38 81 85 61"
          />
        </g>
      )
    default: {
      const giant = id === "jupiter"
      const band = giant ? "#b35b38" : id === "saturn" ? "#b57845" : "#1d4eb0"
      return (
        <g
          transform={id === "uranus" ? "rotate(78 50 50)" : "rotate(-12 50 50)"}
          opacity={giant ? 1 : 0.45}
        >
          <g fill="none" stroke={band}>
            <path strokeWidth="9" d="M2 28Q45 44 98 28M0 50Q47 64 100 50" />
            <path
              strokeWidth="3"
              d="M11 13Q45 28 96 12M0 40Q47 54 100 40M0 64Q45 79 100 64M0 72Q51 87 100 72"
            />
            <path
              stroke="#fff"
              d="M2 25Q45 41 98 25M0 47Q47 61 100 47M0 60Q45 74 100 60"
            />
          </g>
          {(giant || id === "neptune") && (
            <ellipse
              cx="43"
              cy="59"
              rx="11"
              ry="5"
              fill={giant ? "#bb4026" : "#122f90"}
              stroke={colours[id]}
              strokeWidth="2"
            />
          )}
        </g>
      )
    }
  }
}

export function Planet({ id }: { id: string }) {
  const key = React.useId()
  const paint = (name: string) => `url(#${key}-${name})`
  const colour = colours[id] ?? "#8898ad"
  const sun = id === "sun"
  const rings = id === "saturn"
  const ring = (
    <g fill="none" stroke="#f8d79f">
      <ellipse rx="68" ry="15" strokeWidth="7" />
      <ellipse rx="75" ry="17" strokeWidth="2" />
      <ellipse rx="60" ry="13" opacity=".6" strokeWidth="3" />
    </g>
  )
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 100 100">
      <defs>
        <clipPath id={key + "-disc"}>
          <circle cx="50" cy="50" r="42" />
        </clipPath>
        <clipPath id={key + "-front"}>
          <rect x="-80" width="160" height="22" />
        </clipPath>
        <radialGradient id={key + "-halo"}>
          <stop offset=".8" stopColor={colour} stopOpacity={sun ? 0.9 : 0.4} />
          <stop offset="1" stopColor={colour} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={key + "-light"} cx=".3" cy=".27" r=".82">
          <stop
            stopColor={sun ? "#fff584" : "#fff"}
            stopOpacity={sun ? 0.85 : 0.45}
          />
          <stop
            offset=".29"
            stopColor={sun ? "#ffed38" : "#fff"}
            stopOpacity={sun ? 0.55 : 0}
          />
          <stop
            offset=".82"
            stopColor={sun ? "#ff5a00" : "#05091c"}
            stopOpacity={sun ? 0.4 : 0.96}
          />
          <stop
            offset="1"
            stopColor={sun ? colour : "#0c142e"}
            stopOpacity=".78"
          />
        </radialGradient>
        <filter id={key + "-grain"}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency={sun ? ".27" : ".14"}
            numOctaves="3"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <g
        transform={
          rings
            ? "translate(50 50) rotate(-23) scale(.67) translate(-50 -50)"
            : undefined
        }
      >
        {rings && <g transform="translate(50 50)">{ring}</g>}
        <circle cx="50" cy="50" r="50" fill={paint("halo")} />
        <g clipPath={paint("disc")}>
          <circle cx="50" cy="50" r="42" fill={colour} />
          <Surface id={id} />
          <rect
            width="100"
            height="100"
            filter={paint("grain")}
            opacity={sun || id === "mercury" ? 0.75 : 0.32}
          />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill={paint("light")}
            stroke={colour}
          />
        </g>
        {rings && (
          <g transform="translate(50 50)" clipPath={paint("front")}>
            {ring}
          </g>
        )}
      </g>
    </svg>
  )
}
