import { redirect } from "next/navigation";

// Clerk's <SignIn> component (rendered at /login) has a built-in
// "Forgot password?" link and full reset flow — no separate page needed.
export default function ForgotPasswordRedirect() {
  redirect("/login");
}
