import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  Download,
  Eye,
  FileText,
  GraduationCap,
  User,
} from 'lucide-react';
import { formatDate } from '../../constants/academics';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { getApiErrorMessage, triggerNoteDownload } from '../../services/api';

const NoteCard = ({ note, onBookmarkChange, onDownloadSuccess }) => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [bookmarked, setBookmarked] = useState(Boolean(note.isBookmarked));
  const [downloads, setDownloads] = useState(note.downloads || 0);
  const [downloading, setDownloading] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);

  useEffect(() => {
    setBookmarked(Boolean(note.isBookmarked));
  }, [note.isBookmarked]);

  useEffect(() => {
    setDownloads(note.downloads || 0);
  }, [note.downloads]);

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      showToast('Please log in to bookmark notes.', 'info');
      navigate('/login');
      return;
    }

    try {
      setBookmarking(true);
      const { data } = await api.post(`/bookmarks/${note._id}`);
      setBookmarked(data.bookmarked);
      showToast(data.message, 'success');
      onBookmarkChange?.(note._id, data.bookmarked);
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Failed to update bookmark.'), 'error');
    } finally {
      setBookmarking(false);
    }
  };

  const handleDownload = async () => {
    try {
      setDownloading(true);
      await triggerNoteDownload(note);
      const nextCount = downloads + 1;
      setDownloads(nextCount);
      onDownloadSuccess?.(note._id, nextCount);
      showToast(`Downloading "${note.title}"`, 'success');
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Failed to download PDF.'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 flex flex-col justify-between">
      <div>
        {/* Top Badges */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
              <GraduationCap className="w-3.5 h-3.5" />
              {note.department}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              Sem {note.semester}
            </span>
          </div>

          <button
            type="button"
            onClick={handleBookmark}
            disabled={bookmarking}
            title={bookmarked ? 'Remove bookmark' : 'Bookmark note'}
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark note'}
            className={`p-2 rounded-xl border transition-colors ${
              bookmarked
                ? 'bg-blue-50 border-blue-200 text-blue-600'
                : 'border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/50'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-blue-600' : ''}`} />
          </button>
        </div>

        {/* Title & Subject */}
        <Link to={`/notes/${note._id}`} className="block group-hover:text-blue-700 transition-colors">
          <h3 className="text-base font-bold text-slate-900 line-clamp-2 leading-snug mb-1.5">
            {note.title}
          </h3>
        </Link>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 mb-2.5">
          <FileText className="w-3.5 h-3.5" />
          <span>{note.subject}</span>
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed mb-4">
          {note.description}
        </p>
      </div>

      {/* Footer Meta & Actions */}
      <div className="pt-3.5 border-t border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 truncate max-w-[160px]">
            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{note.uploadedBy?.name || 'Student'}</span>
          </span>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {formatDate(note.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
              <Download className="w-3.5 h-3.5 text-blue-500" />
              {downloads}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/notes/${note._id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </Link>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Saving...' : 'Download'}
          </button>
        </div>
      </div>
    </article>
  );
};

export default NoteCard;
