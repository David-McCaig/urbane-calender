import { vercelAdapter } from "@flags-sdk/vercel";
import { flag } from "flags/next";

export const priorityLists = flag<boolean>({
  key: "priority-lists",
  description: "Enable mechanic Priority Lists",
  adapter: vercelAdapter(),
  defaultValue: process.env.VERCEL_ENV !== "production",
  options: [
    { value: false, label: "Disabled" },
    { value: true, label: "Enabled" },
  ],
});
