import { SignUp } from "@clerk/nextjs";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center bg-paper px-6 py-16">
        <SignUp
          routing="path"
          path="/signup"
          signInUrl="/login"
          fallbackRedirectUrl="/generate"
          appearance={{
            elements: {
              rootBox: "w-full max-w-sm",
              card: "rounded-2xl border border-border shadow-sm",
            },
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
