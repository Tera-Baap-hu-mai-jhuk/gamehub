import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { clearLocalData, getPrefs, setPrefs } from "@/lib/storage";

export default function SettingsDialog({ open, onOpenChange, onChanged }) {
  const [prefs, setLocalPrefs] = useState({ sound: true, motion: true });

  useEffect(() => {
    if (open) setLocalPrefs(getPrefs());
  }, [open]);

  const update = (patch) => {
    const next = setPrefs(patch);
    setLocalPrefs(next);
    onChanged?.(next);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-md border-white/10 bg-[#0F141E] p-0">
        <div className="border-b border-white/[0.07] p-6 pb-4">
          <DialogHeader>
            <DialogTitle className="font-display text-xl tracking-tight">Settings</DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground">
              Saved on this device only. Nothing is synced or uploaded.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-5 p-6 pt-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="pref-sound" className="text-sm font-medium">Sound effects</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">Short generated blips. No audio files.</p>
            </div>
            <Switch id="pref-sound" checked={prefs.sound} onCheckedChange={(v) => update({ sound: v })} />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="pref-motion" className="text-sm font-medium">Motion &amp; animation</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">Turn off for calmer transitions and effects.</p>
            </div>
            <Switch id="pref-motion" checked={prefs.motion} onCheckedChange={(v) => update({ motion: v })} />
          </div>

          <div className="border-t border-white/[0.07] pt-5">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Best scores and recently played games live in this browser. Clearing them cannot be undone.
            </p>
            <Button
              variant="outline"
              className="mt-3 rounded-sm border-white/15 text-[13px]"
              onClick={() => {
                clearLocalData();
                onChanged?.(getPrefs());
                toast("Local data cleared");
                onOpenChange(false);
              }}
            >
              Clear scores &amp; preferences
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}