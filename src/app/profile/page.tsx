"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/use-toast";

export default function ProfilePage() {
  const { user, updateProfile, loading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [template, setTemplate] = useState("Modern Academic");
  const [theme, setTheme] = useState("Modern");

  useEffect(() => {
    if (!loading && !user) router.push("/login");
    if (user) {
      setName(user.name);
      setInstitution(user.institution ?? "");
      setDifficulty(user.preferredDifficulty);
      setTemplate(user.defaultPdfTemplate);
      setTheme(user.theme);
    }
  }, [user, loading, router]);

  if (!user) return null;

  async function handleSave() {
    try {
      await updateProfile({
        name,
        institution,
        preferredDifficulty: difficulty,
        defaultPdfTemplate: template,
        theme,
      });
      toast({ title: "Profile updated" });
    } catch {
      toast({ title: "Could not save profile", description: "Please try again.", variant: "destructive" });
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-paper">
        <div className="mx-auto max-w-2xl px-6 py-12">
          <h1 className="mb-8 font-display text-3xl font-semibold tracking-tight">Profile</h1>
          <Card>
            <CardHeader>
              <CardTitle>Account settings</CardTitle>
              <CardDescription>These defaults are applied every time you generate a new quiz.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={user.email} disabled />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Institution</Label>
                <Input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="e.g. Lincoln Middle School" />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Preferred difficulty</Label>
                  <Select value={difficulty} onValueChange={setDifficulty}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Easy", "Medium", "Hard", "Expert", "Olympiad"].map((d) => (
                        <SelectItem key={d} value={d}>{d}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Default PDF template</Label>
                  <Select value={template} onValueChange={setTemplate}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Minimal", "Modern Academic", "Colorful Worksheet", "School Examination", "Premium Workbook"].map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Theme</Label>
                  <Select value={theme} onValueChange={setTheme}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Classic", "Modern", "Minimal", "Colorful", "Dark"].map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button variant="primary" onClick={handleSave}>
                <Save className="h-4 w-4" /> Save changes
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
