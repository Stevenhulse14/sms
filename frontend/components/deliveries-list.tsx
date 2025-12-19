"use client";

import { useDeliveries } from "@/hooks/use-deliveries";
import { Card } from "@/components/ui/card";
import { CheckCircle2, XCircle, MessageSquare } from "lucide-react";
import type { Delivery } from "@/lib/api/types";

interface DeliveriesListProps {
  campaignId: string;
}

export function DeliveriesList({ campaignId }: DeliveriesListProps) {
  const { data: deliveries, isLoading } = useDeliveries(campaignId);

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-start gap-3 animate-pulse">
              <div className="w-10 h-10 bg-muted rounded-full" />
              <div className="flex-1">
                <div className="h-4 bg-muted rounded w-1/3 mb-2" />
                <div className="h-3 bg-muted rounded w-full mb-1" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  // Handle paginated response format
  const deliveriesList: Delivery[] = Array.isArray(deliveries)
    ? deliveries
    : [];

  if (!deliveriesList || deliveriesList.length === 0) {
    return (
      <Card className="p-12 text-center">
        <MessageSquare className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
        <p className="text-muted-foreground">No messages sent yet</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="space-y-3">
        {deliveriesList.map((delivery) => (
          <div
            key={delivery.id}
            className="flex items-start gap-3 p-4 rounded-lg bg-accent/50 border border-border"
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                delivery.status === "SENT"
                  ? "bg-chart-2/20"
                  : "bg-destructive/20"
              }`}
            >
              {delivery.status === "SENT" ? (
                <CheckCircle2 className="w-5 h-5 text-chart-2" />
              ) : (
                <XCircle className="w-5 h-5 text-destructive" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-foreground">
                  {delivery.contact?.firstName || "Anonymous"}
                </p>
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    delivery.status === "SENT"
                      ? "bg-chart-2/20 text-chart-2"
                      : "bg-destructive/20 text-destructive"
                  }`}
                >
                  {delivery.status}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-1">
                {delivery.contact?.phoneE164}
              </p>
              <p className="text-sm text-foreground bg-background/50 p-2 rounded border border-border">
                {delivery.renderedMessage}
              </p>
              {delivery.encoding && delivery.segmentCount && (
                <p className="text-xs text-muted-foreground mt-2">
                  {delivery.encoding} • {delivery.segmentCount} segment
                  {delivery.segmentCount !== 1 ? "s" : ""}
                  {delivery.charactersUsed &&
                    ` • ${delivery.charactersUsed} chars`}
                </p>
              )}
              {delivery.errorMessage && (
                <p className="text-xs text-destructive mt-2">
                  Error: {delivery.errorMessage}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
