export function isUniqueViolation(error: unknown): boolean {
  return (error as any)?.code === '23505';
}
