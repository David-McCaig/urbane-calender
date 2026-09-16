import { vercelAdapter } from "@flags-sdk/vercel";
import { flag } from "flags/next";

export const priorityLists = flag<boolean>({
  key: "priority-lists",
  description: "Enable mechanic Priority Lists",
  adapter: vercelAdapter(),
  defaultValue:
    process.env.VERCEL_ENV === "development" ||
    process.env.VERCEL_ENV === "preview" ||
    (!process.env.VERCEL_ENV && process.env.NODE_ENV === "development"),
  options: [
    { value: false, label: "Disabled" },
    { value: true, label: "Enabled" },
  ],
});
