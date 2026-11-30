import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, Upload } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import DashboardLayout from '../components/layout/DashboardLayout';
import NoteCard from '../components/notes/NoteCard';
import { NotesGridSkeleton } from '../components/common/LoadingSkeleton';
import EmptyState from '../components/common/EmptyState';
import { DEPARTMENTS, SEMESTERS } from '../constants/academics';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ExploreNotesPage = () => {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [department, setDepartment] = useState(searchParams.get('department') || 'all');
  const [semester, setSemester] = useState(searchParams.get('semester') || 'all');
  const [subject, setSubject] = useState(searchParams.get('subject') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  const [notes, setNotes] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSubjects = useCallback(async () => {
    try {
      const { data } = await api.get('/notes/meta');
      setSubjectsList(data.subjects || []);
    } catch (_err) {
      // Ignore
    }
  }, []);

  const fetchNotes = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/notes', {
        params: {
          search: search.trim(),
          department,
          semester,
          subject,
          sort,
        },
      });
      setNotes(data.notes || []);
    } catch (_err) {
      setNotes([]);
    } finally {
      setLoading(false);
    }
  }, [search, department, semester, subject, sort]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  useEffect(() => {
    const qSearch = searchParams.get('search') || '';
    const qDept = searchParams.get('department') || 'all';
    const qSem = searchParams.get('semester') || 'all';
    const qSubj = searchParams.get('subject') || 'all';
    const qSort = searchParams.get('sort') || 'newest';
    setSearch(qSearch);
    setDepartment(qDept);
    setSemester(qSem);
    setSubject(qSubj);
    setSort(qSort);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchNotes]);

  const handleResetFilters = () => {
    setSearch('');
    setDepartment('all');
    setSemester('all');
    setSubject('all');
    setSort('newest');
    setSearchParams({});
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    department !== 'all' ||
    semester !== 'all' ||
    subject !== 'all' ||
    sort !== 'newest';

  const content = (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by note title, subject, or keywords..."
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort notes"
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white font-medium text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="popular">Sort: Most Downloaded</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            >
              <option value="all">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Semester</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            >
              <option value="all">All Semesters</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={String(s)}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Subject</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            >
              <option value="all">All Subjects</option>
              {subjectsList.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-sm text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Filter className="w-4 h-4 text-blue-600" />
          {loading ? 'Searching notes...' : `Showing ${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`}
        </span>
      </div>

      {/* Notes Grid */}
      {loading ? (
        <NotesGridSkeleton count={6} />
      ) : notes.length === 0 ? (
        <EmptyState
          title="No matching notes found"
          description="No PDF notes matched your active filters. Try clearing your filters or upload notes for this subject."
          action={
            <div className="flex flex-wrap gap-2.5 justify-center">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              )}
              <Link
                to="/upload"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                <Upload className="w-4 h-4" />
                Upload Notes
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {notes.map((note) => (
            <NoteCard key={note._id} note={note} />
          ))}
        </div>
      )}
    </div>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout
        title="Explore Notes"
        subtitle="Search and filter academic PDFs shared by students across departments."
        action={
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm"
          >
            <Upload className="w-4 h-4" />
            Upload Notes
          </Link>
        }
      >
        {content}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Explore Notes</h1>
            <p className="text-sm text-slate-500 mt-1">
              Discover peer-uploaded PDFs by department, semester, and subject.
            </p>
          </div>
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm"
          >
            <Upload className="w-4 h-4" />
            Upload Notes
          </Link>
        </div>
        {content}
      </main>
      <Footer />
    </div>
  );
};

export default ExploreNotesPage;
