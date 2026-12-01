import React from "react";
import { Button as Control } from "@/components/ui/button";
interface Props { children: React.ReactNode; type: "Outline" | "Normal" | "Danger" | "DangerOutline" | "Warning"; submit?: boolean; onClick?: (event: any) => void; className?: string; disabled?: boolean; }
export default function Button({ children, type, submit, ...props }: Props) {
  const variant = type === "Danger" ? "destructive" : type === "Outline" || type === "DangerOutline" ? "outline" : "default";
  return <Control type={submit ? "submit" : "button"} variant={variant} {...props}>{children}</Control>;
}
