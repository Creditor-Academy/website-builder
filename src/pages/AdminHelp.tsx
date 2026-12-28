import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Mail, RefreshCw, Search } from "lucide-react";
import messagesApi from "@/api/messages";
import formsApi from "@/api/forms";
import {
  DashboardPageShell,
  dashboardFilterPillClass,
  dashboardFilterScrollClass,
  dashboardSearchInputClass,
  dashboardToolbarClass,
} from "@/components/dashboard/DashboardPageShell";
import { DashboardListCard } from "@/components/dashboard/DashboardCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface SupportSubmission {
  id: string;
  name?: string;
  sender_name?: string;
  email?: string;
  sender_email?: string;
  subject?: string;
  form_type?: string;
  message?: string;
  content?: string;
  status?: string;
  is_read?: boolean;
  createdAt?: string;
  created_at?: string;
}

const STATUS_FILTERS = ["all", "pending", "resolved"] as const;

function isSubmissionResolved(item: SupportSubmission): boolean {
  const status = String(item.status || "").toLowerCase();
  return Boolean(item.is_read) || status === "read" || status === "replied" || status === "resolved";
}

export default function AdminHelp() {
  const { toast } = useToast();
  const [submissions, setSubmissions] = useState<SupportSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<(typeof STATUS_FILTERS)[number]>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await messagesApi.getMessages({ limit: 50 });
      const raw = res?.data?.data ?? [];
      setSubmissions(Array.isArray(raw) ? raw : []);
    } catch (error: any) {
      setLoadError(
        error?.response?.data?.message ||
          error?.message ||
          "Could not load support requests. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSubmissions();
  }, [fetchSubmissions]);

  const handleResolve = async (id: string) => {
    try {
      setUpdatingId(id);
      await formsApi.markAsRead(id);
      setSubmissions((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: "read", is_read: true } : item))
      );
      toast({
        title: "Support request resolved",
        description: "The request has been marked as resolved.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Could not update request",
        description:
          error?.response?.data?.message || "Please check your connection and try again.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return submissions.filter((item) => {
      const resolved = isSubmissionResolved(item);
      if (filterStatus === "resolved" && !resolved) return false;
      if (filterStatus === "pending" && resolved) return false;
      if (!q) return true;
      const senderName = item.sender_name || item.name || "";
      const senderEmail = item.sender_email || item.email || "";
      const topic = item.subject || item.form_type || "";
      const body = item.message || item.content || "";
      return (
        senderName.toLowerCase().includes(q) ||
        senderEmail.toLowerCase().includes(q) ||
        topic.toLowerCase().includes(q) ||
        body.toLowerCase().includes(q)
      );
    });
  }, [submissions, filterStatus, searchTerm]);

  return (
    <DashboardPageShell
      title="Help & Support"
      description="Review and resolve incoming user support requests."
      pageLabel="Help & Support"
      basePath="/admin"
    >
      <div className={dashboardToolbarClass}>
        <div className="relative flex-1">
          <label htmlFor="admin-help-search" className="sr-only">
            Search support requests
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            id="admin-help-search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, email, topic, or message..."
            className={dashboardSearchInputClass}
          />
        </div>
        <div className={dashboardFilterScrollClass} role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={dashboardFilterPillClass(filterStatus === status)}
            >
              {status === "all" ? "All" : status === "pending" ? "Pending" : "Resolved"}
            </button>
          ))}
        </div>
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-900"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Failed to load support requests</p>
              <p className="mt-1 text-sm">{loadError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchSubmissions()}
                className="mt-3 gap-1.5 border-rose-300 bg-white text-rose-800 hover:bg-rose-100"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try Again
              </Button>
            </div>
          </div>
        </div>
      ) : loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading support requests...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Mail className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">No support requests found</p>
          <p className="mt-1 text-xs text-slate-600">
            Requests submitted from the Help Center will appear here for resolution.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const resolved = isSubmissionResolved(item);
            const dateStr = item.createdAt || item.created_at;
            const senderName = item.sender_name || item.name || "User";
            const senderEmail = item.sender_email || item.email || "No email";
            const topic = item.subject || item.form_type || "Support Request";
            const body = item.message || item.content || "";
            return (
              <DashboardListCard key={item.id} className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{topic}</span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          resolved
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        )}
                      >
                        {resolved ? "Resolved" : "Pending"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      From: {senderName} ({senderEmail})
                      {dateStr ? ` • ${new Date(dateStr).toLocaleString()}` : ""}
                    </p>
                    <p className="whitespace-pre-wrap pt-1 text-sm text-slate-700">{body}</p>
                  </div>
                  {!resolved && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={updatingId === item.id}
                      onClick={() => void handleResolve(item.id)}
                      className="shrink-0 gap-1.5 bg-[#0F172A] text-white hover:bg-[#1e293b]"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {updatingId === item.id ? "Resolving..." : "Mark Resolved"}
                    </Button>
                  )}
                </div>
              </DashboardListCard>
            );
          })}
        </div>
      )}
    </DashboardPageShell>
  );
}
