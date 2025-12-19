"use client";

import { useContacts } from "@/hooks/use-contacts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Phone, User, Ban } from "lucide-react";
import type { Contact } from "@/lib/api/types";

interface ContactsListProps {
  campaignId: string;
}

export function ContactsList({ campaignId }: ContactsListProps) {
  const { data: contacts, isLoading } = useContacts(campaignId);

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 animate-pulse">
              <div className="w-10 h-10 bg-muted rounded-full" />
              <div className="flex-1">
                <div className="h-4 bg-muted rounded w-1/4 mb-2" />
                <div className="h-3 bg-muted rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  // Handle paginated response format
  const contactsList: Contact[] = Array.isArray(contacts) ? contacts : [];

  if (!contactsList || contactsList.length === 0) {
    return (
      <Card className="p-12 text-center">
        <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
        <p className="text-muted-foreground">No contacts added yet</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="space-y-3">
        {contactsList.map((contact) => (
          <div
            key={contact.id}
            className="flex items-center gap-3 p-3 rounded-lg bg-accent/50 border border-border"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              {contact.isOptedOut ? (
                <Ban className="w-5 h-5 text-destructive" />
              ) : (
                <User className="w-5 h-5 text-primary" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-medium text-foreground">
                  {contact.firstName || "Anonymous"}
                </p>
                {contact.isOptedOut && (
                  <Badge variant="destructive" className="text-xs">
                    Opted Out
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {contact.phoneE164}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
