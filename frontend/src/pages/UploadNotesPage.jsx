import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileText, UploadCloud, X } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { DEPARTMENTS, formatFileSize, SEMESTERS } from '../constants/academics';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getApiErrorMessage } from '../services/api';

const MAX_SIZE_MB = 15;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

const UploadNotesPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [department, setDepartment] = useState(user?.department || DEPARTMENTS[0]);
  const [semester, setSemester] = useState(user?.semester || 1);
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      if (user.department) setDepartment(user.department);
      if (user.semester) setSemester(user.semester);
    }
  }, [user]);

  const validateAndSetFile = (selectedFile) => {
    setError('');
    if (!selectedFile) return;

    const isPdfMime = selectedFile.type === 'application/pdf';
    const isPdfName = selectedFile.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfName) {
      const msg = 'Only PDF files (.pdf) are allowed.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    if (selectedFile.size === 0) {
      const msg = 'The selected PDF file is empty.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    if (selectedFile.size > MAX_SIZE_BYTES) {
      const msg = `PDF file size cannot exceed ${MAX_SIZE_MB} MB.`;
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    setFile(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 3) {
      setError('Notes title must be at least 3 characters.');
      return;
    }
    if (subject.trim().length < 2) {
      setError('Subject name must be at least 2 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }
    if (!file) {
      setError('Please select a PDF file to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('subject', subject.trim());
    formData.append('department', department);
    formData.append('semester', String(semester));
    formData.append('description', description.trim());
    formData.append('file', file);

    try {
      setUploading(true);
      setProgress(0);
      const { data } = await api.post('/notes', formData, {
        onUploadProgress: (event) => {
          if (event.total) {
            setProgress(Math.round((event.loaded * 100) / event.total));
          }
        },
      });
      showToast(data.message || 'Notes uploaded successfully!', 'success');
      navigate(`/notes/${data.note._id}`);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to upload notes.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashboardLayout
      title="Upload Academic Notes"
      subtitle="Share your lecture notes, summaries, or exam guides as PDF files with fellow students."
    >
      <div className="max-w-3xl">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Notes Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Data Structures: Trees & Graph Algorithms"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Subject Name
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Operating Systems"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summarize the topics covered, exam units, or key concepts included in this PDF..."
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                required
              />
            </div>

            {/* PDF Dropzone */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Upload PDF File <span className="text-slate-400 font-normal">(PDF only, max {MAX_SIZE_MB} MB)</span>
              </label>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-7 text-center transition-all ${
                  dragActive
                    ? 'border-blue-500 bg-blue-50/70'
                    : file
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                />

                {file ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-900">{file.name}</p>
                    <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="inline-flex items-center gap-1 mt-1 px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:text-red-600"
                    >
                      <X className="w-3.5 h-3.5" />
                      Remove file
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800">
                      Click to browse or drag &amp; drop your PDF here
                    </p>
                    <p className="text-xs text-slate-500">
                      Only valid .pdf documents up to {MAX_SIZE_MB} MB are accepted
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            {uploading && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-blue-700">
                  <span>Uploading PDF to StudyShare...</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-blue-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate('/explore')}
                disabled={uploading}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm shadow-blue-600/20 disabled:opacity-60"
              >
                <FileText className="w-4 h-4" />
                {uploading ? `Uploading (${progress}%)...` : 'Publish Notes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UploadNotesPage;
