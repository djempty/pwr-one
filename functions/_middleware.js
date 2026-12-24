// Send www.pwr.one to the apex so search engines see one canonical host.
export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname === 'www.pwr.one') {
    url.hostname = 'pwr.one';
    return Response.redirect(url.toString(), 301);
  }
  const retired = '/picker-8e08e29746cd570ed53f3bc0';
  if (url.pathname === retired || url.pathname.startsWith(retired + '/')) {
    return new Response(null, {
      status: 410,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  return next();
}
