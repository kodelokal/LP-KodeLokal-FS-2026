"use client";

import * as React from "react";
import NextLink from "next/link";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { astryxIdMessages } from "@/lib/astryx-id";
import { themes, defaultThemeSlug } from "@/astryx-themes";

// next-themes stays the single source of the colour mode (class="dark" on
// <html>, its no-flash script, localStorage). Astryx Theme follows it.
function AstryxTheme({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mode = resolvedTheme === "dark" ? "dark" : resolvedTheme === "light" ? "light" : "system";
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      <InternationalizationProvider locale="id-ID" messages={{ "id-ID": astryxIdMessages }}>
        <LinkProvider component={NextLink}>{children}</LinkProvider>
      </InternationalizationProvider>
    </Theme>
  );
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
    >
      <AstryxTheme>{children}</AstryxTheme>
    </NextThemesProvider>
  );
}
