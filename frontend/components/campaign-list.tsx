"use client"

import { useCampaigns } from "@/hooks/use-campaigns"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MessageSquare, Users, Send, Calendar } from "lucide-react"
import Link from "next/link"

export function CampaignList() {
  const { data: campaigns, isLoading, error } = useCampaigns()

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-6 animate-pulse">
            <div className="h-6 bg-muted rounded w-3/4 mb-4" />
            <div className="h-4 bg-muted rounded w-full mb-2" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card className="p-6">
        <p className="text-destructive">Failed to load campaigns. Please try again.</p>
      </Card>
    )
  }

  if (!campaigns || campaigns.length === 0) {
    return (
      <Card className="p-12 text-center">
        <MessageSquare className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-lg font-semibold mb-2 text-foreground">No campaigns yet</h3>
        <p className="text-muted-foreground mb-6">Create your first SMS campaign to get started</p>
        <Button asChild>
          <Link href="/campaigns/new">Create Campaign</Link>
        </Button>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {campaigns.map((campaign) => (
        <Link key={campaign.id} href={`/campaigns/${campaign.id}`}>
          <Card className="p-6 hover:border-primary/50 transition-all hover:shadow-lg hover:shadow-primary/5 cursor-pointer group">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors mb-1">
                  {campaign.name}
                </h3>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(campaign.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-primary" />
              </div>
            </div>

            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{campaign.messageTemplate}</p>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-sm">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="text-foreground font-medium">{campaign._count?.contacts || 0}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm">
                  <Send className="w-4 h-4 text-muted-foreground" />
                  <span className="text-foreground font-medium">{campaign._count?.deliveries || 0}</span>
                </div>
              </div>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  )
}
