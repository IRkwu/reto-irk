const PATHS = {
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  eyeOff: "M4 4l16 16M9.9 5.8A9 9 0 0 1 12 5.5c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6.300 7.500A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9M9.900 9.900a3 3 0 0 0 4.200 4.200",
  copy: "M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2",
  lifeUp: "M20.7 11.5C24 5.5 16.5.6 12 6 6.6-.3-1.7 7.2 4.2 13.7L12 21l1.8-1.7M18.5 14v7m-3.5-3.5h7",
  lifeDown: "M20.7 11.5C24 5.5 16.5.6 12 6 6.6-.3-1.7 7.2 4.2 13.7L12 21l1.8-1.7M15 17.5h7",
  obs: "M3 4h18v13H3zM7 21h10M12 17v4M9 8l6 3-6 3z",
  dice: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM7 7h.5v.5H7zM16.5 7h.5v.5h-.5ZM12 12h.5v.5H12zM7 17h.5v.5H7zM16.5 17h.5v.5h-.5Z",
  history: "M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2",
  replay: "M21 11a9 9 0 1 0-2 7M21 5v6h-6M10 9l5 3-5 3z",
  reset: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
  pin: "M12 22S4.5 14 4.5 9A7.5 7.5 0 0 1 19.5 9C19.5 14 12 22 12 22ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  back: "M20 12H4m7-7-7 7 7 7",
  down: "M5 9l7 7 7-7",
  challenges: "M6 3h12v5a6 6 0 0 1-12 0zM6 5H2q0 6 5 6m11-6h4q0 6-5 6m-5 3v6m-5 1h10",
  players: "M14 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M8 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 1 0 0 7M16 3q6 3 0 7m2 4q4 1 4 6",
  dinos: "M5 16q7-11 14 0c3 8-5 3-7 3s-10 5-7-3ZM4 7a1.6 2 0 1 0 0 4 1.6 2 0 1 0 0-4ZM20 7a1.6 2 0 1 0 0 4 1.6 2 0 1 0 0-4ZM9 2a1.6 2.5 0 1 0 0 5 1.6 2.5 0 1 0 0-5ZM15 2a1.6 2.5 0 1 0 0 5 1.6 2.5 0 1 0 0-5Z",
  maps: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15",
  edit: "M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4",
  plus: "M5 12h14M12 5v14",
  go: "M4 12h16m-7-7 7 7-7 7",
  close: "M5 5l14 14M5 19 19 5",
  heart: "M12 21 3 12C-3 3 8 0 12 7c4-7 15-4 9 5z",
  search: "M16 16l5 5M10 3a7 7 0 1 0 .01 0Z",
  check: "M4 12l5 5L20 6",
  flag: "M5 21V4M5 4h13l-3 4.500L18 13H5",
  newTab: "M14 5h5v5M19 5l-8 8M18 14v5H5V6h5",
  minus: "M5 12h14",
  circle: "M12 5a7 7 0 1 0 .01 0Z",
  title: "M4 6V4h16v2M12 4v16M9 20h6",
  pending: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  sound: "M4 9v6h4l6 5V4L8 9zM17.500 8.500a5 5 0 0 1 0 7",
  play: "M7 4l13 8-13 8z",
  bell: "M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20.500h4",
  fullscreen: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  logout: "M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M15 8l4 4-4 4M19 12H9",
  settings: "M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0",
};

export default function ExpeditionIcon({ name, size = 18, filled = false }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
