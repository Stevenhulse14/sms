"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createCampaign } from "@/hooks/use-campaigns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Sparkles } from "lucide-react"

export function CreateCampaignForm() {
  const [name, setName] = useState("")
  const [messageTemplate, setMessageTemplate] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const campaign = await createCampaign({ name, messageTemplate })
      toast({
        title: "Campaign created",
        description: "Your SMS campaign has been created successfully.",
      })
      router.push(`/campaigns/${campaign.id}`)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create campaign. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-foreground">
            Campaign Name
          </Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Black Friday Sale"
            required
            className="bg-background border-border text-foreground"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="message" className="text-foreground">
            Message Template
          </Label>
          <Textarea
            id="message"
            value={messageTemplate}
            onChange={(e) => setMessageTemplate(e.target.value)}
            placeholder="Hi {first_name}, get 50% off today! Shop now at example.com"
            required
            rows={4}
            className="bg-background border-border text-foreground resize-none"
          />
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Use {"{first_name}"} to personalize messages
          </p>
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            "Create Campaign"
          )}
        </Button>
      </form>
    </Card>
  )
}
