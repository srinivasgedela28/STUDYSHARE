import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  HardDrive,
  User,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import { formatDate, formatFileSize } from '../constants/academics';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getApiErrorMessage, getNoteFileUrl, triggerNoteDownload } from '../services/api';

const NotePreviewPage = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchNote = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/notes/${id}`);
        setNote(data.note);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Note could not be loaded.'));
      } finally {
        setLoading(false);
      }
    };
    fetchNote();
  }, [id]);

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      showToast('Please log in to bookmark notes.', 'info');
      navigate('/login');
      return;
    }

    try {
      const { data } = await api.post(`/bookmarks/${note._id}`);
      setNote((prev) => ({ ...prev, isBookmarked: data.bookmarked }));
      showToast(data.message, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update bookmark.'), 'error');
    }
  };

  const handleDownload = async () => {
    if (!note) return;
    try {
      setDownloading(true);
      await triggerNoteDownload(note);
      setNote((prev) => ({ ...prev, downloads: (prev.downloads || 0) + 1 }));
      showToast(`Downloading "${note.title}"`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to download PDF.'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  const previewUrl = note ? getNoteFileUrl(note._id, 'preview') : '';

  const body = loading ? (
    <div className="space-y-5 animate-pulse">
      <div className="h-44 rounded-2xl bg-white border border-slate-200" />
      <div className="h-[600px] rounded-2xl bg-white border border-slate-200" />
    </div>
  ) : error || !note ? (
    <EmptyState
      title="Note not found"
      description={error || 'The requested document does not exist or has been removed.'}
      action={
        <Link
          to="/explore"
          className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
        >
          Back to Explore Notes
        </Link>
      }
    />
  ) : (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore Notes
        </Link>
      </div>

      {/* Document Info Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                <GraduationCap className="w-3.5 h-3.5" />
                {note.department}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                Semester {note.semester}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50/60 text-blue-700">
                <FileText className="w-3.5 h-3.5" />
                {note.subject}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{note.title}</h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{note.description}</p>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs sm:text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-slate-400" />
                Uploaded by <strong className="text-slate-700">{note.uploadedBy?.name || 'Student'}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                {formatDate(note.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-slate-400" />
                {formatFileSize(note.fileSize)}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                <Download className="w-4 h-4" />
                {note.downloads || 0} downloads
              </span>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm shadow-blue-600/20 disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Downloading...' : 'Download PDF'}
            </button>

            <button
              type="button"
              onClick={handleBookmark}
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                note.isBookmarked
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${note.isBookmarked ? 'fill-blue-600 text-blue-600' : ''}`} />
              {note.isBookmarked ? 'Bookmarked' : 'Bookmark Note'}
            </button>

            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open in New Tab
            </a>
          </div>
        </div>
      </div>

      {/* Embedded PDF Viewer */}
      <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            PDF Document Preview
          </span>
          <span className="text-xs text-slate-500 truncate max-w-[220px]">{note.fileName}</span>
        </div>
        <div className="w-full h-[72vh] min-h-[520px] bg-slate-100">
          <iframe
            src={previewUrl}
            title={note.title}
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );

  if (isAuthenticated) {
    return <DashboardLayout>{body}</DashboardLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">{body}</main>
      <Footer />
    </div>
  );
};

export default NotePreviewPage;
