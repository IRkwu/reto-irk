export function isMissing(error) {
  return error?.status === 404 || error?.status === 422;
}
