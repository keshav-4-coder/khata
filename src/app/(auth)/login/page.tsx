import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Field } from "@/components/field";
import { demoEnabled } from "@/server/demo";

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
      {demoEnabled() && (
        <div className="mt-6 border-t border-rule pt-6">
          <p className="mb-3 text-muted">Just looking? Get a sample shop with customers, stock and sales. It is yours alone and is deleted after a day.</p>
          <AuthForm url="/api/auth/demo" submit="Try the demo shop" look="btn-line">{null}</AuthForm>
        </div>
      )}
    </>
  );
}
