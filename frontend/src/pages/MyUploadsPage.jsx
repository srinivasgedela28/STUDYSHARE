import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Download, Edit3, Eye, FileText, Trash2, Upload } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import EditNoteModal from '../components/notes/EditNoteModal';
import { NotesGridSkeleton } from '../components/common/LoadingSkeleton';
import { formatDate } from '../constants/academics';
import { useToast } from '../context/ToastContext';
import api, { getApiErrorMessage } from '../services/api';

const MyUploadsPage = () => {
  const { showToast } = useToast();
  const [notes, setNotes] = useState([]);
  const [stats, setStats] = useState({ totalUploads: 0, totalDownloads: 0 });
  const [loading, setLoading] = useState(true);

  const [editingNote, setEditingNote] = useState(null);
  const [deletingNote, setDeletingNote] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMyNotes = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/notes/my');
      setNotes(data.notes || []);
      setStats(data.stats || { totalUploads: 0, totalDownloads: 0 });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load your uploads.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyNotes();
  }, []);

  const handleSaveEdit = async (noteId, payload) => {
    try {
      const { data } = await api.patch(`/notes/${noteId}`, payload);
      setNotes((prev) => prev.map((n) => (n._id === noteId ? data.note : n)));
      showToast('Note updated successfully.', 'success');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to update note.');
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const handleDelete = async () => {
    if (!deletingNote) return;
    try {
      setDeleting(true);
      await api.delete(`/notes/${deletingNote._id}`);
      setNotes((prev) => prev.filter((n) => n._id !== deletingNote._id));
      setStats((prev) => ({
        totalUploads: Math.max(0, prev.totalUploads - 1),
        totalDownloads: Math.max(0, prev.totalDownloads - (deletingNote.downloads || 0)),
      }));
      showToast('Note deleted successfully.', 'success');
      setDeletingNote(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete note.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="My Uploads"
      subtitle={`You have shared ${stats.totalUploads} ${stats.totalUploads === 1 ? 'note' : 'notes'} with ${stats.totalDownloads} total downloads.`}
      action={
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm"
        >
          <Upload className="w-4 h-4" />
          Upload New Note
        </Link>
      }
    >
      {loading ? (
        <NotesGridSkeleton count={3} />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="You haven't uploaded any notes yet"
          description="Share your lecture notes or exam guides to help fellow students and track how many peers download them."
          action={
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              <Upload className="w-4 h-4" />
              Upload Your First PDF
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {notes.map((note) => (
            <div
              key={note._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                    {note.department} &bull; Sem {note.semester}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    {note.downloads || 0}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mb-1 line-clamp-2">
                  {note.title}
                </h3>
                <p className="text-xs font-semibold text-blue-600 mb-2">{note.subject}</p>
                <p className="text-sm text-slate-600 line-clamp-3 mb-4">{note.description}</p>
              </div>

              <div className="pt-3.5 border-t border-slate-100 space-y-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Uploaded on {formatDate(note.createdAt)}
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/notes/${note._id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </Link>
                  <button
                    type="button"
                    onClick={() => setEditingNote(note)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingNote(note)}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                    aria-label="Delete note"
                    title="Delete upload"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <EditNoteModal
        key={editingNote?._id || 'edit-modal'}
        note={editingNote}
        isOpen={Boolean(editingNote)}
        onClose={() => setEditingNote(null)}
        onSave={handleSaveEdit}
      />

      <ConfirmModal
        isOpen={Boolean(deletingNote)}
        title="Delete Uploaded Note"
        message={`Are you sure you want to delete "${deletingNote?.title}"? This will permanently remove the PDF and cannot be undone.`}
        confirmLabel="Delete Note"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeletingNote(null)}
      />
    </DashboardLayout>
  );
};

export default MyUploadsPage;
