export class ApiError extends Error {
  constructor(status, detail) {
    super(typeof detail === "string" ? detail : JSON.stringify(detail));
    this.status = status;
    this.detail = detail;
  }
}

export function toErrorResponse(error) {
  if (error instanceof ApiError) {
    return Response.json({ detail: error.detail }, { status: error.status });
  }
  console.error(error);
  return Response.json({ detail: "Error interno de la API" }, { status: 500 });
}
