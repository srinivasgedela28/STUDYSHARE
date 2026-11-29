import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import NoteCard from '../components/notes/NoteCard';
import { NotesGridSkeleton } from '../components/common/LoadingSkeleton';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const [meta, setMeta] = useState({
    totalNotes: 0,
    popularSubjects: [],
    recentNotes: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const { data } = await api.get('/notes/meta');
        setMeta({
          totalNotes: data.totalNotes || 0,
          popularSubjects: data.popularSubjects || [],
          recentNotes: data.recentNotes || [],
        });
      } catch (_err) {
        // Handled gracefully with empty fallback
      } finally {
        setLoading(false);
      }
    };
    fetchMeta();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-slate-50 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Built for College Students &amp; Academic Communities
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
                Share Knowledge. <span className="text-blue-600">Learn Together.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                StudyShare is a centralized academic platform where college students upload,
                discover, preview, and download organized PDF notes sorted by department, semester,
                and subject.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-md shadow-blue-600/20 transition-all"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 hover:border-slate-300 transition-all"
                >
                  <Compass className="w-4 h-4 text-blue-600" />
                  Explore Notes
                </Link>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-6 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Instant PDF Preview
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Department &amp; Semester Filters
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Free Peer Access
                </span>
              </div>
            </div>

            {/* Hero Right Visual Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center">
                      <BookOpen className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">StudyShare Repository</p>
                      <p className="text-xs text-slate-500">Verified Academic PDFs</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    Live Hub
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="rounded-2xl bg-blue-50/70 border border-blue-100 p-4">
                    <p className="text-xs font-medium text-blue-700 mb-1">Available Notes</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {loading ? '—' : meta.totalNotes}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Across all semesters</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                    <p className="text-xs font-medium text-slate-600 mb-1">Popular Subjects</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {loading ? '—' : meta.popularSubjects.length}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Active study topics</p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900 text-white p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">Have great lecture notes?</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Help classmates prepare faster by uploading a PDF.
                    </p>
                  </div>
                  <Link
                    to="/upload"
                    className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold transition-colors"
                  >
                    <UploadCloud className="w-4 h-4" />
                    Upload
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Subjects */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Browse by Topic
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Popular Subjects
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View all subjects
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-2xl border border-slate-200 bg-white p-4 animate-pulse"
              />
            ))}
          </div>
        ) : meta.popularSubjects.length === 0 ? (
          <EmptyState
            title="No subjects yet"
            description="Upload the first set of academic notes to populate subject collections."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {meta.popularSubjects.map((item) => (
              <Link
                key={item.subject}
                to={`/explore?subject=${encodeURIComponent(item.subject)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Layers className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                    {item.count} {item.count === 1 ? 'note' : 'notes'}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
                  {item.subject}
                </h3>
                <p className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                  <span className="truncate">{item.department}</span>
                  <span className="inline-flex items-center gap-1 shrink-0 ml-2">
                    <Download className="w-3 h-3 text-blue-500" />
                    {item.totalDownloads}
                  </span>
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recently Uploaded Notes */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Fresh Contributions
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Recently Uploaded Notes
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Explore entire library
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <NotesGridSkeleton count={3} />
        ) : meta.recentNotes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No notes uploaded yet"
            description="Be the first student to upload PDF study material for your classmates."
            action={
              <Link
                to="/upload"
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                Upload Notes
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {meta.recentNotes.slice(0, 6).map((note) => (
              <NoteCard key={note._id} note={note} />
            ))}
          </div>
        )}
      </section>

      {/* About Us Section */}
      <section id="about-us" className="bg-white border-t border-slate-200/80 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              About StudyShare
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Designed to make exam preparation collaborative and effortless
            </h2>
            <p className="text-slate-600 mt-3 text-sm sm:text-base leading-relaxed">
              Instead of digging through scattered chat threads and broken links before exams,
              StudyShare organizes peer-contributed PDF notes into a clean, searchable academic
              library.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 mb-2">Built by Students, for Students</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every student can contribute lecture summaries, lab manuals, and revision sheets
                tagged by department and semester.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <Award className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 mb-2">Fast Search &amp; In-App Preview</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Filter instantly by department, semester, or subject, preview PDFs right in the
                browser, and bookmark favorites for quick review.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 mb-2">Safe &amp; Moderated Content</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Strict PDF-only server validation and dedicated admin moderation keep the repository
                clean, reliable, and high quality.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
