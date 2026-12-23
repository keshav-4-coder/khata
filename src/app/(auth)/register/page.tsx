import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Field } from "@/components/field";

export const metadata: Metadata = { title: "Open your khata" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Open your khata</h1>
      <AuthForm url="/api/auth/register" submit="Open khata">
        <Field label="Shop name" name="shopName" required maxLength={80} hint="Customers see this in reminders." />
        <Field label="Your name" name="name" autoComplete="name" required maxLength={80} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters." />
      </AuthForm>
      <p className="mt-6">Already have one? <Link href="/login" className="btn-text">Sign in</Link></p>
    </>
  );
}
