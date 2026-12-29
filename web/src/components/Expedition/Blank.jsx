export default function Blank({ className = "", heading = "h2", art, title, text, children }) {
  const Heading = heading;

  return (
    <div className={`blank ${className}`.trim()}>
      {art}
      <div className="blankText">
        <Heading>{title}</Heading>
        <p>{text}</p>
        <div className="blankActions">{children}</div>
      </div>
    </div>
  );
}
