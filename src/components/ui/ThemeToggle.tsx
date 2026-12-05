"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { IconButton } from "@astryxdesign/core/IconButton";

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Ganti ke Light Mode" : "Ganti ke Dark Mode";

  return (
    <IconButton
      id="theme-toggle-btn"
      label={label}
      tooltip={label}
      variant="secondary"
      icon={isDark ? <Sun className="h-4 w-4 text-brand-amber" /> : <Moon className="h-4 w-4" />}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    />
  );
}
