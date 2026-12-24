const LOGOS = {
  ark_survival_evolved: "/assets/icons/evolved.webp",
  ark_survival_ascended: "/assets/icons/ascended.webp",
};

export default function GameLogo({ game }) {
  return <img className="gameLogo" src={LOGOS[game]} alt="" />;
}
