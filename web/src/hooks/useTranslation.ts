"use client"

import { useSettingsStore } from "@/store/settings-store"
import { translations, type Language, type TranslationKeys } from "@/lib/i18n"

// Hook for using translations
export function useTranslation() {
  const { language } = useSettingsStore()
  const lang = (language as Language) || 'th'
  
  const t = translations[lang] || translations.th
  
  // Function to get translation by key path (e.g., "pos.cart")
  const translate = (key: string): string => {
    const keys = key.split('.')
    let result: unknown = t
    
    for (const k of keys) {
      if (result && typeof result === 'object' && k in result) {
        result = (result as Record<string, unknown>)[k]
      } else {
        return key // Return key if not found
      }
    }
    
    return typeof result === 'string' ? result : key
  }
  
  return {
    t, // Full translation object
    translate, // Function for key path translation
    lang, // Current language
  }
}

// Export translations for direct access
export { translations }
export type { Language, TranslationKeys }
