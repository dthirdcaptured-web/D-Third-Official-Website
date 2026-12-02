import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "../../lib/portal-auth.js";
import Dashboard from "./dashboard.jsx";

export default async function PortalPage() {
  const current = await session(await headers());
  if (current?.phase !== "owner") redirect("/portal/login");
  return <Dashboard expires={current.expires} />;
}
