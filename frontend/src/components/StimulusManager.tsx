import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "../api/client.ts";
import type { Stimulus, StimulusWithContent } from "../api/types.ts";
import { Panel, PanelHead } from "./system.tsx";
import { Button } from "./ui/button.tsx";
import { RowSkeleton } from "./ui/skeleton.tsx";
import { Modal, useConfirm } from "./ui/modal.tsx";
import { notify } from "../lib/notifications.ts";
import { StimulusEditor } from "./StimulusEditor.tsx";

interface StimulusManagerProps {
  courseId: string;
  onSelect?: (stimulus: Stimulus) => void;
}

export function StimulusManager({ courseId, onSelect }: StimulusManagerProps) {
  const confirm = useConfirm();
  const [stimuli, setStimuli] = useState<Stimulus[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<StimulusWithContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const list = await api.listStimuliForCourse(courseId);
      setStimuli(list);
    } catch (err) {
      notify("Could not load stimuli", "error", `${err instanceof Error ? err.message : "Failed to load stimuli."} Reload the page to try again.`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [courseId]);

  function openCreate() {
    setEditing(null);
    setShowModal(true);
  }

  async function openEdit(stimulus: Stimulus) {
    setEditId(stimulus.stimulus_id);
    try {
      setSaving(true);
      const full = await api.getStimulus(stimulus.stimulus_id);
      setEditing(full);
      setShowModal(true);
    } catch (err) {
      notify("Could not load stimulus", "error", `${err instanceof Error ? err.message : "Failed to load stimulus."} Reload the page and try again.`);
    } finally {
      setEditId(null);
      setSaving(false);
    }
  }

  async function handleSave(data: { title: string | null; attach_all: boolean; body: any[] }) {
    setSaving(true);
    try {
      if (editing) {
        await api.updateStimulus(editing.stimulus_id, {
          title: data.title,
          attach_all: data.attach_all,
          body: data.body,
        });
        notify("Stimulus updated", "success");
      } else {
        await api.createStimulus({
          course_id: courseId,
          title: data.title,
          attach_all: data.attach_all,
          body: data.body,
        });
        notify("Stimulus created", "success");
      }
      setShowModal(false);
      setEditing(null);
      await load();
    } catch (err) {
      notify("Could not save stimulus", "error", `${err instanceof Error ? err.message : "Failed to save stimulus."} Your edits are still in the form — fix the issue and save again.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(stimulus: Stimulus) {
    const ok = await confirm({
      title: "Delete this stimulus?",
      description: "This stimulus will be removed and unlinked from any questions. This can't be undone.",
      confirmLabel: "Delete stimulus",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.deleteStimulus(stimulus.stimulus_id);
      notify("Stimulus deleted", "success");
      await load();
    } catch (err) {
      notify("Could not delete stimulus", "error", `${err instanceof Error ? err.message : "Failed to delete stimulus."} It is still here — try deleting it again.`);
    }
  }

  return (
    <Panel>
      <PanelHead
        title="Stimuli"
        action={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus /> New stimulus
          </Button>
        }
      />
      <div className="p-4">
        {loading && (
          <div role="status" aria-label="Loading stimuli" className="space-y-2">
            <span className="sr-only">Loading stimuli…</span>
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </div>
        )}
        {!loading && stimuli.length === 0 && (
          <p className="max-w-prose text-sm text-muted-foreground">
            No stimuli yet. Stimuli are shared reference material — a data sheet, diagram, or passage
            you can attach to questions. Use <span className="text-foreground">New stimulus</span> to add one.
          </p>
        )}
        {!loading && stimuli.length > 0 && (
          <div className="answer-reveal space-y-2">
            {stimuli.map((stimulus) => (
              <div
                key={stimulus.stimulus_id}
                aria-current={selectedId === stimulus.stimulus_id ? "true" : undefined}
                className={`flex items-center justify-between rounded-md border px-3 py-2 transition-colors ${
                  selectedId === stimulus.stimulus_id
                    ? "border-primary bg-primary/10"
                    : "border-border"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {stimulus.title || `Stimulus ${stimulus.stimulus_id.slice(0, 8)}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(stimulus.created_at).toLocaleString()}
                    {stimulus.attach_all ? " · Attached to all questions" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {onSelect && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSelectedId(stimulus.stimulus_id);
                        onSelect(stimulus);
                      }}
                    >
                      Select
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    title="Edit stimulus"
                    aria-label="Edit stimulus"
                    loading={editId === stimulus.stimulus_id}
                    disabled={editId !== null && editId !== stimulus.stimulus_id}
                    disabledReason="Wait for the other stimulus to finish opening."
                    onClick={() => openEdit(stimulus)}
                  >
                    <Pencil />
                  </Button>
                  <span className="ml-1 border-l border-border pl-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      title="Delete stimulus"
                      aria-label="Delete stimulus"
                      onClick={() => handleDelete(stimulus)}
                    >
                      <Trash2 />
                    </Button>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <Modal
          open
          onClose={() => {
            setShowModal(false);
            setEditing(null);
          }}
          label={editing ? "Edit stimulus" : "New stimulus"}
          className="max-w-4xl"
          header={editing ? "Edit stimulus" : "New stimulus"}
        >
          <StimulusEditor
            existing={editing}
            onSave={handleSave}
            onCancel={() => {
              setShowModal(false);
              setEditing(null);
            }}
            saving={saving}
          />
        </Modal>
      )}
    </Panel>
  );
}
