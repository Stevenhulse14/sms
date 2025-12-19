"use client"

import { use } from "react"
import { useCampaign } from "@/hooks/use-campaigns"
import { CampaignStats } from "@/components/campaign-stats"
import { AddContactsForm } from "@/components/add-contacts-form"
import { ContactsList } from "@/components/contacts-list"
import { DeliveriesList } from "@/components/deliveries-list"
import { Button } from "@/components/ui/button"
import { ArrowLeft, MessageSquare, Send } from "lucide-react"
import Link from "next/link"
import { sendCampaign } from "@/hooks/use-campaigns"
import { useToast } from "@/hooks/use-toast"
import { useState, useEffect, useRef } from "react"

export default function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const { data: campaign, isLoading } = useCampaign(id)
  const { toast } = useToast()
  const [isSending, setIsSending] = useState(false)
  const sendKeyRef = useRef<string | null>(null)

  // Pre-generate idempotency key when campaign loads to prevent race conditions
  useEffect(() => {
    if (campaign?.id && !sendKeyRef.current) {
      // Generate key once when campaign loads
      const key = `${campaign.id}-${Date.now()}-${Math.random().toString(36).substring(7)}`
      sendKeyRef.current = key
      // Store in sessionStorage for persistence
      sessionStorage.setItem(`idempotency-key-${campaign.id}`, key)
      sessionStorage.setItem(`idempotency-timestamp-${campaign.id}`, Date.now().toString())
    }
  }, [campaign?.id])

  const handleSend = async () => {
    if (!campaign || isSending) return // Prevent multiple simultaneous sends

    setIsSending(true)
    try {
      // Use the pre-generated key to ensure consistency across rapid clicks
      const key = sendKeyRef.current || undefined
      const result = await sendCampaign(campaign.id, key)
      
      // Check if this was an idempotent (cached) response
      if (result.idempotent) {
        toast({
          title: "Campaign already sent",
          description: "This campaign was already sent with the same idempotency key. Showing cached result.",
        })
      } else {
        toast({
          title: "Campaign sent",
          description: "Your SMS campaign has been sent to all contacts.",
        })
        // Clear the key after successful send (allow new sends after 30 seconds)
        setTimeout(() => {
          sendKeyRef.current = null
          sessionStorage.removeItem(`idempotency-key-${campaign.id}`)
          sessionStorage.removeItem(`idempotency-timestamp-${campaign.id}`)
        }, 30000)
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send campaign. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSending(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-muted rounded w-1/4" />
            <div className="h-32 bg-muted rounded" />
          </div>
        </div>
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Campaign not found</p>
          <Button asChild>
            <Link href="/">Go Home</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">{campaign.name}</h1>
                <p className="text-xs text-muted-foreground">Campaign details</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" asChild>
                <Link href="/" className="flex items-center gap-2">
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </Link>
              </Button>
              <Button onClick={handleSend} disabled={isSending}>
                <Send className="w-4 h-4 mr-2" />
                {isSending ? "Sending..." : "Send Campaign"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="text-lg font-semibold text-foreground mb-2">Message Template</h3>
          <p className="text-muted-foreground font-mono text-sm bg-background p-4 rounded border border-border">
            {campaign.messageTemplate}
          </p>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4">Campaign Statistics</h3>
          <CampaignStats campaignId={id} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">Add Contacts</h3>
            <AddContactsForm campaignId={id} />
          </div>

          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">Contacts</h3>
            <ContactsList campaignId={id} />
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4">Delivery Status</h3>
          <DeliveriesList campaignId={id} />
        </div>
      </main>
    </div>
  )
}
