// Technology: Next.js App Router Not-Found Redirect
import { redirect } from "next/navigation";

// Next.js App Router page entry component that renders NotFound.
export default function NotFoundRoute() {
  redirect("/");
}
