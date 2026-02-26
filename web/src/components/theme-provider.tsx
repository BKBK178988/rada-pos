"use client"

import { useEffect, useState, useLayoutEffect } from "react"
import { useSettingsStore } from "@/store/settings-store"

// Color schemes for different primary colors
const colorSchemes: Record<string, { primary: string; hover: string; light: string }> = {
  blue: { primary: "#3b82f6", hover: "#2563eb", light: "#eff6ff" },
  green: { primary: "#22c55e", hover: "#16a34a", light: "#f0fdf4" },
  purple: { primary: "#a855f7", hover: "#9333ea", light: "#faf5ff" },
  orange: { primary: "#f97316", hover: "#ea580c", light: "#fff7ed" },
  red: { primary: "#ef4444", hover: "#dc2626", light: "#fef2f2" },
  pink: { primary: "#ec4899", hover: "#db2777", light: "#fdf2f8" },
}

// Use useLayoutEffect on client, useEffect on server
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { themeSettings } = useSettingsStore()
  const [mounted, setMounted] = useState(false)

  // Use layout effect to avoid flicker
  useIsomorphicLayoutEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const root = document.documentElement
    const { mode, primaryColor } = themeSettings

    console.log("ThemeProvider: Applying theme", { mode, primaryColor })

    // Apply dark/light mode
    if (mode === "dark") {
      root.classList.add("dark")
    } else if (mode === "light") {
      root.classList.remove("dark")
    } else if (mode === "system") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
      if (prefersDark) {
        root.classList.add("dark")
      } else {
        root.classList.remove("dark")
      }
    }

    // Apply primary color
    const colors = colorSchemes[primaryColor] || colorSchemes.blue
    console.log("ThemeProvider: Applying colors", colors)
    root.style.setProperty("--color-primary", colors.primary)
    root.style.setProperty("--color-primary-hover", colors.hover)
    root.style.setProperty("--color-primary-light", colors.light)

  }, [themeSettings, mounted])

  // Listen for system theme changes
  useEffect(() => {
    if (!mounted || themeSettings.mode !== "system") return

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        document.documentElement.classList.add("dark")
      } else {
        document.documentElement.classList.remove("dark")
      }
    }

    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [themeSettings.mode, mounted])

  return <>{children}</>
}
