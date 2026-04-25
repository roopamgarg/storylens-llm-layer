export class ExtractionError extends Error {
  constructor(
    message: string,
    public readonly code: "EXTRACTION_FAILED" | "PROVIDER_ERROR",
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "ExtractionError";
  }
}
