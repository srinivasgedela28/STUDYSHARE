import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Download,
  FileText,
  Layers,
  Upload,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import NoteCard from '../components/notes/NoteCard';
import { NotesGridSkeleton, StatCardSkeleton } from '../components/common/LoadingSkeleton';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const DashboardPage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [myStats, setMyStats] = useState({ totalUploads: 0, totalDownloads: 0 });
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [meta, setMeta] = useState({
    totalNotes: 0,
    popularSubjects: [],
    recentNotes: [],
  });

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [metaRes, myRes, bookmarksRes] = await Promise.all([
          api.get('/notes/meta'),
          api.get('/notes/my'),
          api.get('/bookmarks'),
        ]);
        setMeta({
          totalNotes: metaRes.data.totalNotes || 0,
          popularSubjects: metaRes.data.popularSubjects || [],
          recentNotes: metaRes.data.recentNotes || [],
        });
        setMyStats(myRes.data.stats || { totalUploads: 0, totalDownloads: 0 });
        setBookmarkCount(bookmarksRes.data.bookmarks?.length || 0);
      } catch (_err) {
        // Keep safe defaults
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Student'}!`}
      subtitle={`${user?.department} • Semester ${user?.semester} — Manage your study materials and explore peer notes.`}
      action={
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-all"
        >
          <Upload className="w-4 h-4" />
          Quick Upload
        </Link>
      }
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  My Uploaded Notes
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{myStats.totalUploads}</p>
              <Link
                to="/my-uploads"
                className="text-xs font-medium text-blue-600 hover:underline mt-1.5 inline-block"
              >
                Manage my uploads &rarr;
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Available Notes
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{meta.totalNotes}</p>
              <Link
                to="/explore"
                className="text-xs font-medium text-blue-600 hover:underline mt-1.5 inline-block"
              >
                Explore repository &rarr;
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Saved Bookmarks
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Bookmark className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{bookmarkCount}</p>
              <Link
                to="/bookmarks"
                className="text-xs font-medium text-blue-600 hover:underline mt-1.5 inline-block"
              >
                Open bookmarks &rarr;
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Downloads on My Notes
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{myStats.totalDownloads}</p>
              <span className="text-xs text-slate-500 mt-1.5 inline-block">
                Peers helped across semesters
              </span>
            </div>
          </>
        )}
      </div>

      {/* Popular Subjects */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Popular Subjects</h2>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Browse all
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : meta.popularSubjects.length === 0 ? (
          <EmptyState
            title="No subjects available yet"
            description="Upload your first PDF note to start building subject collections."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {meta.popularSubjects.slice(0, 4).map((item) => (
              <Link
                key={item.subject}
                to={`/explore?subject=${encodeURIComponent(item.subject)}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-300 hover:shadow-sm transition-all flex items-center gap-3.5"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{item.subject}</p>
                  <p className="text-xs text-slate-500">
                    {item.count} {item.count === 1 ? 'note' : 'notes'} &bull; {item.totalDownloads}{' '}
                    downloads
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recently Uploaded Notes */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Recently Uploaded Notes</h2>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            View all notes
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <NotesGridSkeleton count={3} />
        ) : meta.recentNotes.length === 0 ? (
          <EmptyState
            title="No notes uploaded yet"
            description="Upload a PDF note to get started."
            action={
              <Link
                to="/upload"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                Upload Notes
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {meta.recentNotes.map((note) => (
              <NoteCard key={note._id} note={note} />
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
};

export default DashboardPage;
