"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      {children}
      <Toaster
        position="bottom-right"
        offset={20}
        gap={10}
        toastOptions={{
          classNames: {
            toast:
              "!rounded-xl !border !border-line !bg-surface !text-ink !shadow-lift !font-sans",
            description: "!text-muted",
            actionButton: "!bg-ink !text-paper",
            cancelButton: "!bg-surface-2 !text-ink-soft",
          },
        }}
      />
    </ThemeProvider>
  );
}
