"use client"

import type React from "react"

import { useState } from "react"
import { addContact, addContactsBatch } from "@/hooks/use-contacts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Upload, UserPlus } from "lucide-react"

interface AddContactsFormProps {
  campaignId: string
}

export function AddContactsForm({ campaignId }: AddContactsFormProps) {
  const [phone, setPhone] = useState("")
  const [firstName, setFirstName] = useState("")
  const [bulkData, setBulkData] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      await addContact(campaignId, { phone, firstName: firstName || undefined })
      toast({
        title: "Contact added",
        description: "The contact has been added successfully.",
      })
      setPhone("")
      setFirstName("")
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add contact. Please check the phone number.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      // Parse CSV format: phone,firstName
      const lines = bulkData.trim().split("\n")
      const contacts = lines
        .map((line) => {
          const [phone, firstName] = line.split(",").map((s) => s.trim())
          return { phone, firstName: firstName || undefined }
        })
        .filter((c) => c.phone)

      const result = await addContactsBatch(campaignId, contacts)
      toast({
        title: "Bulk upload complete",
        description: `Added ${result.successCount} contacts. ${result.failedCount} failed.`,
      })
      setBulkData("")
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to upload contacts. Please check your format.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="p-6">
      <Tabs defaultValue="single" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="single" className="flex items-center gap-2">
            <UserPlus className="w-4 h-4" />
            Single
          </TabsTrigger>
          <TabsTrigger value="bulk" className="flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Bulk Upload
          </TabsTrigger>
        </TabsList>

        <TabsContent value="single">
          <form onSubmit={handleSingleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-foreground">
                Phone Number
              </Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555-123-4567"
                required
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="firstName" className="text-foreground">
                First Name (optional)
              </Label>
              <Input
                id="firstName"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="John"
                className="bg-background border-border text-foreground"
              />
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Contact
                </>
              )}
            </Button>
          </form>
        </TabsContent>

        <TabsContent value="bulk">
          <form onSubmit={handleBulkSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bulk" className="text-foreground">
                Contacts (CSV format)
              </Label>
              <textarea
                id="bulk"
                value={bulkData}
                onChange={(e) => setBulkData(e.target.value)}
                placeholder="+1 555-123-4567, John&#10;+1 555-987-6543, Jane&#10;+1 555-456-7890, Bob"
                required
                rows={8}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 resize-none font-mono"
              />
              <p className="text-xs text-muted-foreground">Format: phone, firstName (one per line)</p>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Contacts
                </>
              )}
            </Button>
          </form>
        </TabsContent>
      </Tabs>
    </Card>
  )
}
