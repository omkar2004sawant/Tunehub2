import { useEffect, useState, useCallback } from 'react';
import {
  Users, Search, Loader2, Shield, ShieldOff, Ban, CheckCircle, UserCheck,
} from 'lucide-react';
import { adminApi } from '@/features/admin/adminService';
import { Button } from '@/components/ui/Button';
import { cn, formatRelativeTime } from '@/utils/format';
import type { Pagination } from '@/types';

type AdminUser = {
  _id: string;
  username: string;
  email: string;
  displayName: string;
  avatar: string | null;
  role: 'user' | 'admin';
  isVerified: boolean;
  isActive: boolean;
  followersCount: number;
  followingCount: number;
  createdAt: string;
};

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchUsers = useCallback(async (pageNum: number) => {
    setLoading(true);
    try {
      const { users: data, pagination: pag } = await adminApi.getUsers({
        page: pageNum,
        limit: 20,
        q: search || undefined,
        role: roleFilter,
        isActive: statusFilter,
      });
      setUsers(data);
      setPagination(pag);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchUsers(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleToggleActive = async (user: AdminUser) => {
    setActionLoading(user._id);
    try {
      await adminApi.updateUserStatus(user._id, !user.isActive);
      setUsers((prev) =>
        prev.map((u) => (u._id === user._id ? { ...u, isActive: !u.isActive } : u))
      );
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleRole = async (user: AdminUser) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    setActionLoading(user._id);
    try {
      await adminApi.updateUserRole(user._id, newRole);
      setUsers((prev) =>
        prev.map((u) => (u._id === user._id ? { ...u, role: newRole } : u))
      );
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Manage Users</h1>
        <p className="text-sm text-gray-400">Search, filter, and manage user accounts and roles.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, username, or email..."
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-surface-100 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-surface-100 border border-white/5 text-sm text-white focus:outline-none focus:border-primary-500/50"
        >
          <option value="all">All Roles</option>
          <option value="user">Users</option>
          <option value="admin">Admins</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-surface-100 border border-white/5 text-sm text-white focus:outline-none focus:border-primary-500/50"
        >
          <option value="all">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={24} className="animate-spin text-primary-400" />
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-20">
          <Users size={32} className="text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No users found.</p>
        </div>
      ) : (
        <>
          {/* Users table */}
          <div className="rounded-xl overflow-hidden bg-surface-100/60 border border-white/5">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5 text-2xs font-semibold uppercase tracking-wider text-gray-500">
                    <th className="text-left px-4 py-3">User</th>
                    <th className="text-left px-4 py-3 hidden md:table-cell">Email</th>
                    <th className="text-left px-4 py-3 hidden lg:table-cell">Joined</th>
                    <th className="text-left px-4 py-3">Role</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {user.avatar ? (
                            <img src={user.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-medium">
                              {user.displayName?.charAt(0).toUpperCase() || '?'}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{user.displayName || user.username}</p>
                            <p className="text-xs text-gray-500 truncate">@{user.username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-xs text-gray-400">{user.email}</span>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <span className="text-xs text-gray-500">{formatRelativeTime(user.createdAt)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                          user.role === 'admin' ? 'bg-primary-500/10 text-primary-400' : 'bg-surface-200 text-gray-400'
                        )}>
                          {user.role === 'admin' && <Shield size={10} />}
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                          user.isActive ? 'bg-success-500/10 text-success-400' : 'bg-error-500/10 text-error-400'
                        )}>
                          {user.isActive ? <CheckCircle size={10} /> : <Ban size={10} />}
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleToggleRole(user)}
                            disabled={actionLoading === user._id}
                            className="p-1.5 rounded-md text-gray-400 hover:text-primary-400 hover:bg-primary-500/10 transition-all"
                            title={user.role === 'admin' ? 'Demote to user' : 'Promote to admin'}
                          >
                            {user.role === 'admin' ? <ShieldOff size={14} /> : <Shield size={14} />}
                          </button>
                          <button
                            onClick={() => handleToggleActive(user)}
                            disabled={actionLoading === user._id}
                            className={cn(
                              'p-1.5 rounded-md transition-all',
                              user.isActive
                                ? 'text-gray-400 hover:text-error-400 hover:bg-error-500/10'
                                : 'text-gray-400 hover:text-success-400 hover:bg-success-500/10'
                            )}
                            title={user.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {user.isActive ? <Ban size={14} /> : <UserCheck size={14} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => { setPage(page - 1); fetchUsers(page - 1); }}
              >
                Previous
              </Button>
              <span className="text-sm text-gray-400">
                Page {pagination.page} of {pagination.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.pages}
                onClick={() => { setPage(page + 1); fetchUsers(page + 1); }}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
