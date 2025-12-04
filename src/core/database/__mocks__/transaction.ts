export async function withTransaction<T>(
  callback: (session: any) => Promise<T>
): Promise<T> {
  const mockSession = {} as any;
  return callback(mockSession);
}
