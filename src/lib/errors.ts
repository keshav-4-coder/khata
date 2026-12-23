/** An error whose message is safe and useful to show to the shopkeeper. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
  }
}
export const notFound = (what: string) => new AppError(`${what} was not found.`, 404);
