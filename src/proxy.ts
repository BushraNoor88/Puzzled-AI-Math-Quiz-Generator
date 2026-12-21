import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// /generate and /dashboard stay accessible to signed-out visitors (they work
// against localStorage for anonymous users — see src/lib/db/index.ts) so
// people can try the product before creating an account. Only routes that
// need a real identity are gated here.
// /take/<code> (the student quiz page) is public on purpose: students need no account.
const isProtectedRoute = createRouteMatcher(["/profile(.*)", "/admin(.*)", "/results(.*)", "/my-results(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
