import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "Postman — My Workspace",
  description: "API Client — build and send HTTP requests",
};

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
