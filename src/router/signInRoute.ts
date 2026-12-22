export function signInRoute(returnPath: string) {
  return { name: 'sign-in', query: { next: returnPath } }
}
