export default function ThemeSwatch({ theme }) {
  return (
    <i className="swatch" data-theme={theme} aria-hidden="true">
      <i />
      <i />
      <i />
    </i>
  );
}
