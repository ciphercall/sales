import WaveLoader from "@/components/ui/WaveLoader";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Card from "@/components/ui/Card";
import BackButton from "@/components/ui/BackButton";
import SuspenseIssueService from "@/services/SuspenseIssueService";
import useIssueLookups from "./useIssueLookups";
import IssueFormFields from "./components/IssueFormFields";
import {
  emptyIssue,
  errorMessage,
  issueToForm,
  issueSavePayload,
  validateIssue,
} from "./issueHelpers";

const service = new SuspenseIssueService();
export default function SuspenseIssueForm() {
  const { id } = useParams(),
    navigate = useNavigate();
  const [form, setForm] = useState(emptyIssue),
    [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(Boolean(id)),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const originalRecord = useRef(null),
    loadedId = useRef(null),
    savingRef = useRef(false);
  const lookups = useIssueLookups(service, "form", form.company_id);
  useEffect(() => {
    if (!id) console.log("Create Suspense Issue form:", { ...form });
  }, [form, id]);
  useEffect(() => {
    let active = true;
    loadedId.current = null;
    originalRecord.current = null;
    setError("");
    setForm(emptyIssue());
    setRecord(null);
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    service
      .getOne(id)
      .then((issue) => {
        if (!active) return;
        if (!issue) throw new Error("Suspense issue not found.");
        originalRecord.current = issue;
        loadedId.current = id;
        setRecord(issue);
        setForm(issueToForm(issue));
      })
      .catch((err) => {
        if (active)
          setError(errorMessage(err, "Failed to load suspense issue."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);
  const submit = async (event) => {
    event.preventDefault();
    if (savingRef.current || loading) return;
    const invalid = validateIssue(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    if (id && loadedId.current !== id) {
      setError("Load the issue before updating.");
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const payload = issueSavePayload(form);
      const response = id
        ? await service.update(id, payload)
        : await service.create(payload);
      if (response?.success === false)
        throw new Error(response.message || "Save failed.");
      toast.success(id ? "Suspense issue updated." : "Suspense issue created.");
      navigate("/suspense-issues");
    } catch (err) {
      setError(errorMessage(err, "Failed to save suspense issue."));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  const reset = () => {
    setError("");
    setRecord(originalRecord.current);
    setForm(
      id && originalRecord.current
        ? issueToForm(originalRecord.current)
        : emptyIssue(),
    );
  };
  return (
    <div>
      <div className="my-4 flex items-center justify-between gap-4">
        <h4>{id ? "Edit Suspense Issue" : "Create Suspense Issue"}</h4>
        <BackButton to="/suspense-issues" />
      </div>
      {error && (
        <div
          role="alert"
          className="my-3 rounded border border-danger-500 p-3 text-danger-500"
        >
          {error}
        </div>
      )}
      {loading ? (
        <div className="flex justify-center p-4">
          <WaveLoader label="Loading suspense issue" />
        </div>
      ) : (
        <form onSubmit={submit}>
          <Card
            title="Suspense Issue"
            className="rounded-xl border border-primary-500"
          >
            <IssueFormFields
              service={service}
              form={form}
              setForm={setForm}
              lookups={lookups}
              record={record}
              disabled={saving || (Boolean(id) && loadedId.current !== id)}
            />
          </Card>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={reset}
              disabled={saving}
              className="btn btn-sm bg-purple-600 text-white"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={saving || (Boolean(id) && loadedId.current !== id)}
              className="btn btn-sm bg-primary-500 text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : id ? "Update" : "Submit"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
