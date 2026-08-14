import { useEffect, useState, useCallback } from 'react';
import {
  Flag, Loader2, Check, X, Trash2, ChevronDown, ChevronUp,
} from 'lucide-react';
import { adminApi } from '@/features/admin/adminService';
import { Button } from '@/components/ui/Button';
import { cn, formatRelativeTime } from '@/utils/format';
import type { Report, Pagination } from '@/types';

export function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchReports = useCallback(async (pageNum: number) => {
    setLoading(true);
    try {
      const { reports: data, pagination: pag } = await adminApi.getReports({
        page: pageNum,
        limit: 20,
        status: statusFilter,
      });
      setReports(data);
      setPagination(pag);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    setPage(1);
    fetchReports(1);
  }, [fetchReports]);

  const handleResolve = async (id: string, status: 'resolved' | 'dismissed', deleteComment: boolean) => {
    setActionLoading(id);
    try {
      await adminApi.resolveReport(id, status, undefined, deleteComment);
      setReports((prev) => prev.filter((r) => r._id !== id));
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="px-4 py-6 max-w-5xl mx-auto animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Reports</h1>
        <p className="text-sm text-gray-400">Review and resolve reported comments.</p>
      </div>

      {/* Status filter */}
      <div className="flex gap-2 mb-6">
        {[
          { id: 'pending', label: 'Pending' },
          { id: 'resolved', label: 'Resolved' },
          { id: 'dismissed', label: 'Dismissed' },
          { id: 'all', label: 'All' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setStatusFilter(f.id)}
            className={cn(
              'px-3 py-1.5 rounded-full text-sm font-medium transition-all',
              statusFilter === f.id
                ? 'bg-primary-500 text-white'
                : 'bg-surface-100 text-gray-400 hover:text-white hover:bg-surface-200'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={24} className="animate-spin text-primary-400" />
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-20">
          <Flag size={32} className="text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No reports found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div
              key={report._id}
              className="rounded-xl bg-surface-100/60 border border-white/5 overflow-hidden"
            >
              <div
                className="flex items-center gap-3 p-4 cursor-pointer hover:bg-white/5 transition-colors"
                onClick={() => setExpandedId(expandedId === report._id ? null : report._id)}
              >
                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-error-500/10 text-error-400 shrink-0">
                  <Flag size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-white">
                      {report.reason}
                    </p>
                    <span className={cn(
                      'px-2 py-0.5 rounded-full text-2xs font-medium',
                      report.status === 'pending' ? 'bg-warning-500/10 text-warning-400' :
                      report.status === 'resolved' ? 'bg-success-500/10 text-success-400' :
                      'bg-gray-500/10 text-gray-400'
                    )}>
                      {report.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {report.reporter?.displayName || 'Unknown'} reported {report.comment?.author?.displayName || 'someone'} • {formatRelativeTime(report.createdAt)}
                  </p>
                </div>
                {expandedId === report._id ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
              </div>

              {expandedId === report._id && (
                <div className="px-4 pb-4 border-t border-white/5 pt-3">
                  <div className="mb-3">
                    <p className="text-2xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Reported Comment</p>
                    <div className="p-3 rounded-lg bg-surface-200 border border-white/5">
                      <p className="text-sm text-gray-300">{report.comment?.text || '[comment deleted]'}</p>
                      <p className="text-xs text-gray-500 mt-1">— {report.comment?.author?.displayName || 'Unknown'}</p>
                    </div>
                  </div>

                  {report.description && (
                    <div className="mb-3">
                      <p className="text-2xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Reporter's Description</p>
                      <p className="text-sm text-gray-300">{report.description}</p>
                    </div>
                  )}

                  {report.status === 'pending' && (
                    <div className="flex items-center gap-2 mt-4">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={actionLoading === report._id}
                        onClick={() => handleResolve(report._id, 'resolved', true)}
                      >
                        <Check size={14} />
                        Resolve & Delete Comment
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={actionLoading === report._id}
                        onClick={() => handleResolve(report._id, 'resolved', false)}
                      >
                        <Check size={14} />
                        Resolve (keep comment)
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={actionLoading === report._id}
                        onClick={() => handleResolve(report._id, 'dismissed', false)}
                      >
                        <X size={14} />
                        Dismiss
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { setPage(page - 1); fetchReports(page - 1); }}>
            Previous
          </Button>
          <span className="text-sm text-gray-400">Page {pagination.page} of {pagination.pages}</span>
          <Button variant="outline" size="sm" disabled={page >= pagination.pages} onClick={() => { setPage(page + 1); fetchReports(page + 1); }}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
