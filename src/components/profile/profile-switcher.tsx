"use client";

import { setActiveProfileAction, deleteProfileAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PROFILE_TYPE_LABELS } from "@/lib/constants";
import { Check, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface ProfileSwitcherProps {
  profiles: {
    id: string;
    name: string;
    profileType: string;
    isActive: boolean;
    location: string;
  }[];
  selectedId?: string;
}

export function ProfileSwitcher({ profiles, selectedId }: ProfileSwitcherProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function handleActivate(id: string) {
    setLoading(id);
    await setActiveProfileAction(id);
    router.refresh();
    setLoading(null);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this profile?")) return;
    setLoading(id);
    await deleteProfileAction(id);
    router.refresh();
    setLoading(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {profiles.map((p) => {
          const isSelected = p.id === selectedId;
          const isActive = p.isActive;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => router.push(`/profile?id=${p.id}`)}
              className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                isSelected
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-medium">{p.name || PROFILE_TYPE_LABELS[p.profileType]}</span>
                {isActive && (
                  <Badge variant="success" className="text-[10px]">
                    Active
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {PROFILE_TYPE_LABELS[p.profileType]}
                {p.location ? ` · ${p.location}` : ""}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {profiles
          .filter((p) => !p.isActive)
          .map((p) => (
            <Button
              key={`activate-${p.id}`}
              variant="outline"
              size="sm"
              disabled={loading === p.id}
              onClick={() => handleActivate(p.id)}
            >
              <Check className="h-3 w-3 mr-1" />
              Set {p.name || "profile"} active
            </Button>
          ))}
        <CreateProfileButton />
        {selectedId && profiles.length > 1 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-red-400"
            disabled={loading === selectedId}
            onClick={() => handleDelete(selectedId)}
          >
            <Trash2 className="h-3 w-3 mr-1" />
            Delete
          </Button>
        )}
      </div>
    </div>
  );
}

function CreateProfileButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3 w-3 mr-1" />
        New profile
      </Button>
    );
  }

  return (
    <form
      action={async (formData) => {
        const { createProfileAction } = await import("@/app/actions");
        const result = await createProfileAction(formData);
        if (result?.profileId) {
          router.push(`/profile?id=${result.profileId}`);
          router.refresh();
        }
        setOpen(false);
      }}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="location" value="United States" />
      <select
        name="profileType"
        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
        defaultValue="PERSONAL"
      >
        {Object.entries(PROFILE_TYPE_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <input
        name="name"
        placeholder="Profile name"
        className="h-8 rounded-md border border-input bg-background px-2 text-xs w-32"
      />
      <Button type="submit" size="sm">
        Create
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </form>
  );
}
