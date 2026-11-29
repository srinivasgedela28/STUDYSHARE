import { FileSearch } from 'lucide-react';

const EmptyState = ({
  icon: Icon = FileSearch,
  title = 'No notes found',
  description = 'Try adjusting your search or filter criteria.',
  action = null,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14">
      <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-1.5">{title}</h3>
      <p className="text-sm text-slate-500 max-w-md mb-5">{description}</p>
      {action}
    </div>
  );
};

export default EmptyState;
