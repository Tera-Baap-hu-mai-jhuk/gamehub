import { cn } from "@/lib/utils";

export default function Panel({ children, className, as: Tag = "div" }) {
  return (
    <Tag className={cn("rounded-md border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5", className)}>
      {children}
    </Tag>
  );
}