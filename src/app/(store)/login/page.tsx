import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Log in or create account" };

export default function LoginPage() {
  return <Suspense><AuthForm /></Suspense>;
}
