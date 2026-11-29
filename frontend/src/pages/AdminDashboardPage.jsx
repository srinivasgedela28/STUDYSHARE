import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import ConfirmModal from '../components/common/ConfirmModal';
import { StatCardSkeleton } from '../components/common/LoadingSkeleton';
import { formatDate } from '../constants/academics';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getApiErrorMessage } from '../services/api';

const AdminDashboardPage = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('notes');
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalAdmins: 0,
    totalNotes: 0,
    totalDownloads: 0,
  });
  const [users, setUsers] = useState([]);
  const [notes, setNotes] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [noteSearch, setNoteSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [confirmTarget, setConfirmTarget] = useState(null); // { type: 'user' | 'note', item }
  const [processingDelete, setProcessingDelete] = useState(false);

  const loadAdminData = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes, notesRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users', { params: { search: userSearch } }),
        api.get('/admin/notes', { params: { search: noteSearch } }),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users || []);
      setNotes(notesRes.data.notes || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load admin dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [userSearch, noteSearch, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAdminData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadAdminData]);

  const handleToggleUserStatus = async (targetUser) => {
    try {
      const { data } = await api.patch(`/admin/users/${targetUser._id}`, {
        isActive: !targetUser.isActive,
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? { ...u, isActive: data.user.isActive } : u))
      );
      showToast(
        `${targetUser.name} has been ${data.user.isActive ? 'activated' : 'suspended'}.`,
        'success'
      );
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update account status.'), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    try {
      setProcessingDelete(true);
      if (confirmTarget.type === 'note') {
        await api.delete(`/admin/notes/${confirmTarget.item._id}`);
        setNotes((prev) => prev.filter((n) => n._id !== confirmTarget.item._id));
        setStats((prev) => ({
          ...prev,
          totalNotes: Math.max(0, prev.totalNotes - 1),
          totalDownloads: Math.max(
            0,
            prev.totalDownloads - (confirmTarget.item.downloads || 0)
          ),
        }));
        showToast('Note removed by moderator.', 'success');
      } else {
        await api.delete(`/admin/users/${confirmTarget.item._id}`);
        showToast('User account deleted.', 'success');
        await loadAdminData();
      }
      setConfirmTarget(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Operation failed.'), 'error');
    } finally {
      setProcessingDelete(false);
    }
  };

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Platform moderation, student account management, and academic repository analytics."
    >
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {loading && stats.totalNotes === 0 ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Registered Students
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{stats.totalStudents}</p>
              <p className="text-xs text-slate-500 mt-1">{stats.totalAdmins} admin accounts</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Uploaded Notes
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{stats.totalNotes}</p>
              <p className="text-xs text-slate-500 mt-1">PDF study resources hosted</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Downloads
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{stats.totalDownloads}</p>
              <p className="text-xs text-slate-500 mt-1">Cumulative student downloads</p>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-5 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('notes')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === 'notes'
              ? 'bg-blue-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          Review Notes ({notes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === 'users'
              ? 'bg-blue-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Manage Accounts ({users.length})
        </button>
      </div>

      {activeTab === 'notes' ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">Content Moderation Queue</h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="Search notes..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Title &amp; Subject</th>
                  <th className="px-5 py-3.5 font-semibold">Department</th>
                  <th className="px-5 py-3.5 font-semibold">Uploaded By</th>
                  <th className="px-5 py-3.5 font-semibold">Downloads</th>
                  <th className="px-5 py-3.5 font-semibold">Date</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      No notes found for moderation.
                    </td>
                  </tr>
                ) : (
                  notes.map((note) => (
                    <tr key={note._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 max-w-xs">
                        <p className="font-semibold text-slate-900 truncate">{note.title}</p>
                        <p className="text-xs text-blue-600">{note.subject}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {note.department} (Sem {note.semester})
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">{note.uploadedBy?.name || 'User'}</p>
                        <p className="text-xs text-slate-400">{note.uploadedBy?.email}</p>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-700">{note.downloads}</td>
                      <td className="px-5 py-4 text-slate-500">{formatDate(note.createdAt)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/notes/${note._id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Review
                          </Link>
                          <button
                            type="button"
                            onClick={() => setConfirmTarget({ type: 'note', item: note })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">Registered Accounts</h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search students by name or email..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Student</th>
                  <th className="px-5 py-3.5 font-semibold">Department &amp; Sem</th>
                  <th className="px-5 py-3.5 font-semibold">Role</th>
                  <th className="px-5 py-3.5 font-semibold">Uploads</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      No matching student accounts found.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = String(u._id) === String(currentUser?._id);
                    return (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {u.department} &bull; Sem {u.semester}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                              u.role === 'admin'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-700">
                          {u.uploadsCount || 0}
                        </td>
                        <td className="px-5 py-4">
                          {u.isActive ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 px-2.5 py-1 rounded-full">
                              <Ban className="w-3.5 h-3.5" />
                              Suspended
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {!isSelf ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserStatus(u)}
                                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  {u.isActive ? 'Suspend' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmTarget({ type: 'user', item: u })}
                                  className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100"
                                >
                                  Delete
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Current Admin</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(confirmTarget)}
        title={confirmTarget?.type === 'note' ? 'Remove Uploaded Note' : 'Delete Student Account'}
        message={
          confirmTarget?.type === 'note'
            ? `Remove "${confirmTarget?.item?.title}" from StudyShare? This permanently deletes the note.`
            : `Delete account "${confirmTarget?.item?.name}" and all of their uploaded notes? This cannot be undone.`
        }
        confirmLabel={confirmTarget?.type === 'note' ? 'Remove Note' : 'Delete Account'}
        loading={processingDelete}
        onConfirm={handleConfirmDelete}
        onClose={() => setConfirmTarget(null)}
      />
    </DashboardLayout>
  );
};

export default AdminDashboardPage;
