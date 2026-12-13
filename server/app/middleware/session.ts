/**
 * The web app's pages need a session: without one, go to sign-in (a join link is kept and
 * opened after). Sign-in itself sends a signed-in person on to the app.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return;
  // Asked once per visit; signing out clears it.
  const known = useState<boolean | null>('signed-in', () => null);
  if (known.value === null) {
    const { data } = await authClient.getSession();
    known.value = !!data?.user;
  }
  const signedIn = known.value;
  if (to.path === '/app/sign-in')
    return signedIn ? navigateTo('/app', { replace: true }) : undefined;
  if (signedIn) return;
  if (to.path.startsWith('/app/connect/'))
    sessionStorage.setItem('connect:pending', String(to.params.code ?? ''));
  return navigateTo('/app/sign-in', { replace: true });
});
