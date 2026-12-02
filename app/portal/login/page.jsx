import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "../../../lib/portal-auth.js";
import Login from "./login.jsx";

export default async function LoginPage() {
  const current = await session(await headers());
  if (current?.phase === "owner") redirect("/portal");
  return <Login pending={current?.phase === "pending"} />;
}
