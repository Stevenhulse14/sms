import { CampaignList } from "@/components/campaign-list"
import { Button } from "@/components/ui/button"
import { MessageSquare, Plus } from "lucide-react"
import Link from "next/link"

export default function Home() {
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
                <h1 className="text-xl font-bold text-foreground">SMS Campaign Manager</h1>
                <p className="text-xs text-muted-foreground">Manage your marketing campaigns</p>
              </div>
            </div>
            <Button asChild>
              <Link href="/campaigns/new" className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                New Campaign
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">Your Campaigns</h2>
          <p className="text-muted-foreground">Create and manage SMS marketing campaigns</p>
        </div>

        <CampaignList />
      </main>
    </div>
  )
}
