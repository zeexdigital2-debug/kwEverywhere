'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminTeam } from '@/lib/adminApi';
import { useAdminAuth } from '@/context/AdminAuthContext';
import {
  UserCog,
  Plus,
  Shield,
  Power,
  KeyRound,
  Trash2,
  Eye,
  EyeOff,
  AlertTriangle,
  X
} from 'lucide-react';

export default function AdminTeamPage() {
  const { admin } = useAdminAuth();
  const router = useRouter();

  const isOwner = admin?.access === 'owner' || admin?.isMaster === true;
  const isEditor = admin?.access === 'editor';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);

  // Add User Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addUsername, setAddUsername] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addRole, setAddRole] = useState('editor');
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [addError, setAddError] = useState('');

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetError, setResetError] = useState('');

  // Delete Confirm Modal
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (admin && isEditor) {
      router.replace('/admin');
    }
  }, [admin, isEditor, router]);

  const loadTeamUsers = async () => {
    try {
      setLoading(true);
      const res = await adminTeam.list();
      if (res && res.success) {
        setUsers(res.users || []);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to load team users.';
      setNotification({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (admin && !isEditor) {
      loadTeamUsers();
    }
  }, [admin, isEditor]);

  if (isEditor) {
    return null;
  }

  const canManageRow = (user) => {
    const isSelf = Boolean(admin?.id && user._id === admin.id);
    if (isSelf) return false;
    if (!isOwner && user.role === 'admin') return false;
    return true;
  };

  const openAddModal = () => {
    setAddName('');
    setAddUsername('');
    setAddPassword('');
    setAddRole('editor');
    setShowAddPassword(false);
    setAddError('');
    setAddModalOpen(true);
  };

  const closeAddModal = () => {
    setAddPassword('');
    setShowAddPassword(false);
    setAddError('');
    setAddModalOpen(false);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setAddError('');

    if (!addName.trim() || !addUsername.trim()) {
      setAddError('Name and username are required.');
      return;
    }

    if (addPassword.length < 8) {
      setAddError('Password must be at least 8 characters.');
      return;
    }

    const passwordToSubmit = addPassword;
    setAddPassword('');
    setShowAddPassword(false);
    setSubmitting(true);

    try {
      const res = await adminTeam.create({
        name: addName.trim(),
        username: addUsername.trim(),
        password: passwordToSubmit,
        role: isOwner ? addRole : 'editor'
      });

      if (res && res.success) {
        setNotification({ type: 'success', message: res.message || 'Team user created successfully.' });
        setAddName('');
        setAddUsername('');
        setAddRole('editor');
        setAddModalOpen(false);
        await loadTeamUsers();
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to create team user.';
      setAddError(msg);
      setNotification({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRole = async (user) => {
    if (!isOwner) return;
    const nextRole = user.role === 'admin' ? 'editor' : 'admin';
    setSubmitting(true);
    setNotification(null);

    try {
      const res = await adminTeam.update(user._id, { role: nextRole });
      if (res && res.success) {
        setNotification({
          type: 'success',
          message: res.message || `Updated ${user.name} to ${nextRole}.`
        });
        await loadTeamUsers();
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update role.';
      setNotification({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user) => {
    setSubmitting(true);
    setNotification(null);

    try {
      const res = await adminTeam.update(user._id, { active: !user.active });
      if (res && res.success) {
        setNotification({
          type: 'success',
          message: res.message || `${user.name} ${user.active ? 'disabled' : 'enabled'}.`
        });
        await loadTeamUsers();
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update user status.';
      setNotification({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const openResetModal = (user) => {
    setResetTarget(user);
    setResetPasswordValue('');
    setShowResetPassword(false);
    setResetError('');
  };

  const closeResetModal = () => {
    setResetPasswordValue('');
    setShowResetPassword(false);
    setResetError('');
    setResetTarget(null);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError('');

    if (resetPasswordValue.length < 8) {
      setResetError('New password must be at least 8 characters.');
      return;
    }

    const newPasswordToSubmit = resetPasswordValue;
    setResetPasswordValue('');
    setShowResetPassword(false);
    setSubmitting(true);

    try {
      const res = await adminTeam.resetPassword(resetTarget._id, newPasswordToSubmit);
      if (res && res.success) {
        setNotification({ type: 'success', message: res.message || 'Password reset successfully.' });
        setResetTarget(null);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to reset password.';
      setResetError(msg);
      setNotification({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    setNotification(null);

    try {
      const res = await adminTeam.remove(deleteTarget._id);
      if (res && res.success) {
        setNotification({ type: 'success', message: res.message || 'Team user deleted successfully.' });
        setDeleteTarget(null);
        await loadTeamUsers();
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to delete team user.';
      setNotification({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <UserCog className="w-6 h-6 text-blue-400" />
            <span>User Management</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage admin team members, roles, account access, and passwords.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add User</span>
        </button>
      </div>

      {notification && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center justify-between ${
            notification.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
              : 'bg-red-500/10 border border-red-500/20 text-red-400'
          }`}
        >
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-white cursor-pointer">
            &times;
          </button>
        </div>
      )}

      {/* Team Users Table */}
      <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/50 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5 font-semibold">Name</th>
                <th className="p-3.5 font-semibold">Username</th>
                <th className="p-3.5 font-semibold">Role</th>
                <th className="p-3.5 font-semibold">Status</th>
                <th className="p-3.5 font-semibold">Last Login</th>
                <th className="p-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading && (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400 text-xs">
                    Loading team users...
                  </td>
                </tr>
              )}

              {!loading &&
                users.map((u) => {
                  const isSelf = Boolean(admin?.id && u._id === admin.id);
                  const allowed = canManageRow(u);

                  return (
                    <tr key={u._id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-3.5 font-semibold text-slate-200">
                        <div className="flex items-center gap-2">
                          <span>{u.name}</span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-medium">
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-slate-300 text-[11px]">@{u.username}</td>
                      <td className="p-3.5">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            u.role === 'admin'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          }`}
                        >
                          {u.role === 'admin' ? 'Admin' : 'Editor'}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            u.active
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.active ? 'bg-emerald-400' : 'bg-slate-500'
                            }`}
                          />
                          {u.active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-400 text-[11px]">
                        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                      </td>
                      <td className="p-3.5 text-right">
                        {allowed ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {isOwner && (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleToggleRole(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                                title={u.role === 'admin' ? 'Switch to Editor' : 'Switch to Admin'}
                              >
                                <Shield className="w-3 h-3 text-blue-400" />
                                <span>{u.role === 'admin' ? 'Make Editor' : 'Make Admin'}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleToggleActive(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                                u.active
                                  ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20'
                                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                              }`}
                              title={u.active ? 'Disable User' : 'Enable User'}
                            >
                              <Power className="w-3 h-3" />
                              <span>{u.active ? 'Disable' : 'Enable'}</span>
                            </button>

                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => openResetModal(u)}
                              className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                              title="Reset Password"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => setDeleteTarget(u)}
                              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                              title="Delete User"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}

              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500 text-xs">
                    No team users added yet. Click &quot;Add User&quot; to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Add Team User</h3>
              <button
                type="button"
                onClick={closeAddModal}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={addUsername}
                  onChange={(e) => setAddUsername(e.target.value)}
                  placeholder="e.g. jane.doe"
                  className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Password (Min. 8 chars)
                </label>
                <div className="relative">
                  <input
                    type={showAddPassword ? 'text' : 'password'}
                    value={addPassword}
                    onChange={(e) => setAddPassword(e.target.value)}
                    placeholder="Enter password"
                    minLength={8}
                    className="w-full px-3 py-2 pr-10 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowAddPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    title={showAddPassword ? 'Hide password' : 'Show password'}
                  >
                    {showAddPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Role
                </label>
                <select
                  value={isOwner ? addRole : 'editor'}
                  onChange={(e) => setAddRole(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="editor">Editor</option>
                  {isOwner && <option value="admin">Admin</option>}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Reset Password</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {resetTarget.name} (@{resetTarget.username})
                </p>
              </div>
              <button
                type="button"
                onClick={closeResetModal}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  New Password (Min. 8 chars)
                </label>
                <div className="relative">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    value={resetPasswordValue}
                    onChange={(e) => setResetPasswordValue(e.target.value)}
                    placeholder="Enter new password"
                    minLength={8}
                    className="w-full px-3 py-2 pr-10 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    title={showResetPassword ? 'Hide password' : 'Show password'}
                  >
                    {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeResetModal}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Delete Team User?</h3>
            <p className="text-xs text-slate-400">
              {deleteTarget.name} (@{deleteTarget.username}) will lose admin access permanently.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={submitting}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
