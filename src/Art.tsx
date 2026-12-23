export function Landscape({ rain }: { rain: boolean }) {
  return (
    <svg
      className="land"
      viewBox="0 0 740 310"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="fade">
          <stop stopColor="#daf0ea" />
          <stop offset="1" stopColor="#daf0ea" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#a3dbdf" />
          <stop offset=".66" stopColor="#ffefc3" />
        </linearGradient>
        <g id="pine">
          <path fill="#216558" d="M0 0Q-16 -18 0 -48Q16 -18 0 0" />
          <path stroke="#153f35" d="M0 -26v33" />
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0H740V310H0z" />
      {rain ? (
        <g fill="#ebf3f5">
          <path d="M315 98q8-33 52-32a54 54 0 0197-8q59-4 77 40Z" />
          <path
            fill="#8aa9b8"
            d="M462 111q20-36 61-30a59 59 0 01108 9q43-3 56 21Z"
          />
          {[510, 544, 578, 612, 646].map((x) => (
            <path
              key={x}
              d={"M" + x + " 121l-6 12"}
              stroke="#56849e"
              strokeWidth="4"
              strokeLinecap="round"
            />
          ))}
        </g>
      ) : (
        <>
          <circle cx="505" cy="119" r="87" fill="#ffe899" opacity=".5" />
          <circle cx="505" cy="119" r="68" fill="#ffdc79" />
        </>
      )}
      {!rain &&
        [
          [210, 100, 1],
          [545, 73, 0.82],
          [345, 58, 0.55],
        ].map(([x, y, s]) => (
          <path
            key={x}
            transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
            fill="#fff"
            opacity=".8"
            d="M0 0q6 -15 28 -12q19 -28 50 -6q28 -2 39 18z"
          />
        ))}
      <path fill="#85b8a0" d="M0 165Q180 115 420 166Q620 125 740 146V310H0" />
      <path fill="#589787" d="M0 182Q220 125 510 187Q670 137 740 163V310H0" />
      <path fill="#b9ce78" d="M0 197Q275 149 552 198L740 220V310H0" />
      <g transform="translate(542 144)">
        <path fill="#fff4d6" d="M0 24L20 4H64L82 26V47H0" />
        <path fill="#be6542" d="M-5 26L17 1H66L87 26H42L17 6L0 26" />
        <path fill="#864332" d="M5 28H29V47H5" />
        <path stroke="#fdddb5" d="M5 28L29 47M5 47L29 28" />
        <path fill="#43675a" d="M48 31h10v9H48zm16 0h10v9H64z" />
      </g>
      {[466, 487, 504, 640, 657, 684, 704, 719].map((x, i) => (
        <use
          href="#pine"
          key={x}
          transform={
            "translate(" + x + " 190) scale(" + (0.63 + (i % 3) * 0.26) + ")"
          }
        />
      ))}
      <path fill="#80aa50" d="M200 274Q500 160 740 194V310H200" />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="#adc960"
          strokeWidth="6"
          d={
            "M" +
            (438 + i * 23) +
            " 200 Q" +
            (350 + i * 34) +
            " 215 " +
            (156 + i * 55) +
            " 310"
          }
        />
      ))}
      <path fill="#3e855f" d="M0 214Q247 151 620 310H0" />
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="#69a254"
          strokeWidth="8"
          d={
            "M0 " +
            (205 + i * 7) +
            " Q220 " +
            (158 + i * 13) +
            " " +
            (580 - i * 45) +
            " 310"
          }
        />
      ))}
      <path fill="#226650" d="M285 310Q526 219 740 225V310" />
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="#438358"
          strokeWidth="8"
          d={
            "M" +
            (345 + i * 78) +
            " 320Q" +
            (520 + i * 33) +
            " 252 740 " +
            (232 + i * 9)
          }
        />
      ))}
      <path fill="url(#fade)" d="M0 0H370V310H0z" />
    </svg>
  );
}
export function Weather({ code }: { code: number }) {
  const rain = code >= 50,
    cloud = code > 0;
  return (
    <svg width="46" height="42" viewBox="0 0 48 44" aria-hidden>
      {code < 3 && (
        <g
          transform={cloud ? "translate(17 17) scale(.8)" : "translate(24 22)"}
        >
          <circle fill="#fbb52c" r="11" />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              stroke="#fbb52c"
              strokeWidth="3"
              strokeLinecap="round"
              transform={"rotate(" + 45 * i + ")"}
              d="M0 -15v-4"
            />
          ))}
        </g>
      )}
      {cloud && (
        <path
          fill={rain ? "#7995ac" : "#adc7d7"}
          d="M13 32a8 8 0 0 1 0-16a12 12 0 0 1 23 2a7 7 0 0 1 0 14z"
        />
      )}
      {rain && (
        <path
          stroke="#398dc1"
          strokeWidth="3"
          strokeLinecap="round"
          d="M15 36l-2 4m11-4l-2 5m11-5l-2 4"
        />
      )}
      {code >= 95 && (
        <path fill="#ffd04b" d="M23 19l-6 9h6l-4 9 13-13h-7l4-5" />
      )}
    </svg>
  );
}
