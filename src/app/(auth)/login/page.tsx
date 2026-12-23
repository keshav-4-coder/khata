import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Field } from "@/components/field";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Sign in</h1>
      <AuthForm url="/api/auth/login" submit="Sign in">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      </AuthForm>
      <p className="mt-6">New here? <Link href="/register" className="btn-text">Open your khata</Link></p>
    </>
  );
}
