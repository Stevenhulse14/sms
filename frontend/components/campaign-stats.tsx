"use client";

import { useCampaignStats } from "@/hooks/use-campaigns";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Send, AlertCircle, TrendingUp, FileText } from "lucide-react";

interface CampaignStatsProps {
  campaignId: string;
}

export function CampaignStats({ campaignId }: CampaignStatsProps) {
  const { data: stats, isLoading } = useCampaignStats(campaignId);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="p-6 animate-pulse">
            <div className="h-4 bg-muted rounded w-1/2 mb-2" />
            <div className="h-8 bg-muted rounded w-3/4" />
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const successRateNum = Number.parseFloat(stats.successRate.replace("%", ""));

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-6 border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Total Contacts</p>
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
          </div>
          <p className="text-3xl font-bold text-foreground">
            {stats.totalContacts}
          </p>
        </Card>

        <Card className="p-6 border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Sent</p>
            <div className="w-10 h-10 rounded-lg bg-chart-2/20 flex items-center justify-center">
              <Send className="w-5 h-5 text-chart-2" />
            </div>
          </div>
          <p className="text-3xl font-bold text-foreground">{stats.sent}</p>
        </Card>

        <Card className="p-6 border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Failed</p>
            <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-destructive" />
            </div>
          </div>
          <p className="text-3xl font-bold text-foreground">{stats.failed}</p>
        </Card>

        <Card className="p-6 border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Success Rate</p>
            <div className="w-10 h-10 rounded-lg bg-chart-3/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-chart-3" />
            </div>
          </div>
          <p className="text-3xl font-bold text-foreground">
            {stats.successRate}
            {successRateNum >= 90 && (
              <span className="text-sm text-chart-2 ml-2">Excellent</span>
            )}
          </p>
        </Card>
      </div>

      {stats.totalSegments !== undefined && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <Card className="p-6 border-border">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Total Segments</p>
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
            </div>
            <p className="text-3xl font-bold text-foreground">
              {stats.totalSegments}
            </p>
            {stats.avgSegmentsPerMessage !== undefined && (
              <p className="text-xs text-muted-foreground mt-1">
                Avg: {stats.avgSegmentsPerMessage.toFixed(2)} per message
              </p>
            )}
          </Card>

          {stats.encodingBreakdown && (
            <Card className="p-6 border-border">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Encoding</p>
                <div className="w-10 h-10 rounded-lg bg-chart-1/20 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-chart-1" />
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                <Badge variant="secondary">
                  GSM-7: {stats.encodingBreakdown.gsm7}
                </Badge>
                <Badge variant="secondary">
                  Unicode: {stats.encodingBreakdown.unicode}
                </Badge>
              </div>
            </Card>
          )}

          {stats.avgCharactersPerMessage !== undefined && (
            <Card className="p-6 border-border">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Avg Characters</p>
                <div className="w-10 h-10 rounded-lg bg-chart-2/20 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-chart-2" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground">
                {stats.avgCharactersPerMessage.toFixed(0)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">per message</p>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
