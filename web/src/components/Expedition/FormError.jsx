export default function FormError({ children }) {
  return children ? (
    <p className="formError" role="alert">
      {children}
    </p>
  ) : null;
}
