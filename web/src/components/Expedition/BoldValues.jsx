export default function BoldValues({ template, values }) {
  return template
    .split(/\{(\w+)\}/)
    .map((part, index) => (index % 2 ? <b key={index}>{values[part]}</b> : part));
}
