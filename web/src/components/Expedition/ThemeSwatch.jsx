export default function ThemeSwatch({ theme }) {
  return (
    <i className="swatch" data-swatch={theme} aria-hidden="true">
      <i />
      <i />
      <i />
    </i>
  );
}
