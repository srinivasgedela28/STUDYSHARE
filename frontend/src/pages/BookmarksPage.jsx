import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Compass } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import NoteCard from '../components/notes/NoteCard';
import { NotesGridSkeleton } from '../components/common/LoadingSkeleton';
import EmptyState from '../components/common/EmptyState';
import { useToast } from '../context/ToastContext';
import api, { getApiErrorMessage } from '../services/api';

const BookmarksPage = () => {
  const { showToast } = useToast();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookmarks = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/bookmarks');
        setBookmarks(data.bookmarks || []);
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Failed to fetch bookmarks.'), 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchBookmarks();
  }, [showToast]);

  const handleBookmarkChange = (noteId, isNowBookmarked) => {
    if (!isNowBookmarked) {
      setBookmarks((prev) => prev.filter((item) => item._id !== noteId));
    }
  };

  return (
    <DashboardLayout
      title="Saved Bookmarks"
      subtitle="Quick access to the academic PDFs you have saved for upcoming study sessions."
    >
      {loading ? (
        <NotesGridSkeleton count={3} />
      ) : bookmarks.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarked notes yet"
          description="Browse Explore Notes and click the bookmark icon on any PDF to save it here for fast revision."
          action={
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              <Compass className="w-4 h-4" />
              Explore Notes
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {bookmarks.map((note) => (
            <NoteCard
              key={note._id}
              note={note}
              onBookmarkChange={handleBookmarkChange}
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default BookmarksPage;
