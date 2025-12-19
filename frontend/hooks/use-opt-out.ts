"use client"

import { optOutApi } from "@/lib/api/opt-out"
import { useToast } from "@/hooks/use-toast"

export function useOptOut() {
  const { toast } = useToast()

  const optOut = async (phone: string) => {
    try {
      const result = await optOutApi.optOut(phone)
      toast({
        title: "Opted out",
        description: `${result.optedOutCount} contact(s) opted out successfully.`,
      })
      return result
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to opt out. Please try again.",
        variant: "destructive",
      })
      throw error
    }
  }

  const optIn = async (phone: string) => {
    try {
      const result = await optOutApi.optIn(phone)
      toast({
        title: "Opted in",
        description: `${result.optedInCount} contact(s) opted back in successfully.`,
      })
      return result
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to opt in. Please try again.",
        variant: "destructive",
      })
      throw error
    }
  }

  return { optOut, optIn }
}

